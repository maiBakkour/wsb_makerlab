import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pool, query } from './pool.js';

/**
 * Applying and inspecting the schema.
 *
 * ---------------------------------------------------------------------------
 * Why this runs on every boot rather than from a deploy step
 * ---------------------------------------------------------------------------
 *
 * A migration you have to remember is a migration you will one day forget, and
 * the symptom is not a clear error, it is the application running against a
 * database that is one table behind, throwing 500s from whichever feature was
 * added last. That has already happened here once.
 *
 * `schema.sql` is written to make the alternative safe: every statement in it is
 * idempotent, `CREATE TABLE IF NOT EXISTS` and `INSERT … ON CONFLICT DO
 * NOTHING`, so applying it to an up-to-date database is a no-op that costs a
 * fraction of a second at startup. So the API applies it itself, before it
 * listens, however the process was started, run.sh, systemd, pm2, a container,
 * or by hand. There is nothing to run and nothing to remember.
 *
 * ---------------------------------------------------------------------------
 * Why the advisory lock
 * ---------------------------------------------------------------------------
 *
 * Two API processes starting at the same moment would otherwise both run DDL,
 * and concurrent `CREATE TABLE IF NOT EXISTS` on the same name is a documented
 * way to get a duplicate-key error out of the system catalogue rather than the
 * polite no-op the syntax suggests. The lock serialises them: the second waits,
 * then applies a schema that is already current and finds nothing to do, which
 * also means it does not begin serving traffic until the first has finished.
 *
 * The lock is session-scoped, so it has to be taken, used and released on one
 * pooled client rather than through `query()`.
 */

const here = dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = join(here, 'schema.sql');

// Arbitrary but fixed: any process locking this number is applying this schema.
const LOCK_KEY = 4820251818;

/** When the schema was last applied, kept in `settings` so it survives restarts. */
const APPLIED_KEY = 'schema_applied_at';

/**
 * The tables the schema file says should exist, read out of the file itself.
 *
 * Parsed rather than listed in a constant here, because a hand-maintained list
 * is a second source of truth that goes stale the first time someone adds a
 * table without remembering this file, which is the exact class of mistake the
 * whole module exists to prevent.
 */
function declaredTables(sql) {
	const names = [...sql.matchAll(/CREATE TABLE IF NOT EXISTS\s+([a-z_][a-z0-9_]*)/gi)].map(
		(match) => match[1].toLowerCase()
	);
	return [...new Set(names)].sort();
}

/** Which of `names` are actually present, as ordinary tables in `public`. */
async function presentTables(client, names) {
	const { rows } = await client.query(
		`SELECT c.relname AS name
		   FROM pg_class c
		   JOIN pg_namespace n ON n.oid = c.relnamespace
		  WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname = ANY($1)`,
		[names]
	);
	return rows.map((row) => row.name);
}

/**
 * Apply the schema, and report what changed.
 *
 * The before/after diff is not bookkeeping for its own sake: "schema up to date"
 * and "schema applied, created mail_settings" are different events, and an
 * operator reading a boot log should be told which one just happened.
 *
 * @returns {Promise<{ created: string[], missing: string[], expected: number }>}
 */
export async function applySchema() {
	const sql = await readFile(SCHEMA_PATH, 'utf8');
	const declared = declaredTables(sql);

	const client = await pool.connect();
	try {
		await client.query('SELECT pg_advisory_lock($1)', [LOCK_KEY]);

		const before = await presentTables(client, declared);
		await client.query(sql);
		const after = await presentTables(client, declared);

		await client.query(
			`INSERT INTO settings (key, value) VALUES ($1, now()::text)
			 ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
			[APPLIED_KEY]
		);

		return {
			expected: declared.length,
			created: after.filter((name) => !before.includes(name)),
			missing: declared.filter((name) => !after.includes(name))
		};
	} finally {
		// Released explicitly rather than left to the session ending, because the
		// client goes back to the pool still holding it otherwise, and the next
		// boot in the same process would deadlock against itself.
		await client.query('SELECT pg_advisory_unlock($1)', [LOCK_KEY]).catch(() => {});
		client.release();
	}
}

/**
 * The schema's state, for the dashboard to display.
 *
 * Read-only by design. There is no counterpart that applies anything, because a
 * route that executes DDL is a route that can rewrite the database on the far
 * side of one authentication bug, and with the schema applying itself at boot
 * there is nothing such a button would add beyond restarting the API.
 *
 * Row counts come from `pg_stat_user_tables`, which is an estimate maintained by
 * the statistics collector rather than a `COUNT(*)` of every table on every page
 * load. For "is there anything in here", an estimate is the right trade.
 */
export async function schemaStatus() {
	const sql = await readFile(SCHEMA_PATH, 'utf8');
	const declared = declaredTables(sql);

	const { rows } = await query(
		`SELECT c.relname AS name, GREATEST(COALESCE(s.n_live_tup, 0), 0) AS row_estimate
		   FROM pg_class c
		   JOIN pg_namespace n ON n.oid = c.relnamespace
		   LEFT JOIN pg_stat_user_tables s ON s.relid = c.oid
		  WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname = ANY($1)`,
		[declared]
	);

	const present = new Map(rows.map((row) => [row.name, Number(row.row_estimate)]));

	let appliedAt = null;
	try {
		const { rows: applied } = await query('SELECT value FROM settings WHERE key = $1', [
			APPLIED_KEY
		]);
		appliedAt = applied[0]?.value ?? null;
	} catch {
		// A database so far behind that `settings` is missing. The table list below
		// is what the operator needs in that case, and it does not depend on this.
	}

	const missing = declared.filter((name) => !present.has(name));

	return {
		appliedAt,
		upToDate: missing.length === 0,
		expected: declared.length,
		missing,
		tables: declared.map((name) => ({
			name,
			present: present.has(name),
			rowEstimate: present.get(name) ?? null
		}))
	};
}

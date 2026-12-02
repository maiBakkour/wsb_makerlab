import pg from 'pg';
import { env } from '../config/env.js';

// Return NUMERIC as a JS number instead of a string. Prices here are small
// fixed-point values, well inside the safe integer range once scaled.
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (value) => (value === null ? null : Number(value)));

export const pool = new pg.Pool(
	env.databaseUrl ? { connectionString: env.databaseUrl } : env.pg
);

pool.on('error', (err) => {
	console.error('[db] unexpected idle client error', err);
});

/** Run a single query. */
export function query(text, params) {
	return pool.query(text, params);
}

/**
 * Run `fn` inside a transaction, rolling back if it throws.
 *
 * Two details in the failure path matter more than they look:
 *
 * **The rollback cannot be allowed to replace the original error.** If the
 * connection died mid-transaction then ROLLBACK throws too, and an unguarded
 * `await client.query('ROLLBACK')` in a catch block propagates *that* error
 * instead, so the log reports "Connection terminated" and the actual cause,
 * the constraint violation or the bad input that got us here, is gone.
 *
 * **A client whose rollback failed must not go back in the pool.** Releasing it
 * normally returns a connection that may still be inside an open transaction to
 * be handed to the next request, which then runs its query in someone else's
 * aborted transaction. `release(err)` tells pg to destroy the connection
 * instead, and the pool opens a clean one.
 */
export async function withTransaction(fn) {
	const client = await pool.connect();
	let broken = false;

	try {
		await client.query('BEGIN');
		const result = await fn(client);
		await client.query('COMMIT');
		return result;
	} catch (err) {
		try {
			await client.query('ROLLBACK');
		} catch (rollbackError) {
			// The connection is not in a state we can reason about any more.
			broken = true;
			console.error('[db] rollback failed, discarding connection', rollbackError);
		}
		throw err;
	} finally {
		client.release(broken ? true : undefined);
	}
}

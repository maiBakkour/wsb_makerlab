/**
 * Apply the schema from the command line.
 *
 *   npm run migrate
 *
 * The API also does this on every boot (see db/schema.js), so this is no longer
 * a step anybody has to remember, it stays because run.sh calls it before
 * starting three services, where failing early with one clear message beats
 * three services starting and one of them dying.
 */
import { pool } from './pool.js';
import { applySchema } from './schema.js';

applySchema()
	.then(({ created, missing, expected }) => {
		if (missing.length) {
			// Applying the file cleanly and still not having the tables it declares
			// means the statements are not doing what the file says they do.
			console.error(`[migrate] applied, but ${missing.length} table(s) missing: ${missing.join(', ')}`);
			process.exitCode = 1;
			return;
		}
		console.log(
			created.length
				? `[migrate] schema applied, created ${created.join(', ')}`
				: `[migrate] schema up to date (${expected} tables)`
		);
	})
	.catch((err) => {
		console.error('[migrate] failed:', err.message);
		process.exitCode = 1;
	})
	.finally(() => pool.end());

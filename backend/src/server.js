import { app } from './app.js';
import { env } from './config/env.js';
import { pool } from './db/pool.js';
import { applySchema } from './db/schema.js';

/*
	Bring the database up to the schema this code expects before the first
	request, as the SWB AI backend does: every statement in schema.sql is
	idempotent, so on an up-to-date database this is a sub-second no-op, and a
	database that cannot be brought up to date stops the start in one line.
*/
try {
	const { created, missing, expected } = await applySchema();
	if (missing.length) {
		console.error(`[api] schema incomplete, missing ${missing.join(', ')}`);
		await pool.end();
		process.exit(1);
	}
	console.log(
		created.length
			? `[api] schema applied, created ${created.join(', ')}`
			: `[api] schema up to date (${expected} tables)`
	);
} catch (error) {
	console.error(`[api] could not apply the schema: ${error.message}`);
	await pool.end();
	process.exit(1);
}

const host = process.env.HOST || undefined;
const server = app.listen(env.port, host, () => {
	console.log(`[api] makerlab listening on http://${host ?? 'localhost'}:${env.port}`);
	console.log(`[api] cors origins: ${env.corsOrigins.join(', ')}`);
});

// Stop on a deadline: Docker sends SIGKILL ten seconds after SIGTERM.
function shutdown(signal) {
	console.log(`[api] ${signal}, shutting down`);
	server.close(() => pool.end().finally(() => process.exit(0)));
	setTimeout(() => process.exit(0), 8000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

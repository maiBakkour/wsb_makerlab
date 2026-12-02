import { pool, withTransaction } from './pool.js';
import { env, isProduction } from '../config/env.js';
import { hashPassword } from '../utils/passwords.js';
import { seedLab } from './seedLab.js';

/**
 * Seed the database: the first staff account, then (in development, or in
 * production with SEED_LAB_DEMO=yes) the demo projects. Both only add what is
 * missing; nothing existing is ever modified, so this is safe on every start.
 */
async function seedOwner(client) {
	const { rowCount } = await client.query(
		`INSERT INTO users (email, password_hash, full_name, role)
		 VALUES ($1, $2, 'Owner', 'super_admin')
		 ON CONFLICT (lower(email)) DO NOTHING`,
		[env.seed.ownerEmail, await hashPassword(env.seed.ownerPassword)]
	);
	if (rowCount) console.log(`[seed] owner account created: ${env.seed.ownerEmail}`);
}

withTransaction(async (client) => {
	await seedOwner(client);
	if (!isProduction || process.env.SEED_LAB_DEMO === 'yes') {
		const lab = await seedLab(client);
		if (lab.projects) console.log(`[seed] ${lab.projects} demo project(s) added`);
	}
})
	.then(() => console.log('[seed] done'))
	.catch((err) => {
		console.error('[seed] failed:', err.message);
		process.exitCode = 1;
	})
	.finally(() => pool.end());

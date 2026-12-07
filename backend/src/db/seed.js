import { pool, withTransaction } from './pool.js';
import { env, isProduction } from '../config/env.js';
import { hashPassword } from '../utils/passwords.js';
import { seedLab } from './seedLab.js';
import { applySchema } from './schema.js';

/**
 * Seed the database (creating the tables first if needed): the first staff account, then (in development, or in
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

/** A member account to try the community with (development only). */
async function seedMember(client) {
	const { rowCount } = await client.query(
		`INSERT INTO customers (email, password_hash, full_name, whatsapp, email_verified_at)
		 VALUES ('maker@example.com', $1, 'صانع تجريبي', '963900000000', now())
		 ON CONFLICT (lower(email)) DO NOTHING`,
		[await hashPassword('maker-pass-123')]
	);
	if (rowCount) console.log('[seed] member account created: maker@example.com / maker-pass-123');
}

// The tables first, so `npm run seed` works on an empty database by itself.
await applySchema();

withTransaction(async (client) => {
	await seedOwner(client);
	if (!isProduction || process.env.SEED_LAB_DEMO === 'yes') {
		const lab = await seedLab(client);
		if (lab.projects) console.log(`[seed] ${lab.projects} demo project(s) added`);
		if (!isProduction) await seedMember(client);
	}
})
	.then(() => console.log('[seed] done'))
	.catch((err) => {
		console.error('[seed] failed:', err.message);
		process.exitCode = 1;
	})
	.finally(() => pool.end());

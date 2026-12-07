import 'dotenv/config';

/**
 * Configuration, read once. Same shape and names as the SWB AI backend's
 * config/env.js, so this file merges into it without renaming anything.
 */
const nodeEnv = process.env.NODE_ENV ?? 'development';
const productionMode = nodeEnv === 'production';

/** A secret that may default in development and must be set in production. */
function credential(name, devFallback) {
	const value = process.env[name];
	if (value) return value;
	if (productionMode) {
		throw new Error(`${name} is not set. Refusing to start in production with the development default.`);
	}
	return devFallback;
}

export const env = {
	nodeEnv,
	port: Number(process.env.PORT ?? 4000),

	databaseUrl: process.env.DATABASE_URL || null,
	pg: {
		host: process.env.PGHOST ?? 'localhost',
		port: Number(process.env.PGPORT ?? 5432),
		database: process.env.PGDATABASE ?? 'makerlab',
		user: process.env.PGUSER ?? 'makerlab',
		password: process.env.PGPASSWORD || undefined
	},

	jwt: {
		secret: credential('JWT_SECRET', 'dev-only-insecure-secret-change-me'),
		accessTtl: process.env.JWT_ACCESS_TTL ?? '12h',
		// Site accounts stay signed in longer, as on the SWB AI site.
		customerTtl: process.env.JWT_CUSTOMER_TTL ?? '30d'
	},

	corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5175')
		.split(',')
		.map((origin) => origin.trim())
		.filter(Boolean),

	seed: {
		ownerEmail: process.env.SEED_OWNER_EMAIL ?? 'owner@example.com',
		ownerPassword: credential('SEED_OWNER_PASSWORD', 'admin')
	},

	uploadDir: process.env.UPLOAD_DIR ?? 'uploads'
};

export const isProduction = productionMode;

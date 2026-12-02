import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { mkdirSync } from 'node:fs';
import { env, isProduction } from './config/env.js';
import { apiRouter } from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';

mkdirSync(env.uploadDir, { recursive: true });

export const app = express();

// Behind one reverse proxy (Caddy / nginx), so req.ip is the visitor's address.
app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
	cors({
		origin(origin, cb) {
			if (!origin || env.corsOrigins.includes(origin)) return cb(null, true);
			cb(new Error(`Origin ${origin} is not allowed by CORS`));
		},
		credentials: true
	})
);
app.use(express.json({ limit: '2mb' }));
app.use(morgan(isProduction ? 'combined' : 'dev', { skip: () => env.nodeEnv === 'test' }));

// Project files are served by the API itself (GET /api/lab/projects/:slug/files/:key),
// under their real names; nothing under UPLOAD_DIR is exposed directly.
app.use('/api', apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

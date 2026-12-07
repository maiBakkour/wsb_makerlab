import { Router } from 'express';
import { query } from '../db/pool.js';
import { asyncHandler } from '../utils/ApiError.js';
import { authRouter } from './auth.routes.js';
import { labProjectsRouter } from './labProjects.routes.js';
import { customersRouter } from './customers.routes.js';
import { labCardsRouter } from './labCards.routes.js';

export const apiRouter = Router();

apiRouter.get(
	'/health',
	asyncHandler(async (_req, res) => {
		await query('SELECT 1');
		res.json({ ok: true, service: 'makerlab-api', time: new Date().toISOString() });
	})
);

apiRouter.use('/auth', authRouter);
// The same mount point as in the SWB AI backend.
apiRouter.use('/lab/projects', labProjectsRouter);
apiRouter.use('/lab/me', labCardsRouter);
// Site accounts. On the SWB AI server this mount is the site's own and this
// router is left out (see customers.routes.js).
apiRouter.use('/customers', customersRouter);

import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { isProduction } from '../config/env.js';

export function notFoundHandler(req, res) {
	res.status(404).json({ error: { message: `No route for ${req.method} ${req.originalUrl}` } });
}

// eslint-disable-next-line no-unused-vars -- express identifies error handlers by arity
export function errorHandler(err, req, res, next) {
	if (err instanceof ZodError) {
		// Lead with the first field's own message. Clients show `message` and
		// rarely dig into `details`, so a schema that says "The board width cannot
		// exceed 500 mm" should be what the customer reads, not a generic line
		// that leaves them guessing which field was wrong.
		const [first] = err.issues;
		return res.status(400).json({
			error: {
				message: first?.message ?? 'That request did not pass validation',
				details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))
			}
		});
	}

	if (err instanceof ApiError) {
		return res.status(err.status).json({
			error: { message: err.message, ...(err.details ? { details: err.details } : {}) }
		});
	}

	// Multer rejects oversized or unexpected uploads with its own error type.
	if (err?.name === 'MulterError') {
		const message =
			err.code === 'LIMIT_FILE_SIZE'
				? 'That file is larger than this upload allows'
				: err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE'
					? 'Too many files, or an unexpected form field'
					: 'That upload was rejected';
		return res.status(400).json({ error: { message } });
	}

	// Postgres errors worth translating into something a client can act on.
	if (err?.code === '23505') {
		return res.status(409).json({ error: { message: 'That record already exists' } });
	}
	if (err?.code === '23503') {
		return res.status(409).json({
			error: { message: 'That record is still referenced by other records' }
		});
	}
	if (err?.code === '22P02') {
		return res.status(400).json({ error: { message: 'Malformed id or value' } });
	}
	// A table that does not exist is always the same story, the code was deployed
	// and the migration was not, and it is worth saying so rather than making
	// someone read a stack trace to find out.
	if (err?.code === '42P01') {
		return res.status(500).json({
			error: {
				message: 'A database table is missing, run `npm run migrate` in backend/',
				...detailFor(req, err)
			}
		});
	}

	console.error('[api] unhandled error', err);
	return res.status(500).json({
		error: {
			message: 'Something went wrong on our side',
			...detailFor(req, err)
		}
	});
}

/**
 * The real cause, for the people entitled to see it.
 *
 * Two audiences reach this handler and they need opposite things. A shopper is
 * told "something went wrong on our side" and nothing else: the text of a
 * Postgres error names tables and columns, and a stack trace names paths on the
 * server, none of which helps them and all of which helps somebody else.
 *
 * Staff are the ones who have to fix it, and sending them the same sentence just
 * means the answer lives in a log file they may not be able to reach, which is
 * exactly how a missing migration turns into an afternoon. So they get the
 * error's own words, its Postgres code, and the stack.
 *
 * `req.user` is the discriminator because it is set only by `requireAuth`, which
 * verifies the token against the *staff* audience. A customer's token carries
 * `aud: customer` and fails that check, so no shopper can reach this branch by
 * holding a valid session of their own.
 */
function detailFor(req, err) {
	const staff = Boolean(req.user?.role);
	if (!staff && isProduction) return {};

	return {
		detail: err?.message ?? String(err),
		...(err?.code ? { code: err.code } : {}),
		// Only for staff: outside production the detail alone is enough, and a
		// stack in every dev-mode storefront error is noise.
		...(staff && err?.stack ? { stack: err.stack } : {})
	};
}

import { ApiError } from '../utils/ApiError.js';

/**
 * A fixed-window rate limit per client address, in memory.
 *
 * Same call signature as the SWB AI backend's limiter, so routes using it move
 * across unchanged; that one also counts per account and survives restarts.
 * In memory is enough for one process: a restart simply forgives everyone.
 */
const buckets = new Map();

export function rateLimit({ name, windowMs, perClient, message }) {
	if (!buckets.has(name)) buckets.set(name, new Map());
	const hits = buckets.get(name);

	return (req, _res, next) => {
		const key = req.ip ?? 'unknown';
		const now = Date.now();
		const entry = hits.get(key);
		if (!entry || now - entry.start > windowMs) {
			hits.set(key, { start: now, count: 1 });
			return next();
		}
		entry.count += 1;
		if (entry.count > perClient) return next(new ApiError(429, message ?? 'Too many requests'));
		next();
	};
}

/** Forget every hit for one limiter (tests). */
export function clearRateLimit(name) {
	buckets.get(name)?.clear();
}

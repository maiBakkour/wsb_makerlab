import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../db/pool.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Staff authentication.
 *
 * The same role ladder and the same middleware names as the SWB AI backend
 * (requireAuth, requireRole, requireRoleOrService), so the routes here move
 * into that backend unchanged. Simpler underneath: a signed JWT with the
 * user's id and role, checked against `users` on every request so a
 * deactivated or demoted account loses access at once.
 */
export const ROLES = ['viewer', 'editor', 'admin', 'super_admin'];
const rank = (role) => ROLES.indexOf(role);

const AUDIENCE = 'staff';

export function signAccessToken(user) {
	return jwt.sign({ sub: user.id, role: user.role }, env.jwt.secret, {
		expiresIn: env.jwt.accessTtl,
		audience: AUDIENCE
	});
}

export async function requireAuth(req, _res, next) {
	try {
		const header = req.headers.authorization ?? '';
		const token = header.startsWith('Bearer ') ? header.slice(7) : null;
		if (!token) throw ApiError.unauthorized();

		let payload;
		try {
			payload = jwt.verify(token, env.jwt.secret, { audience: AUDIENCE });
		} catch {
			throw ApiError.unauthorized('Your session expired. Please sign in again.');
		}

		const { rows } = await query(
			'SELECT id, email, full_name, role, is_active FROM users WHERE id = $1',
			[payload.sub]
		);
		const user = rows[0];
		if (!user || !user.is_active) throw ApiError.unauthorized();

		req.user = { id: user.id, email: user.email, fullName: user.full_name, role: user.role };
		next();
	} catch (err) {
		next(err);
	}
}

/** Require `minRole` or higher. Use after `requireAuth`. */
export function requireRole(minRole) {
	return (req, _res, next) => {
		if (!req.user) return next(ApiError.unauthorized());
		if (rank(req.user.role) < rank(minRole)) {
			return next(ApiError.forbidden(`This action requires the ${minRole} role`));
		}
		return next();
	};
}

/**
 * Kept for parity with the SWB AI backend, where service accounts (such as the
 * Maker Lab's own `lab` account) can open a door too. There are no service
 * accounts here, so this is the role ladder alone.
 */
export function requireRoleOrService(minRole, ..._services) {
	return requireRole(minRole);
}

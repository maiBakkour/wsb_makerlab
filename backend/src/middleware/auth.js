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

/** Two kinds of token, as in the SWB AI backend: staff and site accounts. */
export const AUDIENCE = { staff: 'staff', customer: 'customer' };

export function signAccessToken(user) {
	return jwt.sign({ sub: user.id, role: user.role }, env.jwt.secret, {
		expiresIn: env.jwt.accessTtl,
		audience: AUDIENCE.staff
	});
}

/** A site account's token: the same claims and audience as SWB AI's. */
export function signCustomerToken(customer) {
	return jwt.sign({ sub: customer.id, email: customer.email, aud: AUDIENCE.customer }, env.jwt.secret, {
		expiresIn: env.jwt.customerTtl
	});
}

const bearer = (req) => {
	const header = req.headers.authorization ?? '';
	return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
};

/**
 * Reject the request unless it carries a valid site-account token. Same name
 * and same behaviour as the SWB AI backend's `requireCustomer`: the account is
 * read on every request, so a blocked or deleted account is shut out at once.
 */
export async function requireCustomer(req, _res, next) {
	try {
		const token = bearer(req);
		if (!token) throw ApiError.unauthorized('Sign in to continue');
		let payload;
		try {
			payload = jwt.verify(token, env.jwt.secret, { audience: AUDIENCE.customer });
		} catch {
			throw ApiError.unauthorized('Session expired or token invalid');
		}
		if (payload.type === 'refresh') throw ApiError.unauthorized('Refresh tokens cannot be used to call the API');
		const { rows } = await query(
			'SELECT id, email, full_name, is_active, blocked_reason FROM customers WHERE id = $1',
			[payload.sub]
		);
		const row = rows[0];
		if (!row) throw ApiError.unauthorized('This account no longer exists');
		if (!row.is_active) throw ApiError.forbidden(row.blocked_reason || 'This account is blocked');
		query(
			`UPDATE customers SET last_seen_at = now()
			  WHERE id = $1 AND (last_seen_at IS NULL OR last_seen_at < now() - interval '5 minutes')`,
			[row.id]
		).catch(() => {});
		req.customer = { id: row.id, email: row.email, fullName: row.full_name };
		next();
	} catch (err) {
		next(err);
	}
}

export async function requireAuth(req, _res, next) {
	try {
		const token = bearer(req);
		if (!token) throw ApiError.unauthorized();

		let payload;
		try {
			payload = jwt.verify(token, env.jwt.secret, { audience: AUDIENCE.staff });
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

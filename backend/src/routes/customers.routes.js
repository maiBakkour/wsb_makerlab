import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { validate } from '../middleware/validate.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { requireCustomer, signCustomerToken } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { hashPassword, verify } from '../utils/passwords.js';

/**
 * Site accounts: the community's sign-in.
 *
 * The SAME endpoints, request bodies and answers as the SWB AI backend's
 * /api/customers (register, login, me), so the community's pages talk to the
 * real site accounts unchanged once this app runs beside that backend, and
 * this file is simply not mounted there.
 *
 * Standing alone it is the useful subset: no e-mail verification step (there
 * is no mail server here), so a new account is signed in at once.
 */
export const customersRouter = Router();

const shape = (c) => ({
	id: c.id,
	email: c.email,
	fullName: c.full_name,
	whatsapp: c.whatsapp,
	createdAt: c.created_at
});
const session = (c) => ({ accessToken: signCustomerToken(c), customer: shape(c) });

const limiter = (name) =>
	rateLimit({
		name,
		windowMs: 10 * 60 * 1000,
		perClient: 20,
		message: 'Too many attempts. Please wait a few minutes.'
	});

const registrationSchema = z.object({
	fullName: z.string().trim().min(2, 'Enter your full name').max(120),
	email: z.string().trim().email('Enter a valid email address').max(200),
	whatsapp: z
		.string()
		.trim()
		.transform((v) => v.replace(/[^\d]/g, ''))
		.pipe(z.string().min(7, 'Enter a valid WhatsApp number').max(18)),
	password: z.string().min(8, 'Use at least 8 characters').max(200)
});

/** POST /api/customers/register */
customersRouter.post(
	'/register',
	limiter('customer-register'),
	validate(registrationSchema),
	asyncHandler(async (req, res) => {
		const { fullName, email, whatsapp, password } = req.body;
		const { rowCount } = await query('SELECT 1 FROM customers WHERE lower(email) = lower($1)', [email]);
		if (rowCount) throw ApiError.conflict('An account with that email already exists');
		const { rows } = await query(
			`INSERT INTO customers (email, password_hash, full_name, whatsapp, email_verified_at, last_login_at, last_seen_at)
			 VALUES ($1, $2, $3, $4, now(), now(), now()) RETURNING *`,
			[email, await hashPassword(password), fullName, whatsapp]
		);
		res.status(201).json(session(rows[0]));
	})
);

/** POST /api/customers/login */
customersRouter.post(
	'/login',
	limiter('customer-login'),
	validate(
		z.object({
			email: z.string().trim().email('Enter a valid email address'),
			password: z.string().min(1, 'Enter your password')
		})
	),
	asyncHandler(async (req, res) => {
		const { rows } = await query('SELECT * FROM customers WHERE lower(email) = lower($1)', [req.body.email]);
		const c = rows[0];
		const hash = c?.password_hash ?? '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidi';
		const ok = await verify(req.body.password, hash);
		if (!c || !ok) throw ApiError.unauthorized('Those credentials do not match an account');
		if (!c.is_active) throw ApiError.forbidden(c.blocked_reason || 'This account is blocked');
		await query('UPDATE customers SET last_login_at = now(), last_seen_at = now() WHERE id = $1', [c.id]);
		res.json(session(c));
	})
);

/** GET /api/customers/me */
customersRouter.get(
	'/me',
	requireCustomer,
	asyncHandler(async (req, res) => {
		const { rows } = await query('SELECT * FROM customers WHERE id = $1', [req.customer.id]);
		res.json({ customer: shape(rows[0]) });
	})
);

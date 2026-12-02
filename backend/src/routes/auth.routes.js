import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { validate } from '../middleware/validate.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { requireAuth, signAccessToken } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { verify } from '../utils/passwords.js';

/** Staff sign-in for the review page (/admin on the site). */
export const authRouter = Router();

const loginSchema = z.object({
	email: z.string().trim().email('Enter a valid e-mail address').max(200),
	password: z.string().min(1, 'Enter your password').max(200)
});

const loginLimiter = rateLimit({
	name: 'staff-login',
	windowMs: 10 * 60 * 1000,
	perClient: 10,
	message: 'Too many sign-in attempts. Please wait a few minutes.'
});

const shape = (u) => ({ id: u.id, email: u.email, fullName: u.full_name, role: u.role });

/** POST /api/auth/login */
authRouter.post(
	'/login',
	loginLimiter,
	validate(loginSchema),
	asyncHandler(async (req, res) => {
		const { rows } = await query(
			'SELECT * FROM users WHERE lower(email) = lower($1) AND is_active',
			[req.body.email]
		);
		const user = rows[0];
		if (!user || !(await verify(req.body.password, user.password_hash))) {
			throw ApiError.unauthorized('The e-mail or password is not right');
		}
		await query('UPDATE users SET last_login_at = now() WHERE id = $1', [user.id]);
		res.json({ accessToken: signAccessToken(user), user: shape(user) });
	})
);

/** GET /api/auth/me */
authRouter.get(
	'/me',
	requireAuth,
	asyncHandler(async (req, res) => {
		res.json({ user: req.user });
	})
);

import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { validate } from '../middleware/validate.js';
import { requireCustomer } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

/**
 * The member's own Bassma card, under /api/lab/me.
 *
 *   GET    /card   the signed-in member's card, or 404 when they have none yet
 *   PUT    /card   save the card the survey just drew (replaces the old one)
 *   DELETE /card   remove it
 *
 * The survey draws the card itself; this stores the answers it was drawn from
 * plus the finished card, so the profile shows exactly what the member saw.
 */
export const labCardsRouter = Router();
labCardsRouter.use(requireCustomer);

const shape = (r) => ({
	arch: r.arch,
	answers: r.answers,
	html: r.card_html,
	css: r.card_css,
	createdAt: r.created_at,
	updatedAt: r.updated_at
});

const cardSchema = z.object({
	arch: z.string().trim().min(1).max(60),
	answers: z.record(z.string(), z.unknown()).default({}),
	html: z.string().min(20).max(400_000),
	css: z.string().max(200_000)
});

labCardsRouter.get(
	'/card',
	asyncHandler(async (req, res) => {
		const { rows } = await query('SELECT * FROM lab_cards WHERE customer_id = $1', [req.customer.id]);
		if (!rows[0]) throw ApiError.notFound('No card yet');
		res.json({ card: shape(rows[0]) });
	})
);

labCardsRouter.put(
	'/card',
	validate(cardSchema),
	asyncHandler(async (req, res) => {
		const b = req.body;
		// The card is markup we show back on a page: refuse anything active in it.
		if (/<script|\son\w+\s*=|javascript:/i.test(b.html) || /<\/style|@import|expression\(/i.test(b.css)) {
			throw ApiError.badRequest('The card contains content that is not allowed');
		}
		const { rows } = await query(
			`INSERT INTO lab_cards (customer_id, arch, answers, card_html, card_css)
			 VALUES ($1, $2, $3, $4, $5)
			 ON CONFLICT (customer_id) DO UPDATE
			   SET arch = EXCLUDED.arch, answers = EXCLUDED.answers,
			       card_html = EXCLUDED.card_html, card_css = EXCLUDED.card_css
			 RETURNING *`,
			[req.customer.id, b.arch, JSON.stringify(b.answers), b.html, b.css]
		);
		res.json({ card: shape(rows[0]) });
	})
);

labCardsRouter.delete(
	'/card',
	asyncHandler(async (req, res) => {
		await query('DELETE FROM lab_cards WHERE customer_id = $1', [req.customer.id]);
		res.status(204).end();
	})
);

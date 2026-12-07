import { Router } from 'express';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { rm, unlink } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../config/env.js';
import { query, withTransaction } from '../db/pool.js';
import { validate } from '../middleware/validate.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { requireAuth, requireRole, requireRoleOrService, requireCustomer } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { zipFiles } from '../services/zipArchive.js';

/**
 * Maker Lab projects: the open project platform, mounted at /api/lab/projects.
 *
 *   public   GET  /                         published projects, for the grid
 *            GET  /:slug                    one project, every tab's content
 *            GET  /:slug/files/:key         one uploaded file, as an attachment
 *            GET  /:slug/bundle.zip         every uploaded file, as one archive
 *            POST /:slug/contributions      a member's contribution (site account, rate limited)
 *
 *   staff    /admin/…                       editor (or the `lab` service role);
 *                                           deleting a project needs admin
 *
 * The response of GET /:slug is shaped exactly like the site's own types
 * (frontend `Details`), so the pages render it without a translation layer.
 * Item `key`s (stage-1, file-2, skill-4…) are the ids the site links by.
 */
export const labProjectsRouter = Router();

const STAFF = [requireAuth, requireRoleOrService('editor', 'lab')];

const PROJECT_STATUSES = ['idea', 'researching', 'prototype', 'in-progress', 'completed', 'paused'];
const ITEM_KINDS = ['stage', 'part', 'file', 'ref', 'skill', 'issue'];
const CONTRIB_KINDS = ['question', 'issue', 'solution', 'edit', 'file'];
const CONTRIB_STATUSES = ['new', 'accepted', 'declined'];

/** Contributions that become a community thread when accepted, and as what. */
const THREAD_FROM_CONTRIB = { question: 'question', issue: 'issue', solution: 'solution' };

const UPLOAD_ROOT = join(env.uploadDir, 'lab');
mkdirSync(UPLOAD_ROOT, { recursive: true });

/*
	What a project file may be. By extension rather than MIME type: browsers
	report `application/octet-stream` for most of these (.ino, .stl, .f3d,
	.kicad_pcb), so a MIME allow-list would refuse exactly the files this
	exists for. Nothing here is executable by a browser from /uploads, and the
	uploads mount is already served inert (see app.js).
*/
const FILE_EXTENSIONS = new Set([
	'.pdf', '.docx', '.xlsx', '.pptx', '.md', '.txt', '.csv',
	'.ino', '.c', '.h', '.cpp', '.hpp', '.py', '.js', '.json',
	'.stl', '.step', '.stp', '.f3d', '.obj', '.3mf', '.dxf',
	'.zip', '.gbr', '.drl', '.kicad_pcb', '.kicad_sch', '.kicad_pro',
	'.png', '.jpg', '.jpeg', '.webp'
]);
const MAX_FILE_BYTES = 64 * 1024 * 1024;

// ---------------------------------------------------------------------------
// validation
// ---------------------------------------------------------------------------

const key = z.string().regex(/^[a-z0-9][a-z0-9-]{0,60}$/, 'Keys are lowercase letters, digits and dashes');
const handle = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,40}$/, 'Handles are lowercase letters, digits, _ and -');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Dates are YYYY-MM-DD');
const text = (max = 2000) => z.string().trim().max(max);
const list = (max = 40, len = 300) => z.array(text(len)).max(max);
const link = z.union([z.literal(''), z.string().url().max(1000), z.string().regex(/^\/[^\s]*$/).max(1000)]);

const ITEM_SCHEMAS = {
	stage: z.object({
		title: text(200).min(1),
		date: isoDate,
		status: z.enum(['done', 'in-progress', 'not-started', 'needs-review', 'failed-retry']),
		did: text().optional(),
		why: text().optional(),
		tools: list(20, 120).optional(),
		result: text().optional(),
		problem: text().optional(),
		next: text().optional(),
		learned: text().optional()
	}),
	part: z.object({
		name: text(200).min(1),
		fn: text(300),
		qty: z.number().int().min(1).max(10000),
		alt: text(300).optional(),
		price: z.number().min(0).max(1_000_000),
		url: link.optional(),
		required: z.boolean(),
		stage: key.optional()
	}),
	file: z.object({
		title: text(200).min(1),
		kind: z.enum(['code', 'cad', 'pcb', 'doc']),
		format: text(12).min(1),
		size: text(20).optional(),
		version: text(20),
		updated: isoDate.optional(),
		by: handle.optional(),
		desc: text(),
		contents: list(30, 300).optional(),
		stage: key.optional(),
		/** an external link, when the file lives elsewhere (GitHub, Drive) */
		url: link.optional()
	}),
	ref: z.object({
		title: text(200).min(1),
		desc: text(),
		url: link.optional(),
		skill: key.optional(),
		level: text(40).optional(),
		time: text(40).optional(),
		updated: isoDate.optional(),
		by: handle.optional()
	}),
	skill: z.object({
		name: text(200).min(1),
		cat: z.enum(['tech', 'design', 'practical', 'method']),
		level: z.enum(['beginner', 'mid', 'advanced']),
		learn: text(),
		lesson: z
			.object({ title: text(200).min(1), url: link.optional(), min: z.number().int().min(1).max(600) })
			.optional(),
		pre: list(20, 200).optional(),
		uses: z.array(key).max(40).default([]),
		updated: isoDate.optional(),
		by: handle.optional()
	}),
	issue: z.object({
		title: text(200).min(1),
		stage: key,
		status: z.enum(['open', 'solved']),
		cause: text(),
		fix: text()
	})
};

const infoSchema = z.object({
	duration: text(80).optional(),
	tools: list(30, 120).optional(),
	open: z.boolean().optional(),
	license: text(200).optional(),
	audience: text(300).optional(),
	langs: text(120).optional()
});

const specSchema = z.object({
	summary: text(4000).optional(),
	arch: z.array(z.object({ t: text(120), s: text(120) })).max(20).optional(),
	steps: z.array(z.object({ t: text(120), d: text(1000) })).max(20).optional(),
	table: z.array(z.tuple([text(120), text(200)])).max(40).optional(),
	tech: text(6000).optional(),
	similar: z
		.array(z.object({ name: text(200), field: text(120), why: text(1000), skill: text(200), url: link }))
		.max(20)
		.optional()
});

const projectSchema = z.object({
	slug: z.string().regex(/^[a-z0-9][a-z0-9-]{1,60}$/, 'The slug is lowercase letters, digits and dashes'),
	name: text(200).min(2, 'Give the project a name'),
	summary: text(600).default(''),
	status: z.enum(PROJECT_STATUSES).default('idea'),
	field: text(80).default(''),
	lab: z.boolean().default(true),
	owner: text(120).nullish(),
	art: z.string().max(40_000).nullish(),
	info: infoSchema.default({}),
	spec: specSchema.default({}),
	published: z.boolean().default(false),
	position: z.number().int().default(0)
});

const projectPatchSchema = projectSchema.partial().omit({ slug: true });

const itemPutSchema = z.object({
	kind: z.enum(ITEM_KINDS),
	position: z.number().int().optional(),
	data: z.record(z.string(), z.unknown())
});

const memberSchema = z.object({
	name: text(120).min(2),
	bio: text(1000).default(''),
	skills: list(30, 80).default([]),
	links: z.array(z.object({ name: text(40), url: link })).max(10).default([])
});

const teamSchema = z.object({
	role: text(200).default(''),
	gained: z.array(z.object({ name: text(120), skill: key.optional() })).max(30).default([]),
	contrib: z
		.array(z.object({ title: text(200), type: text(40), item: key.optional() }))
		.max(50)
		.default([]),
	position: z.number().int().default(0)
});

const contributionSchema = z.object({
	kind: z.enum(CONTRIB_KINDS, { message: 'Unknown contribution type' }),
	item: z.union([z.literal(''), key]).nullish(),
	title: text(160).min(3, 'Write a short title'),
	body: text(5000).min(5, 'Write a few words about it'),
	name: text(80).nullish(),
	// Honeypot: a person never fills this in.
	website: z.string().max(1000).nullish()
});

const reviewSchema = z.object({
	status: z.enum(CONTRIB_STATUSES).optional(),
	adminNote: z.string().max(5000).nullable().optional(),
	/** On accept: publish a question / error / fix to the community (default yes). */
	publish: z.boolean().default(true)
});

const replySchema = z.object({
	author: text(80).min(1),
	role: text(80).optional(),
	body: text(5000).min(1),
	tags: list(5, 60).default([]),
	/** mark the thread solved with this reply */
	solves: z.boolean().default(false)
});

// ---------------------------------------------------------------------------
// shape helpers
// ---------------------------------------------------------------------------

const day = (ts) => (ts instanceof Date ? ts.toISOString().slice(0, 10) : String(ts ?? '').slice(0, 10));

export function humanBytes(n) {
	if (!n && n !== 0) return '';
	if (n < 1024) return `${n} B`;
	if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
	return `${(n / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`;
}

const filePath = (slug, k) => `/api/lab/projects/${slug}/files/${k}`;

const listShape = (row) => ({
	id: row.slug,
	name: row.name,
	summary: row.summary,
	status: row.status,
	field: row.field,
	updated: day(row.updated_at),
	lab: row.is_lab,
	...(row.owner_name ? { owner: row.owner_name } : {}),
	...(row.art ? { art: row.art } : {}),
	skillCount: row.skill_count ?? 0
});

function itemShape(slug, row) {
	const base = { id: row.key, ...row.data };
	if (row.kind === 'file') {
		base.url = row.file_path ? filePath(slug, row.key) : (row.data.url ?? '');
		base.size = row.file_bytes ? humanBytes(Number(row.file_bytes)) : (row.data.size ?? '');
		base.updated = row.data.updated ?? day(row.updated_at);
	}
	if (row.kind === 'ref' || row.kind === 'skill') base.updated = row.data.updated ?? day(row.updated_at);
	return base;
}

const threadShape = (row) => ({
	id: row.key,
	type: row.type,
	title: row.title,
	author: row.author,
	date: day(row.created_at),
	...(row.status ? { status: row.status } : {}),
	...(row.issue_key ? { issue: row.issue_key } : {}),
	body: row.body,
	replies: row.replies ?? []
});

const contributionShape = (row) => ({
	id: row.id,
	project: row.slug ? { slug: row.slug, name: row.project_name } : undefined,
	kind: row.kind,
	item: row.item_key,
	title: row.title,
	body: row.body,
	name: row.contact_name,
	status: row.status,
	adminNote: row.admin_note,
	threadId: row.thread_id,
	reviewedAt: row.reviewed_at,
	viewedAt: row.viewed_at,
	createdAt: row.created_at
});

async function projectBySlug(slug, { publishedOnly = true } = {}) {
	const { rows } = await query(
		`SELECT * FROM lab_projects WHERE slug = $1 ${publishedOnly ? 'AND is_published' : ''}`,
		[slug]
	);
	if (!rows[0]) throw ApiError.notFound('Project not found');
	return rows[0];
}

/** "Last updated" on the site moves when content does. */
const touch = (projectId, db = { query }) =>
	db.query('UPDATE lab_projects SET updated_at = now() WHERE id = $1', [projectId]);

/** A file path we wrote ourselves, and only inside the lab folder. */
function safeUploadPath(stored) {
	const full = resolve(env.uploadDir, stored);
	if (!full.startsWith(resolve(UPLOAD_ROOT) + sep)) throw ApiError.notFound('File not found');
	return full;
}

/** Everything GET /:slug returns: the project, its tabs, and the people it names. */
export async function loadProject(project) {
	const slug = project.slug;
	const [{ rows: items }, { rows: team }, { rows: threads }] = await Promise.all([
		query(`SELECT * FROM lab_project_items WHERE project_id = $1 ORDER BY kind, position, created_at`, [project.id]),
		query(
			`SELECT t.*, m.handle FROM lab_project_team t JOIN lab_members m ON m.id = t.member_id
			  WHERE t.project_id = $1 ORDER BY t.position, m.name`,
			[project.id]
		),
		query(
			`SELECT * FROM lab_threads WHERE project_id = $1 AND is_published ORDER BY created_at`,
			[project.id]
		)
	]);

	const of = (kind) => items.filter((i) => i.kind === kind).map((i) => itemShape(slug, i));
	const hasContent = items.length > 0 || Object.keys(project.spec ?? {}).length > 0;
	const uploaded = items.filter((i) => i.kind === 'file' && i.file_path);
	const bytes = uploaded.reduce((n, i) => n + Number(i.file_bytes ?? 0), 0);

	const details = hasContent
		? {
				info: {
					duration: '',
					tools: [],
					open: true,
					license: '',
					audience: '',
					langs: '',
					...project.info
				},
				bundle: {
					url: uploaded.length ? `/api/lab/projects/${slug}/bundle.zip` : '',
					size: uploaded.length ? humanBytes(bytes) : ''
				},
				spec: { summary: '', arch: [], steps: [], table: [], tech: '', similar: [], ...project.spec },
				stages: of('stage'),
				parts: of('part'),
				files: of('file'),
				refs: of('ref'),
				issues: of('issue'),
				skills: of('skill'),
				threads: threads.map(threadShape),
				team: team.map((t) => ({ member: t.handle, role: t.role, gained: t.gained, contrib: t.contrib }))
			}
		: null;

	// Only the people this page names.
	const handles = new Set(team.map((t) => t.handle));
	for (const t of threads) {
		handles.add(t.author);
		for (const r of t.replies ?? []) handles.add(r.author);
	}
	for (const i of items) if (i.data?.by) handles.add(i.data.by);
	const { rows: members } = await query(
		`SELECT handle, name, bio, skills, links FROM lab_members WHERE handle = ANY($1)`,
		[[...handles]]
	);

	return {
		project: listShape({ ...project, skill_count: items.filter((i) => i.kind === 'skill').length }),
		details,
		members: Object.fromEntries(
			members.map((m) => [m.handle, { name: m.name, bio: m.bio, skills: m.skills, links: m.links }])
		)
	};
}

// ---------------------------------------------------------------------------
// staff: contributions inbox (declared before /:slug so "admin" is not a slug)
// ---------------------------------------------------------------------------

/** GET /api/lab/projects/admin/contributions?status=&project= */
labProjectsRouter.get(
	'/admin/contributions',
	...STAFF,
	asyncHandler(async (req, res) => {
		const params = [];
		const where = [];
		if (CONTRIB_STATUSES.includes(req.query.status)) {
			params.push(req.query.status);
			where.push(`c.status = $${params.length}`);
		}
		if (typeof req.query.project === 'string' && req.query.project) {
			params.push(req.query.project);
			where.push(`p.slug = $${params.length}`);
		}
		const { rows } = await query(
			`SELECT c.*, p.slug, p.name AS project_name
			   FROM lab_contributions c JOIN lab_projects p ON p.id = c.project_id
			  ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
			  ORDER BY c.created_at DESC LIMIT 200`,
			params
		);
		const { rows: counts } = await query(
			`SELECT count(*)::int AS n FROM lab_contributions WHERE status = 'new'`
		);
		res.json({ contributions: rows.map(contributionShape), newCount: counts[0].n });
	})
);

/**
 * PATCH /api/lab/projects/admin/contributions/:id
 *
 * The review step of the chain. Accepting a question, an error or a fix
 * publishes it as a community thread on the project (unless `publish: false`),
 * linked to the item it was about; accepting an edit or a file records the
 * decision, and the editor applies the change through the item endpoints.
 */
labProjectsRouter.patch(
	'/admin/contributions/:id',
	...STAFF,
	validate(z.object({ id: z.string().uuid() }), 'params'),
	validate(reviewSchema),
	asyncHandler(async (req, res) => {
		const result = await withTransaction(async (db) => {
			const { rows } = await db.query(
				`SELECT c.*, p.slug, p.name AS project_name
				   FROM lab_contributions c JOIN lab_projects p ON p.id = c.project_id
				  WHERE c.id = $1 FOR UPDATE OF c`,
				[req.params.id]
			);
			const c = rows[0];
			if (!c) throw ApiError.notFound('Contribution not found');

			let threadId = c.thread_id;
			const accepting = req.body.status === 'accepted' && c.status !== 'accepted';
			const type = THREAD_FROM_CONTRIB[c.kind];

			if (accepting && type && req.body.publish && !threadId) {
				let issueKey = null;
				if (c.item_key) {
					const { rows: it } = await db.query(
						`SELECT kind FROM lab_project_items WHERE project_id = $1 AND key = $2`,
						[c.project_id, c.item_key]
					);
					if (it[0]?.kind === 'issue') issueKey = c.item_key;
				}
				const { rows: t } = await db.query(
					`INSERT INTO lab_threads (project_id, key, type, title, body, author, status, issue_key)
					 VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
					[
						c.project_id,
						`thread-${randomBytes(4).toString('hex')}`,
						type,
						c.title,
						c.body,
						c.contact_name || 'زائر',
						'open',
						issueKey
					]
				);
				threadId = t[0].id;
			}

			const reviewing = req.body.status && req.body.status !== c.status;
			const { rows: updated } = await db.query(
				`UPDATE lab_contributions SET
				   status = COALESCE($2, status),
				   admin_note = CASE WHEN $3::boolean THEN $4 ELSE admin_note END,
				   thread_id = $5,
				   reviewed_by = CASE WHEN $6::boolean THEN $7::uuid ELSE reviewed_by END,
				   reviewed_at = CASE WHEN $6::boolean THEN now() ELSE reviewed_at END,
				   viewed_at = COALESCE(viewed_at, now())
				 WHERE id = $1 RETURNING *`,
				[
					c.id,
					req.body.status ?? null,
					req.body.adminNote !== undefined,
					req.body.adminNote ?? null,
					threadId,
					Boolean(reviewing),
					req.user?.id && req.user.id !== 'service' ? req.user.id : null
				]
			);
			if (accepting) await touch(c.project_id, db);
			return { ...updated[0], slug: c.slug, project_name: c.project_name };
		});
		res.json({ contribution: contributionShape(result) });
	})
);

/** DELETE /api/lab/projects/admin/contributions/:id */
labProjectsRouter.delete(
	'/admin/contributions/:id',
	requireAuth,
	requireRole('admin'),
	validate(z.object({ id: z.string().uuid() }), 'params'),
	asyncHandler(async (req, res) => {
		const { rowCount } = await query('DELETE FROM lab_contributions WHERE id = $1', [req.params.id]);
		if (!rowCount) throw ApiError.notFound('Contribution not found');
		res.status(204).end();
	})
);

// ---------------------------------------------------------------------------
// staff: projects, items, files, team, members, replies
// ---------------------------------------------------------------------------

/** GET /api/lab/projects/admin/projects, every project, drafts included. */
labProjectsRouter.get(
	'/admin/projects',
	...STAFF,
	asyncHandler(async (_req, res) => {
		const { rows } = await query(
			`SELECT p.*,
			        (SELECT count(*)::int FROM lab_project_items i WHERE i.project_id = p.id AND i.kind = 'skill') AS skill_count,
			        (SELECT count(*)::int FROM lab_contributions c WHERE c.project_id = p.id AND c.status = 'new') AS new_contributions
			   FROM lab_projects p ORDER BY p.position, p.name`
		);
		res.json({
			projects: rows.map((r) => ({
				...listShape(r),
				published: r.is_published,
				newContributions: r.new_contributions
			}))
		});
	})
);

/** POST /api/lab/projects/admin/projects */
labProjectsRouter.post(
	'/admin/projects',
	...STAFF,
	validate(projectSchema),
	asyncHandler(async (req, res) => {
		const b = req.body;
		const { rows } = await query(
			`INSERT INTO lab_projects (slug, name, summary, status, field, is_lab, owner_name, art, info, spec, is_published, position)
			 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb, $11, $12) RETURNING *`,
			[b.slug, b.name, b.summary, b.status, b.field, b.lab, b.owner ?? null, b.art ?? null,
			 JSON.stringify(b.info), JSON.stringify(b.spec), b.published, b.position]
		);
		res.status(201).json(await loadProject(rows[0]));
	})
);

/** PATCH /api/lab/projects/admin/projects/:slug */
labProjectsRouter.patch(
	'/admin/projects/:slug',
	...STAFF,
	validate(projectPatchSchema),
	asyncHandler(async (req, res) => {
		const p = await projectBySlug(req.params.slug, { publishedOnly: false });
		const b = req.body;
		const cols = {
			name: b.name, summary: b.summary, status: b.status, field: b.field, is_lab: b.lab,
			owner_name: b.owner, art: b.art, is_published: b.published, position: b.position,
			info: b.info && JSON.stringify(b.info), spec: b.spec && JSON.stringify(b.spec)
		};
		const sets = [];
		const params = [p.id];
		for (const [col, value] of Object.entries(cols)) {
			if (value === undefined) continue;
			params.push(value);
			sets.push(`${col} = $${params.length}${col === 'info' || col === 'spec' ? '::jsonb' : ''}`);
		}
		// Content changed (not just a flag): move "last updated".
		if (['name', 'summary', 'status', 'info', 'spec'].some((k) => b[k] !== undefined)) sets.push('updated_at = now()');
		if (sets.length) {
			await query(`UPDATE lab_projects SET ${sets.join(', ')} WHERE id = $1`, params);
		}
		res.json(await loadProject(await projectBySlug(p.slug, { publishedOnly: false })));
	})
);

/** DELETE /api/lab/projects/admin/projects/:slug (admin), with its files. */
labProjectsRouter.delete(
	'/admin/projects/:slug',
	requireAuth,
	requireRole('admin'),
	asyncHandler(async (req, res) => {
		const p = await projectBySlug(req.params.slug, { publishedOnly: false });
		await query('DELETE FROM lab_projects WHERE id = $1', [p.id]);
		await rm(join(UPLOAD_ROOT, p.slug), { recursive: true, force: true });
		res.status(204).end();
	})
);

/** PUT /api/lab/projects/admin/projects/:slug/items/:key, create or replace one item. */
labProjectsRouter.put(
	'/admin/projects/:slug/items/:key',
	...STAFF,
	validate(z.object({ slug: z.string(), key }), 'params'),
	validate(itemPutSchema),
	asyncHandler(async (req, res) => {
		const p = await projectBySlug(req.params.slug, { publishedOnly: false });
		const data = ITEM_SCHEMAS[req.body.kind].parse(req.body.data);
		const { rows } = await query(
			`INSERT INTO lab_project_items (project_id, key, kind, position, data)
			 VALUES ($1, $2, $3, COALESCE($4, (SELECT count(*) FROM lab_project_items WHERE project_id = $1 AND kind = $3)), $5::jsonb)
			 ON CONFLICT (project_id, key) DO UPDATE
			   SET kind = EXCLUDED.kind,
			       position = COALESCE($4, lab_project_items.position),
			       data = EXCLUDED.data
			 RETURNING *`,
			[p.id, req.params.key, req.body.kind, req.body.position ?? null, JSON.stringify(data)]
		);
		await touch(p.id);
		res.json({ item: itemShape(p.slug, rows[0]) });
	})
);

/** DELETE /api/lab/projects/admin/projects/:slug/items/:key */
labProjectsRouter.delete(
	'/admin/projects/:slug/items/:key',
	...STAFF,
	asyncHandler(async (req, res) => {
		const p = await projectBySlug(req.params.slug, { publishedOnly: false });
		const { rows } = await query(
			'DELETE FROM lab_project_items WHERE project_id = $1 AND key = $2 RETURNING file_path',
			[p.id, req.params.key]
		);
		if (!rows[0]) throw ApiError.notFound('Item not found');
		if (rows[0].file_path) await unlink(safeUploadPath(rows[0].file_path)).catch(() => {});
		await touch(p.id);
		res.status(204).end();
	})
);

const fileUpload = multer({
	storage: multer.diskStorage({
		destination: (req, _file, cb) => {
			const dir = join(UPLOAD_ROOT, req.params.slug);
			mkdirSync(dir, { recursive: true });
			cb(null, dir);
		},
		filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`)
	}),
	limits: { fileSize: MAX_FILE_BYTES, files: 1 },
	fileFilter: (_req, file, cb) => {
		const ext = extname(file.originalname).toLowerCase();
		if (!FILE_EXTENSIONS.has(ext)) {
			return cb(ApiError.badRequest(`Files of type ${ext || '(none)'} cannot be uploaded here`));
		}
		cb(null, true);
	}
});

/**
 * POST /api/lab/projects/admin/projects/:slug/items/:key/file  (multipart, field "file")
 *
 * Attaches the uploaded file to a `file` item, replacing any previous one. The
 * item's size and "last updated" come from the upload itself.
 */
labProjectsRouter.post(
	'/admin/projects/:slug/items/:key/file',
	...STAFF,
	asyncHandler(async (req, _res, next) => {
		await projectBySlug(req.params.slug, { publishedOnly: false });
		next();
	}),
	fileUpload.single('file'),
	asyncHandler(async (req, res) => {
		if (!req.file) throw ApiError.badRequest('Attach a file in the "file" field');
		const p = await projectBySlug(req.params.slug, { publishedOnly: false });
		const stored = join('lab', p.slug, req.file.filename);
		const { rows: old } = await query(
			`SELECT file_path FROM lab_project_items WHERE project_id = $1 AND key = $2 AND kind = 'file'`,
			[p.id, req.params.key]
		);
		if (!old[0]) {
			await unlink(req.file.path).catch(() => {});
			throw ApiError.notFound('No file item with that key; create it first');
		}
		const today = new Date().toISOString().slice(0, 10);
		const { rows } = await query(
			`UPDATE lab_project_items
			    SET file_path = $3, file_name = $4, file_bytes = $5,
			        data = data || jsonb_build_object('updated', $6::text)
			  WHERE project_id = $1 AND key = $2 RETURNING *`,
			[p.id, req.params.key, stored, req.file.originalname, req.file.size, today]
		);
		if (old[0].file_path) await unlink(safeUploadPath(old[0].file_path)).catch(() => {});
		await touch(p.id);
		res.json({ item: itemShape(p.slug, rows[0]) });
	})
);

/** PUT /api/lab/projects/admin/members/:handle */
labProjectsRouter.put(
	'/admin/members/:handle',
	...STAFF,
	validate(z.object({ handle }), 'params'),
	validate(memberSchema),
	asyncHandler(async (req, res) => {
		const b = req.body;
		const { rows } = await query(
			`INSERT INTO lab_members (handle, name, bio, skills, links) VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)
			 ON CONFLICT (handle) DO UPDATE SET name = EXCLUDED.name, bio = EXCLUDED.bio,
			   skills = EXCLUDED.skills, links = EXCLUDED.links
			 RETURNING handle, name, bio, skills, links`,
			[req.params.handle, b.name, b.bio, JSON.stringify(b.skills), JSON.stringify(b.links)]
		);
		res.json({ member: rows[0] });
	})
);

/** PUT /api/lab/projects/admin/projects/:slug/team/:handle */
labProjectsRouter.put(
	'/admin/projects/:slug/team/:handle',
	...STAFF,
	validate(teamSchema),
	asyncHandler(async (req, res) => {
		const p = await projectBySlug(req.params.slug, { publishedOnly: false });
		const { rows: m } = await query('SELECT id FROM lab_members WHERE handle = $1', [req.params.handle]);
		if (!m[0]) throw ApiError.notFound('Member not found; create the member first');
		const b = req.body;
		await query(
			`INSERT INTO lab_project_team (project_id, member_id, role, gained, contrib, position)
			 VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6)
			 ON CONFLICT (project_id, member_id) DO UPDATE SET role = EXCLUDED.role,
			   gained = EXCLUDED.gained, contrib = EXCLUDED.contrib, position = EXCLUDED.position`,
			[p.id, m[0].id, b.role, JSON.stringify(b.gained), JSON.stringify(b.contrib), b.position]
		);
		res.status(204).end();
	})
);

/** POST /api/lab/projects/admin/projects/:slug/threads/:key/replies, staff answer. */
labProjectsRouter.post(
	'/admin/projects/:slug/threads/:key/replies',
	...STAFF,
	validate(replySchema),
	asyncHandler(async (req, res) => {
		const p = await projectBySlug(req.params.slug, { publishedOnly: false });
		const { solves, ...reply } = req.body;
		const { rows } = await query(
			`UPDATE lab_threads
			    SET replies = replies || $3::jsonb,
			        status = CASE WHEN $4::boolean THEN 'solved' ELSE status END
			  WHERE project_id = $1 AND key = $2 RETURNING *`,
			[p.id, req.params.key, JSON.stringify([reply]), solves]
		);
		if (!rows[0]) throw ApiError.notFound('Thread not found');
		await touch(p.id);
		res.json({ thread: threadShape(rows[0]) });
	})
);

// ---------------------------------------------------------------------------
// public
// ---------------------------------------------------------------------------

/** GET /api/lab/projects */
labProjectsRouter.get(
	'/',
	asyncHandler(async (_req, res) => {
		const { rows } = await query(
			`SELECT p.*,
			        (SELECT count(*)::int FROM lab_project_items i WHERE i.project_id = p.id AND i.kind = 'skill') AS skill_count
			   FROM lab_projects p WHERE p.is_published ORDER BY p.position, p.name`
		);
		res.set('Cache-Control', 'public, max-age=30');
		res.json({ projects: rows.map(listShape) });
	})
);

/** GET /api/lab/projects/:slug */
labProjectsRouter.get(
	'/:slug',
	asyncHandler(async (req, res) => {
		const p = await projectBySlug(req.params.slug);
		res.set('Cache-Control', 'public, max-age=30');
		res.json(await loadProject(p));
	})
);

/** GET /api/lab/projects/:slug/files/:key, served under its real name. */
labProjectsRouter.get(
	'/:slug/files/:key',
	asyncHandler(async (req, res) => {
		const p = await projectBySlug(req.params.slug);
		const { rows } = await query(
			`SELECT file_path, file_name FROM lab_project_items
			  WHERE project_id = $1 AND key = $2 AND kind = 'file' AND file_path IS NOT NULL`,
			[p.id, req.params.key]
		);
		if (!rows[0]) throw ApiError.notFound('This file has not been uploaded yet');
		res.download(safeUploadPath(rows[0].file_path), rows[0].file_name);
	})
);

/** GET /api/lab/projects/:slug/bundle.zip, every uploaded file of the project. */
labProjectsRouter.get(
	'/:slug/bundle.zip',
	asyncHandler(async (req, res) => {
		const p = await projectBySlug(req.params.slug);
		const { rows } = await query(
			`SELECT file_path, file_name, updated_at FROM lab_project_items
			  WHERE project_id = $1 AND kind = 'file' AND file_path IS NOT NULL
			  ORDER BY position`,
			[p.id]
		);
		if (!rows.length) throw ApiError.notFound('No files have been uploaded for this project yet');
		const zip = await zipFiles(
			rows.map((r) => ({ name: r.file_name, path: safeUploadPath(r.file_path), date: r.updated_at }))
		);
		res.set({
			'Content-Type': 'application/zip',
			'Content-Disposition': `attachment; filename="${p.slug}-files.zip"`,
			'Content-Length': zip.length
		});
		res.end(zip);
	})
);

const contributionLimiter = rateLimit({
	name: 'lab-contribution',
	windowMs: 10 * 60 * 1000,
	perClient: 10,
	perAccount: 10,
	charge: 'requests',
	message: 'Too many contributions from this connection. Please try again in a few minutes.'
});

/** POST /api/lab/projects/:slug/contributions */
labProjectsRouter.post(
	'/:slug/contributions',
	requireCustomer,
	contributionLimiter,
	validate(contributionSchema),
	asyncHandler(async (req, res) => {
		const b = req.body;
		if (b.website && b.website.trim() !== '') return res.status(201).json({ id: 'ok', status: 'new' });

		const p = await projectBySlug(req.params.slug);
		if (b.item) {
			const { rowCount } = await query(
				`SELECT 1 FROM lab_project_items WHERE project_id = $1 AND key = $2`,
				[p.id, b.item]
			);
			if (!rowCount) throw ApiError.badRequest('That item is not part of this project');
		}
		const { rows } = await query(
			`INSERT INTO lab_contributions (project_id, kind, item_key, title, body, contact_name, customer_id)
			 VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, status`,
			[p.id, b.kind, b.item || null, b.title, b.body, b.name?.trim() || req.customer.fullName, req.customer.id]
		);
		res.status(201).json(rows[0]);
	})
);

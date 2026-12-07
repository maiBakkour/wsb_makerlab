/**
 * Maker Lab projects over HTTP.
 *
 *   1. Public reads: the list shows published projects only, a project comes
 *      back in the site's own shape, drafts are 404.
 *   2. Contributions: validation, the honeypot, unknown items, then review:
 *      accepting a question publishes it as a thread linked to its issue.
 *   3. Staff editing: items validated per kind, file upload by extension,
 *      download under the real name, and the project ZIP.
 *   4. Every staff route needs an editor; deleting a project needs an admin.
 */

import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret-not-used-anywhere-real';

const { pool } = await import('../src/db/pool.js');

let reachable = false;
try {
	await pool.query('SELECT 1');
	reachable = true;
} catch (error) {
	console.log(`\n  ℹ lab project tests skipped, no database (${error.message})\n`);
}

const { app } = reachable ? await import('../src/app.js') : { app: null };
const { signAccessToken, signCustomerToken } = await import('../src/middleware/auth.js');
const { clearRateLimit } = await import('../src/middleware/rateLimit.js');

let server;
let origin;
const tokens = {};
const createdUsers = [];
const createdCustomers = [];
const SLUG = `t-${randomUUID().slice(0, 8)}`;
const DRAFT = `${SLUG}-draft`;

async function makeStaff(role) {
	const { rows } = await pool.query(
		`INSERT INTO users (email, password_hash, full_name, role)
		 VALUES ($1, 'x', $2, $3) RETURNING id, email, role`,
		[`labp-${randomUUID()}@example.invalid`, `Lab projects ${role}`, role]
	);
	createdUsers.push(rows[0].id);
	return signAccessToken(rows[0]);
}

function call(method, path, { token, body } = {}) {
	return fetch(`${origin}/api${path}`, {
		method,
		headers: {
			'Content-Type': 'application/json',
			...(token ? { Authorization: `Bearer ${token}` } : {})
		},
		body: body === undefined ? undefined : JSON.stringify(body)
	});
}

function upload(path, token, name, content) {
	const form = new FormData();
	form.append('file', new Blob([content]), name);
	return fetch(`${origin}/api${path}`, {
		method: 'POST',
		headers: { Authorization: `Bearer ${token}` },
		body: form
	});
}

const fresh = () => clearRateLimit('lab-contribution');

before(async () => {
	if (!reachable) return;
	server = app.listen(0);
	await new Promise((resolve) => server.once('listening', resolve));
	origin = `http://127.0.0.1:${server.address().port}`;
	tokens.viewer = await makeStaff('viewer');
	const { rows: m } = await pool.query(
		`INSERT INTO customers (email, password_hash, full_name, whatsapp, email_verified_at)
		 VALUES ($1, 'x', 'Test member', '963900000000', now()) RETURNING id, email`,
		[`member-${randomUUID()}@example.invalid`]
	);
	createdCustomers.push(m[0].id);
	tokens.member = signCustomerToken(m[0]);
	tokens.editor = await makeStaff('editor');
	tokens.admin = await makeStaff('admin');

	const project = (slug, published) =>
		call('POST', '/lab/projects/admin/projects', {
			token: tokens.editor,
			body: {
				slug,
				name: `Test robot ${slug}`,
				summary: 'A robot for the tests.',
				status: 'in-progress',
				field: 'روبوتات',
				published,
				spec: { summary: 'What it is.' }
			}
		});
	assert.equal((await project(SLUG, true)).status, 201);
	assert.equal((await project(DRAFT, false)).status, 201);

	const put = (key, kind, data) =>
		call('PUT', `/lab/projects/admin/projects/${SLUG}/items/${key}`, {
			token: tokens.editor,
			body: { kind, data }
		});
	for (const [key, kind, data] of [
		['stage-1', 'stage', { title: 'Wiring', date: '2026-10-01', status: 'done' }],
		['issue-1', 'issue', { title: 'Resets', stage: 'stage-1', status: 'open', cause: 'Voltage dip', fix: 'Capacitor' }],
		['file-1', 'file', { title: 'Firmware', kind: 'code', format: 'INO', version: '0.1', desc: 'Code', stage: 'stage-1' }],
		['skill-1', 'skill', { name: 'PID', cat: 'tech', level: 'mid', learn: 'Tuning', uses: ['stage-1', 'file-1'] }]
	]) {
		const res = await put(key, kind, data);
		assert.equal(res.status, 200, `${key}: ${await res.clone().text()}`);
	}
});

after(async () => {
	if (!reachable) return;
	for (const slug of [SLUG, DRAFT]) {
		await call('DELETE', `/lab/projects/admin/projects/${slug}`, { token: tokens.admin });
	}
	await pool.query('DELETE FROM users WHERE id = ANY($1)', [createdUsers]);
	await pool.query('DELETE FROM customers WHERE id = ANY($1)', [createdCustomers]);
	server?.close();
	await pool.end();
});

describe('public reads', { skip: !reachable }, () => {
	it('lists published projects only, with their skill count', async () => {
		const { projects } = await (await call('GET', '/lab/projects')).json();
		const mine = projects.find((p) => p.id === SLUG);
		assert.ok(mine);
		assert.equal(mine.skillCount, 1);
		assert.equal(mine.lab, true);
		assert.ok(!projects.some((p) => p.id === DRAFT));
	});

	it('returns a project in the site shape, items keyed by their ids', async () => {
		const body = await (await call('GET', `/lab/projects/${SLUG}`)).json();
		assert.equal(body.project.id, SLUG);
		assert.deepEqual(body.details.stages.map((s) => s.id), ['stage-1']);
		assert.equal(body.details.files[0].url, '', 'no upload yet, no link');
		assert.equal(body.details.bundle.url, '');
		assert.deepEqual(body.details.skills[0].uses, ['stage-1', 'file-1']);
	});

	it('hides drafts and unknown slugs', async () => {
		assert.equal((await call('GET', `/lab/projects/${DRAFT}`)).status, 404);
		assert.equal((await call('GET', '/lab/projects/no-such-project')).status, 404);
	});
});

describe('contributions and review', { skip: !reachable }, () => {
	let questionId;

	it('rejects bad input and unknown items', async () => {
		fresh();
		const bad = [
			{ kind: 'nonsense', title: 'Hello there', body: 'Some words' },
			{ kind: 'question', title: 'Hi', body: 'Some words' },
			{ kind: 'question', title: 'A fine title', body: '' },
			{ kind: 'question', item: 'NOT A KEY', title: 'A fine title', body: 'Some words' }
		];
		for (const body of bad) {
			const res = await call('POST', `/lab/projects/${SLUG}/contributions`, { token: tokens.member, body });
			assert.equal(res.status, 400, JSON.stringify(body));
		}
		const unknown = await call('POST', `/lab/projects/${SLUG}/contributions`, { token: tokens.member, body: { kind: 'question', item: 'stage-99', title: 'A fine title', body: 'Some words' }
		});
		assert.equal(unknown.status, 400);
		const draft = await call('POST', `/lab/projects/${DRAFT}/contributions`, { token: tokens.member, body: { kind: 'question', title: 'A fine title', body: 'Some words' }
		});
		assert.equal(draft.status, 404);
	});

	it('swallows a honeypot submission without storing it', async () => {
		fresh();
		const before = (await pool.query('SELECT count(*)::int n FROM lab_contributions')).rows[0].n;
		const res = await call('POST', `/lab/projects/${SLUG}/contributions`, { token: tokens.member, body: { kind: 'question', title: 'Buy cheap things', body: 'spam spam', website: 'http://x' }
		});
		assert.equal(res.status, 201);
		const after = (await pool.query('SELECT count(*)::int n FROM lab_contributions')).rows[0].n;
		assert.equal(after, before);
	});

	it('stores a contribution as new', async () => {
		fresh();
		const res = await call('POST', `/lab/projects/${SLUG}/contributions`, { token: tokens.member, body: { kind: 'question', item: 'issue-1', title: 'Which capacitor?', body: 'What value works?', name: 'Rana' }
		});
		assert.equal(res.status, 201);
		const body = await res.json();
		assert.equal(body.status, 'new');
		questionId = body.id;
	});

	it('keeps the inbox behind staff auth', async () => {
		assert.equal((await call('GET', '/lab/projects/admin/contributions')).status, 401);
		assert.equal(
			(await call('GET', '/lab/projects/admin/contributions', { token: tokens.viewer })).status,
			403
		);
		const { contributions, newCount } = await (
			await call('GET', `/lab/projects/admin/contributions?project=${SLUG}`, { token: tokens.editor })
		).json();
		assert.ok(newCount >= 1);
		assert.equal(contributions[0].id, questionId);
		assert.equal(contributions[0].project.slug, SLUG);
	});

	it('publishes an accepted question as a thread on its issue', async () => {
		const res = await call('PATCH', `/lab/projects/admin/contributions/${questionId}`, {
			token: tokens.editor,
			body: { status: 'accepted', adminNote: 'Good question' }
		});
		assert.equal(res.status, 200);
		const { contribution } = await res.json();
		assert.equal(contribution.status, 'accepted');
		assert.ok(contribution.threadId);

		const { details } = await (await call('GET', `/lab/projects/${SLUG}`)).json();
		const thread = details.threads.find((t) => t.title === 'Which capacitor?');
		assert.ok(thread);
		assert.equal(thread.issue, 'issue-1');
		assert.equal(thread.author, 'Rana');

		// Accepting twice does not publish twice.
		await call('PATCH', `/lab/projects/admin/contributions/${questionId}`, {
			token: tokens.editor,
			body: { status: 'accepted' }
		});
		const again = await (await call('GET', `/lab/projects/${SLUG}`)).json();
		assert.equal(again.details.threads.filter((t) => t.title === 'Which capacitor?').length, 1);

		const reply = await call('POST', `/lab/projects/admin/projects/${SLUG}/threads/${thread.id}/replies`, {
			token: tokens.editor,
			body: { author: 'karam', role: 'قائد المشروع', body: '470µF', solves: true }
		});
		assert.equal(reply.status, 200);
		assert.equal((await reply.json()).thread.status, 'solved');
	});
});

describe('staff sign-in', { skip: !reachable }, () => {
	it('signs in with the right password only', async () => {
		const { hashPassword } = await import('../src/utils/passwords.js');
		const email = `signin-${randomUUID()}@example.invalid`;
		const { rows } = await pool.query(
			`INSERT INTO users (email, password_hash, role) VALUES ($1, $2, 'editor') RETURNING id`,
			[email, await hashPassword('right-password')]
		);
		createdUsers.push(rows[0].id);
		clearRateLimit('staff-login');
		const bad = await call('POST', '/auth/login', { body: { email, password: 'wrong' } });
		assert.equal(bad.status, 401);
		const ok = await call('POST', '/auth/login', { body: { email, password: 'right-password' } });
		assert.equal(ok.status, 200);
		const { accessToken, user } = await ok.json();
		assert.equal(user.role, 'editor');
		const me = await call('GET', '/auth/me', { token: accessToken });
		assert.equal((await me.json()).user.email, email);
	});
});

describe('staff editing and files', { skip: !reachable }, () => {
	it('validates item data per kind', async () => {
		const res = await call('PUT', `/lab/projects/admin/projects/${SLUG}/items/stage-2`, {
			token: tokens.editor,
			body: { kind: 'stage', data: { title: 'No date', status: 'done' } }
		});
		assert.equal(res.status, 400);
		const viewer = await call('PUT', `/lab/projects/admin/projects/${SLUG}/items/stage-2`, {
			token: tokens.viewer,
			body: { kind: 'stage', data: { title: 'Ok', date: '2026-10-02', status: 'done' } }
		});
		assert.equal(viewer.status, 403);
	});

	it('refuses file types that are not project files', async () => {
		const res = await upload(`/lab/projects/admin/projects/${SLUG}/items/file-1/file`, tokens.editor, 'evil.html', '<script>');
		assert.equal(res.status, 400);
	});

	it('uploads, downloads under the real name, and zips the project', async () => {
		const code = 'void setup() {}\nvoid loop() {}\n'.repeat(50);
		const res = await upload(`/lab/projects/admin/projects/${SLUG}/items/file-1/file`, tokens.editor, 'linerun.ino', code);
		assert.equal(res.status, 200, await res.clone().text());
		const { item } = await res.json();
		assert.equal(item.url, `/api/lab/projects/${SLUG}/files/file-1`);
		assert.match(item.size, /KB|B/);

		const dl = await fetch(`${origin}${item.url}`);
		assert.equal(dl.status, 200);
		assert.match(dl.headers.get('content-disposition'), /linerun\.ino/);
		assert.equal(await dl.text(), code);

		const { details } = await (await call('GET', `/lab/projects/${SLUG}`)).json();
		assert.equal(details.bundle.url, `/api/lab/projects/${SLUG}/bundle.zip`);

		const zip = Buffer.from(await (await fetch(`${origin}${details.bundle.url}`)).arrayBuffer());
		assert.equal(zip.readUInt32LE(0), 0x04034b50, 'a zip local header');
		const method = zip.readUInt16LE(8);
		const packed = zip.readUInt32LE(18);
		const nameLen = zip.readUInt16LE(26);
		assert.equal(zip.subarray(30, 30 + nameLen).toString('utf8'), 'linerun.ino');
		const data = zip.subarray(30 + nameLen, 30 + nameLen + packed);
		assert.equal((method === 8 ? inflateRawSync(data) : data).toString('utf8'), code);
	});

	it('deletes a project only as an admin', async () => {
		const editor = await call('DELETE', `/lab/projects/admin/projects/${DRAFT}`, { token: tokens.editor });
		assert.equal(editor.status, 403);
	});
});

describe('site accounts and the Bassma card', { skip: !reachable }, () => {
	const email = `card-${randomUUID()}@example.invalid`;
	let token;
	const card = { arch: 'المخطّط', answers: { name: 'مي' }, html: '<article class="card"><h3>مي</h3></article>', css: '.card{color:#fff}' };

	it('a contribution needs a signed-in member', async () => {
		fresh();
		const res = await call('POST', `/lab/projects/${SLUG}/contributions`, {
			body: { kind: 'question', title: 'سؤال بدون حساب', body: 'نص السؤال بدون حساب هنا' }
		});
		assert.equal(res.status, 401);
	});

	it('registers, signs in, and answers /me with the same shape as the SWB site', async () => {
		clearRateLimit('customer-register');
		const reg = await call('POST', '/customers/register', {
			body: { fullName: 'مي تجربة', email, whatsapp: '+963 900 111 222', password: 'long-enough-1' }
		});
		assert.equal(reg.status, 201);
		const r = await reg.json();
		assert.ok(r.accessToken);
		assert.equal(r.customer.whatsapp, '963900111222');
		const { rows } = await pool.query('SELECT id FROM customers WHERE email = $1', [email]);
		createdCustomers.push(rows[0].id);

		assert.equal((await call('POST', '/customers/register', { body: { fullName: 'x y', email, whatsapp: '963900111222', password: 'long-enough-1' } })).status, 409);
		assert.equal((await call('POST', '/customers/login', { body: { email, password: 'wrong-password' } })).status, 401);
		const login = await call('POST', '/customers/login', { body: { email, password: 'long-enough-1' } });
		assert.equal(login.status, 200);
		token = (await login.json()).accessToken;
		const me = await (await call('GET', '/customers/me', { token })).json();
		assert.equal(me.customer.fullName, 'مي تجربة');
	});

	it('a staff token is not a member token, and the other way round', async () => {
		assert.equal((await call('GET', '/customers/me', { token: tokens.admin })).status, 401);
		assert.equal((await call('GET', '/lab/projects/admin/contributions', { token })).status, 401);
	});

	it('saves the card, returns it, replaces it, refuses active content', async () => {
		assert.equal((await call('GET', '/lab/me/card')).status, 401);
		assert.equal((await call('GET', '/lab/me/card', { token })).status, 404);
		assert.equal((await call('PUT', '/lab/me/card', { token, body: card })).status, 200);
		const got = await (await call('GET', '/lab/me/card', { token })).json();
		assert.equal(got.card.arch, 'المخطّط');
		assert.equal(got.card.answers.name, 'مي');
		await call('PUT', '/lab/me/card', { token, body: { ...card, arch: 'المنفّذ' } });
		assert.equal((await (await call('GET', '/lab/me/card', { token })).json()).card.arch, 'المنفّذ');
		const bad = await call('PUT', '/lab/me/card', { token, body: { ...card, html: card.html + '<img src=x onerror=alert(1)>' } });
		assert.equal(bad.status, 400);
		assert.equal((await call('DELETE', '/lab/me/card', { token })).status, 204);
		assert.equal((await call('GET', '/lab/me/card', { token })).status, 404);
	});
});

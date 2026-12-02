import { fileURLToPath } from 'node:url';
import { pool, withTransaction } from './pool.js';
import { LAB_SEED } from './labSeedData.js';

/**
 * Seed the Maker Lab projects (npm run seed:lab).
 *
 * Insert-only: every statement is `ON CONFLICT DO NOTHING`, so running it again
 * adds what is missing and never overwrites what staff have since edited. To
 * start over, delete the project from the dashboard (or the row) and re-run.
 */
const KINDS = { stages: 'stage', parts: 'part', files: 'file', refs: 'ref', skills: 'skill', issues: 'issue' };

export async function seedLab(db) {
	const stats = { members: 0, projects: 0, items: 0, threads: 0 };

	for (const [handle, m] of Object.entries(LAB_SEED.members)) {
		const { rowCount } = await db.query(
			`INSERT INTO lab_members (handle, name, bio, skills, links)
			 VALUES ($1, $2, $3, $4::jsonb, $5::jsonb) ON CONFLICT (handle) DO NOTHING`,
			[handle, m.name, m.bio, JSON.stringify(m.skills), JSON.stringify(m.links)]
		);
		stats.members += rowCount;
	}

	for (const [i, p] of LAB_SEED.projects.entries()) {
		const d = LAB_SEED.details[p.id];
		const { rows } = await db.query(
			`INSERT INTO lab_projects
			   (slug, name, summary, status, field, is_lab, owner_name, art, info, spec, is_published, position, updated_at)
			 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb, TRUE, $11, $12::date + time '12:00')
			 ON CONFLICT (slug) DO NOTHING RETURNING id`,
			[
				p.id, p.name, p.summary, p.status, p.field, p.lab, p.owner ?? null, p.art ?? null,
				JSON.stringify(d?.info ?? {}), JSON.stringify(d?.spec ?? {}), i * 10, p.updated
			]
		);
		if (!rows[0]) continue; // already seeded: leave it alone
		stats.projects++;
		const projectId = rows[0].id;
		if (!d) continue;

		for (const [list, kind] of Object.entries(KINDS)) {
			for (const [position, item] of (d[list] ?? []).entries()) {
				const { id, ...data } = item;
				if (kind === 'file' && !data.url) delete data.url;
				await db.query(
					`INSERT INTO lab_project_items (project_id, key, kind, position, data)
					 VALUES ($1, $2, $3, $4, $5::jsonb) ON CONFLICT (project_id, key) DO NOTHING`,
					[projectId, id, kind, position, JSON.stringify(data)]
				);
				stats.items++;
			}
		}

		for (const [position, t] of (d.team ?? []).entries()) {
			await db.query(
				`INSERT INTO lab_project_team (project_id, member_id, role, gained, contrib, position)
				 SELECT $1, id, $3, $4::jsonb, $5::jsonb, $6 FROM lab_members WHERE handle = $2
				 ON CONFLICT DO NOTHING`,
				[projectId, t.member, t.role, JSON.stringify(t.gained), JSON.stringify(t.contrib), position]
			);
		}

		for (const t of d.threads ?? []) {
			await db.query(
				`INSERT INTO lab_threads (project_id, key, type, title, body, author, status, issue_key, replies, created_at)
				 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::date + time '12:00')
				 ON CONFLICT (project_id, key) DO NOTHING`,
				[projectId, t.id, t.type, t.title, t.body, t.author, t.status ?? null, t.issue ?? null,
				 JSON.stringify(t.replies ?? []), t.date]
			);
			stats.threads++;
		}
	}
	return stats;
}

// Run directly: `node src/db/seedLab.js`.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
	withTransaction(seedLab)
		.then((s) =>
			console.log(
				`[seed:lab] ${s.projects} project(s), ${s.items} item(s), ${s.threads} thread(s), ${s.members} member(s) added`
			)
		)
		.catch((err) => {
			console.error('[seed:lab] failed:', err.message);
			process.exitCode = 1;
		})
		.finally(() => pool.end());
}

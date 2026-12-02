import { API_BASE } from '$source';

/**
 * The review page's session and API calls (/admin). The staff token lives in
 * localStorage, like the SWB AI dashboard's; it is only ever sent to the API.
 */
const KEY = 'makerlab.admin.session.v1';

export interface StaffUser {
	id: string;
	email: string;
	fullName: string | null;
	role: string;
}

export type ContribStatus = 'new' | 'accepted' | 'declined';

export interface Contribution {
	id: string;
	project?: { slug: string; name: string };
	kind: 'question' | 'issue' | 'solution' | 'edit' | 'file';
	item: string | null;
	title: string;
	body: string;
	name: string | null;
	status: ContribStatus;
	adminNote: string | null;
	threadId: string | null;
	createdAt: string;
}

export interface AdminProject {
	id: string;
	name: string;
	published: boolean;
	newContributions: number;
}

export interface FileRow {
	id: string;
	title: string;
	format: string;
	size: string;
	version: string;
	url: string;
}

class Session {
	token = $state<string | null>(null);
	user = $state<StaffUser | null>(null);

	restore() {
		try {
			const raw = localStorage.getItem(KEY);
			if (!raw) return;
			const s = JSON.parse(raw);
			this.token = s.token;
			this.user = s.user;
		} catch {
			/* nothing stored, or storage unavailable */
		}
	}

	set(token: string, user: StaffUser) {
		this.token = token;
		this.user = user;
		try {
			localStorage.setItem(KEY, JSON.stringify({ token, user }));
		} catch {
			/* the session still works for this tab */
		}
	}

	clear() {
		this.token = null;
		this.user = null;
		try {
			localStorage.removeItem(KEY);
		} catch {
			/* ignore */
		}
	}
}

export const session = new Session();

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
	const res = await fetch(`${API_BASE}${path}`, {
		...init,
		headers: {
			...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
			...(session.token ? { Authorization: `Bearer ${session.token}` } : {}),
			...init.headers
		}
	});
	if (res.status === 401 && session.token) session.clear();
	if (res.status === 204) return undefined as T;
	const body = await res.json().catch(() => null);
	if (!res.ok) throw new Error(body?.error?.message ?? `Request failed (${res.status})`);
	return body as T;
}

export const admin = {
	login: (email: string, password: string) =>
		call<{ accessToken: string; user: StaffUser }>('/auth/login', {
			method: 'POST',
			body: JSON.stringify({ email, password })
		}),
	contributions: (status: string) =>
		call<{ contributions: Contribution[]; newCount: number }>(
			`/lab/projects/admin/contributions${status ? `?status=${status}` : ''}`
		),
	review: (id: string, body: { status: ContribStatus; adminNote?: string | null }) =>
		call<{ contribution: Contribution }>(`/lab/projects/admin/contributions/${id}`, {
			method: 'PATCH',
			body: JSON.stringify({ ...body, publish: true })
		}).then((r) => r.contribution),
	projects: () => call<{ projects: AdminProject[] }>('/lab/projects/admin/projects').then((r) => r.projects),
	files: (slug: string) =>
		call<{ details: { files: FileRow[] } | null }>(`/lab/projects/${slug}`).then((r) => r.details?.files ?? []),
	upload: (slug: string, key: string, file: File) => {
		const form = new FormData();
		form.append('file', file);
		return call<{ item: FileRow }>(`/lab/projects/admin/projects/${slug}/items/${key}/file`, {
			method: 'POST',
			body: form
		}).then((r) => r.item);
	}
};

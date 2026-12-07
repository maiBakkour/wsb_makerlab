import { browser } from '$app/environment';
import { API_BASE } from '$source';

/**
 * The signed-in member: an SWB AI site account (/api/customers).
 *
 * Same storage keys and the same "keep me signed in" rule as the SWB AI
 * storefront (frontend_website/src/lib/account.svelte.ts): ticked, the token
 * lives in localStorage; unticked, in sessionStorage and dies with the tab.
 * When this app is served on the site's own domain the two share the session.
 */
export interface Member {
	id: string;
	email: string;
	fullName: string;
	whatsapp?: string;
	createdAt: string;
}
export interface Card {
	arch: string;
	answers: Record<string, unknown>;
	html: string;
	css: string;
	createdAt: string;
	updatedAt: string;
}

const TOKEN_KEY = 'swb.customer.token';

const read = () => (browser ? (sessionStorage.getItem(TOKEN_KEY) ?? localStorage.getItem(TOKEN_KEY)) : null);

export const session = $state({
	/** False until the stored token has been checked against the API. */
	ready: false,
	token: null as string | null,
	user: null as Member | null,
	/** undefined: not loaded yet; null: the member has no card. */
	card: undefined as Card | null | undefined
});

export class ApiFailure extends Error {
	constructor(
		message: string,
		public status: number
	) {
		super(message);
	}
}

/** A call to the API as the signed-in member. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
	let res: Response;
	try {
		res = await fetch(`${API_BASE}${path}`, {
			...init,
			headers: {
				'Content-Type': 'application/json',
				...(session.token ? { Authorization: `Bearer ${session.token}` } : {}),
				...(init.headers ?? {})
			}
		});
	} catch {
		throw new ApiFailure('تعذّر الاتصال بالخادم. حاول بعد قليل.', 0);
	}
	if (res.status === 401 && session.token) forget();
	if (!res.ok) {
		const data = await res.json().catch(() => null);
		throw new ApiFailure(data?.error?.message ?? 'حدث خطأ. حاول مرة أخرى.', res.status);
	}
	return (res.status === 204 ? null : res.json()) as Promise<T>;
}

function store(token: string, remember: boolean) {
	(remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
	(remember ? sessionStorage : localStorage).removeItem(TOKEN_KEY);
}

function forget() {
	session.token = null;
	session.user = null;
	session.card = undefined;
	if (browser) {
		localStorage.removeItem(TOKEN_KEY);
		sessionStorage.removeItem(TOKEN_KEY);
	}
}

/** Once, on the first page: is the stored token still a signed-in member? */
export async function restore() {
	if (!browser || session.ready) return;
	session.token = read();
	if (session.token) {
		try {
			session.user = (await api<{ customer: Member }>('/customers/me')).customer;
		} catch {
			forget();
		}
	}
	session.ready = true;
}

type Session = { accessToken: string; customer: Member };

export async function signIn(email: string, password: string, remember = true) {
	const r = await api<Session>('/customers/login', { method: 'POST', body: JSON.stringify({ email, password }) });
	store(r.accessToken, remember);
	session.token = r.accessToken;
	session.user = r.customer;
	session.card = undefined;
}

export async function register(body: { fullName: string; email: string; whatsapp: string; password: string }) {
	const r = await api<Session>('/customers/register', { method: 'POST', body: JSON.stringify(body) });
	store(r.accessToken, true);
	session.token = r.accessToken;
	session.user = r.customer;
	session.card = null;
}

export function signOut() {
	forget();
}

export async function loadCard() {
	try {
		session.card = (await api<{ card: Card }>('/lab/me/card')).card;
	} catch (e) {
		if (e instanceof ApiFailure && e.status === 404) session.card = null;
		else throw e;
	}
	return session.card;
}

export async function saveCard(card: Pick<Card, 'arch' | 'answers' | 'html' | 'css'>) {
	session.card = (await api<{ card: Card }>('/lab/me/card', { method: 'PUT', body: JSON.stringify(card) })).card;
}

export const initials = (n: string) =>
	n.trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2) || '؟';

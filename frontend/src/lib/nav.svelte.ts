import { goto } from '$app/navigation';
import { SITE_URL } from '$source';

/**
 * In-page "back", for the demo.
 *
 * Every community page offers its own رجوع: it walks the pages seen here and,
 * when there is nothing before, goes to the Maker Lab page on the SWB AI site,
 * which is where the community is entered from.
 */
const stack: string[] = [];
let walking = false;

export function seen(here: string) {
	if (walking) return void (walking = false);
	if (/\/account\/login/.test(here)) return; // never step back into the sign-in
	if (stack.at(-1) !== here) stack.push(here);
}

export function back() {
	stack.pop();
	const to = stack.at(-1);
	if (!to) return void (window.location.href = `${SITE_URL}/makerlab`);
	walking = true;
	goto(to);
}

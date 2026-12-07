import { redirect } from '@sveltejs/kit';

// This app is the community; the Maker Lab page itself is on the SWB AI site.
export const load = () => redirect(307, '/community');

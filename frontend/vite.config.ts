import tailwindcss from '@tailwindcss/vite';
import adapterNode from '@sveltejs/adapter-node';
import adapterStatic from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import pkg from './package.json' with { type: 'json' };
import { defineConfig } from 'vite';

/*
	Same stack and same shape as the SWB AI website (frontend_website):
	SvelteKit + Svelte 5 runes + Tailwind v4, deployed on adapter-node behind Caddy.

	`PREVIEW=1` builds a single self-contained HTML file instead (static adapter,
	hash router, everything inlined) so the design can be reviewed as one page
	without a server. Production never uses it.
*/
const preview = process.env.PREVIEW === '1';

export default defineConfig({
	define: { __APP_VERSION__: JSON.stringify(pkg.version), __PREVIEW__: JSON.stringify(preview) },
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// Where the pages get their data: the API, or the sample content for
			// the single-file review build. See src/lib/source/.
			alias: {
				$source: preview ? 'src/lib/source/static.ts' : 'src/lib/source/api.ts'
			},
			adapter: preview
				? adapterStatic({ pages: 'build-preview', assets: 'build-preview', fallback: 'index.html' })
				: adapterNode(),
			...(preview
				? {
						router: { type: 'hash' },
						output: { bundleStrategy: 'inline' }
					}
				: {})
		})
	]
});

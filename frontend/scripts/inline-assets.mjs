// After `PREVIEW=1 vite build`: the inlined stylesheet still points at the
// font files with paths relative to _app/immutable/assets. Embed them as data
// URIs so build-preview/index.html is one file that works anywhere.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'build-preview';
const assets = join(dir, '_app/immutable/assets');
let html = readFileSync(join(dir, 'index.html'), 'utf8');
for (const f of readdirSync(assets).filter((f) => f.endsWith('.woff2'))) {
	const uri = 'data:font/woff2;base64,' + readFileSync(join(assets, f)).toString('base64');
	html = html
		.replaceAll(`./${f}`, uri)
		.replaceAll(`_app/immutable/assets/${f}`, uri)
		.replaceAll("`assets/" + f + "`", "`" + uri + "`");
}
writeFileSync(join(dir, 'index.html'), html);
console.log('inlined fonts →', dir + '/index.html', Math.round(html.length / 1024) + ' kB');

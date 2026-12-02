import { readFile } from 'node:fs/promises';
import { crc32, deflateRawSync } from 'node:zlib';

/**
 * A ZIP archive of files on disk, built in memory.
 *
 * Used for a Maker Lab project's "download all files". Written here rather
 * than pulled in as a dependency because the format needed is small and fixed:
 * one deflated entry per file, a central directory, and the end record. No
 * ZIP64, so the whole archive must stay under 4 GiB, which the per-file upload
 * limit and `MAX_TOTAL_BYTES` keep it well below.
 *
 * `crc32` comes from node:zlib (Node 22.2+; the image runs Node 24).
 *
 * @param {{ name: string, path: string, date?: Date }[]} entries
 * @returns {Promise<Buffer>}
 */
export const MAX_TOTAL_BYTES = 512 * 1024 * 1024;

export async function zipFiles(entries) {
	const locals = [];
	const centrals = [];
	let offset = 0;
	let total = 0;
	const used = new Set();

	for (const entry of entries) {
		const raw = await readFile(entry.path);
		total += raw.length;
		if (total > MAX_TOTAL_BYTES) throw new Error('Archive would be too large');

		const name = uniqueName(entry.name, used);
		const nameBuf = Buffer.from(name, 'utf8');
		const packed = deflateRawSync(raw, { level: 6 });
		// Store instead of deflate when compression does not help (zips, images).
		const stored = packed.length >= raw.length;
		const body = stored ? raw : packed;
		const crc = crc32(raw) >>> 0;
		const { time, date } = dosDateTime(entry.date ?? new Date());

		const local = Buffer.alloc(30);
		local.writeUInt32LE(0x04034b50, 0);
		local.writeUInt16LE(20, 4); // version needed
		local.writeUInt16LE(0x0800, 6); // UTF-8 names
		local.writeUInt16LE(stored ? 0 : 8, 8);
		local.writeUInt16LE(time, 10);
		local.writeUInt16LE(date, 12);
		local.writeUInt32LE(crc, 14);
		local.writeUInt32LE(body.length, 18);
		local.writeUInt32LE(raw.length, 22);
		local.writeUInt16LE(nameBuf.length, 26);
		local.writeUInt16LE(0, 28);

		const central = Buffer.alloc(46);
		central.writeUInt32LE(0x02014b50, 0);
		central.writeUInt16LE(20, 4); // version made by
		central.writeUInt16LE(20, 6);
		central.writeUInt16LE(0x0800, 8);
		central.writeUInt16LE(stored ? 0 : 8, 10);
		central.writeUInt16LE(time, 12);
		central.writeUInt16LE(date, 14);
		central.writeUInt32LE(crc, 16);
		central.writeUInt32LE(body.length, 20);
		central.writeUInt32LE(raw.length, 24);
		central.writeUInt16LE(nameBuf.length, 28);
		central.writeUInt32LE(offset, 42);

		locals.push(local, nameBuf, body);
		centrals.push(central, nameBuf);
		offset += local.length + nameBuf.length + body.length;
	}

	const dir = Buffer.concat(centrals);
	const end = Buffer.alloc(22);
	end.writeUInt32LE(0x06054b50, 0);
	end.writeUInt16LE(entries.length, 8);
	end.writeUInt16LE(entries.length, 10);
	end.writeUInt32LE(dir.length, 12);
	end.writeUInt32LE(offset, 16);

	return Buffer.concat([...locals, dir, end]);
}

/** Two files may share a display name; the archive may not. */
function uniqueName(name, used) {
	const clean = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim() || 'file';
	let candidate = clean;
	for (let i = 2; used.has(candidate.toLowerCase()); i++) {
		const dot = clean.lastIndexOf('.');
		candidate = dot > 0 ? `${clean.slice(0, dot)} (${i})${clean.slice(dot)}` : `${clean} (${i})`;
	}
	used.add(candidate.toLowerCase());
	return candidate;
}

function dosDateTime(d) {
	const year = Math.max(d.getFullYear(), 1980);
	return {
		time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
		date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
	};
}

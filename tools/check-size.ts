/** Fails when the built code is too heavy for a cheap phone on a slow connection. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = join(import.meta.dirname, '..', 'dist');
const LIMIT_KB = 80;

const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(js|css)$/.test(file))
  .map((file) => ({ file, kb: gzipSync(readFileSync(join(DIST, file))).length / 1024 }));

if (files.length === 0) throw new Error('dist has no code in it. Run `npm run build` first.');

const totalKb = files.reduce((sum, { kb }) => sum + kb, 0);

for (const { file, kb } of files) console.log(`${kb.toFixed(1).padStart(6)} KB  ${file}`);
console.log(
  `${totalKb.toFixed(1).padStart(6)} KB  in all, compressed (limit ${String(LIMIT_KB)} KB)`,
);

if (totalKb > LIMIT_KB) {
  console.error('The code is over its size limit.');
  process.exitCode = 1;
}

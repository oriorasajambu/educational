/** Fails when the game is too heavy for a cheap phone on a slow connection. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = join(import.meta.dirname, '..', 'dist');
const CODE_LIMIT_KB = 80;
/** What a phone loads before a child can play. */
const START_LIMIT_KB = 1500;
/** The first start shows a few animals, and one waits on the map. */
const PICTURES_AT_START = 3;

const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((file) =>
  statSync(join(DIST, file)).isFile(),
);
const kb = (file: string) => statSync(join(DIST, file)).size / 1024;
const compressedKb = (file: string) => gzipSync(readFileSync(join(DIST, file))).length / 1024;
const sum = (sizes: number[]) => sizes.reduce((total, size) => total + size, 0);

const code = files
  .filter((file) => /\.(js|css)$/.test(file))
  .map((file) => [file, compressedKb(file)] as const);
if (code.length === 0) throw new Error('dist has no code in it. Run `npm run build` first.');
const codeKb = sum(code.map(([, size]) => size));
const fontsKb = sum(files.filter((file) => file.endsWith('.woff2')).map(kb));
const picturesKb = sum(
  files
    .filter((file) => file.startsWith(join('art', 'animals')))
    .map(kb)
    .sort((a, b) => b - a)
    .slice(0, PICTURES_AT_START),
);

const show = (size: number) => `${size.toFixed(1).padStart(6)} KB `;
for (const [file, size] of code) console.log(`${show(size)} ${file}`);

const limits = [
  { what: 'of code in all, compressed', size: codeKb, limit: CODE_LIMIT_KB },
  {
    what: 'before a child can play',
    size: codeKb + fontsKb + picturesKb,
    limit: START_LIMIT_KB,
  },
];
for (const { what, size, limit } of limits) {
  console.log(`${show(size)} ${what} (limit ${String(limit)} KB)`);
  if (size > limit) {
    console.error('That is over the limit.');
    process.exitCode = 1;
  }
}

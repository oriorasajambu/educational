// @vitest-environment node
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openDatabase } from './content/database.ts';
import { readContent } from './content/read.ts';
import { findStandIns, findUnreviewed } from './release.ts';

describe('a release', () => {
  it('has no stand-in pictures', () => {
    const credits = [
      '| Files | Made by | State |',
      '| `a.svg` | Code | Stand-ins, until the real ones |',
      '| `b.png` | A model | Checked against three photos |',
    ].join('\n');
    expect(findStandIns(credits)).toEqual(['`a.svg`: still a stand-in in art/CREDITS.md']);
  });

  it('needs the biology teacher from 1.0 on', () => {
    const content = readContent(join(import.meta.dirname, '..', 'content'));
    for (const animal of Object.values(content.animals)) animal.status = 'reviewed';
    Object.assign(content.animals.harimau ?? {}, { status: 'sourced' });
    const db = openDatabase(content);
    expect(findUnreviewed(db, '0.1.0')).toEqual([]);
    expect(findUnreviewed(db, '1.0.0')).toEqual([
      'harimau was not read by the biology teacher yet',
    ]);
  });
});

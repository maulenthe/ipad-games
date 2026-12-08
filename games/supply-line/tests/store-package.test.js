import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const store = new URL('../store/', import.meta.url);
const MOTIFS = ['menu', 'campaign', 'build', 'research', 'won'];

// CEO 07.12. (Repo-Speicher): the 20 draft PNGs showed an old game (12 MB). They are made at the release
// (store/README.md) and never kept in the repo; the README names every motif, language and size.
test('store draft names five motifs per language and iPad size; the PNGs are not in the repo', () => {
  assert.ok(!existsSync(new URL('screenshots/', store)), 'store/screenshots/ is made at the release only');
  const readme = readFileSync(new URL('README.md', store), 'utf8');
  for (const motif of MOTIFS) assert.ok(readme.includes(`\`${motif}\``), motif);
  for (const size of ['2388 × 1668', '2732 × 2048', 'screen-check.mjs']) assert.ok(readme.includes(size), size);
});

test('both store drafts include metadata and privacy explains optional feedback', () => {
  for (const name of ['de.md', 'en.md']) {
    const text = readFileSync(new URL(name, store), 'utf8');
    assert.match(text, /Supply Line/);
    assert.match(text, /(?:Stichwörter|Keywords):/);
    assert.match(text, /(?:Neu in dieser Version|What's new in this version):/);
  }
  const privacy = readFileSync(new URL('privacy.md', store), 'utf8');
  assert.match(privacy, /GitHub/);
  assert.match(privacy, /(?:Entwurf|draft)/);
});

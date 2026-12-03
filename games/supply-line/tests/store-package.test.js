import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const store = new URL('../store/', import.meta.url);
const screenshots = new URL('screenshots/', store);

test('store draft contains five PNG motifs per language and iPad size', () => {
  const files = readdirSync(screenshots).filter((name) => name.endsWith('.png'));
  assert.equal(files.length, 20);
  for (const motif of ['menu', 'campaign', 'build', 'research', 'won']) {
    for (const lang of ['de', 'en']) {
      for (const [logical, width, height] of [['1194x834', 2388, 1668], ['1366x1024', 2732, 2048]]) {
        const file = `${motif}-${lang}-${logical}.png`;
        assert.ok(files.includes(file), file);
        const bytes = readFileSync(join(fileURLToPath(screenshots), file));
        assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file);
        assert.equal(bytes.readUInt32BE(16), width, file);
        assert.equal(bytes.readUInt32BE(20), height, file);
      }
    }
  }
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

// SL-011 polish pass (STANDARDS §9): texts match the numbers, app icon and start screen in place.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';

const file = (p) => new URL(`../${p}`, import.meta.url);

/** Width and height from a PNG header. */
function pngSize(p) {
  const b = readFileSync(file(p));
  assert.equal(b.toString('ascii', 1, 4), 'PNG', `${p} is a PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

test('enemy hints name the real armour and lives from config', () => {
  for (const [type, d] of Object.entries(CONFIG.enemies)) {
    const armor = /Panzerung:? −?(\d+)/.exec(d.hint ?? '');
    if (armor) assert.equal(Number(armor[1]), d.armor, `${type}: hint armour`);
    const lives = /[Kk]ostet (\d+) Leben/.exec(d.hint ?? '');
    if (lives) assert.equal(Number(lives[1]), d.leak, `${type}: hint lives`);
    for (const [spawn, count] of d.spawnOnDeath ?? []) {
      assert.ok(d.hint.includes(`${count} ${CONFIG.enemies[spawn].name === 'Schwarm' ? 'Schwärme' : CONFIG.enemies[spawn].name}`), `${type}: hint names ${count}× ${spawn}`);
    }
  }
});

test('app icons have the declared sizes and are referenced', () => {
  const manifest = JSON.parse(readFileSync(file('manifest.webmanifest'), 'utf8'));
  for (const icon of manifest.icons) {
    const [w, h] = pngSize(icon.src);
    assert.equal(`${w}x${h}`, icon.sizes, icon.src);
  }
  assert.equal(manifest.background_color, THEME.bg);
});

test('home screen start images exist in the size their media query names', () => {
  const html = readFileSync(file('index.html'), 'utf8');
  const links = [...html.matchAll(/apple-touch-startup-image" href="([^"]+)" media="\(device-width: (\d+)px\) and \(device-height: (\d+)px\)/g)];
  assert.ok(links.length >= 2, 'start images for both reference iPads');
  for (const [, src, dw, dh] of links) {
    assert.ok(existsSync(file(src)), src);
    assert.deepEqual(pngSize(src), [Number(dh) * 2, Number(dw) * 2], `${src} (landscape @2x)`);
  }
});

test('boot screen uses the theme colours and has the game title', () => {
  const html = readFileSync(file('index.html'), 'utf8');
  for (const c of [THEME.bg, THEME.steam, THEME.brass]) assert.ok(html.includes(c), `index.html uses ${c}`);
  assert.match(html, /id="boot"/);
  assert.match(html, /Supply Line/);
});

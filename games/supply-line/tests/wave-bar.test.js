// Spielgefühl (v0.46.0): the running wave shows its progress, and a tap on the wave button shows the front.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { waveGroups } from '../src/sim/waves.js';
import { waveProgress, leadEnemy } from '../src/wavebar.js';
import { run } from './helpers.js';

const wave = () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.ok(applyAction(s, { type: 'startWave' }).ok);
  return s;
};

test('no progress and no front outside a wave', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(waveProgress(s), null);
  assert.equal(leadEnemy(s), null);
});

test('the bar starts empty and fills when enemies are gone', () => {
  const s = wave();
  const total = waveGroups(1, s).reduce((n, g) => n + g.count, 0);
  const p0 = waveProgress(s);
  assert.equal(p0.total, total);
  assert.equal(p0.done, 0);
  assert.equal(p0.share, 0);
  run(s, 6);
  const alive = s.enemies.filter((e) => e.hp > 0);
  assert.ok(alive.length >= 2, 'enemies on the path');
  alive[0].hp = 0; // destroyed
  const p1 = waveProgress(s);
  assert.equal(p1.left, alive.length - 1 + s.spawnQueue.length);
  assert.ok(p1.share > 0 && p1.share < 1);
  assert.equal(p1.done + p1.left, p1.total);
});

test('the front is the alive enemy with the shortest way to its gate', () => {
  const s = wave();
  run(s, 6);
  const alive = s.enemies.filter((e) => e.hp > 0);
  const first = alive.reduce((a, e) => (e.pos > a.pos ? e : a));
  const lead = leadEnemy(s);
  assert.equal(lead.x, first.x);
  assert.equal(lead.y, first.y);
  first.hp = 0; // gone: the next one leads
  const next = leadEnemy(s);
  assert.ok(next.rest > lead.rest - 1e-9);
});

test('the wave button shows the bar and stays tappable during the wave (wiring)', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(main, /ui\.setWave\(p\.left === 1 \? t\('1 Gegner übrig'\) : t\('\{n\} Gegner übrig', \{ n: p\.left \}\), front \? WAVE_RUN\.show : WAVE_RUN\.coming/);
  assert.ok(!/Welle \$\{state\.wave\} läuft/.test(main), 'Clean-Pass: the wave number stands only in the top bar');
  assert.match(main, /const lead = leadEnemy\(state\);/);
  assert.match(ui, /waveBtn\.classList\.toggle\('running'/);
});

test('Art 2026-12-01: the wave card stays fully opaque while dimmed or running', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const rules = css.split('\n').filter((l) => /^\.wave-btn\.(dim|running) \{/.test(l));
  assert.equal(rules.length, 2);
  for (const r of rules) {
    assert.doesNotMatch(r, /opacity/, r);
    assert.match(r, /var\(--bg\)/, 'opaque ground under the panel colour');
    assert.match(r, /box-shadow: none/, 'no glow');
  }
});

test('Art 2026-12-01: during the wave the card is one line (56 px, HUD-Entwurf 09.12.), the start view sits in the free area', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const run = css.split('\n').find((l) => /^\.wave-btn\.running \{/.test(l));
  assert.match(run, /min-height: 56px/);
  assert.match(run, /flex-direction: row/);
  assert.match(css, /\.wave-btn\.running \.wave-bar \{ position: absolute;/);
  const main = readFileSync(new URL('../src/camview.js', import.meta.url), 'utf8'); // Code-Umbau Scheibe 8
  assert.match(main, /if \(!v\.rows\) cam\.y -= \(\(top \+ Math\.min\(barTop, cam\.viewH\)\) \/ 2 - cam\.viewH \/ 2\) \/ cam\.zoom;/);
});

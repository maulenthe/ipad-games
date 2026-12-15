// Art 2026-11-30: a warning never covers the path. On the map it is one short line at the bottom left;
// the full advice stands in the tower panel under „Munition“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { centerOf } from '../src/sim/network.js';
import { frontBreak } from '../src/sim/breach.js';
import { warning, shortDry, actDry } from '../src/hints.js';

const camp = () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.phase = 'wave';
  return s;
};
const tower = (s, type, col, row, status) => {
  const b = makeBuilding(s, type, col, row);
  b.status = status;
  if (status === 'noAmmo') s.waveTime = b.dry = 10; // dry long enough to warn (QA 2026-12-01)
  s.buildings.push(b);
  return b;
};

test('a dry tower gives a short line and names the tower it means', () => {
  const s = camp();
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0; // nothing waits in the HQ: build makers
  tower(s, 'crossbow', 9, 5, 'ok');
  const dry = tower(s, 'crossbow', 8, 10, 'noAmmo');
  const w = warning(s);
  assert.equal(w.short, 'Eine Armbrust ohne Bolzen');
  assert.equal(w.focus, dry.id);
  assert.match(w.text, /Bolzen fehlen\. Baue eine Bolzenwerkstatt\./, 'the full advice stays for the panel (QA 2026-12-01: the missing link)');
  tower(s, 'crossbow', 7, 6, 'noAmmo');
  assert.equal(warning(s).short, '2 Armbrüste ohne Bolzen');
  // SL-041: one sawmill and one workshop make fewer bolts than three crossbows use – the chain comes first,
  // even with bolts in the HQ (same cause as the wave report).
  tower(s, 'sawmill', 11, 7, 'ok');
  tower(s, 'boltshop', 10, 9, 'ok');
  s.buildings.find((b) => b.type === 'hq').store.bolts = 40;
  assert.equal(warning(s).short, '2 Armbrüste ohne Bolzen');
  assert.match(warning(s).act, /Bolzen|Sägewerk|Werkstatt/);
  // Enough makers: bolts waiting in the HQ mean the network is slow.
  tower(s, 'boltshop', 6, 9, 'ok');
  tower(s, 'sawmill', 11, 5, 'ok');
  s.netRev = (s.netRev ?? 0) + 1;
  assert.equal(warning(s).short, 'Netz zu langsam: 2 Armbrüste leer');
});

test('every short line fits one line of the warning (at most 40 characters, measured in the browser)', () => {
  for (const type of ['crossbow', 'mortar', 'flamer', 'tesla']) {
    for (const n of [1, 12]) {
      for (const net of [false, true]) {
        const line = `⚠ ${shortDry(type, n, net)}`;
        assert.ok(line.length <= 40, `${line} (${line.length})`);
      }
    }
  }
});

test('the front break gives a short line and points to a dry tower', () => {
  const s = camp();
  const dry = tower(s, 'crossbow', 9, 5, 'noAmmo');
  const c = centerOf(dry);
  for (let i = 0; i < 3; i++) s.enemies.push({ id: 900 + i, type: 'runner', hp: 10, x: c.x + 1, y: c.y, route: 0, pos: 10 + i });
  const f = frontBreak(s);
  const w = warning(s, f);
  assert.equal(w.kind, 'danger');
  assert.equal(w.short, 'Front bricht: 3 durch');
  assert.match(w.act, /^Baue /, 'the second line says what to build');
  assert.equal(w.focus, dry.id);
});

test('the warning line sits at the bottom left, narrow, and is not under the HUD', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const rule = css.split('}').find((r) => /\n\.alert \{/.test(r));
  assert.ok(rule, '.alert rule');
  assert.match(rule, /bottom:/);
  assert.doesNotMatch(rule, /\btop:/);
  assert.match(rule, /max-width: min\(360px/);
  assert.match(rule, /white-space|height: 44px/);
});

// QA 2026-12-01: the banner shows both lines whole at 1180 × 820 – no „…“ hides the advice.
test('the front line and every action line are short (front ≤ 28, action ≤ 32 characters)', () => {
  for (const n of [1, 9, 99]) {
    const line = `⚠ Front bricht: ${n} durch`;
    assert.ok(line.length <= 28, line);
  }
  for (const type of ['crossbow', 'mortar', 'flamer', 'tesla']) {
    const act = actDry(type);
    assert.ok(act.length <= 32, `${act} (${act.length})`);
  }
  const s = camp();
  s.buildings.find((b) => b.type === 'hq').store.bolts = 40;
  tower(s, 'sawmill', 11, 7, 'ok');
  tower(s, 'boltshop', 10, 9, 'ok');
  tower(s, 'crossbow', 8, 10, 'noAmmo');
  assert.equal(warning(s).act, 'Baue ein Depot nahe den Türmen', 'slow network, far from the HQ: build a depot');
});

// POLISH (QA 08.–14.12.): „⚠ 5× Crossbow empty – 8 enem…“ – each part may take two lines (tests/shot-cut-text.mjs).
test('ui: the warning has two parts, each at most two lines high', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /el\('small', \{\}, warn\.act\)/);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.alert \.alert-t > b, \.alert \.alert-t > small \{ display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;/);
  assert.match(css, /\.info-title b \{ display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;.*hyphens: auto/, '„Säurewer…“: the tower name splits by syllable');
});

// UX-Pass U3 + U4 (Gesellschafter über CEO, 2026-12-03): one diagnosis, one place – the wave preview.
// The map line and the tower panel show only a state; the preview is one line until a tap or a ✗ opens it.
// On Normal and Eisern the preview names problem and place, on Leicht also the build step.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { warning, mapAlert } from '../src/hints.js';
import { showsAdvice, plainCover, coverStep } from '../src/wavebar.js';
import { CONFIG } from '../src/config.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('U3: a bolt shortage gives no line on the map – the advice stands only in the wave preview', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.phase = 'wave';
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0;
  for (const [c, r] of [[8, 10], [7, 6]]) {
    const b = makeBuilding(s, 'crossbow', c, r);
    b.status = 'noAmmo';
    s.waveTime = b.dry = 10;
    s.buildings.push(b);
  }
  const w = warning(s);
  assert.equal(w.kind, 'warn', 'the sim still knows the empty towers (marks on the map, wave report)');
  assert.equal(mapAlert(w), null, 'no map line for empty towers');
  // A breaking front costs lives now: it keeps its state line, without a build step.
  const front = mapAlert({ kind: 'danger', short: 'Front bricht: 4 durch', act: 'Baue ein Sägewerk', focus: 3 });
  assert.equal(front.short, 'Front bricht: 4 durch');
  assert.equal(front.act, null);
  const tip = { kind: 'tip', id: 'x', text: 'Tipp: …' };
  assert.equal(mapAlert(tip), tip);
});

test('U3: the tower panel has no advice box – own state, „Engpass“ as a state, „Ursache zeigen ›“', () => {
  const main = read('src/main.js');
  const ui = read('src/ui.js') + read('src/infopanel.js') + read('src/previewview.js');
  assert.doesNotMatch(main, /panelWarn/);
  assert.match(main, /model = mapAlert\(model\);/);
  assert.match(read('src/feedcause.js'), /out\.row = \[t\('Engpass'\), src\.state, icons, 'warn'\];/);
  assert.match(ui, /class: 'btn pshow hidden', onclick: \(\) => handlers\.onShowCause/);
  assert.doesNotMatch(ui, /panelWarn\.textContent/);
  // „Zeigen“ in the build phase opens the preview – the one place of the cause.
  assert.match(read('src/drytowers.js'), /if \(state\.phase === 'build'\) \{ deps\.ui\(\)\.openPreview\(\); showDryTowers\(\); return; \}/);
});

test('U4: build steps only on Leicht; Normal and Eisern get problem and place', () => {
  assert.equal(showsAdvice('easy'), true);
  assert.equal(showsAdvice('normal'), false);
  assert.equal(showsAdvice('iron'), false);
  for (const d of CONFIG.difficulty.order) assert.equal(typeof showsAdvice(d), 'boolean');
  // The reach hint keeps value, level and front, loses step and idle gold.
  const cover = { seconds: 7, low: true, level: 'low', route: 1, advice: 'crossbow', gold: { gold: 193, towers: 3 }, ammoFix: { cost: 60 }, checked: 'crossbow' };
  const plain = plainCover(cover);
  assert.deepEqual(plain, { seconds: 7, low: true, level: 'low', route: 1 });
  const supply = { ok: false, lives: 3, forecast: true, cause: 'Munition reicht · zu wenig Reichweite (rote Strecke)' };
  assert.deepEqual(coverStep(plain, supply), { advice: null, gold: null }, 'Normal: no tower and no gold advice');
  assert.equal(coverStep(cover, supply).advice, 'crossbow', 'Leicht: the proved step stays');
  assert.equal(plainCover(null), null);
});

test('U4: the preview starts folded, ✗ opens it once per wave, a tap on the head folds it', () => {
  const ui = read('src/ui.js') + read('src/infopanel.js') + read('src/previewview.js');
  const css = read('style.css');
  assert.match(css, /#ui\.preview-folded > \.preview \{ display: none; \}/);
  assert.match(ui, /if \(label !== openFor\) \{ openFor = label; previewOpen = false; \}/);
  assert.match(ui, /if \(verdict\?\.level === 'low' && autoFor !== label\) \{ autoFor = label; previewOpen = true; \}/);
  assert.match(ui, /'aria-label': t\('Vorschau zuklappen'\), onclick: onFold/);
  assert.match(ui, /onFold: \(\) => \{ previewOpen = false; syncMini\(\); \}/);
  // The main sim side: no build step on Normal and Eisern, no trial or duel for it.
  const main = read('src/main.js') + read('src/supplypreview.js') + read('src/forecastrun.js');
  assert.match(main, /if \(!f \|\| !host\.advise\(\)\) return null;/);
  assert.match(main, /(?:const|let) sstep = f\.ok \|\| !tell \? null : supplyStep\(st, f\);/);
});

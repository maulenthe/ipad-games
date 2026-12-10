// U5 „Ruhe im Bild“ (Gesellschafter 03.12.): the tower panel shows per upgrade path only the button with its
// price, the headline (before → after) and one Wirkung line. „je Gold“ is gone from every panel (the ratio
// stays internal for advice, bots and tests); other values and the chain demand wait behind „Details“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { upgradeValue } from '../src/sim/towers.js';

const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/uiparts.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/infopanel.js', import.meta.url), 'utf8');
const en = readFileSync(new URL('../src/lang/en.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

test('„je Gold“ steht in keinem Panel mehr (Deutsch und Englisch)', () => {
  assert.ok(!/t\('je Gold/.test(ui), 'kein Text „je Gold“ in ui.js');
  assert.ok(!/PER_GOLD_NOTE|hasPerGold|pergold/.test(ui), 'kein Abzeichen, keine Legende');
  assert.ok(!/je Gold|per gold/.test(en), 'keine englischen Reste');
  assert.ok(!/\.pergold/.test(css));
});

test('„je Gold“ bleibt intern berechnet (Rat, Bots, Tests)', () => {
  const v = upgradeValue('crossbow', [0, 0], 0);
  assert.ok(Number.isFinite(v.perGold) && v.perGold > 0);
  assert.ok(CONFIG.buildings.crossbow.cost > 0);
});

test('Ausbau-Pfad kurz: Zusatzwerte und Kettenbedarf nur mit „Details“', () => {
  assert.match(css, /\.paths\.brief \.dchips, \.paths\.brief \.upchain \{ display: none; \}/);
  assert.match(ui, /model\.tower && !detailsOpen \? ' brief' : ''/, 'geschlossen beim Öffnen des Panels');
  assert.match(ui, /querySelector\('\.paths'\)\?\.classList\.toggle\('brief', !detailsOpen\)/, '„Details“ schaltet mit');
  // „Wirkung“, bar and „+69 %“ in one line.
  assert.match(ui, /el\('span', \{ class: 'dpct' \}/);
  assert.ok(!/dbar-row/.test(ui));
});

test('Ausbauwerte mit einer Nachkommastelle', () => {
  assert.match(ui, /const DEC = new Intl\.NumberFormat\(LOCALE, \{ maximumFractionDigits: 1 \}\)/);
});

test('Hauptwert als ganze Zahl ab 10, darunter eine Nachkommastelle', async () => {
  const { num } = await import('../src/ui.js');
  assert.equal(num(70.2), '70');
  assert.equal(num(42), '42');
  assert.equal(num(9.45), '9,5');
  assert.equal(num(0), '0');
});

test('Jeder Ausbau ohne Zahlenwert hat eine kurze Wirkungszeile (Deutsch und Englisch)', async () => {
  const { upgradeDelta, nextTier } = await import('../src/sim/towers.js');
  const { EN } = await import('../src/lang/en.js');
  for (const [type, b] of Object.entries(CONFIG.buildings)) {
    if (!b.paths) continue;
    b.paths.forEach((p, i) => p.tiers.forEach((tier, level) => {
      const ups = i ? [0, level] : [level, 0];
      const d = upgradeDelta(type, ups, i);
      if (d && d.rows.length) return;
      assert.ok(tier.effect && tier.effect.length <= 24, `${type} ${tier.name}: effect`);
      assert.equal(nextTier({ type, ups }, i).effect, tier.effect);
      const en = EN.config.buildings[type].paths[i].tiers[level];
      assert.ok(en.effect && en.effect.length <= 28, `${type} ${tier.name}: effect (EN)`);
    }));
  }
});

test('Turm-Kopf: Name, Zustand, Abriss, ✕ – „Vorrang“ hinter „Details“, aktiv als ★ am Namen', () => {
  assert.ok(!/\.\.\.\(prio \? \[prio\] : \[\]\)/.test(ui), '„Vorrang“ nicht im Kopf');
  assert.match(ui, /el\('div', \{ class: 'prio-row' \}/);
  assert.match(ui, /prioRow, target,?[\s\S]{0,120}?\)/); // QA-Spaß 05.12.: the „Netz“ hint may follow the target row
  assert.match(ui, /class: 'prio-mark'/);
});

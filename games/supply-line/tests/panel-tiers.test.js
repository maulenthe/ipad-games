// QA 2026-12-02: the tower panel fits at 1180×820 in every tier (0/0, II/0, II/I, II/II). A path at its top tier
// becomes a strip, the open path takes the full width; „Ziel“ stands in its button row; „Verbrauch“ is a small
// line right under „Munition“ with both words in one row.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const open = { next: { name: 'X' } };
const done = { next: null, note: 'Höchste Stufe erreicht' };

test('pathLayout: exactly one finished path makes a strip and a full-width card', async () => {
  const { pathLayout } = await import('../src/ui.js');
  assert.deepEqual(pathLayout([open, open]), { one: false, done: [false, false], wide: [false, false] });
  assert.deepEqual(pathLayout([done, open]), { one: true, done: [true, false], wide: [false, true] });
  assert.deepEqual(pathLayout([open, done]), { one: true, done: [false, true], wide: [true, false] });
  assert.deepEqual(pathLayout([done, done]), { one: false, done: [false, false], wide: [false, false] });
});

test('the strip says „Höchste Stufe“ in one line', () => {
  assert.equal(CONFIG.panel.doneNote, 'Höchste Stufe');
  const css = read('style.css');
  assert.match(css, /\.paths\.one \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  assert.match(css, /\.path\.wide > \.deltas \{ grid-column: 2;/);
  // CEO 06.12. (Meisterstück, 4 nodes) and SL-Lead 15.12. (HQ „Netzradius 5 Felder · Durchsatz 10 Güter/s“ ran out of
  // the panel on Messingküste, Hafenfestung, Frostsee): the end text wraps when it needs to, „Höchste Stufe“ still fits.
  assert.match(css, /\.path\.done \.muted \{[^}]*min-width: 0;[^}]*white-space: normal/);
});

test('„Ziel“ in the button row, „Verbrauch“ as a small line under „Munition“', () => {
  const ui = read('src/ui.js') + read('src/infopanel.js');
  assert.match(ui, /class: `seg target\$\{[^}]*\}` \}, el\('span', \{ class: 'ctl-label' \}, t\('Ziel'\)\)/);
  const all = read('src/infomodel.js');
  const main = all.slice(all.indexOf('const ts = towerStats(b);'));
  const mun = main.indexOf("lines.push([t('Munition')");
  const use = main.indexOf("lines.push([t('Verbrauch')");
  // Netz verständlich Teil 4: the row „Nachschub“/„Engpass“ comes from feedcause.js (feed.row).
  const sup = main.indexOf('if (feed?.row) lines.push(feed.row);');
  assert.ok(mun > 0 && mun < use && use < sup, 'Munition, then Verbrauch, then Nachschub');
  assert.match(main, /t\('zuletzt \{n\}\/min · \{most\}', \{ n: fmtNum\(Math\.round\(used\)\), most \}\), null, 'use'\]/);
  assert.match(read('style.css'), /\.line\.use b \{[^}]*white-space: nowrap/);
});

// QA 2026-12-02 (rest): with the row „Engpass“ the panel at 0/0 scrolled by about 20 px, and a two-line tower
// state („Bolzen unterwegs“, „Keine Bolzen. Prüfe den Nachschub!“) made the head taller.
test('a bottleneck replaces the route row with one short row „Engpass · HQ ausgelastet“ (UX-Pass U3: state, no step)', async () => {
  const { supplyText } = await import('../src/netplan.js');
  const hq = { type: 'hq' };
  const depot = { type: 'depot' };
  assert.equal(supplyText({ src: hq, depots: [hq], bottleneck: hq, level: 'full' }).short, 'HQ ausbauen');
  assert.equal(supplyText({ src: hq, depots: [hq, depot], bottleneck: depot, level: 'busy' }).short, 'Depot ausbauen');
  assert.equal(supplyText({ src: hq, depots: [hq], bottleneck: null, level: 'ok' }).short, null);
  const all = read('src/infomodel.js');
  const main = all.slice(all.indexOf('const ts = towerStats(b);'));
  assert.equal(supplyText({ src: hq, depots: [hq], bottleneck: hq, level: 'busy' }).state, 'HQ ausgelastet');
  assert.equal(supplyText({ src: hq, depots: [hq, depot], bottleneck: depot, level: 'full' }).state, 'Depot überlastet');
  // Netz verständlich Teil 4: one model (feedcause.js) – a busy node gives the row „Engpass“ with the state, amber.
  assert.match(read('src/feedcause.js'), /out\.row = \[t\('Engpass'\), src\.state, icons, 'warn'\];/);
});

// Netz verständlich (04.12.): „Kein Weg zum HQ“ = 15. Since U5 „Vorrang“ stands in the details, the head has room
// (screenshot 1180×820: name, state, „Abriss“ and ✕ in one row).
test('every tower state fits in one line of the panel head (at most 15 characters)', () => {
  const src = read('src/infomodel.js');
  const row = src.match(/^ {2}tower: \{(.+)\},$/m)[1];
  const texts = [...row.matchAll(/\[t\('([^']+)'\), '\w+'\]/g)].map((m) => m[1]);
  assert.equal(texts.length, 5);
  for (const t of texts) {
    assert.ok(t.length <= 15, `${t} ist zu lang`);
    assert.ok(!t.includes('{'), `${t} hat einen Platzhalter`);
  }
});

// POLISH (QA 09.12., Polarnacht): „Top level reached“ named no stage, „🔒 Forschung 320 Gold“ no research.
test('a finished path names its stage, a locked tier 3 names the research', () => {
  const model = read('src/infomodel.js');
  assert.match(model, /t\('\{name\} ✓ · höchste Stufe', \{ name: p\.tiers\[level - 1\]\?\.name/);
  assert.match(model, /lockPrice\(CONFIG\.tech\.nodes\[U\.tier3Tech\]\.name/);
  assert.match(read('src/infopanel.js'), /layout\.done\[i\] && p\.state !== 'max' \? CONFIG\.panel\.doneNote : p\.note/);
  assert.match(CONFIG.tech.nodes.masterwork.desc, /Jeder Turm/, 'all six towers, not four lines');
});

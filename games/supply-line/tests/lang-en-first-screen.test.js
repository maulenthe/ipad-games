// QA 2026-12-03: German remnants on the first screen in English (RP chip, wave button, Skip, gate signs).
// Own file = own process with ?lang=en.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.location = { search: '?lang=en', href: 'http://x/?lang=en' };
const { CONFIG } = await import('../src/config.js');
const { t } = await import('../src/i18n.js');
const { gateName, entryName } = await import('../src/gatesign.js');

const GERMAN = /[äöüÄÖÜß]|\b(und|der|die|das|mit|von|sonst|steht|rufen|Welle|Gegner|Tor|Anmarsch|FP)\b/;
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('research points read RP in the top bar, the research button and the end window', () => {
  assert.equal(t('{n} FP', { n: 49 }), '49 RP');
  assert.equal(t('{n} erforscht · {fp} FP', { n: 3, fp: 120 }), '3 researched · 120 RP');
  // No hand-built „N FP“ string is left in the code.
  for (const f of ['main.js', 'ui.js']) assert.doesNotMatch(src(f), /\} FP`/, f);
});

test('the wave button speaks English in every phase', () => {
  const texts = [
    t('Welle {n} rufen', { n: 2 }), `${t('+{gold} Gold', { gold: 34 })} · ${t('Arsenal: {goods}', { goods: 'Bolts ✓ · Coils 3/48' })} · ${t('wartet auf dich')}`,
    t('sonst in {time}', { time: '0:20' }), t('Zuerst lesen ›'), t('{n} Gegner übrig', { n: 12 }),
    t('Vordersten zeigen ›'), t('Sie kommen gleich'), t('Endlos bis Welle {n}', { n: 30 }), t('Sieg'), t('Niederlage'),
    t('Statistik zeigen'), t('Welle {n}', { n: 2 }), t('Überspringen'),
  ];
  for (const s of texts) assert.doesNotMatch(s, GERMAN, s);
  assert.equal(texts[0], 'Call wave 2');
  assert.equal(texts[1], '+34 gold · Arsenal: Bolts ✓ · Coils 3/48 · waits for you');
  const main = src('main.js');
  assert.doesNotMatch(main, /`Welle \$\{state\.wave \+ 1\} rufen`|'wartet auf dich'[^)]|`\$\{p\.left\} Gegner übrig`/);
  assert.ok(src('coachview.js').includes("t('Überspringen')"));
});

test('gate and approach signs carry English names on every map', () => {
  assert.equal(CONFIG.gateSign.name, 'Gate');
  assert.equal(CONFIG.gateSign.entryName, 'Approach');
  for (const [id, m] of Object.entries(CONFIG.maps)) {
    for (const p of m.piers ?? []) assert.doesNotMatch(`${p.name} ${p.short}`, GERMAN, id);
    for (const g of m.gateNames ?? []) assert.doesNotMatch(g, GERMAN, id);
    assert.doesNotMatch(gateName(m, 0), GERMAN, id);
    for (let r = 0; r < (m.piers?.length ?? 1); r++) assert.doesNotMatch(entryName(m, r), GERMAN, id);
  }
  assert.equal(CONFIG.maps.eisenkessel.gateNames[1], 'South gate');
});

test('the tutorial gate spot uses the gate name of CONFIG', () => {
  assert.ok(src('coachview.js').includes("el('span', {}, `♥ ${CONFIG.gateSign.name}`)"));
  assert.doesNotMatch(src('ui.js'), /'♥ Tor'/);
});

test('the „new“ badges in the wave preview and the end window go through t()', () => {
  assert.equal(t('neu'), 'new');
  assert.doesNotMatch(src('ui.js'), /\}, 'neu'\)/);
});

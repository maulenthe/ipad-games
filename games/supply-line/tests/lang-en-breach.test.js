// CEO 2026-12-03 (English step 10): the box „Breach“ in the end screen. Own file = own process with ?lang=en.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.location = { search: '?lang=en', href: 'http://x/?lang=en' };
const { createState } = await import('../src/sim/state.js');
const { makeBuilding } = await import('../src/sim/buildings.js');
const { breachReport, fixStep } = await import('../src/sim/breach.js');
const { ensureStats, mergeIdle, idleStep } = await import('../src/sim/stats.js');
const { ammoBalance, fixAdvice } = await import('../src/sim/supply.js');
const { breachStep, breachFire } = await import('../src/netplan.js');

const GERMAN = /[äöüÄÖÜß]|\b(und|der|die|das|mit|von|nach|Welle|Gegner|Leben|Turm|Türme|Deine|Dein|Baue|zu wenig|Durchbruch|Strecke|Netz|übrig)\b/;
const english = (r) => {
  for (const s of [r.title, r.text, r.cause, r.act].filter(Boolean)) assert.doesNotMatch(s, GERMAN, s);
};
const camp = (mapId = 'kohlental') => createState(1, mapId, 'normal', 'campaign');
const tower = (s, col, row, status = 'ok') => {
  const b = makeBuilding(s, 'crossbow', col, row);
  b.status = status;
  s.buildings.push(b);
  return b;
};

test('no tower, missing link and slow supply speak English', () => {
  const none = breachReport(camp());
  assert.equal(none.title, 'Breach: no tower');
  english(none);
  const s = camp();
  tower(s, 9, 5, 'noAmmo');
  tower(s, 12, 5, 'noAmmo');
  tower(s, 15, 5);
  english(breachReport(s));
  s.buildings.push(makeBuilding(s, 'boltshop', 11, 8));
  s.netRev = (s.netRev ?? 0) + 1;
  const link = breachReport(s);
  assert.match(link.text, /^You have no sawmill\. Your crossbows had no bolts \(wood missing\)\./, link.text);
  english(link);
  s.buildings.push(makeBuilding(s, 'sawmill', 11, 7));
  s.netRev++;
  const slow = breachReport(s);
  assert.match(slow.text, /^2 of 3 towers ran dry/);
  english(slow);
  english(breachStep(s, slow));
});

test('a chain too small: the measured step in English, the title names the good', () => {
  const s = camp();
  const ids = [];
  for (let i = 0; i < 8; i++) ids.push(tower(s, 6 + i * 2, 5).id);
  s.buildings.push(makeBuilding(s, 'boltshop', 11, 8), makeBuilding(s, 'sawmill', 11, 7));
  s.netRev = (s.netRev ?? 0) + 1;
  s.wave = 7;
  ensureStats(s).waveDry = {};
  s.stats.history.push({ wave: 7, towerTime: 100, readyTime: 40, dry: { id: ids[0], list: ids.map((id) => ({ id, secs: 20 })) } });
  const bal = ammoBalance(s, 'crossbow');
  const fix = fixAdvice(s, 'bolts', bal.made, bal.need);
  const r = breachReport(s);
  assert.equal(r.title, 'Breach: Bolts missing', 'POLISH (QA 12.12.): the words of the preview');
  assert.match(r.text, /^8 of 8 towers ran dry in wave 7\. Build /, r.text);
  assert.ok(r.text.endsWith(fixStep(fix.text, 'Bolts')), r.text);
  english(r);
  english(breachFire(r, { text: 'Build one more crossbow at the path', type: 'crossbow' }));
});

test('fixStep turns the English advice into one step', () => {
  assert.equal(fixStep('Not enough bolts: +6 sawmills, +3 workshops (315 gold).', 'Bolts'), 'Build +6 sawmills, +3 workshops (315 gold).');
  assert.equal(fixStep('Not enough bolts: build a sawmill.', 'Bolts'), 'Build a sawmill.');
  assert.equal(fixStep('Build a depot.', 'Bolts'), 'Build a depot.');
});

test('range and firepower with free gold: one English line', () => {
  const s = createState(1, 'kupferschlucht', 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  hq.col = 0; hq.row = 0;
  s.buildings.push(makeBuilding(s, 'crossbow', 2, 0));
  s.netRev = (s.netRev ?? 0) + 1;
  s.gold = 347;
  const range = breachReport(s);
  assert.equal(range.title, 'Breach: too little range');
  assert.match(range.text, /You still had 347 gold left\. First build a depot toward the red stretch, then towers there\.$/);
  english(range);
  const merged = mergeIdle(range, { gold: 347, towers: 3, limited: false });
  assert.match(merged.text, /First build a depot toward the red stretch, then 3 crossbows there – you had 347 gold left\.$/);
  assert.doesNotMatch(merged.text, GERMAN);
  const power = { reason: 'power', cause: 'x', act: 'Upgrade towers or build more towers.' };
  for (const idle of [{ towers: 1 }, { towers: 4, capped: true }, { towers: 4, limited: true }]) {
    assert.doesNotMatch(idleStep(power, idle), GERMAN);
  }
  assert.equal(idleStep(power, { towers: 4 }), 'Build 4 crossbows right at the path or upgrade towers');
});

test('breach.js builds no German text by hand', () => {
  const src = readFileSync(new URL('../src/sim/breach.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('export function fixStep('), src.indexOf('export function frontBreak('));
  const hits = [...body.matchAll(/(?<!\bt\()['`]([A-ZÄÖÜ][^'`$]{2,})['`]/g)].map((m) => m[1]).filter((x) => GERMAN.test(x));
  assert.deepEqual(hits, []);
});

test('QA 2026-12-04: empty forests on Ausgeschöpft → English whole sentences, no „undefined“', () => {
  const s = camp('ausgeschoepft');
  const hq = s.buildings.find((b) => b.type === 'hq');
  const saw = makeBuilding(s, 'sawmill', hq.col + 3, hq.row + 3);
  saw.status = 'depleted';
  s.buildings.push(saw, makeBuilding(s, 'boltshop', hq.col - 3, hq.row));
  tower(s, hq.col + 2, hq.row, 'noAmmo').ammo = 0;
  s.netRev = (s.netRev ?? 0) + 1;
  s.lives = 0;
  const r = breachReport(s);
  assert.doesNotMatch(r.text, /undefined/);
  assert.match(r.text, /^The forests at your network are empty\. .*Tear down the empty works/);
  english(r);
});

test('English: the Vorrang defeat (QA 06.12., Frostsee) has no German words', async () => {
  const { steerText } = await import('../src/sim/breach.js');
  const r = steerText(camp('frostsee'), { maker: 'flakworks', taker: 'foundry', input: 'iron' }, 'Head.', true);
  english({ title: r.title, text: r.text.replace('Head. ', '') });
  assert.match(r.text, /the flak works got too little iron: the foundry comes first\. Before air waves, tap the flak works and give it ★ priority\./i);
});

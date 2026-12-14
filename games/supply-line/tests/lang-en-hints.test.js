// CEO 2026-12-03 (English step 4): tips and warnings in English. Own file = own process with ?lang=en.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.location = { search: '?lang=en', href: 'http://x/?lang=en' };
const { CONFIG } = await import('../src/config.js');
const { createState } = await import('../src/sim/state.js');
const { makeBuilding } = await import('../src/sim/buildings.js');
const { warning, shortDry, actDry, tipCandidates, bannerFor, newEnemyText } = await import('../src/hints.js');
const { linkAdvice, fixAdvice } = await import('../src/sim/supply.js');
const { counterTip, counterShort } = await import('../src/sim/stats.js');
const { dryStep, depotAdvice, supplyText, gainLabel } = await import('../src/netplan.js');

const GERMAN = /[äöüÄÖÜß„]|\b(und|der|die|das|mit|von|pro|nur|auf|baue|Baue|Welle|Feld|Felder|Gold|ein|eine|Netz|Türme)\b/;
const english = (text, what) => assert.doesNotMatch(String(text), GERMAN, `${what}: ${text}`);

const dryState = () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.phase = 'wave';
  s.waveTime = CONFIG.dryWarning.minDry;
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0;
  const b = makeBuilding(s, 'crossbow', 9, 5);
  b.status = 'noAmmo';
  b.dry = CONFIG.dryWarning.minDry;
  s.buildings.push(b);
  return s;
};

test('the dry warning on the map is English', () => {
  const w = warning(dryState());
  assert.equal(w.short, 'One crossbow without bolts');
  english(w.text, 'text');
  english(w.act, 'act');
  assert.match(w.text, /^⚠ One crossbow has no bolts\. /);
  assert.equal(shortDry('crossbow', 3), '3 crossbows without bolts');
  assert.equal(shortDry('crossbow', 1, true), 'Network too slow: 1 crossbow empty');
  assert.equal(shortDry('flamer', 2, true), 'Network too slow: 2 flamethrowers empty');
  english(actDry('mortar'), 'actDry');
});

test('the banner „front breaking“ is English', () => {
  const s = dryState();
  const tower = s.buildings.find((b) => b.type === 'crossbow');
  const w = warning(s, { type: 'crossbow', enemies: 3, towers: [tower.id], offline: true });
  assert.equal(w.short, 'Front breaking: 3 through');
  assert.match(w.text, /^⚠ Front breaking: 3 enemies walk past empty crossbows\. These towers lie outside the network\./);
  assert.equal(w.act, 'Build a depot near the towers');
});

test('every tip of every map is English', () => {
  for (const mapId of CONFIG.campaign.order) {
    const s = createState(1, mapId, 'normal', 'campaign');
    for (const tip of tipCandidates(s)) english(tip.text, `${mapId} ${tip.id}`);
    for (const [k, v] of Object.entries(CONFIG.maps[mapId].where)) english(v, `${mapId}.where.${k}`);
    const banner = bannerFor(s);
    if (banner) assert.match(banner.text, /^Tip: /);
  }
});

test('chain advice: missing link, too little, depot, node – English with a and an', () => {
  const link = linkAdvice({ good: 'wood', maker: 'sawmill', offline: false });
  assert.equal(link.act, 'Build a sawmill for wood');
  assert.equal(link.text, 'Wood missing. Build a sawmill on a forest tile.');
  assert.equal(link.none, 'You have no sawmill.');
  assert.equal(linkAdvice({ good: 'ore', maker: 'mine', offline: false }).build, 'Build an ore mine on an ore tile.');
  const off = linkAdvice({ good: 'bolts', maker: 'boltshop', offline: true });
  assert.equal(off.act, 'Build a depot at the workshop');
  english(off.text, 'offline');
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const fix = fixAdvice(s, 'bolts', 10, 60);
  english(fix.hint, 'fix.hint');
  english(fix.act, 'fix.act');
  assert.ok(fix.act.length <= 32, fix.act);
  english(depotAdvice(s), 'depotAdvice');
  const st = supplyText({ src: { type: 'boltshop' }, depots: [{ type: 'hq' }], bottleneck: { type: 'hq' }, level: 'full' });
  assert.equal(st.source, 'Workshop · via the HQ');
  assert.equal(st.bottleneck, 'HQ overloaded · upgrade HQ');
  english(gainLabel({ connected: true, count: 14, pathSpots: 3, resources: { ore: 2 }, newResources: ['ore'], online: [{ tower: true }] }), 'gainLabel');
  // POLISH (QA 09.12., Frostsee W9): „+1 Felder“ – one tile is singular.
  assert.match(gainLabel({ connected: true, count: 1, pathSpots: 0, resources: {}, newResources: [], online: [] }), /^\+1 tile\b/);
  assert.equal(dryStep(s, 'crossbow', [], true).text, 'These towers lie outside the network. Build a depot near them.');
});

test('counter advice and the new-enemy line are English', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  for (const type of Object.keys(CONFIG.enemies)) {
    english(counterTip(s, type), `counterTip ${type}`);
    english(counterShort(s, type), `counterShort ${type}`);
    english(`${CONFIG.enemies[type].name} ${CONFIG.enemies[type].hint}`, `enemy ${type}`);
  }
  assert.match(newEnemyText(s, 'beetle', 7), /^New in wave 7: Armored beetle\. Armor: −4 damage per hit\. /);
});

// Probe „Forschung mit Weiche“ (Gesellschafter 03.12., „Forschung vertiefen“), rolled out to maps 2–15 (CEO 05.12.).
// CEO 16.12. („Forschung: jeder Knoten hat einen Grund“, tests/tech-pick.mjs): the six nodes no bot ever picked are gone.
// One switch is left (Schnellträger or Lastkarren); Fließband, Weitblick and Umschlaghalle are plain nodes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { techAllowed, checkResearch, closedBy, recipeTime, techCost, missingReqs, switchLadder } from '../src/sim/tech.js';
import { talentMul, talentAdd } from '../src/sim/talents.js';
import { techDelta, ladderText } from '../src/techdelta.js';
import { hasTechIcon } from '../src/icons.js';
import { SWITCHES } from '../src/switches.js';

const N = CONFIG.tech.nodes;
const GONE = ['labWing', 'hardCore', 'workshop', 'piecework', 'farReach', 'drillYard', 'spareAmmo'];
const hafen = () => {
  const s = createState(1, 'hafenfestung', 'normal', 'campaign');
  s.fp = 5000;
  return s;
};

test('CEO 16.12.: the never picked nodes are gone, one switch is left', () => {
  for (const id of GONE) assert.equal(N[id], undefined, id);
  const pairs = Object.keys(N).filter((id) => N[id].pair).sort();
  assert.deepEqual(pairs, ['bigCarts', 'fastCarts']);
  assert.equal(N.fastCarts.pair, 'bigCarts');
  assert.equal(N.bigCarts.pair, 'fastCarts');
  for (const id of Object.keys(N)) for (const r of N[id].requires) assert.ok(N[r], `${id} needs ${r}, which exists`);
  for (const id of SWITCHES) {
    assert.ok(N[id].probe && N[id].fx && N[id].desc && hasTechIcon(id), id);
  }
});

test('the probe nodes stand on maps 2–15 only', () => {
  const h = hafen();
  for (const id of SWITCHES) assert.ok(techAllowed(h, id), `${id} on Hafenfestung`);
  const k = createState(1, 'kohlental', 'normal', 'campaign');
  const free = createState(1, 'kohlental', 'normal', 'free');
  for (const id of SWITCHES) {
    assert.equal(techAllowed(k, id), false, `${id} not on Kohlental`);
    assert.equal(techAllowed(free, id), false, `${id} not in free play (endless balance stays)`);
  }
  assert.ok(techAllowed(free, 'masterwork'), 'free play keeps the full old tree');
});

test('one side of the switch closes the other; the plain nodes close nothing', () => {
  const s = hafen();
  assert.ok(checkResearch(s, 'fastCarts').ok, 'QA-Spaß 04.12.: the switch needs no predecessor');
  assert.ok(applyAction(s, { type: 'research', node: 'fastCarts' }).ok);
  assert.equal(closedBy(s, 'bigCarts'), 'fastCarts');
  const c = checkResearch(s, 'bigCarts');
  assert.equal(c.ok, false);
  assert.equal(c.reason, 'Weiche: Du hast „Schnellträger“ gewählt');
  for (const id of ['assembly', 'farSight']) assert.ok(applyAction(s, { type: 'research', node: id }).ok, id);
  assert.ok(applyAction(s, { type: 'research', node: 'bigHall' }).ok);
  assert.ok(applyAction(s, { type: 'research', node: 'doubleShift' }).ok, 'Fließband and Doppelschicht stack');
});

test('Umschlaghalle opens after either side of the switch', () => {
  for (const side of ['fastCarts', 'bigCarts']) {
    const s = hafen();
    const c = checkResearch(s, 'bigHall');
    assert.equal(c.ok, false);
    assert.equal(c.reason, 'Erforsche zuerst: Schnellträger oder Lastkarren');
    assert.ok(applyAction(s, { type: 'research', node: side }).ok);
    assert.deepEqual(missingReqs(s, 'bigHall'), [], `${side} opens Umschlaghalle`);
  }
  assert.deepEqual(missingReqs(hafen(), 'reserve'), ['ammoEff'], 'old nodes still need all prerequisites');
});

test('the effects reach the rules', () => {
  const s = hafen();
  const shop = { type: 'boltshop' };
  const before = recipeTime(s, shop);
  s.tech.assembly = true;
  assert.ok(Math.abs(recipeTime(s, shop) - before / 1.2) < 1e-9, 'Fließband: factories 20 % faster');
  assert.equal(recipeTime(s, { type: 'lab' }), recipeTime(hafen(), { type: 'lab' }), 'labs keep their pace');
  s.tech = { fastCarts: true };
  assert.equal(talentMul(s, 'carrierSpeed'), 1.3);
  assert.equal(talentMul(s, 'throughput'), 1.3, 'SL 1.1 Punkt 5: carriers back sooner – depots move more');
  s.tech = { bigCarts: true };
  assert.equal(talentMul(s, 'carry'), 2);
  assert.equal(talentMul(s, 'carrierSpeed'), 0.8, 'Lastkarren walk slower');
  s.tech = { farSight: true };
  assert.equal(talentAdd(s, 'range'), 0.5);
  s.tech = { fastCarts: true, bigHall: true };
  assert.ok(Math.abs(talentMul(s, 'throughput') - 1.3 * 1.4) < 1e-9, 'Schnellträger and Umschlaghalle multiply');
  s.tech = {};
  assert.equal(talentMul(s, 'damage'), 1, 'no research, no effect');
});

test('the tree shows before → after in this match', () => {
  const s = hafen();
  const v = CONFIG.logistics.carrierSpeed;
  assert.deepEqual(techDelta(s, 'fastCarts').map((r) => r.label), ['Träger', 'Durchsatz Depot II']);
  assert.deepEqual(techDelta(s, 'fastCarts')[0], { label: 'Träger', before: `${v} Felder/s`, after: `${(v * 1.3).toLocaleString('de-DE')} Felder/s` });
  assert.deepEqual(techDelta(s, 'bigCarts').map((r) => r.label), ['Träger', 'Güter je Fahrt']);
  assert.deepEqual(techDelta(s, 'bigCarts')[1], { label: 'Güter je Fahrt', before: '1', after: '2' });
  assert.equal(techDelta(s, 'farSight')[0].label, 'Reichweite Armbrust');
  assert.equal(techDelta(s, 'bigHall')[0].label, 'Durchsatz Depot II');
  assert.equal(techDelta(s, 'assembly')[0].label, 'Takt Werkstatt');
  assert.equal(techDelta(s, 'doubleShift')[0].label, 'Takt Werkstatt', 'QA 12.12.: Doppelschicht shows its cycle (and on finite fields the field that runs dry first)');
});

test('every node costs its own price; the head names the price of the open switch', () => {
  const s = hafen();
  for (const id of SWITCHES) assert.equal(techCost(s, id), N[id].cost, id);
  assert.deepEqual(switchLadder(s), [100], 'before the choice');
  assert.ok(applyAction(s, { type: 'research', node: 'bigCarts' }).ok);
  assert.equal(techCost(s, 'bigCarts'), 100, 'a researched node keeps its price');
  assert.deepEqual(switchLadder(s), [], 'chosen: nothing left to plan');
  assert.deepEqual(switchLadder(createState(1, 'kohlental', 'normal', 'campaign')), [], 'no switch, no ladder');
  s.fp = 50;
  assert.match(checkResearch(s, 'assembly').reason, /100/);
  assert.equal(ladderText([100, 220, 340], 16, 21), 'Nächste Weiche 100 FP · danach 220 · 340 – bei +21/min in ~4 Min.');
  assert.equal(ladderText([700], 800, 21), 'Nächste Weiche 700 FP – jetzt möglich');
  assert.equal(ladderText([], 0, 5), '');
});

test('the switch keeps its own row below the branch; the plain nodes sit in the row of their prerequisites', async () => {
  const { offeredDepth } = await import('../src/techview.js');
  const offered = new Set(CONFIG.maps.hafenfestung.campaign.tech);
  const depth = (id) => offeredDepth(id, N, offered);
  assert.equal(depth('fastCarts'), 1);
  assert.equal(depth('bigCarts'), 1);
  assert.equal(depth('bigHall'), 2);
  assert.equal(depth('assembly'), 0);
  assert.equal(depth('farSight'), 0);
});

test('QA-Spaß 04.12.: with an early lab the first node falls in wave 6–8 and shapes the rest of the match', async () => {
  const { playBot } = await import('./helpers.js');
  const { ALL_H } = await import('./bots-hafen.js');
  const rest = ALL_H.slice(11).filter((o) => o[0] !== 'lab');
  let at = 0;
  const s = playBot([...ALL_H.slice(0, 11), ['lab', 18, 14], ['research', 'farSight'], ...rest],
    { mapId: 'hafenfestung', rules: 'campaign', spend: true, onWave: (st) => { if (st.tech.farSight && !at) at = st.wave; } });
  assert.equal(s.phase, 'won');
  assert.ok(at >= 6 && at <= 8, `Weitblick after wave ${at}`); // without it this build falls in W22
});

test('balance: one lab reaches the switch and the plain nodes of the longer match; the main bot still wins', async () => {
  const { playBot } = await import('./helpers.js');
  const { ALL_H, stormReact } = await import('./bots-hafen.js');
  const { waveGroups } = await import('../src/sim/waves.js');
  const s = playBot([...ALL_H, ...['bigCarts', 'assembly', 'bigHall'].map((n) => ['research', n])], { mapId: 'hafenfestung', rules: 'campaign', spend: true,
    each: stormReact(waveGroups, applyAction) }); // probe „Sturm auf ein Tor“: the main bot reads the preview
  assert.equal(s.phase, 'won');
  assert.ok(s.lives >= 13, `${s.lives} lives`);
  assert.ok(s.tech.bigCarts && s.tech.assembly && s.tech.bigHall, 'one lab reaches all three');
});

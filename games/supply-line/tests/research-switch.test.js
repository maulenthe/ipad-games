// Probe „Forschung mit Weiche“ (Gesellschafter 03.12., „Forschung vertiefen“), map 10 „Hafenfestung“: each branch has
// a switch – research one of two nodes, the other closes. The effects use the keys of the Kommandant, the tree shows
// before → after.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { techAllowed, checkResearch, closedBy, recipeTime, ammoUse, techCost } from '../src/sim/tech.js';
import { talentMul, talentAdd } from '../src/sim/talents.js';
import { techDelta } from '../src/techdelta.js';
import { hasTechIcon } from '../src/icons.js';

const PROBE = ['assembly', 'labWing', 'fastCarts', 'bigCarts', 'hardCore', 'farSight'];
const hafen = () => {
  const s = createState(1, 'hafenfestung', 'normal', 'campaign');
  s.fp = 5000;
  return s;
};

test('the switch nodes come in pairs, on the probe map only', () => {
  for (const id of PROBE) {
    const n = CONFIG.tech.nodes[id];
    assert.equal(CONFIG.tech.nodes[n.pair].pair, id, `${id} pairs back`);
    assert.deepEqual(n.requires, CONFIG.tech.nodes[n.pair].requires, 'both sides need the same node');
    assert.equal(n.branch, CONFIG.tech.nodes[n.pair].branch);
    assert.ok(hasTechIcon(id), `${id} has an icon`);
    assert.ok(n.desc && n.fx);
  }
  const h = hafen();
  for (const id of PROBE) assert.ok(techAllowed(h, id), `${id} on Hafenfestung`);
  const k = createState(1, 'kohlental', 'normal', 'campaign');
  const free = createState(1, 'kohlental', 'normal', 'free');
  for (const id of PROBE) {
    assert.equal(techAllowed(k, id), false, `${id} not on Kohlental`);
    assert.equal(techAllowed(free, id), false, `${id} not in free play (endless balance stays)`);
  }
  assert.ok(techAllowed(free, 'masterwork'), 'free play keeps the full old tree');
});

test('one side of a switch closes the other', () => {
  const s = hafen();
  assert.ok(checkResearch(s, 'assembly').ok, 'QA-Spaß 04.12.: a switch needs no predecessor');
  assert.ok(checkResearch(s, 'labWing').ok);
  assert.ok(applyAction(s, { type: 'research', node: 'assembly' }).ok);
  assert.equal(closedBy(s, 'labWing'), 'assembly');
  assert.equal(closedBy(s, 'assembly'), null);
  const c = checkResearch(s, 'labWing');
  assert.equal(c.ok, false);
  assert.equal(c.reason, 'Weiche: Du hast „Fließband“ gewählt');
  assert.equal(applyAction(s, { type: 'research', node: 'labWing' }).ok, false);
});

test('the effects reach the rules', () => {
  const s = hafen();
  const shop = { type: 'boltshop' };
  const base = { time: recipeTime(s, shop), ammo: ammoUse(s, 1) };
  for (const id of ['doubleShift', 'depot2', 'ammoEff']) s.tech[id] = true;
  const before = recipeTime(s, shop);
  s.tech.assembly = true;
  assert.ok(Math.abs(recipeTime(s, shop) - before / 1.2) < 1e-9, 'Fließband: factories 20 % faster');
  assert.ok(recipeTime(s, shop) < base.time);
  s.tech = { labWing: true };
  assert.equal(talentMul(s, 'fp'), 1.5, 'Forschungsflügel: +50 % FP');
  s.tech = { fastCarts: true };
  assert.equal(talentMul(s, 'carrierSpeed'), 1.3);
  s.tech = { bigCarts: true };
  assert.equal(talentMul(s, 'carry'), 2);
  assert.equal(talentMul(s, 'carrierSpeed'), 0.8, 'Lastkarren walk slower');
  s.tech = { hardCore: true };
  assert.equal(talentMul(s, 'damage'), 1.2);
  assert.ok(Math.abs(ammoUse(s, 1) - base.ammo * 1.2) < 1e-9, 'Hartkern: 20 % more ammo per shot');
  s.tech = { farSight: true };
  assert.equal(talentAdd(s, 'range'), 0.5);
  s.tech = {};
  assert.equal(talentMul(s, 'damage'), 1, 'no research, no effect');
});

test('talents and research multiply', () => {
  const s = hafen();
  s.talents = { quickCarriers: true };
  s.tech = { fastCarts: true };
  assert.ok(Math.abs(talentMul(s, 'carrierSpeed') - 1.15 * 1.3) < 1e-9);
});

test('the tree shows before → after in this match', () => {
  const s = hafen();
  const v = CONFIG.logistics.carrierSpeed;
  assert.deepEqual(techDelta(s, 'fastCarts'), [{ label: 'Träger', before: `${v} Felder/s`, after: `${(v * 1.3).toLocaleString('de-DE')} Felder/s` }]);
  const big = techDelta(s, 'bigCarts').map((r) => r.label);
  assert.deepEqual(big, ['Träger', 'Güter je Fahrt']);
  assert.deepEqual(techDelta(s, 'bigCarts')[1], { label: 'Güter je Fahrt', before: '1', after: '2' });
  const hard = techDelta(s, 'hardCore');
  assert.deepEqual(hard.map((r) => r.label), ['Schaden Armbrust', 'Bolzen je Schuss']);
  assert.equal(techDelta(s, 'farSight')[0].label, 'Reichweite Armbrust');
  assert.equal(techDelta(s, 'labWing')[0].after, '1,5');
  assert.deepEqual(techDelta(s, 'doubleShift'), [], 'old nodes keep their text only');
});

test('balance: one lab reaches one or two switches, not all three; the main bot still wins', async () => {
  const { playBot } = await import('./helpers.js');
  const { ALL_H } = await import('./bots-hafen.js');
  const s = playBot([...ALL_H, ...['labWing', 'fastCarts', 'hardCore'].map((n) => ['research', n])], { mapId: 'hafenfestung', rules: 'campaign', spend: true });
  assert.equal(s.phase, 'won');
  assert.ok(s.lives >= 15, `${s.lives} lives`);
  const got = PROBE.filter((id) => s.tech[id]).length;
  assert.ok(got >= 1 && got < 3, `${got} switches with one lab – a second lab must be a real choice`);
});

test('QA-Spaß 04.12.: the first switch is cheap, every further switch costs more (100 → 220 → 340 FP)', () => {
  const s = hafen();
  assert.deepEqual(CONFIG.tech.switchCosts, [100, 220, 340]);
  for (const id of PROBE) assert.equal(techCost(s, id), 100, id);
  assert.equal(techCost(s, 'doubleShift'), CONFIG.tech.nodes.doubleShift.cost, 'other nodes keep their price');
  const fp = s.fp;
  assert.ok(applyAction(s, { type: 'research', node: 'fastCarts' }).ok);
  assert.equal(s.fp, fp - 100);
  assert.equal(techCost(s, 'fastCarts'), 100, 'a researched node keeps the price it was bought for');
  assert.equal(techCost(s, 'hardCore'), 220);
  assert.ok(applyAction(s, { type: 'research', node: 'hardCore' }).ok);
  assert.equal(techCost(s, 'labWing'), 340);
  s.fp = 300;
  assert.match(checkResearch(s, 'labWing').reason, /340/);
});

test('QA-Spaß 04.12.: with an early lab the first switch falls in wave 6–8 and shapes the rest of the match', async () => {
  const { playBot } = await import('./helpers.js');
  const { ALL_H } = await import('./bots-hafen.js');
  const rest = ALL_H.slice(11).filter((o) => o[0] !== 'lab');
  let at = 0;
  const s = playBot([...ALL_H.slice(0, 11), ['lab', 18, 14], ['research', 'hardCore'], ...rest],
    { mapId: 'hafenfestung', rules: 'campaign', spend: true, onWave: (st) => { if (st.tech.hardCore && !at) at = st.wave; } });
  assert.equal(s.phase, 'won');
  assert.ok(at >= 6 && at <= 8, `first switch after wave ${at}`);
});

test('the switch keeps its own row below the branch (no predecessor, but no crowded first row)', async () => {
  const { offeredDepth } = await import('../src/techview.js');
  const N = CONFIG.tech.nodes;
  const offered = new Set(CONFIG.maps.hafenfestung.campaign.tech);
  for (const id of PROBE) assert.equal(offeredDepth(id, N, offered), 1, id);
  assert.equal(offeredDepth('doubleShift', N, offered), 0);
  assert.equal(offeredDepth('depot2', N, offered), 0);
});

// Probe „Forschung mit Weiche“ (Gesellschafter 03.12., „Forschung vertiefen“), map 10 „Hafenfestung“: each branch has
// a switch – research one of two nodes, the other closes. The effects use the keys of the Kommandant, the tree shows
// before → after.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { techAllowed, checkResearch, closedBy, recipeTime, ammoUse, techCost, missingReqs, switchLadder } from '../src/sim/tech.js';
import { netRadius } from '../src/sim/network.js';
import { upgradeCost } from '../src/sim/talents.js';
import { talentMul, talentAdd } from '../src/sim/talents.js';
import { techDelta, ladderText } from '../src/techdelta.js';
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
  assert.equal(talentMul(s, 'throughput'), 1.3, 'SL 1.1 Punkt 5: carriers back sooner – depots move more');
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

test('the tree shows before → after in this match', () => {
  const s = hafen();
  const v = CONFIG.logistics.carrierSpeed;
  assert.deepEqual(techDelta(s, 'fastCarts').map((r) => r.label), ['Träger', 'Durchsatz Depot II']);
  assert.deepEqual(techDelta(s, 'fastCarts')[0], { label: 'Träger', before: `${v} Felder/s`, after: `${(v * 1.3).toLocaleString('de-DE')} Felder/s` });
  const big = techDelta(s, 'bigCarts').map((r) => r.label);
  assert.deepEqual(big, ['Träger', 'Güter je Fahrt']);
  assert.deepEqual(techDelta(s, 'bigCarts')[1], { label: 'Güter je Fahrt', before: '1', after: '2' });
  const hard = techDelta(s, 'hardCore');
  assert.deepEqual(hard.map((r) => r.label), ['Schaden Armbrust', 'Bolzen je Schuss']);
  assert.equal(techDelta(s, 'farSight')[0].label, 'Reichweite Armbrust');
  assert.equal(techDelta(s, 'labWing')[0].after, '1,5');
  assert.equal(techDelta(s, 'doubleShift')[0].label, 'Takt Werkstatt', 'QA 12.12.: Doppelschicht shows its cycle (and on finite fields the field that runs dry first)');
});

test('balance: one lab reaches the switches of the longer match (22 waves); the main bot still wins', async () => {
  const { playBot } = await import('./helpers.js');
  const { ALL_H, stormReact } = await import('./bots-hafen.js');
  const { waveGroups } = await import('../src/sim/waves.js');
  const s = playBot([...ALL_H, ...['labWing', 'fastCarts', 'hardCore'].map((n) => ['research', n])], { mapId: 'hafenfestung', rules: 'campaign', spend: true,
    each: stormReact(waveGroups, applyAction) }); // probe „Sturm auf ein Tor“: the main bot reads the preview
  assert.equal(s.phase, 'won');
  assert.ok(s.lives >= 15, `${s.lives} lives`);
  const got = PROBE.filter((id) => s.tech[id]).length;
  assert.ok(got >= 1, `${got} switches with one lab`);
});

test('QA-Spaß 04.12.: the first switch is cheap, every further switch costs more (100 → 220 → 400 FP)', () => {
  const s = hafen();
  assert.deepEqual(CONFIG.tech.switchCosts, [100, 220, 400, 520, 640, 760]); // CEO 05.12. ranks + Verbund: third switch 340 → 400
  for (const id of PROBE) assert.equal(techCost(s, id), 100, id);
  assert.equal(techCost(s, 'doubleShift'), CONFIG.tech.nodes.doubleShift.cost, 'other nodes keep their price');
  const fp = s.fp;
  assert.ok(applyAction(s, { type: 'research', node: 'fastCarts' }).ok);
  assert.equal(s.fp, fp - 100);
  assert.equal(techCost(s, 'fastCarts'), 100, 'a researched node keeps the price it was bought for');
  assert.equal(techCost(s, 'hardCore'), 220);
  assert.ok(applyAction(s, { type: 'research', node: 'hardCore' }).ok);
  assert.equal(techCost(s, 'labWing'), 400);
  s.fp = 300;
  assert.match(checkResearch(s, 'labWing').reason, /400/);
});

test('QA-Spaß 05.12.: the head shows the price ladder before the first switch, with the time to the next one', () => {
  const s = hafen();
  assert.deepEqual(switchLadder(s), [100, 220, 400], 'planned before the first choice');
  assert.ok(applyAction(s, { type: 'research', node: 'fastCarts' }).ok);
  assert.deepEqual(switchLadder(s), [220, 400, 520]);
  assert.deepEqual(switchLadder(createState(1, 'kohlental', 'normal', 'campaign')), [], 'no switches, no ladder');
  assert.equal(ladderText([100, 220, 340], 16, 21), 'Nächste Weiche 100 FP · danach 220 · 340 – bei +21/min in ~4 Min.');
  assert.equal(ladderText([700], 800, 21), 'Nächste Weiche 700 FP – jetzt möglich');
  assert.equal(ladderText([100, 220], 0, null), 'Nächste Weiche 100 FP · danach 220', 'no time while the labs are measured');
  assert.equal(ladderText([], 0, 5), '');
  // All six switches taken: nothing left to plan.
  const all = hafen();
  for (const id of ['fastCarts', 'hardCore', 'assembly']) assert.ok(applyAction(all, { type: 'research', node: id }).ok);
  for (const [id, n] of Object.entries(CONFIG.tech.nodes)) {
    if (n.pair && n.anyOf && techAllowed(all, id) && !closedBy(all, id) && checkResearch(all, id).ok) applyAction(all, { type: 'research', node: id });
  }
  assert.deepEqual(switchLadder(all), []);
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

// Weiche II (05.12., „mehr spürbare Knoten je Ast“): a second switch per branch after either side of the first.
const SECOND = { industrie: ['workshop', 'piecework'], logistik: ['bigHall', 'farReach'], feuerkraft: ['spareAmmo', 'drillYard'] };
const FIRST = { industrie: ['assembly', 'labWing'], logistik: ['fastCarts', 'bigCarts'], feuerkraft: ['hardCore', 'farSight'] };

test('Weiche II: a second switch per branch, on the probe map only, opened by either side of the first', () => {
  const free = createState(1, 'kohlental', 'normal', 'free');
  for (const [br, [a, b]] of Object.entries(SECOND)) {
    for (const id of [a, b]) {
      const n = CONFIG.tech.nodes[id];
      assert.equal(n.branch, br);
      assert.ok(n.anyOf && n.probe && n.fx && hasTechIcon(id), id);
      assert.deepEqual(n.requires, FIRST[br]);
      assert.equal(techAllowed(free, id), false, `${id} not in free play`);
    }
    assert.equal(CONFIG.tech.nodes[a].pair, b);
    for (const side of FIRST[br]) {
      const s = hafen();
      const c = checkResearch(s, a);
      assert.equal(c.ok, false);
      assert.equal(c.reason, `Erforsche zuerst: ${FIRST[br].map((r) => CONFIG.tech.nodes[r].name).join(' oder ')}`);
      assert.ok(applyAction(s, { type: 'research', node: side }).ok);
      assert.deepEqual(missingReqs(s, a), [], `${side} opens ${a}`);
      assert.ok(checkResearch(s, a).ok && checkResearch(s, b).ok);
      assert.ok(applyAction(s, { type: 'research', node: b }).ok);
      assert.equal(closedBy(s, a), b, 'the second switch closes its other side too');
    }
  }
  assert.deepEqual(missingReqs(hafen(), 'reserve'), ['ammoEff'], 'old nodes still need all prerequisites');
});

test('Weiche II: the effects reach the rules and the tree shows before → after', () => {
  const s = hafen();
  const depot = s.buildings.find((b) => b.type === 'hq');
  const r0 = netRadius(s, depot);
  const rev = s.netRev;
  s.tech.fastCarts = true;
  assert.ok(applyAction(s, { type: 'research', node: 'farReach' }).ok);
  assert.equal(netRadius(s, depot), r0 + 0.5, 'Fernversorgung: +0,5 tiles');
  assert.ok(s.netRev > rev, 'the network is rebuilt with the new reach');
  const t = hafen();
  t.tech = { assembly: true, workshop: true };
  assert.equal(upgradeCost(t, 40), 30, 'Feldwerkstatt: upgrades 25 % cheaper');
  t.tech = { assembly: true, piecework: true };
  assert.ok(Math.abs(recipeTime(t, { type: 'boltshop' }) - recipeTime(hafen(), { type: 'boltshop' }) / 1.2 / 1.3) < 1e-9);
  assert.equal(recipeTime(t, { type: 'lab' }), recipeTime(hafen(), { type: 'lab' }), 'Akkord: labs keep their pace');
  t.tech = { hardCore: true, spareAmmo: true };
  assert.equal(talentAdd(t, 'shots'), 6);
  t.tech = { bigCarts: true, bigHall: true };
  assert.equal(talentMul(t, 'throughput'), 1.4);
  t.tech = { fastCarts: true, bigHall: true };
  assert.ok(Math.abs(talentMul(t, 'throughput') - 1.3 * 1.4) < 1e-9, 'Schnellträger and Umschlaghalle multiply');
  const u = hafen();
  assert.deepEqual(techDelta(u, 'workshop')[0], { label: 'Ausbau Mörser', before: '40 Gold', after: '30 Gold' });
  assert.deepEqual(techDelta(u, 'farReach')[0], { label: 'Netzradius Depot', before: '3 Felder', after: '3,5 Felder' });
  assert.deepEqual(techDelta(u, 'spareAmmo')[0], { label: 'Schuss ohne Nachschub', before: '0', after: '6' });
  assert.equal(techDelta(u, 'bigHall')[0].label, 'Durchsatz Depot II');
});

test('Weiche II sits in the third row of its branch', async () => {
  const { offeredDepth } = await import('../src/techview.js');
  const offered = new Set(CONFIG.maps.hafenfestung.campaign.tech);
  for (const ids of Object.values(SECOND)) for (const id of ids) assert.equal(offeredDepth(id, CONFIG.tech.nodes, offered), 2, id);
});

test('balance: one lab goes deep (two switches in one branch) or broad; a second lab reaches a third switch', async () => {
  const { playBot } = await import('./helpers.js');
  const { ALL_H } = await import('./bots-hafen.js');
  const run = (extra, res) => playBot([...ALL_H, ...extra, ...res.map((n) => ['research', n])], { mapId: 'hafenfestung', rules: 'campaign', spend: true });
  const ALL = [...PROBE, ...Object.values(SECOND).flat()];
  const deep = run([], ['hardCore', 'drillYard', 'fastCarts', 'bigHall']);
  assert.equal(deep.phase, 'won');
  assert.ok(deep.lives >= 15, `${deep.lives} lives`);
  assert.ok(deep.tech.drillYard, 'one lab reaches the second switch of one branch');
  // v0.237 (22 waves): one lab reaches more than two switches now, but not all six – the second lab is one more.
  const one = run([], ['labWing', 'fastCarts', 'hardCore', 'bigHall', 'drillYard', 'workshop']);
  const n1 = ALL.filter((id) => one.tech[id]).length;
  assert.ok(n1 >= 2 && n1 < 6, `${n1} switches with one lab`);
  const two = run([['lab', 18, 15]], ['labWing', 'fastCarts', 'hardCore', 'bigHall', 'drillYard']);
  assert.equal(two.phase, 'won');
  assert.ok(two.lives >= 15, `${two.lives} lives`);
  const two6 = run([['lab', 18, 15]], ['labWing', 'fastCarts', 'hardCore', 'bigHall', 'drillYard', 'workshop']);
  assert.ok(ALL.filter((id) => two6.tech[id]).length > n1, 'a second lab is worth a further switch');
});

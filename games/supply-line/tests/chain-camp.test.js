// QA-SOFORT 17.12. (Nordlager W4, v0.371.3): „Flak ›“ → „Kette bauen ✓ · 5 Bauten · 250 Gold“, then the flak stood empty
// for good: the plan put flak works and smelter at the HQ, gas well, mine and colliery at the Vorposten – two networks
// without a link. Now the chain stays in the network of the tile where the tower goes (chainplan.js chainAnchor).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { forecastRun } from '../src/sim/forecast.js';
import { chainPlan, chainAnchor } from '../src/sim/chainplan.js';
import { getNetwork } from '../src/sim/network.js';
import { missingLink } from '../src/sim/supply.js';
import { airSpot } from '../src/placement.js';
import { checkPlacement } from '../src/sim/buildings.js';

/** Builds the plan on s; returns the HQ ids whose networks hold its buildings. */
function buildPlan(s, plan) {
  for (const st of plan.steps) assert.ok(applyAction(s, { type: 'build', building: st.type, col: st.col, row: st.row }).ok, st.type);
  const net = getNetwork(s);
  const hqs = s.buildings.filter((b) => b.type === 'hq');
  const camps = new Set();
  for (const st of plan.steps) {
    const b = s.buildings.find((x) => x.col === st.col && x.row === st.row);
    const home = net.homeOf.get(b.id);
    camps.add(hqs.find((h) => net.route(home, h.id))?.id);
  }
  return camps;
}

function start() {
  const s = createState(1, 'nordlager', 'normal', 'campaign');
  s.gold = 5000;
  s.wave = 3; // the flak chain is open from here (as in the QA match)
  s.learned = { ...s.learned, flak: true };
  return s;
}

test('Nordlager: the flak chain stands in the camp of the flak tile – one network, the flak fires', () => {
  const s = start();
  const hqs = s.buildings.filter((b) => b.type === 'hq');
  assert.equal(hqs.length, 2);
  const at = airSpot(s, 'flak');
  assert.ok(at, 'a flak tile at the air route');
  const plan = chainPlan(s, 'flak', at);
  assert.ok(plan?.steps.length && !plan.reason, plan?.reason ?? 'no plan');
  const camps = buildPlan(s, plan);
  assert.deepEqual([...camps], [chainAnchor(s, 'flak', at)], 'every building of the plan in one camp');
  assert.equal(missingLink(s, 'flak', null), null);
  const spot = airSpot(s, 'flak') ?? at;
  assert.ok(applyAction(s, { type: 'build', building: 'flak', col: spot.col, row: spot.row }).ok);
  const f = forecastRun(s);
  assert.equal(f.empty?.type === 'flak', false, 'the flak does not stand empty');
});

test('Nordlager: a works in the other camp does not count – the chain at the HQ is planned in full', () => {
  const s = start();
  const east = chainPlan(s, 'flak', airSpot(s, 'flak'));
  buildPlan(s, east);
  const hq = s.buildings.find((b) => b.type === 'hq');
  const at = { col: hq.col + 2, row: hq.row };
  assert.notEqual(chainAnchor(s, 'flak', at), chainAnchor(s, 'flak', airSpot(s, 'flak')));
  const west = chainPlan(s, 'flak', at);
  assert.ok(west?.steps.some((st) => st.type === 'flakworks'), 'a flak works at the HQ too');
});

test('one HQ: no anchor, the plan is the same with and without a tile', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(chainAnchor(s, 'crossbow', { col: 5, row: 5 }), null);
  assert.deepEqual(chainPlan(s, 'crossbow', { col: 5, row: 5 }), chainPlan(s, 'crossbow'));
});

test('a flak empty in the forecast: the bar counts what its works really made – no „Schrapnell reicht“', async () => {
  // The QA match: the flak works at the HQ waits for gas, the only gas well stands at the Vorposten (another network).
  const { ammoBalance, starveBalance, balanceLevel } = await import('../src/sim/supply.js');
  const s = start();
  const hq = s.buildings.find((b) => b.type === 'hq');
  const near = { col: hq.col + 2, row: hq.row };
  const east = chainPlan(s, 'flak', airSpot(s, 'flak'));
  assert.notEqual(chainAnchor(s, 'flak', airSpot(s, 'flak')), chainAnchor(s, 'flak', near));
  buildPlan(s, chainPlan(s, 'flak', near));
  const well = s.buildings.find((b) => b.type === 'gaswell');
  assert.ok(applyAction(s, { type: 'demolish', id: well.id }).ok);
  const gas = east.steps.find((st) => st.type === 'gaswell');
  assert.ok(applyAction(s, { type: 'build', building: 'gaswell', col: gas.col, row: gas.row }).ok);
  const at = airSpot(s, 'flak'); // at the west gate, in the network of the HQ
  assert.equal(chainAnchor(s, 'flak', at), chainAnchor(s, 'flak', near));
  assert.ok(applyAction(s, { type: 'build', building: 'flak', col: at.col, row: at.row }).ok);
  s.wave = 11; // a wave with flyers
  const f = forecastRun(s);
  assert.equal(f.empty?.type, 'flak');
  assert.equal(f.empty.good, 'gas');
  const before = ammoBalance(s, 'flak', f.needs);
  assert.equal(balanceLevel(before), 'ok', 'without the forecast the recipe rate says „reicht“');
  const bal = starveBalance(ammoBalance(s, 'flak', f.needs), { maker: f.empty.maker, good: f.empty.good, made: f.empty.made });
  assert.notEqual(balanceLevel(bal), 'ok');
  assert.match(bal.starve, /Flakwerk bekommt zu wenig Gas/);
});

// v0.371.5 left open: „Gasbohrung ›“ under a starving flak (airstarve.js spotFor) still chose the tile nearest to any
// gas well – with two HQs often in the other camp, where it feeds nothing. Now: the camp of the works that waits.
test('Nordlager: the root of a starving flak works stands in the camp of that works', async () => {
  const { airStarve } = await import('../src/sim/airstarve.js');
  for (const starving of ['east', 'west']) {
    const s = start();
    const hq = s.buildings.find((b) => b.type === 'hq');
    buildPlan(s, chainPlan(s, 'flak', airSpot(s, 'flak')));
    const [east] = s.buildings.filter((b) => b.type === 'flakworks');
    buildPlan(s, chainPlan(s, 'flak', { col: hq.col + 2, row: hq.row }));
    const west = s.buildings.filter((b) => b.type === 'flakworks').find((b) => b !== east);
    const hungry = starving === 'east' ? east : west;
    const fed = hungry === east ? west : east;
    const camp = (b) => chainAnchor(s, 'flakworks', b);
    assert.notEqual(camp(hungry), camp(fed));
    const well = s.buildings.find((b) => b.type === 'gaswell' && camp(b) === camp(hungry));
    assert.ok(applyAction(s, { type: 'demolish', id: well.id }).ok);
    hungry.input = {};
    fed.input = { gas: 5, iron: 5 };
    const r = airStarve(s, s, {}, 1, { flak: 999 });
    assert.equal(r?.root, 'gaswell', JSON.stringify(r));
    assert.ok(r.spot, 'a tile for the gas well');
    assert.equal(camp(r.spot), camp(hungry), `${starving}: the gas well in the camp of the hungry works`);
  }
});

// QA-SOFORT 17.12. (Nordlager W4, v0.371.7): after „Kette bauen ✓“ there was no flak ghost and no „✓ Bauen 90“ – the
// player had to find a free tile at the Vorposten. main.js buildChainPlan pins the air tower on airSpot after the chain.
test('Nordlager: after the flak chain airSpot names a free flak tile in the camp of the chain', () => {
  const s = start();
  const at = airSpot(s, 'flak');
  const plan = chainPlan(s, 'flak', at);
  const camps = buildPlan(s, plan);
  const spot = airSpot(s, 'flak');
  assert.ok(spot, 'a tile to pin the flak on');
  assert.equal(plan.steps.some((st) => st.col === spot.col && st.row === spot.row), false, 'not on a building of the chain');
  assert.equal(chainAnchor(s, 'flak', spot), [...camps][0], 'in the camp of the chain');
  assert.ok(applyAction(s, { type: 'build', building: 'flak', col: spot.col, row: spot.row }).ok);
  assert.equal(forecastRun(s).empty?.type === 'flak', false, 'the pinned flak fires');
});

// QA-Spaß 09.12. (Kupferschlucht, Weiche 6/10): before the player picks a way, the Arsenal card says what its store
// would hold after one build phase here („In einer Bauphase: Bolzen 30/48 · Spulen 4/48“).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { storeTrial, storeTrialStart, storeTrialStep, storeTrialResult } from '../src/sim/storetrial.js';
import { storeFillText, wayGain } from '../src/netplan.js';
import { EN } from '../src/lang/en.js';

const DT = 1 / CONFIG.sim.tickRate;
const AR = CONFIG.buildings.depot.branches[1];

/** Kohlental: chain A at the HQ (sawmills as given), a plain depot south of it with one crossbow. */
function match(sawmills) {
  CONFIG.depotBranches = ['kohlental'];
  const s = createState(1, 'kohlental', 'normal', 'classic');
  s.gold = 5000;
  s.tech.depot2 = true;
  const build = (building, col, row) => {
    const r = applyAction(s, { type: 'build', building, col, row });
    assert.ok(r.ok, `${building} @${col},${row}: ${r.reason}`);
    return s.buildings.find((b) => b.id === r.id);
  };
  for (const [c, r] of sawmills) build('sawmill', c, r);
  build('boltshop', 10, 9);
  const depot = build('depot', 7, 11);
  build('crossbow', 5, 13);
  for (let i = 0; i < 20 / DT; i++) step(s, DT);
  return { s, depot };
}

test('the Arsenal trial plays one build phase on a copy: more works fill more, the match stays untouched', () => {
  const lean = match([[11, 7]]);
  const before = JSON.stringify(lean.s);
  const one = storeTrial(lean.s, lean.depot.id, 1);
  assert.equal(JSON.stringify(lean.s), before, 'the trial changes nothing');
  assert.deepEqual(one.map((x) => [x.good, x.cap]), [['bolts', AR.tiers[0].store]]);
  assert.ok(one[0].have > 0 && one[0].have < AR.tiers[0].store, `one sawmill: ${one[0].have}/${AR.tiers[0].store}`);
  const rich = match([[11, 7], [12, 8]]);
  const two = storeTrial(rich.s, rich.depot.id, 1);
  assert.ok(two[0].have > one[0].have, `two sawmills fill more: ${two[0].have} > ${one[0].have}`);
  // in slices (as the depot window runs it) the result is the same
  const job = storeTrialStart(lean.s, lean.depot.id, 1);
  let frames = 0;
  while (!storeTrialStep(job, CONFIG.forecast.sliceTicks)) frames++;
  assert.ok(frames > 1);
  assert.deepEqual(storeTrialResult(job), one);
});

test('the Arsenal card names the fill; outside the build phase and on the Umschlag there is no trial', () => {
  const { s, depot } = match([[11, 7]]);
  const w = wayGain(s, depot, 1);
  assert.equal(w.kind, 'store');
  assert.ok(w.trial);
  assert.ok(!wayGain(s, depot, 0).trial, 'the Umschlag adds land, no store');
  assert.equal(storeFillText([{ good: 'bolts', have: 48, cap: 48 }, { good: 'coils', have: 16, cap: 48 }]), 'In einer Bauphase: Bolzen 48/48 ✓ · Spulen 16/48');
  assert.equal(storeFillText([]), 'Noch kein Turm an diesem Depot');
  s.phase = 'wave';
  assert.equal(storeTrialStart(s, depot.id, 1), null);
  assert.notEqual(wayGain(s, depot, 1).kind, 'store');
  for (const k of ['Füllung wird gemessen …', 'Noch kein Turm an diesem Depot', 'In einer Bauphase: {goods}', 'Arsenal: {goods}',
    '{good}: nur +{gain} in dieser Bauphase. Das Lager wird nicht voll. Mehr Überschuss: {fix}']) assert.ok(EN.text[k], k);
});

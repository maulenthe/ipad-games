// QA-SOFORT 17.12. (Kohlental and Messingküste W1, v0.369.1): „Armbrust ›“ built one crossbow without bolts; after it stood
// „✗ Reichweite fehlt · −4 ♥“ without a button, and in W2 the crossbow was empty. Now the button builds the bolt chain
// first („Kette + Armbrust ›“) and stays in the first waves while the reach is low, at the front without a tower.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { forecastRun } from '../src/sim/forecast.js';
import { coverageHint } from '../src/sim/breach.js';
import { chainPlan } from '../src/sim/chainplan.js';
import { trialSpot } from '../src/sim/trial.js';
import { createSupplyPreview } from '../src/supplypreview.js';

const preview = (s, f, cover) => createSupplyPreview({ fc: { shown: f }, cover: { shown: cover }, advise: () => false, crossbowFix: () => null,
  duelAdvice: () => null, slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined })(s);

/** What main.js onSupplyTap does with the pole: the chain first, then the crossbow on the best tile of the front. */
function tap(s, pole) {
  if (pole.chain) for (const st of chainPlan(s, 'crossbow').steps) assert.ok(applyAction(s, { type: 'build', building: st.type, col: st.col, row: st.row }).ok);
  const spot = pole.chain ? trialSpot(s, 'crossbow', pole.route) : pole;
  assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: spot.col, row: spot.row }).ok);
}

for (const mapId of ['kohlental', 'messingkueste']) {
  test(`${mapId} W1: „Kette + Armbrust ›“, then „Armbrust ›“ at the open front, then W1 holds with bolts`, () => {
    const s = createState(1, mapId, 'normal', 'campaign');
    let out = preview(s, forecastRun(s), null);
    assert.equal(out.go, 'Kette + Armbrust ›');
    assert.equal(out.pole.chain, true);
    tap(s, out.pole);
    assert.equal(chainPlan(s, 'crossbow'), null, 'bolts reach the network');
    let f = forecastRun(s);
    for (let k = 0; k < 3 && f.lives > 0; k++) {
      const cover = coverageHint(s);
      assert.equal(cover.low, true);
      out = preview(s, f, cover);
      assert.equal(out.go, 'Armbrust ›', `still a button at −${f.lives} ♥`);
      assert.equal(out.pole.route, cover.route);
      tap(s, out.pole);
      f = forecastRun(s);
    }
    assert.equal(f.lives, 0, 'W1 holds');
  });
}

test('after the first waves the low reach is named, not built (UX-Pass U4 on Normal)', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  tap(s, preview(s, forecastRun(s), null).pole);
  s.wave = 3;
  const f = { ...forecastRun(s), wave: 4 };
  assert.ok(f.lives > 0);
  const out = preview(s, f, coverageHint(s));
  assert.equal(out.go, null);
  assert.equal(out.pole, undefined);
});

test('without gold for chain and tower the button names the gap', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.gold = 100;
  assert.match(preview(s, forecastRun(s), null).go, /^Kette \+ Armbrust › · fehlt \d+ Gold$/);
});

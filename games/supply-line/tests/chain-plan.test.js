// Kettenplan mit einem Tipp (Gesellschafter 07.12.: „Kette C nie gebaut, F zu kompliziert“): sim/chainplan.js plans
// the buildings a tower still misses for its ammo; built in order they complete the chain.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { chainPlan } from '../src/sim/chainplan.js';
import { applyAction } from '../src/sim/actions.js';
import { missingLink } from '../src/sim/supply.js';
import { buildCost } from '../src/sim/talents.js';

function camp(map, tech = []) {
  const s = createState(1, map, 'normal', 'campaign');
  for (const c of CONFIG.maps[map].campaign.learn ?? []) s.learned[c.id] = true;
  for (const n of tech) s.tech[n] = true;
  s.gold = 5000;
  return s;
}

/** Builds the plan on s; returns the gold it cost. Every step must be a valid build. */
function buildAll(s, plan) {
  const g0 = s.gold;
  for (const st of plan.steps) {
    const r = applyAction(s, { type: 'build', building: st.type, col: st.col, row: st.row });
    assert.ok(r.ok, `${st.type} at ${st.col},${st.row}: ${r.reason}`);
  }
  return g0 - s.gold;
}

test('Kohlental: the crossbow plan is a bolt shop and a sawmill, 75 gold; afterwards nothing is missing', () => {
  const s = camp('kohlental');
  const before = JSON.stringify(s);
  const p = chainPlan(s, 'crossbow');
  assert.equal(JSON.stringify(s), before, 'planning never changes the match');
  assert.deepEqual(p.steps.map((x) => x.type).sort(), ['boltshop', 'sawmill']);
  assert.equal(p.cost, buildCost(s, 'boltshop') + buildCost(s, 'sawmill'));
  assert.equal(p.reason, null);
  assert.equal(buildAll(s, p), p.cost);
  assert.equal(missingLink(s, 'bolts'), null);
  assert.equal(chainPlan(s, 'crossbow'), null, 'a complete chain needs no plan');
});

test('every map with chain B, C, D: the plan completes the chain of each tower (Rostfluss goes over the bridge)', () => {
  const towers = ['mortar', 'flamer', 'tesla'];
  let n = 0;
  for (const map of CONFIG.campaign.order) {
    for (const tw of towers) {
      const s = camp(map, ['chainB', 'chainC', 'chainD']);
      if (!(CONFIG.maps[map].campaign.tech ?? []).includes(CONFIG.buildings[tw].tech) && !(CONFIG.maps[map].campaign.startTech ?? []).includes(CONFIG.buildings[tw].tech)) continue;
      const p = chainPlan(s, tw);
      if (!p) continue;
      assert.equal(p.reason, null, `${map} ${tw}: ${p.reason}`);
      assert.equal(buildAll(s, p), p.cost, `${map} ${tw}: price`);
      assert.equal(missingLink(s, CONFIG.buildings[tw].tower.ammo), null, `${map} ${tw}: chain complete`);
      n++;
    }
  }
  assert.ok(n >= 12, `${n} plans`);
});

test('research missing: the plan names it and builds nothing', () => {
  const s = camp('messingkueste');
  const p = chainPlan(s, 'mortar');
  assert.equal(p.steps.length, 0);
  assert.match(p.reason, /^Erforsche zuerst/);
});

// POLISH (QA 12.12., Salzküste W8): „Kette gebaut: Jetzt den Turm setzen“ – but the pinned tower ghost was gone.
test('after „Kette bauen“ a pinned tower ghost stays, so ✓ builds the tower at once', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('function buildChainPlan('), src.indexOf('function overMap('));
  assert.match(fn, /if \(!ghost\?\.pinned\) ghost = null;/);
  assert.doesNotMatch(fn, /^\s*ghost = null;/m);
});

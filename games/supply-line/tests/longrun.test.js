// SL-010 / STANDARDS §2+§3: a complete 40-wave match headless – fast, error-free, within the
// simulation budget, entity caps respected, a solid bot wins narrowly, a passive one loses early.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { CONFIG } from '../src/config.js';
import { step, isOver } from '../src/sim/state.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { playBot, spendGold, SOLID_D, PASSIVE, DT } from './helpers.js';

// Timing limits depend on the machine (CI runners are 2–3× slower than a laptop). The real budget is
// per simulation step; the total limit only catches a hang or a dramatic slowdown.
const STEP_BUDGET_MS = 1;
const HANG_GUARD_MS = 60000;

function finite(v, path = 'state') {
  if (typeof v === 'number') assert.ok(Number.isFinite(v), `${path} = ${v}`);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) finite(x, `${path}.${k}`);
}

test('long run: full 40-wave match, endgame step within budget, close win', () => {
  const t0 = performance.now();
  // Play up to the heavy late waves, then measure every simulation step until the end.
  const s = playBot(SOLID_D, { untilWave: 37, spend: true });
  assert.equal(s.phase, 'build', `survives wave 37 (lost in wave ${s.wave})`);
  let worst = 0;
  let total = 0;
  let steps = 0;
  let maxEnemies = 0;
  let maxCarriers = 0;
  while (!isOver(s) && steps < 7200 / DT) {
    if (steps % Math.round(1 / DT) === 0) spendGold(s); // the bot keeps improving, as in playBot
    const a = performance.now();
    step(s, DT);
    const ms = performance.now() - a;
    total += ms;
    worst = Math.max(worst, ms);
    steps++;
    maxEnemies = Math.max(maxEnemies, s.enemies.length);
    maxCarriers = Math.max(maxCarriers, s.carriers.length);
  }
  const elapsed = performance.now() - t0;
  assert.equal(s.phase, 'won', `the solid bot wins (lives ${s.lives}, wave ${s.wave})`);
  assert.ok(s.lives <= 12, `close win: ${s.lives} lives left`);
  const minutes = s.time / 60;
  assert.ok(minutes >= 45 && minutes <= 95, `match length ${minutes.toFixed(0)} min`);
  assert.ok(elapsed < HANG_GUARD_MS, `whole match in ${elapsed.toFixed(0)} ms (hang guard)`);
  // Budget: 4 ms per frame on the iPad; at 3× speed a frame runs up to 3 steps. Node is faster than
  // Safari, so the average step must stay well below 1 ms here (locally ≈ 0.1 ms, so CI has headroom).
  assert.ok(total / steps < STEP_BUDGET_MS, `average step ${(total / steps).toFixed(3)} ms`);
  assert.ok(maxEnemies <= CONFIG.combat.maxEnemies);
  assert.ok(maxCarriers <= CONFIG.logistics.maxCarriers);
  assert.ok(s.fx.length <= CONFIG.sim.maxFx);
  finite(s);
  const back = deserialize(serialize(s));
  assert.equal(back.phase, 'won');
  console.log(`# long run: ${elapsed.toFixed(0)} ms, ${minutes.toFixed(0)} min match, avg step ${(total / steps).toFixed(3)} ms, worst ${worst.toFixed(1)} ms, lives ${s.lives}`);
});

test('a passive player loses before wave 12', () => {
  const s = playBot(PASSIVE, { untilWave: 12 });
  assert.equal(s.phase, 'lost');
  assert.ok(s.wave < 12, `lost in wave ${s.wave}`);
});

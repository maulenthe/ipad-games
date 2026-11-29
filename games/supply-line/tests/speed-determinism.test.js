// CEO 2026-11-29 (Codex proposal): a wave at 2× and 3× ends exactly like at 1× (same seed).
// The loop only runs more fixed steps per frame; the simulation never sees another dt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { serialize } from '../src/sim/save-format.js';
import { createLoop } from '../src/engine/loop.js';
import { SOLID } from './helpers.js';

/** Plays the first 2 waves through the real loop at this speed and frame rate; returns the state and every dt seen. */
function playAt(speed, fps) {
  const s = createState(7, 'kohlental', 'normal', 'campaign');
  for (const [building, col, row] of SOLID.slice(0, 4)) applyAction(s, { type: 'build', building, col, row });
  const ticks = CONFIG.sim.tickRate * 150; // 150 simulated seconds
  const dts = new Set();
  let n = 0;
  let frame = null;
  const raf = globalThis.requestAnimationFrame;
  const caf = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = (f) => { frame = f; return 1; };
  globalThis.cancelAnimationFrame = () => { frame = null; };
  try {
    const loop = createLoop({
      tickRate: CONFIG.sim.tickRate,
      getSpeed: () => speed,
      update: (dt) => {
        if (n >= ticks) return;
        if (s.phase === 'build' && s.wave < 2 && s.countdown > 1) applyAction(s, { type: 'startWave' }); // call waves at once
        step(s, dt);
        dts.add(dt);
        n++;
      },
      render() {},
    });
    loop.start();
    let now = performance.now();
    while (n < ticks) { now += 1000 / fps; frame(now); }
    loop.stop();
  } finally {
    globalThis.requestAnimationFrame = raf;
    globalThis.cancelAnimationFrame = caf;
  }
  return { s, dts };
}

test('a match at 2× and 3× ends exactly like at 1× (same seed, same ticks)', () => {
  const base = playAt(1, 60);
  assert.ok(base.s.wave >= 2, `wave ${base.s.wave}`);
  assert.ok(base.s.stats.kills > 0);
  const ref = serialize(base.s);
  for (const [speed, fps] of [[2, 60], [3, 60], [3, 24], [2, 120]]) {
    const r = playAt(speed, fps);
    assert.equal(r.dts.size, 1, `${speed}× @${fps} fps: one fixed dt`);
    assert.equal(serialize(r.s), ref, `${speed}× @${fps} fps: same result`);
  }
});

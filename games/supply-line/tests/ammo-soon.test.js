// QA 2026-12-04 (Frostsee W5–8): „Munition reicht noch ~35 s · Baue ein Depot nahe den Türmen“ came 2–12 times per
// wave while every magazine was fed. The line comes only when a tower's supply does not keep up (ammosoon.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { step, isOver } from '../src/sim/state.js';
import { def } from '../src/sim/network.js';
import { createFlowSampler } from '../src/flow.js';
import { createSoonWatch, soonStep } from '../src/ammosoon.js';
import { ACT_NET } from '../src/netplan.js';
import { playBot, DT } from './helpers.js';
import { FLAK_F, PASSIVE_F } from './bots-frost.js';

const OPTS = { mapId: 'frostsee', rules: 'campaign', spend: true };

/** Plays on from state s until `stop(s)`; calls look(list, s) four times per second. */
function watch(s, stop, look) {
  const flow = createFlowSampler();
  const w = createSoonWatch();
  let at = -1;
  while (!isOver(s) && !stop(s)) {
    step(s, DT);
    flow.sample(s);
    if (s.time - at < 0.25) continue;
    at = s.time;
    look(w.update(s, flow), s);
  }
}

// v0.256 (ring round the lake): wave 6 (air ships). In the big air wave 8 the corner crossbow really runs low on bolts.
test('Frostsee wave 6 (bot FLAK_F): fed magazines saw up and down – no line, no tower runs dry', () => {
  const s = playBot(FLAK_F, { ...OPTS, untilWave: 5 });
  const target = s.wave + 1;
  let shown = 0;
  let dry = 0;
  watch(s, (x) => x.phase === 'build' && x.wave >= target, (list, x) => {
    shown += list.length;
    for (const b of x.buildings) if (def(b.type).tower && b.status === 'noAmmo') dry++;
  });
  assert.equal(s.wave, 6);
  assert.equal(dry, 0, 'every magazine stays fed');
  assert.equal(shown, 0, 'so the line never comes');
});

test('a tower whose supply runs out still gets the line before it stands dry', () => {
  // Passive: two crossbows and no chain – the HQ stock runs out, no carrier comes, the magazine falls to 0.
  const s = playBot(PASSIVE_F, { ...OPTS, untilWave: 0 });
  const warned = new Set();
  let first = null;
  watch(s, (x) => first !== null || x.wave > 4, (list, x) => {
    for (const e of list) warned.add(e.id);
    const d = x.phase === 'wave' ? x.buildings.find((b) => def(b.type).tower && b.status === 'noAmmo') : null;
    if (d) first = d.id;
  });
  assert.ok(first !== null, 'a crossbow runs dry');
  assert.ok(warned.has(first), 'and the line named it before');
});

test('a tower inside the radius of its depot: the step grows that node, never „Baue ein Depot nahe den Türmen“', () => {
  const s = playBot(FLAK_F, { ...OPTS, untilWave: 7 });
  for (const b of s.buildings.filter((x) => def(x.type).tower)) {
    const st = soonStep(s, b, [b.id]);
    assert.notEqual(st?.act, ACT_NET, `${b.type} @${b.col},${b.row}`);
  }
});

test('flow.lowDrain: the lows of a saw, not its teeth', () => {
  const flow = createFlowSampler({ windowSeconds: 60, minSeconds: 1 });
  const b = { id: 1, used: {}, made: {}, input: { bolts: 20 } };
  const st = { time: 0, buildings: [b] };
  const saw = [20, 16, 12, 9, 20, 16, 12, 9, 20, 16, 12, 9, 20, 16, 12, 9, 20, 16, 12, 9, 20];
  for (const [i, v] of saw.entries()) { st.time = i; b.input.bolts = v; flow.sample(st); }
  assert.ok(!(flow.lowDrain(st, b, 'bolts', 20, 6, 10) > 0), 'a fed saw: the lows stay at 9');
  const fall = [9, 8, 7, 6, 5, 7, 6, 5, 4, 3, 5, 4, 3, 2, 1, 3, 2, 1, 1, 0, 1];
  const f2 = createFlowSampler({ windowSeconds: 60, minSeconds: 1 });
  for (const [i, v] of fall.entries()) { st.time = i; b.input.bolts = v; f2.sample(st); }
  assert.ok(f2.lowDrain(st, b, 'bolts', 20, 6, 10) > 0, 'refills that do not keep up: the lows fall');
  assert.equal(f2.lowDrain(st, b, 'bolts', 20, 6, 0), null, 'above the refill mark the network refills on its own');
  assert.equal(CONFIG.ammoSoon.holdSeconds > 0, true);
});

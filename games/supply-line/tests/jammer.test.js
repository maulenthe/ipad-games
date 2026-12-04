// SL-052 Netz-Gegner, probe „Störsender“ (map 8 Ausgeschöpft): carriers within CONFIG.enemies.jammer.jammer.range
// of a living jammer move at `slow` × speed (0 = a radio hole, they stand still).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { stepCarriers } from '../src/sim/logistics.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { jammerSpots, jamSpeed } from '../src/sim/jammer.js';
import { waveGroups } from '../src/sim/waves.js';
import { enemyTraits } from '../src/hints.js';

const J = CONFIG.enemies.jammer.jammer;

function withCarrier() {
  const s = createState(1, 'ausgeschoepft', 'normal', 'campaign');
  const hq = s.buildings[0];
  // A carrier from (2, 10) to (12, 10) – a straight way, 10 tiles long.
  s.carriers.push({ id: s.nextId++, good: 'wood', to: hq.id, pts: [2, 10, 12, 10], len: 10, d: 0 });
  return { s, k: s.carriers[0] };
}
function jammerAt(s, x, y) {
  spawnEnemy(s, 'jammer', 1, 0, 0);
  const e = s.enemies.at(-1);
  e.x = x; e.y = y;
  return e;
}

test('Störsender: carriers in its range stand still, outside they run; it ends when it falls', () => {
  const { s, k } = withCarrier();
  stepCarriers(s, 1);
  const free = k.d;
  assert.ok(free > 0);
  const e = jammerAt(s, 2 + free + 1, 10.5);
  stepCarriers(s, 1);
  assert.equal(k.d, free + (CONFIG.logistics.carrierSpeed * J.slow), 'inside the radio hole');
  assert.equal(s.stats.jammed, 1, 'counted once per carrier');
  stepCarriers(s, 1);
  assert.equal(s.stats.jammed, 1);
  e.hp = 0;
  const before = k.d;
  stepCarriers(s, 1);
  assert.ok(k.d > before, 'runs again when the jammer is gone');
});

test('Störsender: range is a circle, more jammers do not stack', () => {
  const s = createState(1, 'ausgeschoepft', 'normal', 'campaign');
  assert.equal(jammerSpots(s), null);
  jammerAt(s, 10, 10);
  jammerAt(s, 10.5, 10);
  const spots = jammerSpots(s);
  assert.equal(jamSpeed(spots, 10 + J.range - 0.01, 10), J.slow);
  assert.equal(jamSpeed(spots, 10.5 + J.range + 0.01, 10), 1);
  assert.equal(jamSpeed(spots, 10, 10), J.slow, 'no stacking');
});

test('Störsender: waves 10, 12, 14 of map 8 only; the preview names the trait', () => {
  const s = createState(1, 'ausgeschoepft', 'normal', 'campaign');
  for (const w of [10, 12, 14]) assert.ok(waveGroups(w, s).some((g) => g.type === 'jammer'), `wave ${w}`);
  assert.ok(!waveGroups(9, s).some((g) => g.type === 'jammer'));
  for (const id of CONFIG.campaign.order) {
    if (id === 'ausgeschoepft') continue;
    const waves = CONFIG.maps[id].campaign?.waves ?? [];
    assert.ok(!waves.some((w) => w?.add?.some((a) => a[0] === 'jammer')), `${id}: no jammers`);
  }
  assert.ok(enemyTraits('jammer').includes(CONFIG.preview.trait.slow));
  assert.ok(CONFIG.maps.ausgeschoepft.campaign.learn.some((l) => l.id === 'jammer'));
});

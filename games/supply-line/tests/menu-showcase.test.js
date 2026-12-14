// Art 2026-12-01: the main menu shows a fixed showcase network without a running match.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createShowcase, stepShowcase } from '../src/sim/showcase.js';
import { def } from '../src/sim/network.js';

const DT = 1 / CONFIG.sim.tickRate;
const S = CONFIG.menu.showcase;

test('the showcase builds its whole network and is deterministic', () => {
  const a = createShowcase();
  const b = createShowcase();
  assert.equal(a.buildings.length, S.builds.length + 1);
  assert.equal(JSON.stringify(a.enemies), JSON.stringify(b.enemies));
  assert.equal(a.showcase, true);
});

test('goods flow and enemies walk, without warnings, for minutes', () => {
  const s = createShowcase();
  let carriers = 0;
  let enemies = 0;
  let minEnemies = Infinity;
  for (let i = 0; i < 180 / DT; i++) {
    stepShowcase(s, DT);
    carriers += s.carriers.length > 0;
    enemies += s.enemies.length;
    if (i % 20 === 0) {
      minEnemies = Math.min(minEnemies, s.enemies.length);
      for (const b of s.buildings) if (def(b.type).tower) assert.ok(!['noAmmo', 'lowAmmo'].includes(b.status), `${b.type} ${b.status}`);
    }
  }
  assert.ok(carriers > 0.5 * 180 / DT, 'carriers are on the way most of the time');
  assert.ok(enemies / (180 / DT) >= 2, 'on average at least 2 enemies on the path');
  assert.ok(s.wave >= S.waves[0] && s.wave <= S.waves[1], 'the waves repeat and do not grow');
  assert.equal(s.phase, 'wave');
  assert.equal(s.lives, S.lives);
});

test('the menu draws the showcase only without a running match and never saves it', () => {
  const main = readFileSync(new URL('../src/titlecam.js', import.meta.url), 'utf8'); // Code-Atlas Scheibe 38
  assert.match(main, /function showcaseFrame\(t\) \{\s*const state = host\.state\(\);\s*if \(!host\.titleOpen\(\) \|\| \(!isOver\(state\) && \(state\.wave > 0 \|\| state\.buildings\.length > 1\)\)\)/);
  assert.doesNotMatch(main, /save\(showcase\)/);
});

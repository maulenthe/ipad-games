// QA 2026-12-01: tutorial step 6 builds the second crossbow at the bend. Its bolts are on the way, yet the
// panel said red „Keine Bolzen. Prüfe den Nachschub!“ and the map showed a ⚠. Ammo on the way in the
// build phase is no alarm: the panel says „Bolzen unterwegs“ (neutral), the map shows no warning.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { stepAt } from '../src/tutorial.js';
import { ammoComing } from '../src/marks.js';
import { run } from './helpers.js';

/** Plays the tutorial steps as asked up to and including the second crossbow; returns state and tower. */
function tutorialTower2(seed = 1) {
  const s = createState(seed);
  let i = 0;
  for (;;) {
    const st = stepAt(i);
    assert.ok(st, 'tutorial reaches tower2');
    if (st.next) { i += 1; continue; }
    assert.ok(st.build, `${st.id}: a build step before tower2`);
    const [col, row] = st.tile;
    assert.ok(applyAction(s, { type: 'build', building: st.build, col, row }).ok, `${st.id}: built`);
    if (st.id === 'tower2') {
      const b = s.buildings.at(-1);
      return { s, b };
    }
    i += 1;
  }
}

test('tutorial tower 2: while its bolts are on the way in the build phase, no alarm', () => {
  for (const seed of [1, 2, 3]) {
    const { s, b } = tutorialTower2(seed);
    assert.equal(b.type, 'crossbow');
    let seen = false;
    for (let t = 0; t < 40 && s.phase === 'build'; t++) {
      run(s, 0.25);
      if ((b.incoming.bolts ?? 0) > 0 && (b.status === 'noAmmo' || b.status === 'lowAmmo')) {
        seen = true;
        assert.equal(ammoComing(s, b), true, `seed ${seed}: bolts on the way → calm`);
      }
    }
    assert.ok(seen, `seed ${seed}: the new tower waits for bolts on the way at least once`);
  }
});

test('ammoComing: no ammo on the way, or a wave runs → the warning stays', () => {
  const { s, b } = tutorialTower2();
  b.status = 'noAmmo';
  b.incoming.bolts = 0;
  assert.equal(ammoComing(s, b), false, 'nothing on the way');
  b.incoming.bolts = 2;
  assert.equal(ammoComing(s, b), true);
  s.phase = 'wave';
  assert.equal(ammoComing(s, b), false, 'in a wave the dry rules of hints.js decide');
  s.phase = 'build';
  b.status = 'ok';
  assert.equal(ammoComing(s, b), false, 'a ready tower needs no note');
  const hq = s.buildings.find((x) => x.type === 'hq');
  assert.equal(ammoComing(s, hq), false, 'only towers');
});

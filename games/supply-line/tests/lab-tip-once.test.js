// Clean-Pass 2026-12-03 (QA, Kohlental waves 2–6): the learning card „Neu: Labor und Forschung“ explains the lab.
// The context tip „Baue ein Labor …“ said nearly the same thing again. It stays only on maps without that card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { tipCandidates } from '../src/hints.js';

const labTip = (s) => tipCandidates(s).some((t) => t.id === 'lab');

test('Kohlental campaign with the lab card: no lab tip in waves 3–6', () => {
  const s = createState(3, CONFIG.tutorialMap, CONFIG.difficulty.default, 'campaign');
  assert.ok(CONFIG.maps[s.mapId].campaign.learn.some((st) => st.opens.includes('lab')));
  s.phase = 'build';
  for (const w of [3, 4, 5, 6]) {
    s.wave = w;
    assert.equal(labTip(s), false, `wave ${w}`);
  }
});

test('classic match (no learning cards): the lab tip stays', () => {
  const s = createState(3, CONFIG.defaultMap, CONFIG.difficulty.default, 'classic');
  s.phase = 'build';
  s.wave = 4;
  assert.equal(labTip(s), true);
});

test('CEO (Eisenkessel W10): with a forecast loss the upgrade tip waits – the preview gives the step', async () => {
  const { bannerFor, LOSS_QUIET } = await import('../src/hints.js');
  assert.ok(LOSS_QUIET.includes('upgrade'));
  const s = createState(3, CONFIG.defaultMap, CONFIG.difficulty.default, 'classic');
  s.phase = 'build';
  s.wave = 5;
  s.buildings.push({ id: 999, type: 'crossbow', col: 0, row: 0 });
  const ids = tipCandidates(s).map((t) => t.id);
  assert.ok(ids.includes('upgrade'), ids.join());
  // only the upgrade tip is unseen: it shows without a loss and waits with one
  const seen = Object.fromEntries(ids.filter((i) => i !== 'upgrade').map((i) => [i, true]));
  assert.equal(bannerFor(s, { seen })?.id, 'upgrade');
  assert.equal(bannerFor(s, { seen, loss: true }), null);
});

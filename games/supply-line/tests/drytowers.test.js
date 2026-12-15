// Code-Atlas Scheibe 40 (15.12.): „Zeigen ›“ for empty towers lives in drytowers.js. The module only reads the state
// and hands tool, ghost and selection back to main through `pick`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { createCamera } from '../src/engine/camera.js';
import { createDryTowers } from '../src/drytowers.js';

function setup(phase) {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.gold = 600;
  const hq = s.buildings.find((b) => b.type === 'hq');
  let tower = null;
  for (let d = 2; d < 8 && !tower; d++) {
    for (let r = hq.row - d; r <= hq.row + d && !tower; r++) {
      for (let c = hq.col - d; c <= hq.col + d && !tower; c++) {
        if (applyAction(s, { type: 'build', building: 'crossbow', col: c, row: r }).ok) tower = s.buildings.at(-1);
      }
    }
  }
  s.phase = phase;
  tower.status = 'noAmmo';
  const log = { picks: [], glides: [], preview: 0, jammer: 0, toasts: [] };
  const cam = createCamera({ zoom: 1 });
  const dry = createDryTowers({
    state: () => s, selectedId: () => tower.id, cam, fc: { shown: null },
    ui: () => ({ showToast: (x) => log.toasts.push(x), openPreview: () => log.preview++, openResearch: () => {} }),
    glideTo: (v) => log.glides.push(v), freeArea: () => ({ left: 0, top: 0, right: 1180, bottom: 820 }),
    advise: () => false, duelAdvice: () => null, goldPreview: () => null, slowStep: () => null,
    showJammer: () => log.jammer++, pick: (o) => log.picks.push(o),
  });
  return { s, tower, dry, log };
}

test('„Zeigen ›“ in a wave: the selection closes and the camera frames the empty tower', () => {
  const { tower, dry, log } = setup('wave');
  assert.equal(dry.showsCause(tower), true, 'an empty tower offers „Zeigen ›“');
  dry.showCause();
  assert.deepEqual(log.picks[0], { selectedId: null });
  assert.equal(log.glides.length, 1, 'the camera glides once');
  assert.equal(log.preview, 0);
});

test('„Zeigen ›“ in the build phase opens the preview; a tower step is left to the caller', () => {
  const { dry, log } = setup('build');
  dry.showCause();
  assert.equal(log.preview, 1, 'the preview is the one place of the cause');
  assert.equal(dry.goToStep({ kind: 'towers' }), false, 'towers: the caller marks them');
  assert.equal(dry.dryMarkView(0), null, 'no marks without a check');
});

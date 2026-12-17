// POLISH (QA 17.12., Kohlental and Messingküste new match): „Tipp: Baue ein Sägewerk auf Wald“ stood beside
// „Kette + Armbrust ›“ in the preview – two first steps at once. While the preview pins the first tower, the
// first-step tips wait; without that button they show as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { bannerFor, PIN_QUIET } from '../src/hints.js';

for (const mapId of ['kohlental', 'messingkueste']) {
  test(`${mapId} new match: the sawmill tip waits while the preview pins the first tower`, () => {
    const s = createState(1, mapId, 'normal', 'campaign');
    s.phase = 'build';
    const first = (o) => { const b = bannerFor(s, o); return b && PIN_QUIET.includes(b.id.split(':')[0]) ? b : null; };
    // other tips (Messingküste: the two routes) come first once seen – the sawmill tip is next
    const seen = {};
    for (let b = bannerFor(s); b && !first({ seen }); b = bannerFor(s, { seen })) seen[b.id] = true;
    assert.match(first({ seen })?.text ?? '', /Sägewerk/);
    assert.equal(first({ seen, pin: true }), null);
  });
}

test('the crossbow tip after the chain waits too', () => {
  const s = createState(1, CONFIG.defaultMap, 'normal', 'campaign');
  s.phase = 'build';
  s.buildings.push({ id: 900, type: 'sawmill', col: 0, row: 0 }, { id: 901, type: 'boltshop', col: 1, row: 0 });
  assert.equal(bannerFor(s)?.id, 'crossbow');
  assert.equal(bannerFor(s, { pin: true }), null);
});

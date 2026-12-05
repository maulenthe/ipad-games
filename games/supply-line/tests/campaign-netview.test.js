// SLC-022 Feldzug-Karte, Scheibe 2: the campaign as a net (campaignview.js). Every map has a place in its chapter field,
// the rings never touch, names stay inside the net, roads carry no delivery (the probe stays on chapter I).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { chapterOf, netPoint, netNodes, linkLooks, supplyColor } from '../src/campaignview.js';
import { frontNeighbours, supplyOffers } from '../src/sim/front.js';

const F = CONFIG.campaignNet;
const ORDER = CONFIG.campaign.order;

test('every map of the campaign has a place in its own chapter field', () => {
  assert.deepEqual(Object.keys(F.pos).sort(), [...ORDER].sort());
  assert.deepEqual(ORDER.map(chapterOf), [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2]);
  for (const [w, h] of [[940, 295], [1180, 590], [1366, 790]]) {
    const fw = w / CONFIG.campaign.chapters.length;
    for (const n of netNodes(w, h)) {
      assert.ok(n.x >= fw * n.chapter && n.x <= fw * (n.chapter + 1), `${n.id} in its field`);
      assert.ok(n.y >= THEME.campaignNet.pad.top && n.y <= h - THEME.campaignNet.pad.bottom, `${n.id} below the title, above the names`);
    }
  }
});

test('the rings keep room for their names (1180 × 820: net 940 × 295)', () => {
  const nodes = netNodes(940, 295);
  for (const n of nodes) {
    assert.ok(n.x >= 48 && n.x <= 940 - 48, `${n.id}: name (96 px) inside the net`);
    for (const m of nodes) {
      if (m === n) continue;
      // a node takes 96 px across (name) and from 16 px above to 50 px below its centre (ring, name, stars)
      const apart = Math.abs(n.x - m.x) >= 96 || Math.abs(n.y - m.y) >= 64;
      assert.ok(apart, `${n.id} and ${m.id} too close`);
    }
  }
  assert.equal(netPoint('nowhere', 940, 295), null);
});

test('one connected net: every map reaches every other over ways and roads', () => {
  const all = [...F.links, ...F.roads];
  const seen = new Set(['kohlental']);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [a, b] of all) {
      if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); grew = true; }
    }
  }
  assert.equal(seen.size, ORDER.length);
  // every step of the campaign order is a line (the way the player goes is on the net)
  for (let i = 1; i < ORDER.length; i++) {
    assert.ok(all.some(([a, b]) => (a === ORDER[i - 1] && b === ORDER[i]) || (b === ORDER[i - 1] && a === ORDER[i])), `${ORDER[i - 1]}–${ORDER[i]}`);
  }
});

test('roads carry no delivery: chapter II starts without a start bonus (probe stays on chapter I)', () => {
  const won = (ids) => Object.fromEntries(ids.map((id) => [id, { normal: { win: true, lives: true, challenge: true } }]));
  const stars = won(ORDER);
  assert.deepEqual(supplyOffers(stars, 'bergpass'), []);
  assert.deepEqual(supplyOffers(stars, 'frostsee'), []);
  assert.deepEqual(frontNeighbours('eisenkessel'), ['kupferschlucht', 'rostfluss']);
  for (const [a, b] of F.roads) assert.ok(!F.links.some(([c, d]) => (a === c && b === d) || (a === d && b === c)), `${a}–${b} only once`);
});

test('a line shows the delivery: half at a won map in its colour, offers to the picked map strong', () => {
  assert.equal(supplyColor('kohlental'), THEME.chain.A, 'Bolzen: chain A');
  assert.equal(supplyColor('messingkueste'), THEME.gold);
  assert.equal(supplyColor('kupferschlucht'), THEME.research);
  assert.equal(supplyColor('eisenkessel'), THEME.chain.B, 'Eisen: chain B');
  assert.equal(supplyColor('bergpass'), null);
  const won = new Set(['kohlental', 'messingkueste']);
  const offers = [{ from: 'messingkueste' }];
  const looks = linkLooks(won, 'kupferschlucht', offers, 'messingkueste');
  const km = looks.find((l) => l.a === 'kohlental' && l.b === 'messingkueste');
  assert.deepEqual(km.halves, [THEME.chain.A, THEME.gold]);
  assert.equal(km.toPick, null);
  const mk = looks.find((l) => l.a === 'messingkueste' && l.b === 'kupferschlucht');
  assert.equal(mk.toPick, 'messingkueste');
  assert.equal(mk.chosen, true);
  assert.equal(looks.filter((l) => l.toPick).length, 1);
  assert.ok(looks.filter((l) => l.road).every((l) => !l.toPick && !l.halves[0] && !l.halves[1]));
});

test('ui: the campaign is a net of ring buttons; the small chapter pictures are in the repo', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /el\('button', \{ class: 'net-node', 'data-map': m\.id/);
  assert.match(ui, /drawCampaignNet\(canvas, w, h,/);
  for (const c of CONFIG.campaign.chapters) {
    const size = readFileSync(new URL(`../${c.net}`, import.meta.url)).length;
    assert.ok(size < 60000, `${c.net}: ${size} bytes`);
  }
});

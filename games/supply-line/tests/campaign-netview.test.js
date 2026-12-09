// SLC-022 Feldzug-Karte, Scheibe 2: the campaign as a net (campaignview.js). Every map has a place in its chapter field,
// the rings never touch, names stay inside the net, roads carry no delivery (the probe stays on chapter I).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { chapterOf, netPoint, netNodes, linkLooks, supplyColor, newTracks, trainAt, seamPoint, nameBox, trackKey } from '../src/campaignview.js';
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

test('Lieferungen Kapitel II/III: every line delivers, the seams too (no roads left)', () => {
  assert.deepEqual(F.roads, []);
  const won = (ids) => Object.fromEntries(ids.map((id) => [id, { normal: { win: true, lives: true, challenge: true } }]));
  const stars = won(ORDER);
  assert.deepEqual(supplyOffers(stars, 'bergpass').map((o) => o.from), ['eisenkessel', 'salzkueste']);
  assert.deepEqual(supplyOffers(stars, 'frostsee').map((o) => o.from), ['hafenfestung', 'eisgang', 'gletscher']);
  assert.deepEqual(frontNeighbours('eisenkessel'), ['kupferschlucht', 'rostfluss', 'bergpass']);
  const keys = F.links.map(([a, b]) => (a < b ? `${a}~${b}` : `${b}~${a}`));
  assert.equal(new Set(keys).size, keys.length, 'every line once');
});

test('ART H2.3: a line is dots, a path or a track – by how many of its ends are won; offers to the picked map strong', () => {
  assert.equal(supplyColor('kohlental'), THEME.chain.A, 'Armbrust-Trupp: chain A');
  assert.equal(supplyColor('messingkueste'), THEME.brass, 'Depot-Kolonne: no chain → brass');
  assert.equal(supplyColor('kupferschlucht'), THEME.research, 'Forschungsakte: research');
  assert.equal(supplyColor('rostfluss'), THEME.chain.A, 'Holzkette: chain A');
  assert.equal(supplyColor('eisenkessel'), THEME.chain.B, 'Schmelz-Bausatz: chain B');
  assert.equal(supplyColor('bergpass'), THEME.chain.B, 'Pass-Trupp: the ore mine → chain B');
  assert.equal(supplyColor('frostsee'), THEME.chain.F, 'Flak-Batterie: chain F');
  assert.equal(supplyColor('nowhere'), null);
  const won = new Set(['kohlental', 'messingkueste']);
  const offers = [{ from: 'messingkueste' }];
  const looks = linkLooks(won, 'kupferschlucht', offers, 'messingkueste');
  const km = looks.find((l) => l.a === 'kohlental' && l.b === 'messingkueste');
  assert.equal(km.state, 'won');
  assert.equal(km.toPick, null);
  const mk = looks.find((l) => l.a === 'messingkueste' && l.b === 'kupferschlucht');
  assert.deepEqual([mk.state, mk.toPick, mk.chosen], ['open', 'messingkueste', true]);
  assert.equal(looks.find((l) => l.a === 'kupferschlucht' && l.b === 'eisenkessel').state, 'locked');
  assert.equal(looks.filter((l) => l.toPick).length, 1);
  assert.ok(looks.filter((l) => l.road).every((l) => !l.toPick));
  // the two ways over a chapter seam run through a tunnel portal
  assert.deepEqual(looks.filter((l) => l.seam).map((l) => l.key).sort(), ['bergpass~eisenkessel', 'frostsee~hafenfestung']);
  for (const l of looks.filter((x) => x.seam)) {
    const p = netPoint(l.a, 1180, 590);
    const q = netPoint(l.b, 1180, 590);
    const s = seamPoint(p, q, 1180);
    assert.ok(s && Math.abs(s.x - 1180 / 3 * Math.max(p.chapter, q.chapter)) < 1e-9, `${l.key} portal on the seam`);
  }
  assert.equal(seamPoint(netPoint('kohlental', 1180, 590), netPoint('messingkueste', 1180, 590), 1180), null);
});

test('ART H2.3: a new track grows once, from the map just won', () => {
  const won = new Set(['kohlental', 'messingkueste', 'kupferschlucht']);
  const looks = linkLooks(won, 'rostfluss');
  assert.equal(newTracks(looks, null).size, 0, 'never opened: nothing grows');
  const before = new Set(['kohlental~messingkueste']);
  const grow = newTracks(looks, before);
  assert.deepEqual([...grow.entries()], [['kupferschlucht~messingkueste', 'kupferschlucht']]);
  assert.equal(newTracks(looks, new Set([...before, ...grow.keys()])).size, 0, 'then it stays');
  assert.equal(trackKey('b', 'a'), trackKey('a', 'b'));
});

test('ART H2.3: the train runs 3 s ease-in-out, holds 0.8 s at the target; without motion it stands at 60 %', () => {
  const T = THEME.campaignNet.train;
  assert.deepEqual(trainAt(0), { f: 0, hold: false });
  assert.equal(trainAt(T.run / 2).f, 0.5);
  assert.ok(trainAt(T.run * 0.1).f < 0.1, 'starts slowly');
  assert.deepEqual(trainAt(T.run + 0.1), { f: 1, hold: true });
  assert.deepEqual(trainAt(T.run + T.hold), { f: 0, hold: false }, 'then from the start again');
  assert.deepEqual(trainAt(5, true), { f: 0.6, hold: false });
});

test('Probe Sieg-Fahrt: while new tracks grow the train waits in its ring, then it leaves from the start', () => {
  const T = THEME.campaignNet.train;
  const d = THEME.campaignNet.grow;
  assert.equal(trainAt(d / 2, false, d).wait, true);
  assert.deepEqual(trainAt(d, false, d), { f: 0, hold: false });
  assert.equal(trainAt(d + T.run / 2, false, d).f, 0.5);
  assert.deepEqual(trainAt(0, true, d), { f: 0.6, hold: false }, 'without motion nothing waits');
});

test('ART H2.2: no two names overlap and no name leaves the net (1180 × 820 and 1366 × 1024)', () => {
  for (const [w, h] of [[1180, 590], [1366, 790]]) {
    const boxes = netNodes(w, h).map((n) => ({ id: n.id, ...nameBox(n, 104) })); // widest name ≈ 104 px at 15 px bold
    for (const b of boxes) {
      assert.ok(b.x0 >= 0 && b.x1 <= w && b.y1 <= h, `${b.id} inside`);
      for (const c of boxes) {
        if (c === b) continue;
        const apart = b.x1 <= c.x0 || c.x1 <= b.x0 || b.y1 <= c.y0 || c.y1 <= b.y0;
        assert.ok(apart, `${b.id} and ${c.id} overlap`);
      }
    }
  }
});

test('ui: the campaign is a net of ring buttons; the small chapter pictures are in the repo', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/campaignwindow.js', import.meta.url), 'utf8'); // the campaign window lives in campaignwindow.js
  assert.match(ui, /el\('button', \{ class: 'net-node', 'data-map': m\.id/);
  assert.match(ui, /panelClass\('maps', 'camp-full'\)/, 'H2.1: a full screen');
  assert.doesNotMatch(ui, /nn-name/, 'H2.2: names on the canvas');
  assert.match(ui, /drawCampaignNet\(canvas, netW, netH, netModel,/);
  for (const c of CONFIG.campaign.chapters) {
    const size = readFileSync(new URL(`../${c.net}`, import.meta.url)).length;
    assert.ok(size < 60000, `${c.net}: ${size} bytes`);
  }
});

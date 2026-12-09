// SL-070 (QA-Spaß 05.12.): the delivery is picked on the campaign net. Every delivery to the picked map has a kit sign
// beside its line (tap = take it, tap again = none); the train of the chosen delivery carries the kit icon on its loco.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { netNodes, linkLooks, supplyTags } from '../src/campaignview.js';
import { supplyOffers } from '../src/sim/front.js';

const ORDER = CONFIG.campaign.order;
const T = THEME.campaignNet.tag;
const CH1 = ORDER.slice(0, 5);
const allWon = Object.fromEntries(CH1.map((id) => [id, { normal: { win: true, lives: true, challenge: false } }]));

function layout(w, h, pick, chosen = null) {
  const at = Object.fromEntries(netNodes(w, h).map((n) => [n.id, n]));
  const offers = supplyOffers(allWon, pick);
  const looks = linkLooks(new Set(CH1), pick, offers, chosen);
  return { at, offers, tags: supplyTags(looks, at) };
}

test('one kit sign per delivery to the picked map, the chosen one marked', () => {
  for (const pick of CH1) {
    const { offers, tags } = layout(1180, 590, pick, null);
    assert.deepEqual(tags.map((g) => g.from).sort(), offers.map((o) => o.from).sort(), pick);
    assert.ok(tags.every((g) => !g.chosen));
    if (!offers.length) continue;
    const { tags: picked } = layout(1180, 590, pick, offers[0].from);
    assert.deepEqual(picked.filter((g) => g.chosen).map((g) => g.from), [offers[0].from]);
  }
  // a map without won neighbours has no sign
  const none = linkLooks(new Set(), 'messingkueste', [], null);
  assert.equal(supplyTags(none, Object.fromEntries(netNodes(1180, 590).map((n) => [n.id, n]))).length, 0);
});

test('a sign is a 44 px tap target that covers no ring button and no other sign (1180 × 820 and 1366 × 1024)', () => {
  assert.ok(T.r * 2 >= 44);
  for (const [w, h] of [[1180, 590], [1366, 790]]) {
    for (const pick of CH1) {
      const { at, tags } = layout(w, h, pick);
      for (const g of tags) {
        assert.ok(g.x - T.r >= 0 && g.x + T.r <= w && g.y - T.r >= 0 && g.y + T.r <= h, `${pick}/${g.from} inside the net`);
        for (const n of Object.values(at)) {
          const inX = g.x + T.r > n.x - T.node.w / 2 && g.x - T.r < n.x + T.node.w / 2;
          const inY = g.y + T.r > n.y + T.node.top && g.y - T.r < n.y + T.node.bottom;
          assert.ok(!(inX && inY), `${w}: sign ${g.from}→${pick} covers the ring button of ${n.id}`);
        }
        for (const o of tags) if (o !== g) assert.ok(Math.hypot(o.x - g.x, o.y - g.y) >= 2 * T.r, `${pick}: signs overlap`);
      }
    }
  }
});

test('a sign stands beside the middle of its line, not on the rails', () => {
  const { at, tags } = layout(1180, 590, 'eisenkessel');
  for (const g of tags) {
    const p = at[g.from];
    const q = at.eisenkessel;
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    const off = Math.abs((q.x - p.x) * (p.y - g.y) - (p.x - g.x) * (q.y - p.y)) / d; // distance to the line
    assert.ok(Math.abs(off - T.off) <= 1, `${g.from}: ${off.toFixed(1)} px beside the line`);
  }
});

test('ui: tap on a sign takes the delivery and restarts its train, tap again = none; the loco carries the kit icon', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/campaignwindow.js', import.meta.url), 'utf8'); // the campaign window lives in campaignwindow.js
  assert.match(ui, /supply = supplyNow\(\) === from \? null : from;/);
  assert.match(ui, /t0 = typeof performance/);
  assert.match(ui, /class: `net-supply\$\{g\.chosen \? ' chosen' : ''\}`/);
  assert.match(ui, /'aria-pressed': String\(g\.chosen\)/);
  assert.match(ui, /trainIcon: chosen \? supplyIcon\(/);
  const view = readFileSync(new URL('../src/campaignview.js', import.meta.url), 'utf8');
  assert.match(view, /model\.trainIcon/);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.net-supply \{[^}]*width: 44px; height: 44px;/);
});

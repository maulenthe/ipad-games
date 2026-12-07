// ART I3 „Depot als Lampe“ (Art 05.12.): a depot is a brass ring with a lamp in the biome light colour. On = in the
// network; off = not linked to the HQ, cut off or jammed. A passing carrier lifts the glow for a moment (no blinking).
// Ways end at the ring edge. The lamp stays at L* ≤ 85 (A1), overlapping glows at most @ 0.30.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { nodeLook, lampFill, ringGap, isRingNode } from '../src/nodeview.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getNetwork } from '../src/sim/network.js';

const N = THEME.role.node;

function lstar([r, g, b]) {
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
}

test('Depots sind Ring-Knoten, Fabriken und Türme nicht', () => {
  assert.equal(isRingNode('depot'), true);
  assert.equal(isRingNode('cableway'), false, 'die Seilbahn ist gestrichen');
  assert.equal(isRingNode('signal'), true, 'Signalturm ist ein Netz-Knoten (ART I1)');
  assert.equal(isRingNode('servicehall'), true, 'Wartungshalle ist ein Netz-Knoten (ART I1)');
  for (const t of ['hq', 'boltshop', 'sawmill', 'crossbow', 'lab']) assert.equal(isRingNode(t), false, t);
  assert.equal(ringGap('depot'), N.r);
  assert.equal(ringGap('boltshop'), null);
  assert.ok(Math.abs(N.r * 2 - 0.62) < 1e-9, 'Ring Ø 0,62');
});

test('Lampe an im Netz, aus ohne Verbindung oder lahmgelegt', () => {
  const on = nodeLook({ level: 1 }, true);
  assert.equal(on.on, true);
  assert.equal(on.glowA, N.glowA);
  const off = nodeLook({ level: 1 }, false);
  assert.equal(off.on, false);
  assert.equal(off.glowA, 0);
  assert.equal(nodeLook({ level: 1, jam: 3 }, true).on, false, 'Sappeur: lahmgelegt = aus');
});

test('Ein Träger hebt den Schein für 2 s, dann zurück – nie über 0,30', () => {
  const D = CONFIG.anim.depotFlare;
  assert.equal(D, 2);
  assert.equal(nodeLook({}, true, 10, 9).glowA, N.flareA);
  assert.equal(nodeLook({}, true, 10 + D, 10).glowA, N.glowA);
  assert.equal(nodeLook({}, false, 10, 9.5).glowA, 0, 'eine dunkle Lampe flackert nicht');
  assert.ok(N.flareA <= N.glowMax && N.glowA <= N.glowMax);
  assert.ok(N.glowMax <= 0.3);
});

test('Die Lampe bleibt in jedem Biom bei L* ≤ 85 (A1), das Licht kommt aus dem Biom', () => {
  for (const [name, b] of Object.entries(THEME.biomes)) {
    const L = lstar(lampFill(b.light.glow));
    assert.ok(L <= 85, `${name}: L* ${L.toFixed(1)}`);
    assert.ok(L >= 70, `${name}: Lampe zu dunkel (L* ${L.toFixed(1)})`);
  }
  assert.equal(THEME.biomes.coal.light.glow, '#ffd9a0');
  assert.equal(THEME.biomes.coast.light.glow, '#e6f0ff');
  assert.equal(THEME.biomes.winter.light.glow, '#ffc87a');
  assert.ok(lstar(lampFill(N.off)) < 30, 'aus = dunkel');
});

test('Ein Depot ohne Weg zum HQ hat die Lampe aus, eins im Netz an', () => {
  const s = createState(1, 'kohlental');
  s.gold = 2000;
  const net0 = () => getNetwork(s);
  // a chain HQ → A → B, then A goes: B stands without a way to the HQ
  let pair = null;
  const tryBuild = (c, r) => applyAction(s, { type: 'build', building: 'depot', col: c, row: r }).ok;
  for (let r = 0; r < 20 && !pair; r++) {
    for (let c = 0; c < 40 && !pair; c++) {
      if (!tryBuild(c, r)) continue;
      let a = s.buildings.at(-1);
      for (let r2 = 0; r2 < 20 && !pair; r2++) {
        for (let c2 = 0; c2 < 40 && !pair; c2++) {
          if (Math.abs(c2 - c) + Math.abs(r2 - r) < 3 || !tryBuild(c2, r2)) continue;
          const b = s.buildings.at(-1);
          assert.ok(applyAction(s, { type: 'demolish', id: a.id }).ok);
          if (!net0().depotById.has(b.id)) pair = { b };
          else {
            assert.ok(applyAction(s, { type: 'demolish', id: b.id }).ok);
            assert.ok(tryBuild(c, r));
            a = s.buildings.at(-1);
          }
        }
      }
      if (!pair) applyAction(s, { type: 'demolish', id: s.buildings.at(-1).id });
    }
  }
  assert.ok(pair, 'ein abgeschnittenes Depot gefunden');
  const net = getNetwork(s);
  assert.equal(nodeLook(pair.b, net.depotById.has(pair.b.id)).on, false);
  const hq = s.buildings.find((b) => b.type === 'hq');
  assert.equal(nodeLook(hq, net.depotById.has(hq.id)).on, true);
});

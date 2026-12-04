// Netzlicht (ART.md "Art Bible 2.0" A and B, layer 3): the map lies in dusk, light exists only where the network
// reaches. Every connected depot and HQ is a lamp with radius netRadius + pad; a new one opens its circle in
// CONFIG.netLight.grow seconds. A cut or lost link takes the light away (only connected depots shine).
// The enemy path is spared by dusk and glow (ART A2: same darkness everywhere); the gates keep half the dusk.
// Pure part (netLightOn, lightSources) is tested; drawNetLight paints two cached canvases under the field signs.
import { CONFIG } from './config.js';
import { THEME, biomeOf, tint } from './theme.js';
import { getMap, TERRAIN, gatesOf } from './sim/map.js';
import { getNetwork, centerOf, netRadius } from './sim/network.js';
import { waysOn } from './sim/ways.js';

const L = CONFIG.netLight;
const TAU = Math.PI * 2;

/** True when the map draws the network light: chapter II+ (biome other than coal) or a map with living ways (all maps since v0.134.0). */
export function netLightOn(state) {
  const m = CONFIG.maps[state.mapId];
  if (!m) return false;
  return (m.biome ?? 'coal') !== 'coal' || waysOn(state);
}

/**
 * Light circles in tile units: { id, x, y, r } for every connected depot and HQ. `born` (Map id -> seconds) holds the
 * first time a lamp was seen; a lamp younger than L.grow grows with ease-out. Returns { list, growing }.
 */
export function lightSources(state, born = null, now = 0) {
  const net = getNetwork(state);
  const list = [];
  let growing = false;
  for (const b of net.depots) {
    const c = centerOf(b);
    let r = netRadius(state, b) + L.pad;
    const t0 = born?.get(b.id);
    if (t0 !== undefined && now - t0 < L.grow) {
      const k = Math.max(0, (now - t0) / L.grow);
      r *= 1 - (1 - k) ** 3;
      growing = true;
    }
    list.push({ id: b.id, x: c.x, y: c.y, r });
  }
  return { list, growing };
}

/** Erases the path tiles from a light layer (composite destination-out set by the caller). */
function clearPath(g, map, px) {
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) if (map.terrainAt(c, r) === TERRAIN.path) g.fillRect(c * px, r * px, px, px);
  }
}

/** Renderer-side cache: one per renderer (createNetLight in render.js). */
export function createNetLight() {
  let key = '';
  let known = null; // state the `born` map belongs to
  const born = new Map();
  let dusk = null;
  let glow = null;
  let pools = null; // ART B3.3: lamp pools under depots and HQ (winter), drawn additively

  function build(state, map, sources, biome) {
    const px = L.px;
    const w = map.cols * px;
    const h = map.rows * px;
    if (!dusk || dusk.width !== w || dusk.height !== h) {
      dusk = document.createElement('canvas');
      glow = document.createElement('canvas');
      pools = document.createElement('canvas');
      dusk.width = glow.width = pools.width = w;
      dusk.height = glow.height = pools.height = h;
    }
    const d = dusk.getContext('2d');
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, w, h);
    d.fillStyle = tint(biome.light.dusk, biome.light.duskA);
    d.fillRect(0, 0, w, h);
    // Gates: only part of the dusk (you see enemies coming).
    d.globalCompositeOperation = 'destination-out';
    d.fillStyle = tint(THEME.mask, 1 - L.pathShare);
    for (const g of gatesOf(map)) { d.beginPath(); d.arc(g.x * px, g.y * px, L.gateRadius * px, 0, TAU); d.fill(); }
    // Lamps: clear the dusk inside each circle with a soft edge.
        for (const s of sources) {
      if (s.r <= 0) continue;
      const R = s.r * px;
      const inner = Math.max(0, (s.r - L.edge) / s.r);
      const grad = d.createRadialGradient(s.x * px, s.y * px, 0, s.x * px, s.y * px, R);
      grad.addColorStop(0, tint(THEME.mask, 1));
      grad.addColorStop(inner, tint(THEME.mask, 1));
      grad.addColorStop(1, tint(THEME.mask, 0));
      d.fillStyle = grad;
      d.beginPath(); d.arc(s.x * px, s.y * px, R, 0, TAU); d.fill();
    }
    // ART A2: the light spares the enemy path – a quiet lane of the same darkness inside and outside the network.
    // Its own colour (L* 23–27) already lies between the dusk and the lit ground, so neither layer touches it.
    d.fillStyle = tint(THEME.mask, 1);
    clearPath(d, map, px);
    d.globalCompositeOperation = 'source-over';
    // Glow: the biome light, stronger towards the middle (drawn additively by the renderer).
    const g = glow.getContext('2d');
    g.clearRect(0, 0, w, h);
    const a = biome.light.glowA;
    const p = pools.getContext('2d');
    if (biome.light.blend) {
      // ART B3.3 (winter): one even tint over the whole network – the union of the lamp circles as a mask (in the
      // pool canvas for a moment), so overlapping lamps never stack into a brighter, yellower spot.
      p.clearRect(0, 0, w, h);
      for (const s of sources) {
        if (s.r <= 0) continue;
        const R = s.r * px;
        const grad = p.createRadialGradient(s.x * px, s.y * px, 0, s.x * px, s.y * px, R);
        grad.addColorStop(0, tint(THEME.mask, 1));
        grad.addColorStop(Math.max(0, (s.r - L.edge) / s.r), tint(THEME.mask, 1));
        grad.addColorStop(1, tint(THEME.mask, 0));
        p.fillStyle = grad;
        p.beginPath(); p.arc(s.x * px, s.y * px, R, 0, TAU); p.fill();
      }
      g.fillStyle = tint(biome.light.glow, a);
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(pools, 0, 0);
      g.globalCompositeOperation = 'source-over';
    } else {
      for (const s of sources) {
        if (s.r <= 0) continue;
        const R = s.r * px;
        const grad = g.createRadialGradient(s.x * px, s.y * px, 0, s.x * px, s.y * px, R);
        grad.addColorStop(0, tint(biome.light.glow, a * L.glowCore));
        grad.addColorStop(L.glowMid, tint(biome.light.glow, a));
        grad.addColorStop(1, tint(biome.light.glow, 0));
        g.fillStyle = grad;
        g.beginPath(); g.arc(s.x * px, s.y * px, R, 0, TAU); g.fill();
      }
    }
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = tint(THEME.mask, 1);
    clearPath(g, map, px);
    g.globalCompositeOperation = 'source-over';
    // ART B3.3 lamp pools: a soft warm circle under every connected depot (Ø 1.6) and HQ (Ø 2.4).
    p.clearRect(0, 0, w, h);
    const P = biome.light.pool;
    if (!P) return;
    for (const s of sources) {
      const b = state.buildings.find((x) => x.id === s.id);
      const R = (b?.type === 'hq' ? P.hq : P.depot) * px;
      const grad = p.createRadialGradient(s.x * px, s.y * px, 0, s.x * px, s.y * px, R);
      grad.addColorStop(0, tint(P.color, P.alpha));
      grad.addColorStop(1, tint(P.color, 0));
      p.fillStyle = grad;
      p.beginPath(); p.arc(s.x * px, s.y * px, R, 0, TAU); p.fill();
    }
    p.globalCompositeOperation = 'destination-out';
    p.fillStyle = tint(THEME.mask, 1);
    clearPath(p, map, px);
    p.globalCompositeOperation = 'source-over';
  }

  /** Draws layer 3 in world units (camera transform set, T px per tile). netView: network view open (half dusk). */
  function draw(ctx, state, T, now, netView) {
    if (!netLightOn(state)) return;
    const map = getMap(state.mapId);
    const net = getNetwork(state);
    if (known !== state) {
      // New match or loaded save: every lamp is already lit.
      known = state;
      born.clear();
      for (const b of net.depots) born.set(b.id, -1e9);
    }
    for (const b of net.depots) if (!born.has(b.id)) born.set(b.id, now);
    const { list, growing } = lightSources(state, born, now);
    const k = `${state.mapId}|${net.rev}|${list.length}`;
    if (growing || k !== key || !dusk) {
      build(state, map, list, biomeOf(map.biome));
      key = growing ? '' : k;
    }
    const W = map.cols * T;
    const H = map.rows * T;
    const light = biomeOf(map.biome).light;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    // ART B3.3: winter tints (blend 'color') instead of adding light; other biomes add it ('lighter').
    ctx.globalCompositeOperation = light.blend ?? 'lighter';
    ctx.drawImage(glow, 0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    if (light.pool) ctx.drawImage(pools, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = netView ? L.netViewShare : 1;
    ctx.drawImage(dusk, 0, 0, W, H);
    ctx.restore();
  }

  return { draw };
}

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
 * first time a lamp was seen; a lamp younger than L.grow grows with ease-out (k: 0..1). Returns { list, growing }.
 */
export function lightSources(state, born = null, now = 0) {
  const net = getNetwork(state);
  const list = [];
  let growing = false;
  for (const b of net.depots) {
    const c = centerOf(b);
    let r = netRadius(state, b) + L.pad;
    let k = 1; // ART O2: share of the lamp that is on (ease-out), the lamp pool follows it
    const t0 = born?.get(b.id);
    if (t0 !== undefined && now - t0 < L.grow) {
      k = 1 - (1 - Math.max(0, (now - t0) / L.grow)) ** 3;
      r *= k;
      growing = true;
    }
    list.push({ id: b.id, x: c.x, y: c.y, r, k });
  }
  return { list, growing };
}

/**
 * ART AG1 (15.12., Schnee bei Tag): the network edge as a snow edge, not as poles. Runs of points (flat [x, y, …],
 * tiles) every ≤ `step` tiles on the border of the union of the lamp circles, `inset` inside each circle (the middle
 * of its soft edge), moved by `off` (> 0 outwards). A run breaks at the enemy path, a gate, the map border and inside
 * another lamp – tested at the border itself, so the runs of every `off` break at the same places.
 */
export function edgeRuns(sources, map, step, inset, off = 0) {
  const gates = gatesOf(map);
  const runs = [];
  for (const s of sources) {
    const R = s.r - inset;
    if (R <= 0) continue;
    const n = Math.max(12, Math.ceil((TAU * R) / step));
    const ok = [];
    for (let i = 0; i < n; i++) {
      const c = Math.cos((i / n) * TAU);
      const sn = Math.sin((i / n) * TAU);
      const x = s.x + c * R;
      const y = s.y + sn * R;
      ok.push(x >= 0 && y >= 0 && x < map.cols && y < map.rows && map.terrainAt(Math.floor(x), Math.floor(y)) !== TERRAIN.path
        && !gates.some((g) => Math.hypot(x - g.x, y - g.y) < L.gateRadius)
        && !sources.some((o) => o !== s && Math.hypot(x - o.x, y - o.y) < o.r - inset - 0.05));
    }
    const at = (i) => [s.x + Math.cos((i / n) * TAU) * (R + off), s.y + Math.sin((i / n) * TAU) * (R + off)];
    const gap = ok.indexOf(false);
    if (gap < 0) { const run = []; for (let i = 0; i <= n; i++) run.push(...at(i % n)); runs.push(run); continue; } // closed
    let run = null;
    for (let k = 1; k <= n; k++) {
      const i = (gap + k) % n;
      if (ok[i]) (run ??= []).push(...at(i));
      else if (run) { if (run.length >= 4) runs.push(run); run = null; }
    }
  }
  return runs;
}

/** One Path2D (tiles) of edgeRuns. */
function runPath(runs) {
  const p = new Path2D();
  for (const r of runs) { p.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], r[i + 1]); }
  return p;
}

/** ART AG1: shadow band outside (soft to 0), light seam inside – in world units (T px per tile). */
function drawRim(ctx, T, rim, R) {
  ctx.save();
  ctx.scale(T, T);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = R.shadow;
  ctx.lineWidth = R.band / 2;
  ctx.stroke(rim.near);
  ctx.globalAlpha = R.farA;
  ctx.stroke(rim.far);
  ctx.globalAlpha = R.lightA;
  ctx.strokeStyle = R.light;
  ctx.lineWidth = R.lightW / T;
  ctx.stroke(rim.light);
  ctx.restore();
}

/** ART O2: a fresh match – no wave yet, the HQ is the only building. Its lamp switches on with the first picture. */
export function lightsOn(state) {
  return state.wave === 0 && state.buildings.length === 1 && state.buildings[0].type === 'hq';
}

/** ART J1: dusk factor f on the biome dusk alpha a, capped so a × f stays ≤ THEME.endlessShift.duskMax. */
export function duskFactor(a, f) {
  return Math.max(0, Math.min(f, THEME.endlessShift.duskMax / a));
}

/** Erases the path tiles from a light layer (composite destination-out set by the caller). */
function clearPath(g, map, px, kind = TERRAIN.path) {
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) if (map.terrainAt(c, r) === kind) g.fillRect(c * px, r * px, px, px);
  }
}

/** ART B6.4: the glacier keeps only `glacier.light` of the lamp tint (it stays blue in the light). */
function dimGlacier(g, map, px) {
  if (map.biome !== 'winter' || !map.slopes?.length) return;
  g.fillStyle = tint(THEME.mask, 1 - THEME.winterArt.glacier.light);
  for (const [a, b, w, h] of map.slopes) g.fillRect(a * px, b * px, w * px, h * px);
}

/** Renderer-side cache: one per renderer (createNetLight in render.js). */
export function createNetLight() {
  let key = '';
  let known = null; // state the `born` map belongs to
  const born = new Map();
  let dusk = null;
  let glow = null;
  let pools = null; // ART B3.3: lamp pools under depots and HQ (winter), drawn additively
  let cool = null; // ART B4.3: cool tone outside the network (chapter I), the dusk shape filled with light.cool
  let gridKey = '';
  let grid = null; // ART B4.4: Path2D of the grid lines, without edges at the enemy path
  let rim = null; // ART AG1: Path2D of the snow edge (edgeRuns), rebuilt with the light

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
    // ART AC2: by day water keeps only waterShare of the haze (it turned milky)
    if (biome.light.waterShare != null) { d.fillStyle = tint(THEME.mask, 1 - biome.light.waterShare); clearPath(d, map, px, TERRAIN.water); }
    // ART A2: the light spares the enemy path – a quiet lane of the same darkness inside and outside the network.
    // Its own colour (L* 23–27) already lies between the dusk and the lit ground, so neither layer touches it.
    d.fillStyle = tint(THEME.mask, 1);
    clearPath(d, map, px);
    d.globalCompositeOperation = 'source-over';
    // ART Q1: by day the path keeps pathShare of the haze – the same inside and outside, so no dark spot in the net
    if (biome.light.pathShare) {
      d.fillStyle = tint(biome.light.dusk, biome.light.duskA * biome.light.pathShare);
      clearPath(d, map, px);
    }
    // ART B4.3: the cool tone takes the dusk shape (outside the light, path and gates spared like the dusk).
    if (biome.light.cool) {
      if (!cool || cool.width !== w || cool.height !== h) { cool = document.createElement('canvas'); cool.width = w; cool.height = h; }
      const k = cool.getContext('2d');
      k.globalCompositeOperation = 'source-over';
      k.clearRect(0, 0, w, h);
      k.fillStyle = tint(biome.light.cool.color, 1);
      k.fillRect(0, 0, w, h);
      k.globalCompositeOperation = 'destination-in';
      k.drawImage(dusk, 0, 0);
      k.globalCompositeOperation = 'source-over';
    }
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
    dimGlacier(g, map, px);
    g.globalCompositeOperation = 'source-over';
    // ART B3.3 lamp pools: a soft warm circle under every connected depot (Ø 1.6) and HQ (Ø 2.4).
    p.clearRect(0, 0, w, h);
    const P = biome.light.pool;
    if (!P) return;
    for (const s of sources) {
      const b = state.buildings.find((x) => x.id === s.id);
      const hq = b?.type === 'hq';
      const R = (hq ? P.hq : P.depot) * px;
      const a = (hq ? P.hqAlpha ?? P.alpha : P.alpha) * (s.k ?? 1); // ART O2: a pool switches on with its lamp
      const grad = p.createRadialGradient(s.x * px, s.y * px, 0, s.x * px, s.y * px, R);
      grad.addColorStop(0, tint(P.color, a));
      if (hq && P.hqCore) grad.addColorStop(P.hqCore, tint(P.color, a * P.hqCoreA)); // ART O3: flat core beside the HQ
      grad.addColorStop(1, tint(P.color, 0));
      p.fillStyle = grad;
      p.beginPath(); p.arc(s.x * px, s.y * px, R, 0, TAU); p.fill();
    }
    p.globalCompositeOperation = 'destination-out';
    p.fillStyle = tint(THEME.mask, 1);
    clearPath(p, map, px);
    dimGlacier(p, map, px);
    p.globalCompositeOperation = 'source-over';
  }

  /** Grid lines as one Path2D (world units), cached per map: every tile edge except edges at the enemy path. */
  function gridPath(map, T) {
    const k = `${map.id}|${T}`;
    if (grid && gridKey === k) return grid;
    const path = (c, r) => { const t = map.terrainAt(c, r); return t === TERRAIN.path; };
    const p = new Path2D();
    // Vertical edges: x = col, between tiles col − 1 and col; runs of free edges become one line.
    for (let col = 0; col <= map.cols; col++) {
      let start = -1;
      for (let r = 0; r <= map.rows; r++) {
        const free = r < map.rows && !path(col - 1, r) && !path(col, r);
        if (free && start < 0) start = r;
        if (!free && start >= 0) { p.moveTo(col * T, start * T); p.lineTo(col * T, r * T); start = -1; }
      }
    }
    for (let r = 0; r <= map.rows; r++) {
      let start = -1;
      for (let col = 0; col <= map.cols; col++) {
        const free = col < map.cols && !path(col, r - 1) && !path(col, r);
        if (free && start < 0) start = col;
        if (!free && start >= 0) { p.moveTo(start * T, r * T); p.lineTo(col * T, r * T); start = -1; }
      }
    }
    grid = p;
    gridKey = k;
    return p;
  }

  /**
   * ART B4.4 Raster nur im Licht: the terrain holds the grid @ out; this raises it to `lit` inside the lamp circles
   * (clip to their union, `list`) or everywhere (list null). Opacity `target` reached over the baked line.
   */
  function drawGrid(ctx, map, T, list, target) {
    const G = THEME.gridLight;
    const a = 1 - (1 - target) / (1 - G.out);
    if (a <= 0) return;
    ctx.save();
    if (list) {
      ctx.beginPath();
      let any = false;
      for (const s of list) {
        const R = (s.r - L.edge / 2) * T;
        if (R <= 0) continue;
        ctx.moveTo(s.x * T + R, s.y * T);
        ctx.arc(s.x * T, s.y * T, R, 0, TAU);
        any = true;
      }
      if (!any) { ctx.restore(); return; }
      ctx.clip();
    }
    ctx.strokeStyle = tint(biomeOf(map.look ?? map.biome).grid ?? G.color, a);
    ctx.lineWidth = 1;
    ctx.stroke(gridPath(map, T));
    ctx.restore();
  }

  /** Lamp birth times: a new match lights every lamp at once, a new depot lights up from `now`. Returns the network. */
  function noteLamps(state, now) {
    const net = getNetwork(state);
    if (known !== state) {
      // New match or loaded save: every lamp is already lit – except the first picture of a fresh match (ART O2, Art
      // 07.12.): only the HQ stands, no wave yet – its lamp switches on in L.grow like a new depot („das Licht geht an“).
      known = state;
      born.clear();
      const fresh = lightsOn(state);
      for (const b of net.depots) born.set(b.id, fresh && b.type === 'hq' ? now : -1e9);
    }
    for (const b of net.depots) if (!born.has(b.id)) born.set(b.id, now);
    return net;
  }

  /**
   * Leistung (CEO 06.12.): a key that stays the same while layer 3 looks the same (render.js then reuses the lit
   * terrain), or null while a lamp still grows in.
   */
  function steadyKey(state, now) {
    if (!netLightOn(state)) return `off|${state.mapId}`;
    const net = noteLamps(state, now);
    const { list, growing } = lightSources(state, born, now);
    return growing ? null : `${state.mapId}|${net.rev}|${list.length}`;
  }

  /**
   * Draws layer 3 in world units (camera transform set, T px per tile). netView: network view open (half dusk).
   * building: a building is being placed – the grid shows everywhere (B4.4). shift: ART J1 endless look (shiftview.js)
   * with `dusk` (outside) and `light` (inside) factors; the network view keeps factor 1.
   */
  function draw(ctx, state, T, now, netView, building = false, shift = null) {
    if (!netLightOn(state)) {
      drawGrid(ctx, getMap(state.mapId), T, null, building ? THEME.gridLight.build : THEME.gridLight.lit);
      return;
    }
    const map = getMap(state.mapId);
    const net = noteLamps(state, now);
    const { list, growing } = lightSources(state, born, now);
    const k = `${state.mapId}|${net.rev}|${list.length}`;
    const S = biomeOf(map.look ?? map.biome).light.rim;
    if (growing || k !== key || !dusk) {
      build(state, map, list, biomeOf(map.look ?? map.biome));
      const at = (off) => runPath(edgeRuns(list, map, S.step, L.edge / 2, off));
      rim = S ? { near: at(S.band / 4), far: at((S.band * 3) / 4), light: at(-S.lightIn) } : null;
      key = growing ? '' : k;
    }
    const W = map.cols * T;
    const H = map.rows * T;
    const light = biomeOf(map.look ?? map.biome).light;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    // ART B3.3: winter tints (blend 'color') instead of adding light; other biomes add it ('lighter').
    ctx.globalCompositeOperation = light.blend ?? 'lighter';
    const fIn = shift && !netView ? shift.light : 1;
    ctx.globalAlpha = Math.min(1, fIn);
    ctx.drawImage(glow, 0, 0, W, H);
    if (fIn > 1) { ctx.globalAlpha = fIn - 1; ctx.drawImage(glow, 0, 0, W, H); } // J1: a stronger lamp = the glow once more
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = light.pool?.blend ?? 'lighter'; // ART Q1: soft-light pools by day
    if (light.pool) ctx.drawImage(pools, 0, 0, W, H);
    if (light.cool) {
      // cool canvas holds the dusk alpha (duskA); scale it to the cool opacity
      ctx.globalCompositeOperation = light.cool.blend ?? 'source-over';
      ctx.globalAlpha = Math.min(1, light.cool.alpha / light.duskA) * (netView ? L.netViewShare : 1);
      ctx.drawImage(cool, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';
    if (building) drawGrid(ctx, map, T, null, THEME.gridLight.build);
    else drawGrid(ctx, map, T, list, THEME.gridLight.lit);
    ctx.globalAlpha = netView ? L.netViewShare : 1;
    const fOut = shift && !netView ? duskFactor(light.duskA, shift.dusk) : 1;
    if (fOut < 1) ctx.globalAlpha *= fOut;
    ctx.drawImage(dusk, 0, 0, W, H);
    if (fOut > 1) {
      // J1: darker outside – the dusk once more, so the plain dusk alpha a ends at a × f (gates keep their share).
      ctx.globalAlpha = (fOut - 1) / (1 - light.duskA);
      ctx.drawImage(dusk, 0, 0, W, H);
    }
    ctx.globalAlpha = 1;
    if (S && rim) drawRim(ctx, T, rim, S);
    ctx.restore();
  }

  return { draw, steadyKey };
}

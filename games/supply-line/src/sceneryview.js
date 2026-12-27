// ART P3 „Das Land lebt im Netzlicht“ (Art 08.12.): model-railway scenery against the empty board. Groups of 2–3 dark
// pieces (house, fence, cart …) per chapter on free ground, ≥ 2 tiles from the path and the HQ, at most 8 per map.
// Their place is fixed from the map id (a view hash, not rng.js). The bodies go into the terrain cache (render.js);
// a piece under a building is left out. The windows are drawn every frame: dark outside the net light, lit inside –
// a new light circle switches them on one by one from the inside out.
import { landOf, windowSpot } from './landart.js';
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { TERRAIN } from './sim/map.js';
import { landPieces, landDrawings } from './mountainview.js';

const S = CONFIG.scenery;
const TAU = Math.PI * 2;

/** Chapter look of a biome: I (coal), II (coast, mountain), III (winter). */
/** Colours of the pieces: the chapter look, the day plate its own (CONFIG.dayPlate). */
export function sceneryColours(biome) {
  return ((biome === 'day' || biome === 'winterDay' || biome === 'mountainDay' || biome === 'coastDay') && THEME.scenery[biome]) || THEME.scenery[sceneryLook(biome)];
}

export function sceneryLook(biome) {
  return biome === 'winter' ? 'III' : biome === 'coast' || biome === 'mountain' ? 'II' : 'I';
}

function hashOf(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function rand(seed) { // mulberry32
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cache = new Map();

/**
 * Pieces of a map: [{ col, row, kind, window, group }] (window = has a window). Fixed per map; cached.
 * Free tile = ground, every path tile ≥ `pathGap` tiles away (Chebyshev), not within `hqGap` tiles of the HQ.
 */
export function sceneryOf(map) {
  if (cache.has(map.id)) return cache.get(map.id);
  const { cols, rows } = map;
  const free = new Uint8Array(cols * rows);
  const hq = map.hq;
  const nearPath = (c, r) => {
    const k = S.pathGap - 1; // a path tile at pathGap tiles (Chebyshev) is far enough
    for (let dr = -k; dr <= k; dr++) {
      for (let dc = -k; dc <= k; dc++) {
        const cc = c + dc, rr = r + dr;
        if (cc >= 0 && rr >= 0 && cc < cols && rr < rows && map.terrainAt(cc, rr) === TERRAIN.path) return true;
      }
    }
    return false;
  };
  let count = 0;
  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      if (map.terrainAt(c, r) !== TERRAIN.ground || nearPath(c, r)) continue;
      if (hq && c >= hq.col - S.hqGap && c < hq.col + 2 + S.hqGap && r >= hq.row - S.hqGap && r < hq.row + 2 + S.hqGap) continue;
      free[r * cols + c] = 1;
      count++;
    }
  }
  const groups = Math.min(S.maxGroups, Math.floor(count / S.tilesPerGroup));
  for (const [c, r] of map.trail ?? []) free[r * cols + c] = 0; // the trail poles keep their tiles
  const rnd = rand(hashOf(String(map.id)));
  const look = sceneryLook(map.biome);
  const kinds = S.kinds[map.id] ?? S.kinds[look]; // ART P3.W: a winter map may tell its own story
  const isFree = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && free[r * cols + c] === 1;
  const nearWater = (c, r) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => {
    const cc = c + dc, rr = r + dr;
    return cc >= 0 && rr >= 0 && cc < cols && rr < rows && map.terrainAt(cc, rr) === TERRAIN.water;
  });
  const pieces = [];
  const anchors = [];
  for (let g = 0; g < groups; g++) {
    const half = g % 2; // alternate the halves of the board: both get groups
    for (let tries = 0; tries < 200; tries++) {
      const c = half ? Math.floor(cols / 2 + rnd() * (cols / 2)) : Math.floor(rnd() * (cols / 2));
      const r = Math.floor(rnd() * rows);
      if (!isFree(c, r) || anchors.some((a) => Math.hypot(a.c - c, a.r - r) < S.groupGap)) continue;
      anchors.push({ c, r });
      const spots = [[c, r], ...[[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1]].map(([dc, dr]) => [c + dc, r + dr]).filter(([cc, rr]) => isFree(cc, rr))];
      const n = Math.min(spots.length, 2 + Math.floor(rnd() * 2));
      for (let i = 0; i < n; i++) {
        const [pc, pr] = spots[i];
        let kind = i === 0 ? kinds[0] : kinds[1 + Math.floor(rnd() * (kinds.length - 1))];
        if (kind === 'boat' && !nearWater(pc, pr)) kind = kinds[1];
        free[pr * cols + pc] = 0;
        pieces.push({ col: pc, row: pr, kind, window: i === 0, group: g });
      }
      break;
    }
  }
  // ART AF2/AF3: the mountain by day – rock heads on the domes, dwarf pines, boulders (no group, no window)
  if (map.look === 'mountainDay') pieces.push(...landPieces(map, isFree));
  // QA-Spaß 15.12.: a map with a `trail` (Gletscher) marks its safe way with poles – no group, no window.
  for (const [col, row] of map.trail ?? []) pieces.push({ col, row, kind: 'pole', window: false, group: -1, trail: true });
  cache.set(map.id, pieces);
  return pieces;
}

/** Key of the pieces under a building right now (the terrain cache is rebuilt when it changes). */
export function sceneryCover(map, buildings) {
  const pieces = sceneryOf(map);
  if (!pieces.length) return '';
  let key = '';
  for (let i = 0; i < pieces.length; i++) if (coveredBy(pieces[i], buildings)) key += `${i},`;
  return key;
}

function coveredBy(p, buildings) {
  for (const b of buildings) {
    const s = CONFIG.buildings[b.type]?.size ?? 1;
    if (p.col >= b.col && p.col < b.col + s && p.row >= b.row && p.row < b.row + s) return true;
  }
  return false;
}

/**
 * The piece bodies (terrain cache, world px). hidden = Set of piece indices under a building. trail: draw only the trail
 * poles (they stand on the glacier, so they come after it) instead of everything else.
 */
export function drawScenery(g, map, T, hidden, trail = false, land = null) {
  const C = THEME.scenery;
  const L = sceneryColours(map.look ?? map.biome);
  const painted = (p) => land !== null && land.piece(p, true); // a painted sprite stands here (landart.js)
  g.save();
  if (L.shadow) { // day plate: the same pieces once in the shadow colour, offset to the bottom right
    const sh = { body: L.shadow, roof: L.shadow, line: L.shadow, cast: L.drop }; // cast: the pole casts its shadow (ART AG2)
    g.strokeStyle = sh.line;
    g.translate(L.drop[0] * T, L.drop[1] * T);
    sceneryOf(map).forEach((p, i) => { if (!hidden?.has(i) && !!p.trail === trail && !painted(p)) piece[p.kind](g, p.col * T, p.row * T, T, sh, { ...C, windowDark: L.shadow }, p); });
    g.translate(-L.drop[0] * T, -L.drop[1] * T);
  }
  g.lineWidth = C.outlineW;
  g.strokeStyle = L.line;
  g.lineJoin = 'round';
  const Cw = L.windowDark ? { ...C, windowDark: L.windowDark } : C; // ART Q1: dark windows by day
  sceneryOf(map).forEach((p, i) => {
    if (hidden?.has(i) || !!p.trail !== trail) return;
    if (painted(p)) { land.piece(p); return; }
    const x = p.col * T, y = p.row * T;
    piece[p.kind](g, x, y, T, L, Cw, p);
  });
  g.restore();
}

// One drawing per kind (x, y = tile corner, T = tile px). Sizes from ART P3.
function body(g, x, y, w, h, fill) {
  g.fillStyle = fill;
  g.beginPath(); g.rect(x, y, w, h); g.fill(); g.stroke();
}
function house(g, x, y, T, L, C, roof = 'gable') {
  const w = (roof === 'shed' ? 0.5 : 0.6) * T, h = 0.4 * T;
  const bx = x + (T - w) / 2, by = y + T * 0.45;
  body(g, bx, by, w, h, L.body);
  g.fillStyle = L.roof;
  g.beginPath();
  if (roof === 'shed') { g.moveTo(bx - 2, by); g.lineTo(bx + w + 2, by - 0.16 * T); g.lineTo(bx + w + 2, by); }
  else { g.moveTo(bx - 2, by); g.lineTo(bx + w / 2, by - 0.22 * T); g.lineTo(bx + w + 2, by); }
  g.closePath(); g.fill(); g.stroke();
  if (L.snow) {
    g.globalAlpha = L.snowA;
    g.fillStyle = L.snow;
    g.beginPath(); g.moveTo(bx - 2, by); g.lineTo(bx + w / 2, by - 0.22 * T); g.lineTo(bx + w + 2, by); g.closePath(); g.fill();
    g.globalAlpha = 1;
  }
  const ws = S.window * T; // the dark window (lit in drawWindows)
  g.fillStyle = C.windowDark;
  g.fillRect(bx + w / 2 - ws / 2, by + h * 0.35, ws, ws);
}
function fence(g, x, y, T, L, C, snow = false) {
  const y0 = y + T * 0.55;
  g.strokeStyle = L.body;
  g.lineWidth = Math.max(1.5, T * 0.04);
  g.beginPath();
  for (let i = 0; i < 3; i++) { const px = x + T * (-0.1 + i * 0.6); g.moveTo(px, y0 - T * 0.18); g.lineTo(px, y0 + T * 0.1); }
  g.moveTo(x - T * 0.1, y0 - T * 0.1); g.lineTo(x + T * 1.1, y0 - T * 0.1);
  g.moveTo(x - T * 0.1, y0); g.lineTo(x + T * 1.1, y0);
  g.stroke();
  if (snow) {
    g.globalAlpha = L.snowA;
    g.fillStyle = L.snow;
    g.beginPath(); g.ellipse(x + T * 0.5, y0 + T * 0.08, T * 0.6, T * 0.08, 0, 0, TAU); g.fill();
    g.globalAlpha = 1;
  }
  g.strokeStyle = L.line;
  g.lineWidth = C.outlineW;
}
function cart(g, x, y, T, L) {
  g.strokeStyle = L.roof; // stub track: two rails and sleepers
  g.beginPath();
  g.moveTo(x + T * 0.1, y + T * 0.62); g.lineTo(x + T * 0.9, y + T * 0.62);
  g.moveTo(x + T * 0.1, y + T * 0.78); g.lineTo(x + T * 0.9, y + T * 0.78);
  g.stroke();
  g.strokeStyle = L.line;
  body(g, x + T * 0.28, y + T * 0.42, T * 0.44, T * 0.26, L.body);
  g.fillStyle = L.roof;
  g.beginPath(); g.arc(x + T * 0.36, y + T * 0.7, T * 0.06, 0, TAU); g.arc(x + T * 0.64, y + T * 0.7, T * 0.06, 0, TAU); g.fill();
}
function wall(g, x, y, T, L) { // dry stone wall: an arc of 5 stones
  g.fillStyle = L.body;
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.15 + i * 0.175);
    g.beginPath(); g.ellipse(x + T * 0.5 - Math.cos(a) * T * 0.38, y + T * 0.75 - Math.sin(a) * T * 0.25, T * 0.09, T * 0.07, 0, 0, TAU); g.fill(); g.stroke();
  }
}
function boat(g, x, y, T, L) {
  g.fillStyle = L.body;
  g.beginPath();
  g.moveTo(x + T * 0.15, y + T * 0.5); g.lineTo(x + T * 0.85, y + T * 0.5); g.lineTo(x + T * 0.72, y + T * 0.68); g.lineTo(x + T * 0.28, y + T * 0.68);
  g.closePath(); g.fill(); g.stroke();
}
function woodpile(g, x, y, T, L) { // logs seen from the end: 3, 2, 1 from the bottom up
  g.fillStyle = L.body;
  for (let row = 0; row < 3; row++) {
    for (let j = 0; j < 3 - row; j++) {
      g.beginPath(); g.arc(x + T * (0.5 + (j - (2 - row) / 2) * 0.2), y + T * (0.72 - row * 0.17), T * 0.09, 0, TAU); g.fill(); g.stroke();
    }
  }
}
// ART P3.W „Jede Winterkarte ihr Bild“ (QA-Spaß 13.12.): pieces that tell the map's story (CONFIG.scenery.kinds[map id]).
function snowCap(g, x, y, T, L, w) { // a soft snow mound at the foot of a piece (not in the shadow pass)
  if (!L.snow) return;
  g.globalAlpha = L.snowA;
  g.fillStyle = L.snow;
  g.beginPath(); g.ellipse(x + T * 0.5, y + T * 0.86, T * w, T * 0.07, 0, 0, TAU); g.fill();
  g.globalAlpha = 1;
}
function tent(g, x, y, T, L, C) { // Nordlager: a camp tent; its door is the window (lit in drawWindows)
  g.strokeStyle = L.roof; // guy lines
  g.beginPath();
  g.moveTo(x + T * 0.5, y + T * 0.32); g.lineTo(x + T * 0.04, y + T * 0.8);
  g.moveTo(x + T * 0.5, y + T * 0.32); g.lineTo(x + T * 0.96, y + T * 0.8);
  g.stroke();
  g.strokeStyle = L.line;
  g.fillStyle = L.body;
  g.beginPath(); g.moveTo(x + T * 0.5, y + T * 0.32); g.lineTo(x + T * 0.84, y + T * 0.84); g.lineTo(x + T * 0.16, y + T * 0.84); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = C.windowDark;
  g.beginPath(); g.moveTo(x + T * 0.5, y + T * 0.5); g.lineTo(x + T * 0.6, y + T * 0.84); g.lineTo(x + T * 0.4, y + T * 0.84); g.closePath(); g.fill();
  if (L.snow) { // snow on the ridge
    g.globalAlpha = L.snowA;
    g.fillStyle = L.snow;
    g.beginPath(); g.moveTo(x + T * 0.5, y + T * 0.32); g.lineTo(x + T * 0.62, y + T * 0.52); g.lineTo(x + T * 0.38, y + T * 0.52); g.closePath(); g.fill();
    g.globalAlpha = 1;
  }
}
function cairn(g, x, y, T, L) { // Gletscher: a stone man – 3 stones, the biggest at the bottom
  g.fillStyle = L.body;
  for (const [cy, rx, ry] of [[0.74, 0.2, 0.1], [0.58, 0.14, 0.08], [0.45, 0.08, 0.06]]) {
    g.beginPath(); g.ellipse(x + T * 0.5, y + T * cy, T * rx, T * ry, 0, 0, TAU); g.fill(); g.stroke();
  }
  snowCap(g, x, y, T, L, 0.26);
}
function pole(g, x, y, T, L) { // Gletscher: a marker pole (the way over the ice); its pennant waves (pennantview.js)
  g.strokeStyle = L.body;
  g.lineWidth = Math.max(1.5, T * 0.05);
  g.beginPath();
  if (L.cast) { // ART AG2: by day the shadow pass casts the pole low to the bottom right, from its foot
    const [dx, dy] = L.cast, len = CONFIG.anim.pennant.shadow / Math.hypot(dx, dy);
    g.moveTo(x + T * (0.42 - dx), y + T * (0.86 - dy)); g.lineTo(x + T * (0.42 - dx + dx * len), y + T * (0.86 - dy + dy * len));
  } else { g.moveTo(x + T * 0.42, y + T * 0.86); g.lineTo(x + T * 0.42, y + T * 0.2); }
  g.stroke();
  g.strokeStyle = L.line;
  g.lineWidth = THEME.scenery.outlineW;
  snowCap(g, x, y, T, L, 0.15);
}
function sled(g, x, y, T, L) { // Frostsee: a sled with a load, runners curled at the front
  g.strokeStyle = L.roof;
  g.beginPath();
  for (const ry of [0.74, 0.82]) { g.moveTo(x + T * 0.12, y + T * ry); g.lineTo(x + T * 0.78, y + T * ry); g.quadraticCurveTo(x + T * 0.9, y + T * ry, x + T * 0.86, y + T * (ry - 0.1)); }
  g.stroke();
  g.strokeStyle = L.line;
  body(g, x + T * 0.18, y + T * 0.52, T * 0.5, T * 0.2, L.body);
}
function fishrack(g, x, y, T, L) { // Frostsee: a rack of drying fish between two poles
  g.strokeStyle = L.body;
  g.lineWidth = Math.max(1.5, T * 0.04);
  g.beginPath();
  for (const px of [0.14, 0.86]) { g.moveTo(x + T * px, y + T * 0.86); g.lineTo(x + T * px, y + T * 0.36); }
  g.moveTo(x + T * 0.1, y + T * 0.4); g.lineTo(x + T * 0.9, y + T * 0.4);
  g.stroke();
  g.strokeStyle = L.line;
  g.lineWidth = THEME.scenery.outlineW;
  g.fillStyle = L.roof;
  for (let i = 0; i < 4; i++) {
    g.beginPath(); g.ellipse(x + T * (0.29 + i * 0.14), y + T * 0.54, T * 0.04, T * 0.12, 0, 0, TAU); g.fill(); g.stroke();
  }
}
const piece = {
  tent, cairn, pole, sled, fishrack,
  house: (g, x, y, T, L, C) => house(g, x, y, T, L, C, 'gable'),
  hut: (g, x, y, T, L, C) => house(g, x, y, T, L, C, 'shed'),
  snowhut: (g, x, y, T, L, C) => house(g, x, y, T, L, C, 'gable'),
  fence: (g, x, y, T, L, C) => fence(g, x, y, T, L, C),
  snowfence: (g, x, y, T, L, C) => fence(g, x, y, T, L, C, true),
  cart, wall, boat, woodpile,
  ...landDrawings, // ART AF2/AF3: rockhead, boulder, latsche
};

/**
 * ART R2 „Das Land atmet auf“: the groups that are lived in after `n` homes, nearest to the HQ first (Set of group
 * indices). The distance is that of the group's first piece (the house).
 */
export function homeGroups(map, n) {
  const hq = map.hq ? { x: map.hq.col + 1, y: map.hq.row + 1 } : { x: map.cols / 2, y: map.rows / 2 };
  const heads = sceneryOf(map).filter((p) => p.window)
    .map((p) => ({ g: p.group, d: Math.hypot(p.col + 0.5 - hq.x, p.row + 0.5 - hq.y) }))
    .sort((a, b) => a.d - b.d || a.g - b.g);
  return new Set(heads.slice(0, Math.max(0, n)).map((h) => h.g));
}

/**
 * Lit windows (every frame, world px; ≤ 8 windows). lit(col, row) = distance in tiles to the depot whose light covers
 * the tile, or −1 outside the light. Windows that come into the light switch on one after the other, `S.windowStep` s
 * apart, the one nearest its depot first (the light spreads from the inside out).
 * Returns the signs „Neu bewohnt“ of this frame: [{ x, y, a }] (world px above the house, alpha), QA-Spaß 09.12.
 */
export function createWindows() {
  const on = new Map(); // piece index -> view time it switches on (Infinity = dark)
  const homeOn = new Map(); // ART R2: group -> view time it was first lived in (the window fades in)
  const signAt = new Map(); // QA-Spaß 09.12.: group -> view time its sign „Neu bewohnt“ appeared
  const signs = [];
  let homeSize = null; // homes of the last frame (null: first frame on this map – loaded homes get no sign)
  let mapId = null;
  return function drawWindows(ctx, map, T, now, lit, hidden, homes) {
    if (mapId !== map.id) { on.clear(); homeOn.clear(); signAt.clear(); homeSize = null; mapId = map.id; }
    signs.length = 0;
    const pieces = sceneryOf(map);
    const C = THEME.scenery;
    const col = sceneryColours(map.look ?? map.biome).light;
    const fresh = [];
    pieces.forEach((p, i) => {
      if (!p.window || hidden?.has(i)) return;
      if (lit(p.col, p.row) < 0) { on.delete(i); return; }
      if (!on.has(i)) fresh.push(i);
    });
    if (fresh.length) {
      const d = (i) => lit(pieces[i].col, pieces[i].row);
      fresh.sort((a, b) => d(a) - d(b)).forEach((i, k) => on.set(i, now + k * S.windowStep));
    }
    const ws = S.window * T;
    const spot = landOf(map.look ?? map.biome); // painted houses: the lamp burns in the painted window
    for (const [i, t0] of on) {
      if (now < t0) continue;
      const p = pieces[i];
      const at = spot ? windowSpot(p) : null;
      const cx = (p.col + (at ? at[0] : 0.5)) * T;
      const cy = at ? (p.row + at[1]) * T : p.row * T + T * 0.45 + 0.4 * T * 0.35 + ws / 2;
      ctx.globalAlpha = C.glowA;
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(cx, cy, S.glow * T, 0, TAU); ctx.fill();
      ctx.globalAlpha = C.windowA;
      ctx.fillRect(cx - ws / 2, cy - ws / 2, ws, ws);
    }
    // ART R2: a lived-in group – its window burns also outside the net light, a bed of 3 lines lies in front of it.
    if (homes?.size) {
      const R = CONFIG.anim.held.home;
      const bed = map.day ? THEME.held.bedDay : THEME.held.bedNight;
      for (const g of homeOn.keys()) if (!homes.has(g)) homeOn.delete(g);
      const grew = homeSize !== null && homes.size > homeSize;
      pieces.forEach((p, i) => {
        if (!p.window || hidden?.has(i) || !homes.has(p.group)) return;
        if (!homeOn.has(p.group)) {
          homeOn.set(p.group, now);
          if (grew) signAt.set(p.group, now);
        }
        const s0 = signAt.get(p.group);
        if (s0 !== undefined) {
          const left = R.sign - (now - s0);
          if (left <= 0) signAt.delete(p.group);
          else signs.push({ x: p.col * T + T / 2, y: p.row * T + T * 0.2, a: Math.min(1, left / R.signFade) });
        }
        const k = Math.min(1, (now - homeOn.get(p.group)) / R.fade);
        const at = spot ? windowSpot(p) : null;
        const cx = (p.col + (at ? at[0] : 0.5)) * T;
        const cy = at ? (p.row + at[1]) * T : p.row * T + T * 0.45 + 0.4 * T * 0.35 + ws / 2;
        if (!on.has(i) || now < on.get(i)) {
          ctx.globalAlpha = R.windowA * k;
          ctx.fillStyle = THEME.held.dot;
          ctx.fillRect(cx - ws / 2, cy - ws / 2, ws, ws);
        }
        ctx.globalAlpha = k;
        ctx.strokeStyle = bed;
        ctx.lineWidth = Math.max(1, T * R.bedW);
        ctx.beginPath();
        const w = R.bed * T;
        const by = p.row * T + T * 0.92;
        for (let j = 0; j < 3; j++) { const bx = p.col * T + T / 2 - w / 2 + (j * w) / 2; ctx.moveTo(bx, by); ctx.lineTo(bx, by - T * R.bedH); }
        ctx.stroke();
      });
    }
    homeSize = homes?.size ?? 0;
    ctx.globalAlpha = 1;
    return signs;
  };
}

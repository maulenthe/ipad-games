// ART B6.1 „Ufer sind gewachsen, nicht geschnitten“: the land bites softly into the water. Drawn once into the terrain
// cache (layer 1, 0 cost per frame). Per edge water ↔ land 3 land circles on the edge, a band (mud, gravel or snow)
// around them, a light arc (foam or snow) on the water side, a round land corner at every outer water corner and a
// water circle at every land tip. Straight stay: edges to path (ford, pier), bridge, quay wall and the plate edge.
// Pure part (shoreGeometry) is tested without a DOM. Values: THEME.shoreArt.
import { THEME, mixHex } from './theme.js';
import { TERRAIN } from './sim/map.js';

const TAU = Math.PI * 2;
const cache = new WeakMap();

/** Stable 0..1 noise per tile and key (own seed, so the shore does not repeat the field pattern). */
function noise(col, row, k) {
  let x = (Math.imul(col + 71, 374761393) + Math.imul(row + 97, 668265263) + Math.imul(k + 23, 362437)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

const inRect = (col, row, [c, r, w, h]) => col >= c && row >= r && col < c + w && row < r + h;

/** Land for the shore: every tile on the map except water, path (ford, pier) and bridge. */
export function isShoreLand(map, c, r) {
  const t = map.terrainAt(c, r);
  return t !== -1 && t !== TERRAIN.water && t !== TERRAIN.path && t !== TERRAIN.bridge;
}

/**
 * Geometry of all soft shores of a map, in tiles, cached per map:
 * land [{ x, y, r, col, row, nx, ny }] – land circles (col, row = land tile for the colour; (nx, ny) = unit normal
 * into the water), cut [{ x, y, r, col, row }] – water circles at land tips (col, row = water tile for the colour),
 * keep [[col, row]] – tiles the shore may paint (not path, bridge or quay water), wet [[col, row]] – the water tiles
 * of keep (land circles and band paint only there, so the ground patches on the land stay untouched).
 */
export function shoreGeometry(map) {
  let geo = cache.get(map);
  if (geo) return geo;
  const S = THEME.shoreArt;
  const water = (c, r) => map.terrainAt(c, r) === TERRAIN.water;
  const quay = (c, r) => (map.quays ?? []).some((q) => inRect(c, r, q));
  const land = [];
  const cut = [];
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (!water(c, r) || quay(c, r)) continue;
      const sides = [];
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        if (!isShoreLand(map, c + dx, r + dy)) continue;
        sides.push([dx, dy]);
        // The shared edge from (ax, ay) along (tx, ty); (dx, dy) points from the water into the land.
        const ax = dx === 1 ? c + 1 : c;
        const ay = dy === 1 ? r + 1 : r;
        const tx = dx === 0 ? 1 : 0;
        const ty = dy === 0 ? 1 : 0;
        S.at.forEach((at, i) => {
          const k = at + (noise(c, r, i * 4 + (dx + 1) * 16 + (dy + 1) * 48) * 2 - 1) * S.jitter;
          const d = S.dia[0] + noise(c, r, i * 4 + 1 + (dx + 1) * 16 + (dy + 1) * 48) * (S.dia[1] - S.dia[0]);
          // The circle reaches `reach` into the water; its centre lies in the land (big circles = gentle bends).
          const reach = S.reach[0] + noise(c, r, i * 4 + 2 + (dx + 1) * 16 + (dy + 1) * 48) * (S.reach[1] - S.reach[0]);
          const inset = d / 2 - reach;
          land.push({ x: ax + tx * k + dx * inset, y: ay + ty * k + dy * inset, r: d / 2, col: c + dx, row: r + dy, nx: -dx, ny: -dy });
        });
      }
      // Outer water corner (land on two sides that meet): one big land circle on the corner point.
      for (const [dx] of sides) {
        if (!dx) continue;
        for (const [, dy] of sides) {
          if (!dy) continue;
          const diag = isShoreLand(map, c + dx, r + dy);
          land.push({ x: c + (dx > 0 ? 1 : 0), y: r + (dy > 0 ? 1 : 0), r: S.corner / 2, col: c + dx, row: diag ? r + dy : r,
            nx: -dx * Math.SQRT1_2, ny: -dy * Math.SQRT1_2 });
        }
      }
    }
  }
  // Land tips: a land tile corner with water on both sides of it (and diagonally) gets a water circle.
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (!S.cut || !isShoreLand(map, c, r)) continue;
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        if (!water(c + dx, r) || !water(c, r + dy) || !water(c + dx, r + dy)) continue;
        if (quay(c + dx, r) || quay(c, r + dy) || quay(c + dx, r + dy)) continue;
        cut.push({ x: c + (dx > 0 ? 1 : 0), y: r + (dy > 0 ? 1 : 0), r: S.cut / 2, col: c + dx, row: r + dy });
      }
    }
  }
  const keep = [];
  const wet = [];
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const t = map.terrainAt(c, r);
      if (t === TERRAIN.path || t === TERRAIN.bridge || (t === TERRAIN.water && quay(c, r))) continue;
      keep.push([c, r]);
      if (t === TERRAIN.water) wet.push([c, r]);
    }
  }
  geo = { land, cut, keep, wet };
  cache.set(map, geo);
  return geo;
}

/** Band colour of a biome (B6.1: I mud, II gravel, III snow over the ground). */
export function shoreBand(biomeName, ground) {
  const S = THEME.shoreArt;
  if (biomeName === 'winter') return mixHex(ground, S.snow.color, S.snow.alpha);
  return S.band[biomeName] ?? S.band.coal;
}

function circles(g, list, T, grow = 0) {
  g.beginPath();
  for (const o of list) {
    const rad = (o.r + grow) * T;
    g.moveTo(o.x * T + rad, o.y * T);
    g.arc(o.x * T, o.y * T, rad, 0, TAU);
  }
  g.fill();
}

function byColour(list, colourOf) {
  const groups = new Map();
  for (const o of list) {
    const colour = colourOf(o.col, o.row);
    let l = groups.get(colour);
    if (!l) groups.set(colour, (l = []));
    l.push(o);
  }
  return groups;
}

/**
 * Draws the soft shores into the terrain cache. opts: { ground, landColour(col, row), waterColour(col, row),
 * arc: { color, alpha, w (px), gap (tiles off the band) } (foam or snow), pebble: colour (coast), rim: colour (river: the
 * lighter water at the bank), band: colour and bandW: tiles of the bank (by day, ART Y2/Y5; default: the biome band) }.
 * Path, bridge and quay stay straight.
 */
export function drawShores(g, map, T, opts) {
  const geo = shoreGeometry(map);
  if (!geo.land.length) return;
  const S = THEME.shoreArt;
  const band = (opts.bandW ?? S.band.w) / 2;
  g.save();
  g.beginPath();
  for (const [c, r] of geo.wet) g.rect(c * T, r * T, T, T);
  g.clip();
  if (opts.rim) {
    // B6.2 river: the water near the bank keeps its colour, the middle stays dark (filled before, render.js).
    g.fillStyle = opts.rim;
    circles(g, geo.land, T, S.river.rim);
  }
  // Foam or snow first, just outside the band: the band and land circles of the neighbours cover what lies inside.
  const arc = opts.arc ?? { color: S.foam, alpha: S.foamA };
  g.strokeStyle = arc.color;
  g.globalAlpha = arc.alpha;
  const foamW = arc.w ?? S.foamW;
  g.lineWidth = foamW;
  g.lineCap = 'round';
  g.beginPath();
  for (const o of geo.land) {
    const a = Math.atan2(o.ny, o.nx);
    const rad = (o.r + band + (arc.gap ?? 0)) * T + foamW / 2;
    g.moveTo(o.x * T + Math.cos(a - S.spread) * rad, o.y * T + Math.sin(a - S.spread) * rad);
    g.arc(o.x * T, o.y * T, rad, a - S.spread, a + S.spread);
  }
  g.stroke();
  g.globalAlpha = 1;
  g.lineCap = 'butt';
  g.fillStyle = opts.band ?? shoreBand(map.biome, opts.ground);
  circles(g, geo.land, T, band);
  if (opts.pebble) {
    // Coast: a few pebbles in the band, on the water side of the land circle.
    g.fillStyle = opts.pebble;
    g.beginPath();
    geo.land.forEach((o, i) => {
      if (noise(o.col, o.row, 200 + (i % 7)) >= S.pebbles) return;
      const a = Math.atan2(o.ny, o.nx) + (noise(o.col, o.row, 210 + (i % 7)) * 2 - 1) * S.spread;
      const rad = (o.r + band * 0.6) * T;
      const pr = S.pebbleR * T;
      const x = o.x * T + Math.cos(a) * rad;
      const y = o.y * T + Math.sin(a) * rad;
      g.moveTo(x + pr, y);
      g.arc(x, y, pr, 0, TAU);
    });
    g.fill();
  }
  for (const [colour, list] of byColour(geo.land, opts.landColour)) {
    g.fillStyle = colour;
    circles(g, list, T);
  }
  g.restore();
  // Land tips: cut in the water colour, on the land tile (path and bridge stay).
  g.save();
  g.beginPath();
  for (const [c, r] of geo.keep) g.rect(c * T, r * T, T, T);
  g.clip();
  for (const [colour, list] of byColour(geo.cut, opts.waterColour)) {
    g.fillStyle = colour;
    circles(g, list, T);
  }
  g.restore();
}

/** B6.2: run of water tiles through (col, row) along x and along y; the river runs along the longer one. */
export function riverAxis(map, col, row) {
  const wet = (c, r) => map.terrainAt(c, r) === TERRAIN.water;
  const run = (dx, dy) => {
    let n = 1;
    for (let k = 1; wet(col + dx * k, row + dy * k); k++) n++;
    for (let k = 1; wet(col - dx * k, row - dy * k); k++) n++;
    return n;
  };
  return run(0, 1) > run(1, 0) ? 'y' : 'x';
}

/**
 * B6.2: the current stroke of a river tile – { x0, y0, x1, y1 } in tiles: `len` long, parallel to the river, its place
 * per tile from the noise; never closer than `gap` to a bridge or path end and `bank` to a bank across the river.
 */
export function riverStroke(map, col, row) {
  const R = THEME.shoreArt.river;
  const wet = (c, r) => map.terrainAt(c, r) === TERRAIN.water;
  const along = riverAxis(map, col, row);
  const [ax, ay] = along === 'y' ? [0, 1] : [1, 0];
  // across: keep `bank` from a side without water (else free in the middle part)
  const lo = wet(col - ay, row - ax) ? R.gap : R.bank;
  const hi = wet(col + ay, row + ax) ? R.gap : R.bank;
  const from = wet(col - ax, row - ay) ? 0 : R.gap;
  const to = wet(col + ax, row + ay) ? 1 - R.len : 1 - R.gap - R.len;
  if (lo > 1 - hi || from > to) return null;
  const across = lo + noise(col, row, 300) * (1 - hi - lo);
  const start = from + noise(col, row, 301) * (to - from);
  return along === 'y'
    ? { x0: col + across, y0: row + start, x1: col + across, y1: row + start + R.len }
    : { x0: col + start, y0: row + across, x1: col + start + R.len, y1: row + across };
}

// ART AH (Art 15.12.) „Wo Salz gemacht wird, sieht man es.“ The lagoon of Salzküste as a salt garden, in the terrain
// cache (0 cost per frame, no motion, no state): a main dam with a sluice under the harbour canal (AH1), six flat
// basins from sea water to the white crust behind offset dams (AH2), cracks and three salt cones in the crust, a
// darker look at night (AH3). The ground stays water. Pure part (saltBasins) is tested without a DOM.
import { THEME, tint } from './theme.js';
import { tileNoise } from './biomeview.js';

const basinCache = new WeakMap();

/**
 * The six basins of map.saltGarden: { n, x0, y0, x1, y1, dam: { t, b, l, r } } in tiles, n 1–6 in the order the water
 * flows (upper row west → east, lower row east → west). `dam` names the sides on a dam (the others are quay walls).
 * Empty for a map without a salt garden. Cached.
 */
export function saltBasins(map) {
  const S = map.saltGarden;
  if (!S) return [];
  let list = basinCache.get(map);
  if (list) return list;
  const G = THEME.saltGarden;
  const h = G.damW / 2;
  list = [];
  const row = (splits, y0, y1, bottom, number) => {
    const xs = [S.x0, ...splits, S.x1];
    for (let i = 0; i < xs.length - 1; i++) {
      const first = i === 0;
      const last = i === xs.length - 2;
      list.push({ n: number(i), x0: first ? xs[i] : xs[i] + h, x1: last ? xs[i + 1] : xs[i + 1] - h, y0, y1,
        dam: { t: true, b: !bottom, l: !first, r: !last } });
    }
  };
  row(S.top, S.dam + G.mainW / 2, S.cross - h, false, (i) => i + 1);
  row(S.bottom, S.cross + h, S.y1, true, (i) => 6 - i);
  list.sort((a, b) => a.n - b.n);
  basinCache.set(map, list);
  return list;
}

/** The basin that holds the point (x, y) in tiles, or null (on a dam or outside the garden). */
export function basinAt(map, x, y) {
  for (const b of saltBasins(map)) if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return b;
  return null;
}

/** True when (x, y) lies in the garden part of the lagoon (under the canal, dams included). */
export function inSaltGarden(map, x, y) {
  const S = map.saltGarden;
  return !!S && x >= S.x0 && x <= S.x1 && y >= S.dam - THEME.saltGarden.mainW / 2 && y <= S.y1;
}

// A shadow strip and a water line along every dam side of a basin, inside the basin (as the quay wall, ART AB3).
function damShade(g, b, T, Q) {
  const R = THEME.saltGarden.round;
  const sides = [];
  if (b.dam.t) sides.push([b.x0, b.y0, b.x1, b.y0, 0, 1]);
  if (b.dam.b) sides.push([b.x0, b.y1, b.x1, b.y1, 0, -1]);
  if (b.dam.l) sides.push([b.x0, b.y0, b.x0, b.y1, 1, 0]);
  if (b.dam.r) sides.push([b.x1, b.y0, b.x1, b.y1, -1, 0]);
  g.save();
  g.beginPath();
  g.roundRect(b.x0 * T, b.y0 * T, (b.x1 - b.x0) * T, (b.y1 - b.y0) * T, R * T);
  g.clip();
  g.fillStyle = Q.shadow;
  g.beginPath();
  for (const [x0, y0, x1, y1, nx, ny] of sides) {
    g.rect(Math.min(x0, x0 + nx * Q.w) * T, Math.min(y0, y0 + ny * Q.w) * T, (nx ? Q.w : x1 - x0) * T, (ny ? Q.w : y1 - y0) * T);
  }
  g.fill();
  const trim = Q.lineAt + Math.max(R, THEME.coastArt.quayW);
  g.strokeStyle = tint(Q.line, Q.lineA);
  g.lineWidth = Q.lineW;
  g.beginPath();
  for (const [x0, y0, x1, y1, nx, ny] of sides) {
    g.moveTo((x0 + nx * Q.lineAt + (ny ? trim : 0)) * T, (y0 + ny * Q.lineAt + (nx ? trim : 0)) * T);
    g.lineTo((x1 + nx * Q.lineAt - (ny ? trim : 0)) * T, (y1 + ny * Q.lineAt - (nx ? trim : 0)) * T);
  }
  g.stroke();
  g.restore();
}

// The crust (basin 6): fine cracks, never parallel (angles spread over half a turn), placed by the tile hash.
function cracks(g, b, T) {
  const C = THEME.saltGarden.crack;
  const n = C.n[0] + Math.floor(tileNoise(b.x0 * 10, b.y0 * 10, 40) * (C.n[1] - C.n[0] + 1));
  const w = b.x1 - b.x0 - 2 * C.margin;
  const h = b.y1 - b.y0 - C.top - C.margin;
  g.strokeStyle = tint(C.color, C.alpha);
  g.lineWidth = 1;
  g.beginPath();
  for (let k = 0; k < n; k++) {
    const cx = b.x0 + C.margin + w * tileNoise(k, 1, 41);
    const cy = b.y0 + C.top + h * tileNoise(k, 2, 42);
    const len = C.len[0] + (C.len[1] - C.len[0]) * tileNoise(k, 3, 43);
    const a = ((k + 0.6 * tileNoise(k, 4, 44)) / n) * Math.PI;
    const dx = (Math.cos(a) * len) / 2;
    const dy = (Math.sin(a) * len) / 2;
    const bend = (tileNoise(k, 5, 45) - 0.5) * 0.12; // a crack is never a ruler line
    g.moveTo((cx - dx) * T, (cy - dy) * T);
    g.quadraticCurveTo((cx - dy * bend * 4) * T, (cy + dx * bend * 4) * T, (cx + dx) * T, (cy + dy) * T);
  }
  g.stroke();
}

// Three salt cones at the north side of the crust: cast shadow to the bottom right, shade flank, light flank to the sun.
function cones(g, b, T, shadow) {
  const K = THEME.saltGarden.cones;
  for (let i = 0; i < K.d.length; i++) {
    const x = (b.x0 + K.at[i]) * T;
    const y = (b.y0 + K.dy) * T;
    const r = (K.d[i] / 2) * T;
    g.fillStyle = shadow;
    g.beginPath(); g.arc(x + K.drop * T, y + K.drop * T, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = K.shade;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = K.light;
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, Math.PI * 0.75, Math.PI * 1.75); g.closePath(); g.fill();
  }
}

/** AH1–AH3: the salt garden over the sea gradient (before the glints, terrainview.js). Nothing without map.saltGarden. */
export function drawSaltGarden(g, map, T) {
  const S = map.saltGarden;
  if (!S) return;
  const G = THEME.saltGarden;
  const N = map.day ? null : G.night;
  const Q = THEME.coastArt.quayShade;
  const top = S.dam - G.mainW / 2;
  const fill = (color, salt) => {
    g.fill();
    if (!N) return;
    g.fillStyle = tint(N.color, salt ? N.saltAlpha : N.alpha);
    g.fill();
    g.fillStyle = color;
  };
  // Dams: the whole garden in lehm, the basins cut out of it with round corners.
  g.fillStyle = G.dam;
  g.beginPath();
  g.rect(S.x0 * T, top * T, (S.x1 - S.x0) * T, (S.y1 - top) * T);
  fill(G.dam);
  const basins = saltBasins(map);
  for (const b of basins) {
    const c = G.basins[b.n - 1];
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(b.x0 * T, b.y0 * T, (b.x1 - b.x0) * T, (b.y1 - b.y0) * T, G.round * T);
    fill(c, b.n === 6);
  }
  // Light edge on the sun side of every dam (top of a cross dam, west side of a long dam).
  g.strokeStyle = G.light;
  g.lineWidth = 1;
  g.globalAlpha = N ? 1 - N.alpha : 1;
  g.beginPath();
  g.moveTo(S.x0 * T, top * T + 0.5); g.lineTo(S.x1 * T, top * T + 0.5);
  const cy = (S.cross - G.damW / 2) * T + 0.5;
  for (const [x0, x1] of [[S.x0, S.top[0] - G.damW / 2], [S.top[0] + G.damW / 2, S.top[1] - G.damW / 2], [S.top[1] + G.damW / 2, S.x1]]) {
    g.moveTo(x0 * T, cy); g.lineTo(x1 * T, cy);
  }
  for (const [x, y0, y1] of [...S.top.map((x) => [x, S.dam + G.mainW / 2, S.cross - G.damW / 2]),
    ...S.bottom.map((x) => [x, S.cross + G.damW / 2, S.y1])]) {
    const lx = (x - G.damW / 2) * T + 0.5;
    g.moveTo(lx, y0 * T); g.lineTo(lx, y1 * T);
  }
  g.stroke();
  g.globalAlpha = 1;
  // Shadow and water line: inside every basin along its dams, and on the canal side of the main dam.
  for (const b of basins) damShade(g, b, T, Q);
  damShade(g, { x0: S.x0, x1: S.x1, y0: top - 1, y1: top, dam: { t: false, b: true, l: false, r: false } }, T, Q);
  // The sluice on the main dam: a wooden plate with two brass bolts.
  const L = G.sluice;
  g.fillStyle = L.fill;
  g.strokeStyle = L.rim;
  g.lineWidth = 1;
  g.beginPath();
  g.rect((S.sluice - L.w / 2) * T, (S.dam - L.h / 2) * T, L.w * T, L.h * T);
  g.fill();
  g.stroke();
  g.fillStyle = L.dot;
  for (const s of [-1, 1]) { g.beginPath(); g.arc((S.sluice + s * L.dotDx) * T, S.dam * T, L.dotR * T, 0, Math.PI * 2); g.fill(); }
  // The crust: cracks and three salt cones (the only things with height in the lagoon).
  const crust = basins.find((b) => b.n === 6);
  g.globalAlpha = N ? 1 - N.saltAlpha : 1;
  cracks(g, crust, T);
  cones(g, crust, T, THEME.biomes.coastDay.shadow);
  g.globalAlpha = 1;
}

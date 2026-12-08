// NK 3.0 render-only landscape: grown terrain (static layer) and the living village (per frame).
// Draws only, never changes state. Everything is derived from config and the slots.
import { THEME, mix, alpha } from './theme.js';
import { oval } from './drawing.js';
import { groundAt, distToPolyline } from './sim/terrain.js';
import { linkedPairs } from './sim/synergies.js';

const TAU = Math.PI * 2;
let L = THEME.landscape;
const looks = {};
/** Switches the landscape colours to the map's own face (autumn, moor, winter). */
function useLook(T) {
  const look = T.look;
  L = !look ? THEME.landscape : (looks[look] ??= { ...THEME.landscape, ...THEME.looks[look] });
}
const col = (key, t, a = 1) => mix(L[key][0], L[key][1], t, a);
/** Stable pseudo-random number in [0, 1) for decoration (never game logic). */
const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

/** Smooth curve through points [[x, y], ...] (quadratic through the midpoints). */
function smoothPath(c, pts) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]; const [nx, ny] = pts[i + 1];
    c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  const last = pts[pts.length - 1];
  c.lineTo(last[0], last[1]);
}

function mountain(c, [x, y, r], t, i) {
  oval(c, x + r * 0.15, y + r * 0.55, r * 1.05, r * 0.32, col('mountainShade', t, 0.35));
  const peak = { x: x - r * 0.1 + rnd(i, 1) * r * 0.2, y: y - r * 0.85 };
  c.fillStyle = col('mountain', t);
  c.beginPath();
  c.moveTo(x - r, y + r * 0.5);
  c.quadraticCurveTo(x - r * 0.55, y - r * 0.2, peak.x, peak.y);
  c.quadraticCurveTo(x + r * 0.5, y - r * 0.25, x + r, y + r * 0.5);
  c.closePath(); c.fill();
  c.fillStyle = col('mountainShade', t);
  c.beginPath();
  c.moveTo(peak.x, peak.y);
  c.quadraticCurveTo(x + r * 0.5, y - r * 0.25, x + r, y + r * 0.5);
  c.lineTo(x + r * 0.15, y + r * 0.5);
  c.quadraticCurveTo(x + r * 0.2, y - r * 0.1, peak.x, peak.y);
  c.fill();
  c.fillStyle = col('snow', t);
  c.beginPath();
  c.moveTo(peak.x, peak.y);
  c.lineTo(peak.x + r * 0.24, peak.y + r * 0.34);
  c.lineTo(peak.x + r * 0.06, peak.y + r * 0.28);
  c.lineTo(peak.x - r * 0.08, peak.y + r * 0.4);
  c.lineTo(peak.x - r * 0.26, peak.y + r * 0.32);
  c.closePath(); c.fill();
}

/** A soft, lumpy closed outline around (x, y) at radius r (stays within ±8 % of r, like the hill rule). */
function blob(c, x, y, r, seed) {
  const n = 14;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU;
    const w = 1 + (rnd(seed, i) - 0.5) * 0.12 + Math.sin(a * 2 + seed) * 0.02;
    pts.push([x + Math.cos(a) * r * w, y + Math.sin(a) * r * w * 0.9]);
  }
  c.beginPath();
  c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const [px, py] = pts[i]; const [qx, qy] = pts[(i + 1) % n];
    c.quadraticCurveTo(px, py, (px + qx) / 2, (py + qy) / 2);
  }
  c.closePath();
}

/** A picture-book hill: lumpy rim, light from the top left, terraces like contour lines, flowers on top. */
function hill(c, [x, y, r], t, i) {
  c.fillStyle = col('hillShade', t, 0.4);
  blob(c, x + r * 0.07, y + r * 0.13, r * 1.02, i);
  c.fill();
  const body = c.createLinearGradient(x - r * 0.8, y - r * 0.9, x + r * 0.6, y + r * 0.9);
  body.addColorStop(0, col('hillLight', t));
  body.addColorStop(0.5, col('meadowLight', t));
  body.addColorStop(1, col('meadowDark', t));
  c.fillStyle = body;
  blob(c, x, y, r, i);
  c.fill();
  // Soft steps up: each is smaller, lighter and shifted towards the light.
  for (const k of [0.7, 0.4]) {
    c.fillStyle = col('hillLight', t, 0.3);
    blob(c, x - r * (1 - k) * 0.18, y - r * (1 - k) * 0.28, r * k, i + k * 7);
    c.fill();
  }
  for (let k = 0; k < 10; k++) {
    const a = rnd(i * 31 + k, 1) * TAU; const d = r * (0.25 + rnd(i * 31 + k, 2) * 0.6);
    const fx = x + Math.cos(a) * d; const fy = y + Math.sin(a) * d * 0.85;
    if (k % 2) {
      c.strokeStyle = col('tuft', t, 0.7); c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(fx - 4, fy - 5); c.lineTo(fx, fy + 2); c.lineTo(fx + 4, fy - 6); c.stroke();
    } else {
      for (let f = 0; f < 3; f++) oval(c, fx + (f - 1) * 5, fy + (f % 2) * 3, 2.3, 1.8, col(k % 4 ? 'flower' : 'blossom', t, 0.9));
    }
  }
}

/** A rock ridge you can build on: faceted like cut stone, sunny facets top left, shadow facets bottom right,
 *  a jagged snow cap on the highest ones. The outline stays on the hill circle (the build rule). */
function crag(c, [x, y, r], t, i, snowy) {
  c.fillStyle = col('cragShade', t, 0.45);
  blob(c, x + r * 0.1, y + r * 0.16, r * 1.03, i);
  c.fill();
  const n = 10;
  const px = x - r * (0.18 + rnd(i, 30) * 0.12); const py = y - r * (0.26 + rnd(i, 31) * 0.1);
  const rim = [];
  for (let k = 0; k < n; k++) {
    const a = (k + (rnd(i, k + 40) - 0.5) * 0.4) / n * TAU;
    const w = 0.94 + rnd(i, k + 50) * 0.1;
    rim.push([x + Math.cos(a) * r * w, y + Math.sin(a) * r * w * 0.9, a]);
  }
  for (let k = 0; k < n; k++) {
    const [ax, ay, aa] = rim[k]; const [bx, by, ba] = rim[(k + 1) % n];
    const mid = aa + (((ba - aa) % TAU) + TAU) % TAU / 2;
    const light = (Math.cos(mid - Math.PI * 1.25) + 1) / 2; // 1 facing the sun (top left), 0 facing away
    c.beginPath(); c.moveTo(px, py); c.lineTo(ax, ay); c.lineTo(bx, by); c.closePath();
    c.fillStyle = col('cragShade', t); c.fill();
    c.fillStyle = col('cragLight', t, light * 0.95); c.fill();
  }
  if (!snowy) return;
  c.fillStyle = col('snow', t);
  c.beginPath();
  for (let k = 0; k < n; k++) {
    const [ax, ay] = rim[k];
    const f = 0.3 + rnd(i, k + 60) * 0.22;
    const qx = px + (ax - px) * f; const qy = py + (ay - py) * f;
    if (k) c.lineTo(qx, qy); else c.moveTo(qx, qy);
  }
  c.closePath(); c.fill();
}

/** Loose scree: a grey patch with small stones. */
function scree(c, x, y, r, t, i) {
  oval(c, x, y, r, r * 0.55, col('scree', t, 0.45), rnd(i, 4) * 3);
  for (let k = 0; k < 10; k++) {
    const sx = x + (rnd(i * 17 + k, 1) - 0.5) * r * 1.6; const sy = y + (rnd(i * 17 + k, 2) - 0.5) * r * 0.9;
    const s = 2 + rnd(i * 17 + k, 3) * 3;
    oval(c, sx + 1, sy + 1, s, s * 0.7, col('rockShade', t, 0.6));
    oval(c, sx, sy, s, s * 0.7, col(k % 3 ? 'rock' : 'rockLight', t));
  }
}

/** A mountain brook: stones on both banks and in the water, white foam where it runs fast. */
function brookStones(c, river, t) {
  const { pts, width } = river;
  let j = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]; const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay); const ux = (bx - ax) / len; const uy = (by - ay) / len;
    for (let d = 8; d < len; d += 16, j++) {
      const x = ax + ux * d; const y = ay + uy * d;
      const across = (rnd(j, 1) - 0.5) * width * 0.6;
      if (rnd(j, 2) < 0.45) {
        c.strokeStyle = col('foam', t, 0.75); c.lineWidth = 2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x - uy * across - ux * 5, y + ux * across - uy * 5); c.lineTo(x - uy * across + ux * 5, y + ux * across + uy * 5); c.stroke();
      } else if (rnd(j, 3) < 0.35) {
        boulder(c, x - uy * across, y + ux * across, 3 + rnd(j, 4) * 2.5, t);
      }
      const side = rnd(j, 5) < 0.5 ? -1 : 1; const off = width / 2 + 4 + rnd(j, 6) * 5;
      if (rnd(j, 7) < 0.55) boulder(c, x - uy * off * side, y + ux * off * side, 4 + rnd(j, 8) * 4, t);
    }
  }
}

/** Low stones along both edges of a pass road; they make the bends read as a mountain road. */
function passKerbs(c, road, t) {
  let j = 0;
  for (let i = 1; i < road.length; i++) {
    const [ax, ay] = road[i - 1]; const [bx, by] = road[i];
    const len = Math.hypot(bx - ax, by - ay); const ux = (bx - ax) / len; const uy = (by - ay) / len;
    for (let d = 6; d < len; d += 19, j++) {
      for (const side of [-1, 1]) {
        if (rnd(j, side + 2) < 0.3) continue;
        boulder(c, ax + ux * d - uy * 19 * side, ay + uy * d + ux * 19 * side, 3.2 + rnd(j, side + 5) * 1.6, t);
      }
    }
  }
}

/** Reeds and pebbles along both banks of the river. */
function riverBanks(c, river, t) {
  const { pts, width } = river;
  let j = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]; const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay); const ux = (bx - ax) / len; const uy = (by - ay) / len;
    for (let d = 10; d < len; d += 22, j++) {
      if (rnd(j, 3) < 0.4) continue;
      const side = rnd(j, 4) < 0.5 ? -1 : 1; const off = width / 2 + 5 + rnd(j, 5) * 6;
      const x = ax + ux * d - uy * off * side; const y = ay + uy * d + ux * off * side;
      if (rnd(j, 6) < 0.3) { boulder(c, x, y, 4 + rnd(j, 7) * 3, t); continue; }
      c.strokeStyle = col(rnd(j, 8) < 0.5 ? 'tuft' : 'pine', t, 0.9); c.lineWidth = 1.8;
      c.beginPath();
      for (let k = -1; k <= 1; k++) { c.moveTo(x + k * 3, y + 2); c.quadraticCurveTo(x + k * 4, y - 6, x + k * 6 + 1, y - 12 - (k ? 0 : 4)); }
      c.stroke();
      if (rnd(j, 9) < 0.35) oval(c, x + 1, y - 15, 1.6, 3.2, col('trunk', t));
    }
  }
}

function boulder(c, x, y, s, t) {
  oval(c, x + s * 0.25, y + s * 0.45, s * 1.05, s * 0.45, col('rockShade', t, 0.45));
  oval(c, x, y, s, s * 0.78, col('rock', t), 0.2);
  oval(c, x + s * 0.28, y + s * 0.22, s * 0.62, s * 0.42, col('rockShade', t, 0.55), 0.2);
  oval(c, x - s * 0.3, y - s * 0.3, s * 0.42, s * 0.26, col('rockLight', t), -0.3);
}

function tree(c, x, y, s, t, pine) {
  oval(c, x + s * 0.35, y + s * 0.55, s * 0.95, s * 0.38, col('hillShade', t, 0.5));
  c.fillStyle = col('trunk', t);
  c.fillRect(x - s * 0.1, y, s * 0.2, s * 0.55);
  if (pine) {
    c.fillStyle = col('pine', t);
    for (let k = 0; k < 3; k++) {
      const w = s * (0.85 - k * 0.2); const top = y - s * (0.6 + k * 0.55);
      c.beginPath(); c.moveTo(x, top - s * 0.55); c.lineTo(x + w, top + s * 0.55); c.lineTo(x - w, top + s * 0.55); c.closePath(); c.fill();
    }
    c.fillStyle = col('leaf', t, 0.35);
    c.beginPath(); c.moveTo(x, y - s * 2.25); c.lineTo(x - s * 0.5, y - s * 0.9); c.lineTo(x - s * 0.1, y - s * 1.1); c.closePath(); c.fill();
    return;
  }
  oval(c, x, y - s * 0.45, s * 0.9, s * 0.85, col('leafDark', t));
  oval(c, x - s * 0.22, y - s * 0.7, s * 0.58, s * 0.52, col('leaf', t), -0.3);
  oval(c, x - s * 0.36, y - s * 0.86, s * 0.2, s * 0.15, col('hillLight', t, 0.8), -0.3);
}

function bridge(c, x, y, ux, uy, length, t) {
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(uy, ux));
  c.fillStyle = col('bridgeDark', t);
  c.fillRect(-length / 2, -19, length, 38);
  c.fillStyle = col('bridge', t);
  c.fillRect(-length / 2, -16, length, 32);
  c.strokeStyle = col('bridgeDark', t, 0.7);
  c.lineWidth = 1.5;
  for (let k = -length / 2 + 6; k < length / 2; k += 7) { c.beginPath(); c.moveTo(k, -16); c.lineTo(k, 16); c.stroke(); }
  c.fillStyle = col('bridgeDark', t);
  c.fillRect(-length / 2, -20, length, 4); c.fillRect(-length / 2, 16, length, 4);
  c.restore();
}

/** Paints the static terrain of a terrain map into the offscreen layer. */
export function paintLandscape(c, state, T, b, t, pal) {
  useLook(T);
  const alpine = T.look === 'alpine';
  c.fillStyle = col('meadow', t);
  c.fillRect(b.x, b.y, b.w, b.h);
  // Soft patches of light and dark grass.
  for (let i = 0; i < 150; i++) {
    const x = b.x + rnd(i, 1) * b.w; const y = b.y + rnd(i, 2) * b.h;
    oval(c, x, y, 60 + rnd(i, 3) * 150, 30 + rnd(i, 4) * 70, col(i % 3 ? 'meadowLight' : 'meadowDark', t, 0.32), rnd(i, 5) * 3);
  }
  if (alpine) for (let i = 0; i < 60; i++) scree(c, b.x + rnd(i, 21) * b.w, b.y + rnd(i, 22) * b.h, 26 + rnd(i, 23) * 34, t, i);
  T.mountains.forEach((m, i) => mountain(c, m, t, i));
  const highest = Math.max(...T.hills.map((h) => h[2]));
  T.hills.forEach((h, i) => (alpine ? crag(c, h, t, i + 1, h[2] >= highest) : hill(c, h, t, i + 1)));

  // The river with bank, water and a light middle.
  const { river } = T;
  c.lineCap = 'round'; c.lineJoin = 'round';
  smoothPath(c, river.pts);
  if (river.sea) {
    // A coast: a grey cliff edge, a sand beach below it, a light shallow band, then the deep sea.
    c.strokeStyle = col('rockShade', t); c.lineWidth = river.width + 104; c.stroke();
    c.strokeStyle = col('rock', t); c.lineWidth = river.width + 92; c.stroke();
    c.strokeStyle = col('rockLight', t, 0.8); c.lineWidth = river.width + 80; c.stroke();
    c.strokeStyle = col('bank', t); c.lineWidth = river.width + 60; c.stroke();
    c.strokeStyle = col('waterLight', t, 0.7); c.lineWidth = river.width + 14; c.stroke();
    c.strokeStyle = col('water', t); c.lineWidth = river.width - 30; c.stroke();
  } else {
    c.strokeStyle = col('bank', t); c.lineWidth = river.width + 14; c.stroke();
    c.strokeStyle = col('water', t); c.lineWidth = river.width; c.stroke();
    c.strokeStyle = col('waterLight', t, 0.35); c.lineWidth = river.width * 0.3; c.stroke();
    if (alpine) brookStones(c, river, t);
    else riverBanks(c, river, t);
  }

  // Roads: soft earth tracks along the enemy paths, with a bridge where they cross the river.
  const roads = state.paths.map((p) => p.pts.map((q) => [q.x, q.y]));
  for (const [width, color] of [[34, pal.roadEdge], [26, pal.road], [9, alpha(THEME.painted.pathDay, 0.5 * (1 - t))]]) {
    c.strokeStyle = color; c.lineWidth = width;
    for (const road of roads) { smoothPath(c, road); c.stroke(); }
  }
  if (alpine) for (const road of roads) passKerbs(c, road, t);
  for (const road of roads) {
    for (let i = 1; i < road.length; i++) {
      const [ax, ay] = road[i - 1]; const [bx, by] = road[i];
      const len = Math.hypot(bx - ax, by - ay);
      for (let d = 0; d < len; d += 4) {
        const x = ax + (bx - ax) * d / len; const y = ay + (by - ay) * d / len;
        if (distToPolyline(river.pts, x, y) < 3) { bridge(c, x, y, (bx - ax) / len, (by - ay) / len, river.bridgeWidth, t); d = len; }
      }
    }
  }

  // Flowers and tufts on the open meadow.
  const reach = T.buildRadius * 2.4;
  for (let i = 0; i < 700; i++) {
    const x = (rnd(i, 7) * 2 - 1) * reach; const y = (rnd(i, 8) * 2 - 1) * reach;
    if (groundAt(T, x, y) !== 'meadow' && groundAt(T, x, y) !== 'hill') continue;
    if (roads.some((road) => distToPolyline(road, x, y) < 24)) continue;
    if (i % 3 === 0) {
      c.strokeStyle = col('tuft', t, 0.8); c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x - 4, y - 5); c.lineTo(x, y + 2); c.lineTo(x + 4, y - 6); c.stroke();
    } else {
      const color = col(i % 2 ? 'flower' : 'blossom', t, 0.9);
      for (let k = 0; k < 3; k++) oval(c, x + (rnd(i, k) - 0.5) * 14, y + (rnd(i, k + 3) - 0.5) * 9, 2.4, 1.8, color);
    }
  }

  T.rocks.forEach(([x, y, r], i) => {
    for (let k = 0; k < 6; k++) {
      const a = rnd(i * 7 + k, 9) * TAU; const d = rnd(i * 7 + k, 10) * r * 0.62;
      boulder(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, r * (0.28 + rnd(i * 7 + k, 11) * 0.2), t);
    }
  });

  // Forests: trees in natural clumps, back to front.
  const trees = [];
  T.forests.forEach(([fx, fy, r], i) => {
    for (let gx = -r; gx <= r; gx += 27) {
      for (let gy = -r; gy <= r; gy += 24) {
        const j = i * 1000 + (gx + r) * 7 + gy;
        const x = fx + gx + (rnd(j, 1) - 0.5) * 18; const y = fy + gy + (rnd(j, 2) - 0.5) * 16;
        if (Math.hypot(x - fx, y - fy) > r - 6 + rnd(j, 3) * 14) continue;
        if (alpine && rnd(j, 6) < 0.4) continue; // few, dark pines on the mountain
        trees.push([x, y, 13 + rnd(j, 4) * 7, alpine || rnd(j, 5) < 0.35]);
      }
    }
  });
  trees.sort((a, b2) => a[1] - b2[1]);
  for (const [x, y, s, pine] of trees) tree(c, x, y, s, t, pine);
}

// --- The living village (per frame, cheap) --------------------------------------------------

let laneKey = '';
let lanes = [];

/** Lanes grow from the keep to every building; each lane is as wide as the traffic it carries. */
function villageLanes(state) {
  let key = '';
  for (const s of state.slots) if (s.building && s.kind !== 'wall') key += s.id + ':' + s.x + ',' + s.y + ';';
  if (key === laneKey) return lanes;
  laneKey = key;
  const nodes = state.slots.filter((s) => s.building && s.kind !== 'wall')
    .map((s) => ({ x: s.x, y: s.y, id: s.id, parent: null, load: 1 }))
    .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
  const keep = { x: 0, y: 0, id: -1, parent: null, load: 0 };
  const linked = [keep];
  for (const n of nodes) {
    let best = keep; let bestD = Math.hypot(n.x, n.y);
    for (const m of linked) {
      const d = Math.hypot(n.x - m.x, n.y - m.y);
      if (m !== keep && d < bestD * 0.85) { best = m; bestD = d; }
    }
    n.parent = best;
    linked.push(n);
  }
  for (let i = nodes.length - 1; i >= 0; i--) if (nodes[i].parent !== keep) nodes[i].parent.load += nodes[i].load;
  lanes = nodes.map((n) => {
    const p = n.parent; const dx = n.x - p.x; const dy = n.y - p.y; const len = Math.hypot(dx, dy) || 1;
    const bend = (rnd(n.id, 4) - 0.5) * 0.35 * len;
    return { ax: p.x, ay: p.y, bx: n.x, by: n.y, cx: (p.x + n.x) / 2 - dy / len * bend, cy: (p.y + n.y) / 2 + dx / len * bend,
      width: Math.min(16, 5 + 2.4 * Math.sqrt(n.load)), len, seed: n.id, load: n.load };
  });
  return lanes;
}

// Stepping stones between neighbours that help each other: the village visibly interlocks.
let stoneKey = '';
let stones = [];
function linkStones(state) {
  let key = '';
  for (const s of state.slots) if (s.building) key += s.id + s.building.type + (s.building.ruined ? 'r' : '') + s.x + ',' + s.y + ';';
  if (key === stoneKey) return stones;
  stoneKey = key;
  stones = [];
  for (const [a, b] of linkedPairs(state)) {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.floor((len - 56) / 20); // keep clear of both buildings
    for (let i = 0; i < n; i++) {
      const k = (28 + 20 * (i + 0.5)) / len;
      stones.push([a.x + (b.x - a.x) * k + (rnd(a.id * 7 + i, 5) - 0.5) * 5, a.y + (b.y - a.y) * k + (rnd(b.id * 3 + i, 6) - 0.5) * 5,
        6.5 + rnd(i, a.id) * 2.5]);
    }
  }
  return stones;
}

function lanePoint(l, k) {
  const u = 1 - k;
  return [u * u * l.ax + 2 * u * k * l.cx + k * k * l.bx, u * u * l.ay + 2 * u * k * l.cy + k * k * l.by];
}

/** Ground-level life under the buildings: lanes, fields, flowing water, walking villagers. */
export function drawVillageGround(ctx, state, T, now, t, glow = null) {
  useLook(T);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.setLineDash([10, 16]);
  ctx.lineDashOffset = -now * 14;
  if (T.river.sea) {
    // Surf: dashed wave lines rolling along the coast (the sea lies east of a north-south coast).
    for (const off of [24, 52, 90]) {
      ctx.save(); ctx.translate(-T.river.width / 2 + off + Math.sin(now * 0.8 + off) * 4, 0);
      smoothPath(ctx, T.river.pts);
      ctx.strokeStyle = col('waterLight', t, 0.6 - off / 300); ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }
  } else {
    smoothPath(ctx, T.river.pts);
    ctx.strokeStyle = col('waterLight', t, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.setLineDash([]);

  const list = villageLanes(state);
  // The village green: trodden ground around the keep that widens as the village grows.
  const green = 78 + Math.min(120, list.length * 9);
  oval(ctx, 0, 12, green, green * 0.72, col('lane', t, 0.2));
  oval(ctx, 0, 12, green * 0.6, green * 0.42, col('lane', t, 0.22));
  for (const [extra, key] of [[4, 'laneEdge'], [0, 'lane']]) {
    ctx.strokeStyle = col(key, t, 0.95);
    for (const l of list) {
      ctx.lineWidth = l.width + extra;
      ctx.beginPath(); ctx.moveTo(l.ax, l.ay); ctx.quadraticCurveTo(l.cx, l.cy, l.bx, l.by); ctx.stroke();
    }
  }

  for (const [x, y, r] of linkStones(state)) {
    // Flat stones that read at start zoom: a soft shadow, a darker rim, a sunlit top.
    oval(ctx, x + 1.5, y + 2.2, r * 1.05, r * 0.72, col('hillShade', t, 0.45));
    oval(ctx, x, y, r, r * 0.7, col('laneEdge', t, 1));
    oval(ctx, x - 0.6, y - 0.8, r * 0.8, r * 0.52, col('lane', t, 1));
    oval(ctx, x - r * 0.3, y - r * 0.28, r * 0.3, r * 0.18, col('snow', t, 0.5));
  }

  for (const s of state.slots) {
    if (s.building?.type !== 'farm' || s.building.ruined) continue;
    const away = Math.atan2(s.y, s.x);
    for (let k = -1; k <= 1; k++) {
      const a = away + k * 0.9;
      ctx.save();
      ctx.translate(s.x + Math.cos(a) * 40, s.y + Math.sin(a) * 34);
      ctx.rotate(a);
      ctx.fillStyle = col(k ? 'field' : 'sprout', t);
      ctx.beginPath(); ctx.roundRect(-15, -12, 30, 24, 4); ctx.fill();
      ctx.strokeStyle = col('furrow', t, 0.8); ctx.lineWidth = 1.4;
      for (let f = -9; f <= 9; f += 4.5) { ctx.beginPath(); ctx.moveTo(-13, f); ctx.lineTo(13, f); ctx.stroke(); }
      ctx.restore();
    }
  }

  // Buildings answer their lane: a house keeps a fenced garden behind it, a farm stacks hay beside its door.
  for (const l of list) {
    const b = state.slots[l.seed]?.building;
    if (!b || b.ruined || (b.type !== 'house' && b.type !== 'farm')) continue;
    const ux = (l.bx - l.ax) / l.len; const uy = (l.by - l.ay) / l.len;
    if (b.type === 'farm') {
      for (let k = 0; k < 2; k++) {
        const x = l.bx - ux * 30 + uy * (k ? 14 : -16); const y = l.by - uy * 26 - ux * (k ? 14 : -16);
        oval(ctx, x + 2, y + 4, 8, 3.5, col('hillShade', t, 0.4));
        oval(ctx, x, y, 7, 6, col('field', t));
        oval(ctx, x - 1.5, y - 2, 4, 3, col('flower', t, 0.8));
      }
      continue;
    }
    const gx = l.bx + ux * 34; const gy = l.by + uy * 28;
    oval(ctx, gx, gy, 17, 11, col('sprout', t, 0.75), Math.atan2(uy, ux));
    ctx.fillStyle = col('trunk', t);
    for (let k = -2; k <= 2; k++) {
      const a = Math.atan2(uy, ux) + k * 0.55;
      ctx.fillRect(gx + Math.cos(a) * 18 - 1, gy + Math.sin(a) * 12 - 5, 2.2, 6);
    }
    for (let k = 0; k < 4; k++) {
      oval(ctx, gx + (rnd(l.seed, k) - 0.5) * 20, gy + (rnd(l.seed, k + 9) - 0.5) * 11, 2, 1.6, col(k % 2 ? 'flower' : 'blossom', t));
    }
  }

  // A lantern post where each lane reaches its building; at night it lights the lane.
  for (const l of list) {
    const b = state.slots[l.seed]?.building;
    if (!b || b.ruined) continue;
    const [px, py] = lanePoint(l, Math.max(0.3, 1 - 46 / l.len));
    const ux = (l.bx - l.ax) / l.len; const uy = (l.by - l.ay) / l.len;
    const x = px - uy * (l.width / 2 + 5); const y = py + ux * (l.width / 2 + 5);
    if (glow && t > 0.05) {
      ctx.globalAlpha = 0.5 * t;
      ctx.drawImage(glow, x - 34, y - 26, 68, 52);
      ctx.globalAlpha = 1;
    }
    oval(ctx, x + 2, y + 1.5, 3.5, 1.6, col('hillShade', t, 0.5));
    ctx.fillStyle = col('trunk', t);
    ctx.fillRect(x - 1.2, y - 14, 2.4, 15);
    oval(ctx, x, y - 16, 3.2, 3.4, t > 0.05 ? mix(L.trunk[0], L.lamp, t) : col('trunk', t));
  }

  if (t < 0.6) {
    // Villagers walk to and fro on the lanes by day.
    const fade = 1 - t / 0.6;
    let walkers = 0;
    for (const l of list) {
      for (let w = 0; w < Math.min(2, l.load) && walkers < 18; w++, walkers++) {
        const phase = (now * 22 / (l.len + 40) + rnd(l.seed, 6 + w)) % 2;
        const [x, y] = lanePoint(l, phase < 1 ? phase : 2 - phase);
        oval(ctx, x + 1.5, y + 3, 3.4, 1.6, col('hillShade', t, 0.4 * fade));
        oval(ctx, x, y - 1, 2.6, 3.6, col(w ? 'villagerAlt' : 'villager', t, fade));
        oval(ctx, x, y - 6, 1.9, 1.9, col('rockLight', t, fade));
      }
    }
  }
  ctx.restore();
}

/** Smoke from the chimneys, above the buildings. */
export function drawVillageAir(ctx, state, now, t, T) {
  for (const s of state.slots) {
    const type = s.building?.type;
    if (s.building?.ruined || (type !== 'house' && type !== 'farm' && type !== 'barracks')) continue;
    for (let i = 0; i < 3; i++) {
      const k = (now * 0.3 + i / 3 + rnd(s.id, 1)) % 1;
      const x = s.x + 9 + Math.sin(now * 0.9 + i * 2 + s.id) * 4 + k * 10;
      const y = s.y - 30 - k * 42;
      oval(ctx, x, y, 3.5 + k * 7, 3 + k * 6, col('smoke', t, 0.42 * (1 - k)));
    }
  }
  drawWeather(ctx, T?.look, now, t);
}

/** Light weather over the village: falling snow in winter, slow mist bands on the moor. */
function drawWeather(ctx, look, now, t) {
  const W = THEME.weather;
  const span = W.area * 2;
  if (look === 'winter' || look === 'alpine') {
    const flakes = look === 'alpine' ? W.flakes / 3 : W.flakes; // a few loose flakes on the mountain
    for (const [dx, color] of [[1, alpha(W.flakeShade, 0.4)], [0, alpha('#ffffff', 0.85 - 0.25 * t)]]) {
      ctx.fillStyle = color;
      for (let i = 0; i < flakes; i++) {
        const x = ((rnd(i, 1) * span + Math.sin(now * 0.6 + i) * 14 + now * 6) % span) - W.area;
        const y = ((rnd(i, 2) * span + now * W.flakeSpeed * (0.7 + rnd(i, 3) * 0.6)) % span) - W.area;
        const r = 2 + rnd(i, 4) * 2;
        ctx.fillRect(x - r / 2 + dx, y - r / 2 + dx, r, r);
      }
    }
  } else if (look === 'moor') {
    for (let i = 0; i < W.mist; i++) {
      const x = ((rnd(i, 5) * span + now * (8 + i * 2)) % (span + 400)) - W.area - 200;
      const y = (rnd(i, 6) - 0.5) * span * 0.8;
      oval(ctx, x, y, 220 + rnd(i, 7) * 160, 34 + rnd(i, 8) * 20, alpha(L.waterLight[0], 0.16 + 0.06 * t));
    }
  } else if (look === 'coast') {
    // Gulls: small dark wing arcs circling slowly over the village.
    ctx.strokeStyle = alpha(W.gull, 0.75 - 0.4 * t); ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < W.gulls; i++) {
      const a = now * (0.12 + rnd(i, 1) * 0.08) + i * 2.1; const r = 180 + rnd(i, 2) * 320;
      const x = Math.cos(a) * r + 120; const y = Math.sin(a) * r * 0.6 - 80;
      const flap = 3 + Math.sin(now * 6 + i) * 3;
      ctx.moveTo(x - 9, y - flap); ctx.quadraticCurveTo(x - 4, y - 6, x, y); ctx.quadraticCurveTo(x + 4, y - 6, x + 9, y - flap);
    }
    ctx.stroke();
  } else if (look === 'deepwood') {
    // Fireflies between the trees, bright at night and faint by day.
    ctx.fillStyle = alpha(W.firefly, 0.25 + 0.65 * t);
    for (let i = 0; i < W.fireflies; i++) {
      const x = (rnd(i, 1) - 0.5) * span + Math.sin(now * 0.7 + i) * 24;
      const y = (rnd(i, 2) - 0.5) * span + Math.cos(now * 0.5 + i * 1.3) * 18;
      const r = 1.6 + (Math.sin(now * 3 + i * 5) + 1) * 1.1;
      ctx.fillRect(x - r / 2, y - r / 2, r, r);
    }
  }
}

/** A drawn palisade along a wall line: pointed stakes with a shadow, torches at night. */
/** A drawn wall line by stage: wooden stakes (level 1 and the spike path, with spikes), a stone wall
 * with battlements (stone 2) and a fortified wall with corner towers at both ends (stone 3). */
export function drawWallLine(ctx, line, t, glow, building = null) {
  const { start, end } = line;
  const dx = end.x - start.x; const dy = end.y - start.y; const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len;
  const stone = building?.path === 'stone' && building.level >= 2;
  const towers = stone && building.level >= 3;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = col('hillShade', t, 0.45); ctx.lineWidth = towers ? 26 : 20;
  ctx.beginPath(); ctx.moveTo(start.x + 3, start.y + 5); ctx.lineTo(end.x + 3, end.y + 5); ctx.stroke();
  let top = 22; // where the torches sit
  if (stone) {
    // Extruded masonry seen from above: dark face, light top, joints and battlements.
    const h = towers ? 16 : 12; const w = towers ? 20 : 16;
    const band = (lift, width, color) => {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(start.x, start.y - lift); ctx.lineTo(end.x, end.y - lift); ctx.stroke();
    };
    for (let k = 0; k < h; k += 3) band(k, w, col('rockShade', t));
    band(h, w, col('rock', t));
    band(h + 0.5, w * 0.35, col('rockLight', t, 0.55));
    ctx.fillStyle = col('rockShade', t, 0.8);
    for (let d = 8; d < len - 4; d += 12) {
      const x = start.x + ux * d; const y = start.y + uy * d - h;
      ctx.fillRect(x - 1, y - w * 0.4, 2, w * 0.8);
    }
    // Battlements on the outer edge.
    for (let d = 6; d < len - 4; d += 14) {
      for (const side of [-1, 1]) {
        const x = start.x + ux * d - uy * side * w * 0.38; const y = start.y + uy * d + ux * side * w * 0.38 - h;
        ctx.fillStyle = col('rockShade', t); ctx.fillRect(x - 3, y - 4, 6, 5);
        ctx.fillStyle = col('rockLight', t); ctx.fillRect(x - 3, y - 6, 6, 3);
      }
    }
    top = h + 10;
    if (towers) {
      for (const p of [start, end]) {
        const r = 18; const th = 36;
        oval(ctx, p.x + 4, p.y + 7, r + 4, r * 0.6, col('hillShade', t, 0.5));
        ctx.fillStyle = col('rockShade', t); ctx.fillRect(p.x - r, p.y - th, r * 2, th);
        oval(ctx, p.x, p.y, r, r * 0.55, col('rockShade', t));
        ctx.fillStyle = col('rock', t); ctx.fillRect(p.x - r, p.y - th, r * 0.7, th);
        ctx.fillStyle = col('bridgeDark', t); ctx.fillRect(p.x + 2, p.y - th * 0.6, 4, 7); // arrow slit
        oval(ctx, p.x, p.y - th, r, r * 0.55, col('rock', t));
        oval(ctx, p.x - 3, p.y - th - 1, r * 0.6, r * 0.3, col('rockLight', t, 0.7));
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * TAU; const x = p.x + Math.cos(ang) * (r - 2); const y = p.y - th - 2 + Math.sin(ang) * (r * 0.5);
          ctx.fillStyle = col('rockShade', t); ctx.fillRect(x - 3, y - 4, 6, 5);
          ctx.fillStyle = col('rockLight', t); ctx.fillRect(x - 3, y - 5.5, 6, 2.5);
        }
      }
      top = 50;
    }
  } else {
    // Log stakes seen from above: a dark side face and a light cut top, readable in every direction.
    for (let d = 0; d <= len; d += 7) {
      for (const side of [-3.5, 3.5]) {
        const x = start.x + ux * d - uy * side; const y = start.y + uy * d + ux * side;
        const h = 9 + rnd(d + side, 2) * 3;
        ctx.fillStyle = col('bridgeDark', t);
        ctx.fillRect(x - 4.5, y - h, 9, h);
        oval(ctx, x, y - h, 4.5, 3.6, col('stake', t));
        oval(ctx, x - 1, y - h - 0.8, 2.2, 1.6, col('stakeLight', t, 0.9));
      }
    }
    if (building?.path === 'spikes') {
      // Sharpened poles lean out to both sides.
      ctx.strokeStyle = col('bridgeDark', t); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      const reach = 8 + building.level * 3;
      ctx.beginPath();
      for (let d = 4; d < len; d += 10) {
        const x = start.x + ux * d; const y = start.y + uy * d - 5;
        for (const side of [-1, 1]) {
          ctx.moveTo(x - uy * side * 6, y + ux * side * 6);
          ctx.lineTo(x - uy * side * reach + ux * 3, y + ux * side * reach + uy * 3 - 4);
        }
      }
      ctx.stroke();
    }
  }
  if (t > 0.05) {
    for (const p of [start, end]) {
      ctx.globalAlpha = t * 0.6;
      ctx.drawImage(glow, p.x - 34, p.y - top - 26, 68, 68);
      ctx.globalAlpha = 1;
      oval(ctx, p.x, p.y - top, 3, 5, THEME.accent.fire);
    }
  }
  ctx.restore();
}

/** Placement footprint: green on free ground, red where blocked; the village edge is a soft ring. */
export function drawFootprint(ctx, T, x, y, ok, z) {
  ctx.save();
  ctx.setLineDash([14 / z, 10 / z]);
  ctx.strokeStyle = alpha(THEME.ui.panel, 0.55); ctx.lineWidth = 3 / z;
  ctx.beginPath(); ctx.arc(0, 0, T.buildRadius, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  const color = ok ? L.ok : L.blocked;
  ctx.fillStyle = alpha(color, 0.28); ctx.strokeStyle = color; ctx.lineWidth = 4 / z;
  ctx.beginPath(); ctx.ellipse(x, y + 4, T.footprint + 6, (T.footprint + 6) * 0.8, 0, 0, TAU); ctx.fill(); ctx.stroke();
  if (!ok) {
    ctx.lineWidth = 5 / z;
    ctx.beginPath(); ctx.moveTo(x - 9, y - 5); ctx.lineTo(x + 9, y + 13); ctx.moveTo(x + 9, y - 5); ctx.lineTo(x - 9, y + 13); ctx.stroke();
  }
  ctx.restore();
}

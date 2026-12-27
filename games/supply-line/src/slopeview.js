import { THEME, tint } from './theme.js';
import { CONFIG } from './config.js';
import { TERRAIN } from './sim/map.js';
import { edgeBlocks, edgeWander, gullies, screeBand, drawRocks, drawStones, tileHash } from './mountainview.js';

/** Downhill direction of a map's slopes as a unit step in tiles (map.slopeFall, default south). */
export function slopeFall(map) {
  return map.slopeFall ?? [0, 1];
}

/**
 * ART U2 hachures („Bergstriche“) of one slope rect: short strokes down the fall line, `every` tiles apart across it,
 * a row every `step` tiles down (every other row shifted half a gap, brick bond), only in the top `depth` tiles
 * (ART Y2/Y4), `len` long at the top edge and half as long at the lowest row. Calls
 * fn(x0, y0, x1, y1, u) in px with u = 0 at the top edge … 1 at the end of the stroke band. Path tiles stay free.
 */
export function eachHachure(map, rect, T, fn) {
  const H = THEME.slopeArt;
  const [c0, r0, w, h] = rect;
  const [fx, fy] = slopeFall(map);
  const D = Math.min(fx ? w : h, H.depth); // depth of the stroke band along the fall
  const B = fx ? h : w; // breadth along the top edge
  // tile point of (u down from the top edge, v along it)
  const at = (u, v) => [fx > 0 ? c0 + u : fx < 0 ? c0 + w - u : c0 + v, fy > 0 ? r0 + u : fy < 0 ? r0 + h - u : r0 + v];
  for (let row = 0, u = 0; u < D; row++, u += H.step) {
    const len = H.len * (1 - (0.5 * u) / D);
    for (let i = 0, v0 = H.every / 2 + (row % 2) * (H.every / 2); v0 < B; i++, v0 += H.every) {
      // a little jitter across and in length, so the rows do not form a grid of dashes
      const v = Math.min(B, Math.max(0, v0 + (jitter(row, i, 1) - 0.5) * 2 * H.jitter));
      const l = len * (1 + (jitter(row, i, 2) - 0.5) * 2 * H.jitterLen);
      const [x0, y0] = at(u, v);
      const [x1, y1] = at(Math.min(D, u + l), v);
      if (map.terrainAt(Math.floor((x0 + x1) / 2), Math.floor((y0 + y1) / 2)) === TERRAIN.path) continue;
      fn(x0 * T, y0 * T, x1 * T, y1 * T, u / D);
    }
  }
}

/** Stable pseudo-random number in [0, 1) per hachure (render only). */
function jitter(row, i, k) {
  const x = Math.sin(row * 127.1 + i * 311.7 + k * 74.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Top edge of a slope rect as a line in px: [x0, y0, x1, y1]. */
function topEdge(map, [c0, r0, w, h], T) {
  const [fx, fy] = slopeFall(map);
  if (fx) { const x = (fx < 0 ? c0 + w : c0) * T; return [x, r0 * T, x, (r0 + h) * T]; }
  const y = (fy < 0 ? r0 + h : r0) * T;
  return [c0 * T, y, (c0 + w) * T, y];
}

/**
 * ART U2 „Der Hang als Bergstriche“ (terrain cache): the ground tilts (lighter at the top edge, darker at the bottom),
 * wedge hachures down the fall line – no line on the top edge, no fences (QA-Spaß 13.12.: they read as a ruler with "]").
 */
export function drawSlopes(g, map, T, land = null) {
  if (map.day && !land) { // the field map draws every slope with hachures, like old maps // ART AF1: by day the slope is a rock edge with scree – no wedges
    for (const rect of map.slopes ?? []) drawSlopeDay(g, map, rect, T, THEME.slopeArtDay);
    return;
  }
  const H = THEME.slopeArt;
  const [fx, fy] = slopeFall(map);
  g.save();
  for (const rect of map.slopes ?? []) {
    const [c0, r0, w, h] = rect;
    const [ex0, ey0] = topEdge(map, rect, T);
    const D = (fx ? w : h) * T;
    const grad = g.createLinearGradient(ex0, ey0, ex0 + fx * D, ey0 + fy * D);
    grad.addColorStop(0, H.lift);
    grad.addColorStop(0.5, THEME.clear);
    grad.addColorStop(1, H.sink);
    g.fillStyle = grad;
    g.fillRect(c0 * T, r0 * T, w * T, h * T);
    // hachures as wedges in `fadeSteps` bands: `wedge` tiles wide at their top, a point downhill (QA-Spaß 13.12.: thin
    // strokes under a line on the top edge read as a ruler); full at the top edge, `fade` × the alpha at the bottom edge
    const half = (H.wedge / 2) * T;
    g.fillStyle = land ? land.look.ink : H.color;
    for (let b = 0; b < H.fadeSteps; b++) {
      g.globalAlpha = (land ? 0.62 : 1) * (1 - ((1 - H.fade) * b) / (H.fadeSteps - 1));
      g.beginPath();
      eachHachure(map, rect, T, (x0, y0, x1, y1, u) => {
        if (Math.min(H.fadeSteps - 1, Math.floor(u * H.fadeSteps)) !== b) return;
        const l = Math.hypot(x1 - x0, y1 - y0) || 1;
        const nx = ((y0 - y1) / l) * half;
        const ny = ((x1 - x0) / l) * half;
        g.moveTo(x0 + nx, y0 + ny); g.lineTo(x0 - nx, y0 - ny); g.lineTo(x1, y1); g.closePath();
      });
      g.fill();
    }
    g.globalAlpha = 1;
  }
  g.restore();
}

/** Tile point (u tiles down from the top edge, v tiles along it) of a slope rect; also its depth D and breadth B. */
function slopeFrame(map, [c0, r0, w, h]) {
  const [fx, fy] = slopeFall(map);
  const at = (u, v) => [fx > 0 ? c0 + u : fx < 0 ? c0 + w - u : c0 + v, fy > 0 ? r0 + u : fy < 0 ? r0 + h - u : r0 + v];
  return { at, D: fx ? w : h, B: fx ? h : w, along: fx ? [0, 1] : [1, 0] };
}

/**
 * ART AF1 „Der Hang als Felskante mit Geröll“ (by day): a face a step darker than the ground (soft at the foot and at an
 * end inside the map, path tiles left out), gullies downhill, scree under the edge, a chain of rock blocks on the top
 * edge that juts a little onto the plateau.
 */
function drawSlopeDay(g, map, rect, T, H) {
  const [c0, r0, w, h] = rect;
  const { at, D, B, along } = slopeFrame(map, rect);
  const R = H.rock; // only Bergpass draws a day slope (winter slopes are glaciers, winterview.js)
  const lip = R.wander + R.lipOver; // Art 16.12., 19:37: the edge wanders onto the plateau (AJ1 stone colour)
  const box = (u0, u1, v0, v1) => {
    const [ax, ay] = at(u0, v0);
    const [bx, by] = at(u1, v1);
    return [Math.min(ax, bx) * T, Math.min(ay, by) * T, Math.abs(bx - ax) * T, Math.abs(by - ay) * T];
  };
  // clip: the slope rect (`up` tiles more uphill for the wandering edge) without its path tiles
  const clip = (up) => {
    const [x, y, bw, bh] = box(-up, D, 0, B);
    g.beginPath();
    g.rect(x, y, bw, bh);
    for (let r = Math.floor(y / T); r < Math.ceil((y + bh) / T); r++) {
      for (let c = Math.floor(x / T); c < Math.ceil((x + bw) / T); c++) if (map.terrainAt(c, r) === TERRAIN.path) g.rect(c * T, r * T, T, T);
    }
    g.clip('evenodd');
  };
  g.save();
  clip(0);
  // an end of the band inside the map fades over `soft` tiles; an end on the map edge stays full
  const [s0x, s0y] = at(0, 0);
  const [s1x, s1y] = at(0, B);
  const inside = ([x, y]) => x > 0 && y > 0 && x < map.cols && y < map.rows;
  const v0 = inside([s0x, s0y]) ? H.soft : 0;
  const v1 = inside([s1x, s1y]) ? B - H.soft : B;
  const [tx, ty] = at(0, 0);
  const [bx, by] = at(D, 0);
  // ART AJ2: a ramp from the face colour at the edge to the valley ground at the foot (no step at the foot)
  const foot = g.createLinearGradient(tx * T, ty * T, bx * T, by * T);
  foot.addColorStop(0, H.face);
  foot.addColorStop(1, tint(H.face, 0));
  g.fillStyle = foot;
  g.fillRect(...box(0, D, v0, v1));
  g.restore();
  g.save();
  clip(lip);
  // the wandering edge: face colour above the straight edge, then the stone back down to the wandering line
  g.fillStyle = H.face;
  g.fillRect(...box(-lip, 0, 0, B));
  g.fillStyle = H.plateau.color;
  g.beginPath();
  g.moveTo(...at(-lip, 0).map((t) => t * T));
  g.lineTo(...at(-lip, B).map((t) => t * T));
  for (let v = B; v > -R.lipStep / 2; v -= R.lipStep) g.lineTo(...at(edgeWander(Math.max(0, v), R), Math.max(0, v)).map((t) => t * T));
  g.closePath();
  g.fill();
  // POLISH AF rest: a shadow band just under the edge, downhill – the land steps down here (it follows the edge)
  for (let v = 0; v < B; v += R.lipStep) {
    const e = edgeWander(v + R.lipStep / 2, R);
    const [ax, ay] = at(e, 0);
    const [sx, sy] = at(e + H.shade.w, 0);
    const shade = g.createLinearGradient(ax * T, ay * T, sx * T, sy * T);
    shade.addColorStop(0, H.shade.color);
    shade.addColorStop(1, tint(H.shade.color, 0));
    g.fillStyle = shade;
    g.fillRect(...box(e, e + H.shade.w, v, Math.min(B, v + R.lipStep)));
  }
  g.restore();
  g.save();
  clip(0);
  for (const [va, vb] of [[v0, 0], [v1, B]]) {
    if (va === vb) continue;
    const [ax, ay] = at(0, va);
    const [ex, ey] = at(0, vb);
    const end = g.createLinearGradient(ax * T, ay * T, ex * T, ey * T);
    end.addColorStop(0, H.face);
    end.addColorStop(1, tint(H.face, 0));
    g.fillStyle = end;
    g.fillRect(...box(0, D, Math.min(va, vb), Math.max(va, vb)));
  }
  g.restore();
  g.save();
  g.strokeStyle = H.gully.color;
  g.lineWidth = H.gully.w;
  g.beginPath();
  for (const [x0, y0, cx, cy, x1, y1] of gullies(map, B, at, T, H.gully)) { g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); }
  g.stroke();
  drawStones(g, screeBand(map, B, at, T, H.scree, 21), H.scree);
  drawRocks(g, edgeBlocks(map, B, at, along, T, R), T, R);
  g.restore();
}

/**
 * ART AJ1 „Steinheide“ (Bergpass by day): the plateau above each slope – from the top edge to the map border, along the
 * slope's breadth – in the stone colour, fading over `fade` tiles where the slope ends inside the map (the height runs
 * out flat); grit dots on it. Drawn over the ground and under fields, path and pieces.
 */
export function drawPlateau(g, map, T) {
  const P = THEME.slopeArtDay.plateau;
  for (const rect of map.slopes ?? []) {
    const [c0, r0, w, h] = rect;
    const [fx, fy] = slopeFall(map);
    const { at, D, B } = slopeFrame(map, rect);
    const X = fx > 0 ? c0 : fx < 0 ? map.cols - c0 - w : fy > 0 ? r0 : map.rows - r0 - h; // top edge → map border
    if (!(X > 0)) continue;
    const box = (u0, u1, v0, v1) => {
      const [ax, ay] = at(u0, v0);
      const [bx, by] = at(u1, v1);
      return [Math.min(ax, bx) * T, Math.min(ay, by) * T, Math.abs(bx - ax) * T, Math.abs(by - ay) * T];
    };
    g.fillStyle = P.color;
    g.fillRect(...box(-X, 0, 0, B));
    for (const [vEnd, dir] of [[0, -1], [B, 1]]) {
      const [ex, ey] = at(0, vEnd);
      if (ex <= 0 || ey <= 0 || ex >= map.cols || ey >= map.rows) continue; // this end lies on the map border
      const [ax, ay] = at(-X, vEnd);
      const [bx, by] = at(-X, vEnd + dir * P.fade);
      const fade = g.createLinearGradient(ax * T, ay * T, bx * T, by * T);
      fade.addColorStop(0, P.color);
      fade.addColorStop(1, tint(P.color, 0));
      g.fillStyle = fade;
      g.fillRect(...box(-X, D, Math.min(vEnd, vEnd + dir * P.fade), Math.max(vEnd, vEnd + dir * P.fade)));
    }
    // grit: about one dot per `per` tile², placed by the tile hash (never a grid), none on the path
    const G = P.grit;
    g.fillStyle = G.color;
    g.globalAlpha = G.alpha;
    g.beginPath();
    for (let u = 0; u < X; u++) {
      for (let v = 0; v < B; v++) {
        const [c, r] = at(-u - 1, v).map(Math.floor);
        if (map.terrainAt(c, r) === TERRAIN.path) continue;
        const n = Math.floor(1 / G.per + tileHash(c, r, 121));
        for (let k = 0; k < n; k++) {
          const x = (c + tileHash(c, r, 122 + k)) * T;
          const y = (r + tileHash(c, r, 125 + k)) * T;
          const d = (G.d[0] + tileHash(c, r, 128 + k) * (G.d[1] - G.d[0])) * T;
          g.moveTo(x + d / 2, y);
          g.arc(x, y, d / 2, 0, Math.PI * 2);
        }
      }
    }
    g.fill();
    g.globalAlpha = 1;
  }
}

/**
 * QA-Spaß 08.12. (Ausgeschöpft 6/10: „Ich sehe keinen Tagebau“): the benches of an open pit. map.terraces are the rows
 * of the path treads; the bench of a tile = treads above it (0 = the rim). The pit falls to the bottom: the enemies walk
 * along the lip of a bench and take the ramp (the path down) to the next one.
 */
export function terraceLevel(map, r) {
  let n = 0;
  for (const row of map.terraces) if (r > row) n++;
  return n;
}

/** Each bench a darker band, a light lip at its upper edge (just under the tread), a shadow band below the lip. */
export function drawTerraces(g, map, T) {
  if (!map.terraces) return;
  const S = map.day ? THEME.terraceDay : THEME.terrace; // ART Y3: no black by day
  const W = map.cols * T;
  g.save();
  g.fillStyle = S.shade;
  for (let r = 0; r < map.rows; r++) {
    const L = terraceLevel(map, r);
    if (!L) continue;
    g.globalAlpha = Math.min(1, L * S.step);
    g.fillRect(0, r * T, W, T);
  }
  g.globalAlpha = 1;
  for (const row of map.terraces) {
    const y = (row + 1) * T;
    g.fillStyle = S.shadow;
    g.fillRect(0, y, W, S.shadowW * T);
    g.fillStyle = S.lip;
    g.fillRect(0, y - S.lipW / 2, W, S.lipW);
  }
  g.restore();
}

/** Fade for the transient lesson highlight; no saved state. */
export function slopeFlashStrength(elapsed, duration = CONFIG.anim.slopeFlash.seconds) {
  return elapsed >= 0 && elapsed < duration ? 1 - elapsed / duration : 0;
}

/**
 * The slope lesson: the hachures light up in a band that runs from the top edge down (ART U2). The glacier (winter)
 * has no hachures – there the whole band lights up.
 */
export function drawSlopeFlash(g, map, T, strength) {
  const slopes = map.slopes ?? [];
  if (!(strength > 0) || !slopes.length) return;
  const F = CONFIG.anim.slopeFlash;
  g.save();
  if (map.biome === 'winter') {
    g.globalAlpha = F.alpha * strength;
    g.fillStyle = THEME.steam;
    for (const [col, row, width, height] of slopes) g.fillRect(col * T, row * T, width * T, height * T);
  } else {
    const front = 1 - strength; // 0 = top edge … 1 = bottom edge
    g.strokeStyle = THEME.steam;
    g.lineWidth = THEME.slopeArt.w;
    for (const rect of slopes) {
      eachHachure(map, rect, T, (x0, y0, x1, y1, u) => {
        const a = 1 - Math.abs(u - front) / F.band;
        if (a <= 0) return;
        g.globalAlpha = F.hachureA * a;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      });
    }
  }
  g.restore();
}

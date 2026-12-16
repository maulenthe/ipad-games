// NK-078 render-only village props: each building answers its place and its lane.
// Farms fence their fields, the woodcutter stacks logs and leaves stumps towards the forest,
// the barracks keeps a training yard, towers carry torches, and the village green gains a well and a market.
// Draws only, never changes state. The layout is cached and rebuilt only when the village changes.
import { THEME, mix, alpha } from './theme.js';
import { oval, drawPool, lightPool, drawPuff, drawStamp } from './drawing.js';
import { groundAt, distToPolyline, forestGap } from './sim/terrain.js';
import { rebuildCostOf } from './sim/rules.js';
import { col, pal, rnd, villageLanes } from './landscape.js';
import { tradeProps, drawTrade, drawStall } from './village-trades.js';

const P = THEME.village;
let key = '';
let props = [];
const trades = new Map(); // NK-177: slot id -> its trade props, drawn with the building (in front of the picture)

/** True when a prop of radius r at (x, y) stays clear of other buildings, roads and water. */
export function free(state, T, x, y, r, own) {
  for (const s of state.slots) {
    if (s.building && s !== own && s.kind !== 'wall' && Math.hypot(s.x - x, s.y - y) < P.clearBuilding + r) return false;
  }
  if (Math.hypot(x, y) < THEME.keep.yard[3] + r) return false;
  for (const road of T.roads) if (distToPolyline(road.pts, x, y) < P.clearRoad + r) return false;
  const ground = groundAt(T, x, y);
  return ground !== 'water' && ground !== 'rock';
}

/** The plots of farm `s` at `level`: three plots fill the fence as a fan away from the keep; a grass strip (the headland) parts them.
 *  A plot that a road or a neighbour would cut is left as meadow. NK-128: each level widens plots and fence; a plot that no longer
 *  fits keeps its old size (`grown` false). */
function farmPlots(state, T, s, level) {
  const away = Math.atan2(s.y, s.x);
  const { inner, squash, gap } = P.field;
  const grow = P.field.grow * (level - 1);
  const plots = [];
  for (let k = -1; k <= 1; k++) {
    const a = away + k * 0.9;
    for (const outer of grow ? [P.field.outer + grow, P.field.outer] : [P.field.outer]) {
      const r = (inner + outer) / 2;
      const x = s.x + Math.cos(a) * r; const y = s.y + Math.sin(a) * r * squash;
      const rim = (d) => [s.x + Math.cos(a + d) * outer, s.y + Math.sin(a + d) * outer * squash, 3, s];
      if (!free(state, T, x, y, 10, s) || [-0.4, 0, 0.4].some((d) => !free(state, T, ...rim(d)))) continue;
      plots.push({ kind: k ? 'field' : 'sprouts', x, y, a, cx: s.x, cy: s.y, a0: a - 0.45 + gap, a1: a + 0.45 - gap, outer, slot: s.id,
        grown: !grow || outer > P.field.outer });
      break;
    }
  }
  return { away, grow, plots };
}

/** NK-130 (QA 13.12.): what the next farm level adds, shown before the player taps „Ausbauen“: the new fence radius and its
 *  arc, and the plots that grow (the rest has no room and keeps its size). Null for other buildings and a farm at the top level. */
let nextKey = '';
let next = null;
export function nextFields(state, T, s) {
  const b = s?.building;
  if (b?.type !== 'farm' || b.ruined || b.level >= 3) return null;
  villageProps(state, T); // refreshes `key` when the village changed
  if (nextKey !== key + '#' + s.id) {
    nextKey = key + '#' + s.id;
    const { away, grow, plots } = farmPlots(state, T, s, b.level + 1);
    next = { cx: s.x, cy: s.y, fence: P.fenceRadius + grow, a0: away - 1.45, a1: away + 1.45, plots: plots.filter(p => p.grown) };
  }
  return next;
}

/** Rebuilds the prop layout from the buildings and their lanes. */
function layout(state, T) {
  const list = villageLanes(state);
  const out = [];
  const add = (kind, x, y, a = 0, own = null, r = 8) => { if (free(state, T, x, y, r, own)) out.push({ kind, x, y, a, slot: own?.id }); };
  const houses = state.slots.filter(s => s.building?.type === 'house' && !s.building.ruined).length;
  let built = 0;
  for (const l of list) {
    const s = state.slots[l.seed];
    const b = s?.building;
    if (!b || b.ruined) continue;
    built++;
    // u points from the lane into the building ("back"), v runs sideways.
    const ux = (l.bx - l.ax) / l.len; const uy = (l.by - l.ay) / l.len;
    const vx = -uy; const vy = ux;
    const side = rnd(s.id, 3) < 0.5 ? 1 : -1;
    const at = (back, across) => [s.x + ux * back + vx * across * side, s.y + uy * back + vy * across * side];
    if (b.type === 'farm') {
      const { away, grow, plots } = farmPlots(state, T, s, b.level);
      out.push(...plots);
      // A rail fence round the fields; a post that would stand in a lane or a road is left out (a gap is a gate).
      const pts = [];
      const { squash } = P.field;
      const fence = P.fenceRadius + grow;
      for (let a = away - 1.45; a <= away + 1.46; a += P.fenceStep) {
        const x = s.x + Math.cos(a) * fence; const y = s.y + Math.sin(a) * fence * squash;
        pts.push(free(state, T, x, y, 2, s) ? [x, y] : null);
      }
      out.push({ kind: 'fence', x: s.x, y: s.y, pts });
      // One hay stack more per level: the harvest piles up at the lane.
      for (let k = 0; k < 1 + b.level; k++) {
        const across = [-16, 14, -1][k]; const back = k === 2 ? 46 : 30;
        const x = l.bx - ux * back + uy * across; const y = l.by - uy * back * 0.87 - ux * across;
        out.push({ kind: 'hay', x, y, a: 0 });
      }
    } else if (b.type === 'house') {
      out.push({ kind: 'garden', x: l.bx + ux * 34, y: l.by + uy * 28, a: Math.atan2(uy, ux), seed: l.seed });
      add('logs', ...at(-4, 26), 0, s, 6);
      // NK-129: a plain house has a fruit tree behind it (the first spot that is free); market and guild have none.
      if (!b.path) {
        const spot = P.orchard.map(o => at(...o)).find(([x, y]) => free(state, T, x, y, P.orchardClear, s));
        if (spot) out.push({ kind: 'fruit', x: spot[0], y: spot[1], a: 0, slot: s.id });
      }
    } else if (b.type === 'lumber') {
      add('logs', ...at(-8, 30), 0, s);
      add('block', ...at(-14, -28), 0, s, 6);
      // Stumps lead from the woodcutter to the nearest forest edge: he has been cutting there.
      let best = null; let bestD = Infinity;
      for (const f of T.forests) {
        const d = forestGap([f], s.x, s.y);
        if (d < bestD) { bestD = d; best = f; }
      }
      if (best && bestD < P.stumpReach) {
        const d = Math.hypot(best[0] - s.x, best[1] - s.y) || 1;
        const fx = (best[0] - s.x) / d; const fy = (best[1] - s.y) / d;
        for (let i = 0; i < P.stumps; i++) {
          const k = 34 + (Math.max(0, bestD) + 10) * (i + 0.5) / P.stumps;
          const j = (rnd(s.id, 20 + i) - 0.5) * 26;
          add('stump', s.x + fx * k - fy * j, s.y + fy * k + fx * j, 0, s, 4);
        }
      }
    } else if (b.type === 'barracks') {
      const [yx, yy] = at(40, 0);
      if (free(state, T, yx, yy, 14, s)) {
        out.push({ kind: 'yard', x: yx, y: yy, a: Math.atan2(uy, ux), slot: s.id });
        out.push({ kind: 'dummy', x: yx + vx * 9, y: yy + vy * 9 - 2, a: 0 });
        out.push({ kind: 'rack', x: yx - vx * 11, y: yy - vy * 11, a: 0 });
      }
      add('logs', ...at(-6, 32), 0, s, 6);
    } else if (b.type === 'mason') {
      add('stones', ...at(-6, 32), 0, s, 7);
    } else if (b.type === 'mine') {
      add('ore', ...at(-6, 30), 0, s, 6);
    } else if (b.type === 'archer' || b.type === 'mage' || b.type === 'gate') {
      for (const dx of [-1, 1]) out.push({ kind: 'torch', x: s.x + dx * P.torchSpread, y: s.y + P.torchDrop, a: 0, phase: s.id * 1.7 + dx });
      // NK-176: the archers practise at a straw target and keep an arrow barrel; a mage tower has a half ring of rune stones.
      if (b.type === 'archer') {
        add('target', ...at(...P.tower.target), 0, s, 6);
        add('quiver', ...at(...P.tower.quiver), 0, s, 5);
      } else if (b.type === 'mage') {
        const rune = P.tower.rune[b.path] ?? P.tower.rune.base;
        P.tower.runes.forEach((r, i) => {
          const [x, y] = at(...r);
          if (free(state, T, x, y, 4, s)) out.push({ kind: 'rune', x, y, a: 0, rune, phase: s.id + i });
        });
      }
    }
    // NK-177: sentry at the barracks, stall, crates and buyers at a market, sign and bench at a guild (clear of the props above).
    const fits = (x, y, r) => free(state, T, x, y, r, s)
      && !out.some(q => q.kind !== 'fence' && Math.hypot(q.x - x, q.y - y) < r + (q.kind === 'yard' ? P.trades.yardClear : P.trades.propGap));
    const own = tradeProps(b, s.x, s.y, fits);
    if (own.length) trades.set(s.id, own);
  }
  // The village green grows with the village: first a well beside the busiest lane, later a market stall.
  const busiest = [...list].filter(l => !state.slots[l.seed]?.building?.ruined).sort((a, b) => b.load - a.load || b.len - a.len);
  const milestones = [];
  if (houses >= P.wellHouses) milestones.push('well');
  if (built >= P.marketBuildings) milestones.push('market');
  for (const kind of milestones) {
    let placed = false;
    for (const l of busiest) {
      for (const along of [0.45, 0.6, 0.3]) {
        for (const sideways of [1, -1]) {
          const ux = (l.bx - l.ax) / l.len; const uy = (l.by - l.ay) / l.len;
          const x = l.ax + (l.bx - l.ax) * along - uy * sideways * (l.width / 2 + 16);
          const y = l.ay + (l.by - l.ay) * along + ux * sideways * (l.width / 2 + 16);
          if (out.some(p => (p.kind === 'well' || p.kind === 'market') && Math.hypot(p.x - x, p.y - y) < 40)) continue;
          if (free(state, T, x, y, 14, null)) { out.push({ kind, x, y, a: 0 }); placed = true; break; }
        }
        if (placed) break;
      }
      if (placed) break;
    }
  }
  return out;
}

const W = THEME.village.wind;
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** NK-128 wind in the grain: how far an ear bends now (px). Gusts come and go; no wind under reduced motion. */
export function windGust(now) {
  if (calm) return 0;
  const g = 0.5 + 0.5 * Math.sin(now * W.gustSpeed);
  return W.bend * g * g;
}

const CH = P.chimney;

/** NK-129: where the smoke leaves a building picture, in world px, written into `out`; null when the picture does not smoke.
 *  The picture (centre `dy` px below the site, `size` px) is scaled by `scale` around the site (sx, sy) and mirrored with the house. */
export function chimneyTop(name, sx, sy, dy, size, scale, mirror, out) {
  const at = CH.tops[name];
  if (!at) return null;
  out.x = sx + (mirror ? -1 : 1) * scale * at[0] * size;
  out.y = sy + scale * (dy + at[1] * size);
  return out;
}

/** NK-129: a small brick stack on a picture without a chimney (drawn in the picture's own transform). */
export function drawChimneyStack(ctx, name, x, y, size, t) {
  const at = CH.tops[name];
  if (!at?.[2]) return;
  const w = CH.stack[0] * size; const h = CH.stack[1] * size;
  const cx = x + at[0] * size; const top = y + at[1] * size;
  ctx.fillStyle = mix(CH.cap[0], CH.cap[1], t);
  ctx.fillRect(cx - w / 2 - 0.8, top - 0.8, w + 1.6, h + 1.6);
  ctx.fillStyle = mix(CH.brick[0], CH.brick[1], t);
  ctx.fillRect(cx - w / 2, top + 1.2, w, h - 1.2);
}

/** NK-129: puff k (0 at the chimney .. 1 gone) rises and bends downwind; `gust` (0..wind.bend px) is the same gust that bends the ears. */
export function smokePuff(top, k, gust, wobble, out) {
  const g = gust / W.bend;
  out.x = top.x + wobble * k + k * k * (CH.drift + CH.lean * g);
  out.y = top.y - k * CH.rise * (1 - CH.flatten * g);
  out.r = CH.r0 + k * CH.grow;
  return out;
}

const puff = { x: 0, y: 0, r: 0 };
/** NK-129: smoke from every chimney in `tops` (first `count` of { x, y, seed, strength }), all leaning with one wind. */
export function drawChimneySmoke(ctx, tops, count, now, t) {
  const gust = windGust(now);
  for (let c = 0; c < count; c++) {
    const top = tops[c];
    for (let i = 0; i < CH.puffs; i++) {
      const k = (now * CH.speed + i / CH.puffs + rnd(top.seed, 1)) % 1;
      smokePuff(top, k, gust, Math.sin(now * 0.9 + i * 2 + top.seed) * CH.wobble, puff);
      drawPuff(ctx, puff.x, puff.y, puff.r, puff.r * 0.86, CH.tint, t, CH.alpha * top.strength * (1 - k));
    }
  }
}

/** One curved plot of a farm (ring sector on the fence ellipse) between radii r0 and r1. */
function plotPath(ctx, p, r0, r1, a0, a1) {
  const q = P.field.squash;
  ctx.beginPath();
  ctx.ellipse(p.cx, p.cy, r1, r1 * q, 0, a0, a1);
  ctx.ellipse(p.cx, p.cy, r0, r0 * q, 0, a1, a0, true);
  ctx.closePath();
}

/** A farm plot: a dark earth edge, the crop inset, furrows that follow the curve.
 *  Grain carries ears along the furrows and poppies on the outer edge; the middle plot shows rows of greens. */
function drawPlot(ctx, p, t, now) {
  const F = P.field;
  const q = F.squash;
  const grain = p.kind === 'field';
  plotPath(ctx, p, F.inner, p.outer, p.a0, p.a1);
  ctx.fillStyle = col('furrow', t); ctx.fill();
  const r0 = F.inner + F.edge; const r1 = p.outer - F.edge;
  const da = F.edge / p.outer;
  const gust = grain ? windGust(now) : 0;
  plotPath(ctx, p, r0, r1, p.a0 + da, p.a1 - da);
  ctx.fillStyle = col(grain ? 'field' : 'sprout', t); ctx.fill();
  ctx.strokeStyle = col('furrow', t, 0.75); ctx.lineWidth = 1.3;
  for (let r = r0 + F.row; r < r1 - 1; r += F.row) {
    ctx.beginPath(); ctx.ellipse(p.cx, p.cy, r, r * q, 0, p.a0 + da, p.a1 - da); ctx.stroke();
  }
  // Ears on grain, leafy dots on greens: a few marks on every furrow, the same every frame.
  ctx.fillStyle = grain ? col('flower', t, 0.95) : col('tuft', t, 0.9);
  for (let r = r0 + F.row * 0.5, row = 0; r < r1; r += F.row, row++) {
    const steps = Math.floor((p.a1 - p.a0) * r / F.mark);
    for (let k = 1; k < steps; k++) {
      const a = p.a0 + da + (p.a1 - p.a0 - 2 * da) * (k + rnd(p.slot * 31 + row, k) * 0.3) / steps;
      const mx = p.cx + Math.cos(a) * r; const my = p.cy + Math.sin(a) * r * q;
      if (grain) {
        // Stalk stays, the ear bends with the wind wave that runs across the field.
        ctx.fillRect(mx - 0.8, my - 1.2, 1.6, 1.6);
        ctx.fillRect(mx - 0.8 + gust * Math.sin(now * W.speed - (mx + my * 0.6) * W.wave), my - 3, 1.6, 2);
      }
      else oval(ctx, mx, my, 2.2, 1.8, ctx.fillStyle);
    }
  }
  if (!grain) return;
  // Poppies along the outer edge of the grain.
  const red = col('blossom', t, 0.95);
  for (let k = 0; k < F.poppies; k++) {
    const a = p.a0 + (p.a1 - p.a0) * rnd(p.slot * 7 + k, 4);
    const r = p.outer - F.edge * rnd(p.slot * 7 + k, 5);
    oval(ctx, p.cx + Math.cos(a) * r, p.cy + Math.sin(a) * r * q, 1.8, 1.5, red);
  }
}

/** The current layout (exported for tests); rebuilt only when buildings change. */
export function villageProps(state, T) {
  let k = state.campaign + '|';
  for (const s of state.slots) if (s.building && s.kind !== 'wall') k += s.id + s.building.type + s.building.level + (s.building.path ?? '') + (s.building.ruined ? 'r' : '') + s.x + ',' + s.y + ';';
  if (k !== key) { key = k; trades.clear(); props = layout(state, T); }
  return props;
}

/** NK-130: the next farm level as a preview while the farm is selected – the plots that grow, light, and a dashed fence. */
export function drawNextFields(ctx, next, z) {
  const N = P.nextFields;
  const q = P.field.squash;
  ctx.fillStyle = alpha(N.color, N.fill);
  for (const p of next.plots) { plotPath(ctx, p, P.field.inner, p.outer, p.a0, p.a1); ctx.fill(); }
  ctx.save();
  ctx.setLineDash([N.dash / z, N.dash / z]);
  ctx.lineWidth = N.width / z;
  ctx.strokeStyle = alpha(N.color, N.line);
  ctx.beginPath(); ctx.ellipse(next.cx, next.cy, next.fence, next.fence * q, 0, next.a0, next.a1); ctx.stroke();
  ctx.restore();
}

// NK-190: props that never move are drawn as one picture each (`drawStamp`), not as up to 18 shapes per frame.
const STILL = new Set(['hay', 'garden', 'logs', 'block', 'stump', 'yard', 'dummy', 'rack', 'stones', 'ore', 'target', 'quiver', 'well', 'market']);

/** The picture of a still prop: the same drawing at (0, 0), day (n = 0) or night (n = 1). */
function paintStill(c, n, p) {
  drawProp(c, p, 0, 0, n, 0, null, col('hillShade', n, 0.42));
}

/** Ground props under the buildings, drawn every frame from the cached layout. */
export function drawVillageProps(ctx, state, T, now, t, glow) {
  const list = villageProps(state, T);
  const shade = col('hillShade', t, 0.42);
  for (const p of list) {
    if (!STILL.has(p.kind)) { drawProp(ctx, p, p.x, p.y, t, now, glow, shade); continue; }
    // Gardens and yards turn with their slot; all other still props of a kind look the same.
    p.stamp ??= p.kind + (p.kind === 'garden' ? '|' + p.seed + '|' + p.a : p.kind === 'yard' ? '|' + p.a : '');
    drawStamp(ctx, p.stamp, p.x, p.y, t, paintStill, p);
  }
}

/** One ground prop at (x, y); t = 0 day .. 1 night. */
function drawProp(ctx, p, x, y, t, now, glow, shade) {
  switch (p.kind) {
    case 'field': case 'sprouts':
      drawPlot(ctx, p, t, now);
      break;
    case 'fence': {
      // Two rails between neighbouring posts, then the posts on top.
      ctx.strokeStyle = col('stake', t); ctx.lineWidth = 1.5;
      for (const lift of [6, 2.5]) {
        ctx.beginPath();
        for (let i = 1; i < p.pts.length; i++) {
          const a = p.pts[i - 1]; const b = p.pts[i];
          if (!a || !b) continue;
          ctx.moveTo(a[0], a[1] - lift); ctx.lineTo(b[0], b[1] - lift);
        }
        ctx.stroke();
      }
      for (const q of p.pts) {
        if (!q) continue;
        oval(ctx, q[0] + 1.5, q[1] + 1.5, 2.6, 1.3, shade);
        ctx.fillStyle = col('stake', t); ctx.fillRect(q[0] - 1.3, q[1] - 8, 2.6, 9);
        ctx.fillStyle = col('stakeLight', t); ctx.fillRect(q[0] - 1.3, q[1] - 8, 2.6, 1.6);
      }
      break;
    }
    case 'hay':
      oval(ctx, x + 2, y + 4, 8, 3.5, shade);
      oval(ctx, x, y, 7, 6, col('field', t));
      oval(ctx, x - 1.5, y - 2, 4, 3, col('flower', t, 0.8));
      break;
    case 'garden':
      oval(ctx, x, y, 17, 11, col('sprout', t, 0.75), p.a);
      ctx.fillStyle = col('trunk', t);
      for (let k = -2; k <= 2; k++) {
        const a = p.a + k * 0.55;
        ctx.fillRect(x + Math.cos(a) * 18 - 1, y + Math.sin(a) * 12 - 5, 2.2, 6);
      }
      for (let k = 0; k < 4; k++) {
        oval(ctx, x + (rnd(p.seed, k) - 0.5) * 20, y + (rnd(p.seed, k + 9) - 0.5) * 11, 2, 1.6, col(k % 2 ? 'flower' : 'blossom', t));
      }
      break;
    case 'logs':
      // A woodpile seen from the front: log ends in three rows, light cut faces with a ring.
      oval(ctx, x + 2, y + 5, 13, 3.6, shade);
      for (const [dx, dy] of [[-7, 2], [0, 2], [7, 2], [-3.5, -3.5], [3.5, -3.5], [0, -9]]) {
        oval(ctx, x + dx, y + dy, 3.8, 3.6, col('trunk', t));
        oval(ctx, x + dx - 0.3, y + dy - 0.3, 2.7, 2.5, col('stakeLight', t));
        oval(ctx, x + dx - 0.3, y + dy - 0.3, 0.9, 0.8, col('stake', t));
      }
      break;
    case 'block':
      // Chopping block with an axe in it.
      oval(ctx, x + 1.5, y + 3, 7, 2.8, shade);
      oval(ctx, x, y + 1, 5.5, 3.2, col('trunk', t));
      oval(ctx, x, y - 1, 5.5, 3.2, col('stakeLight', t));
      ctx.strokeStyle = col('trunk', t); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x + 1, y - 1.5); ctx.lineTo(x + 6, y - 10); ctx.stroke();
      ctx.fillStyle = col('rockShade', t);
      ctx.beginPath(); ctx.moveTo(x - 1, y - 0.5); ctx.lineTo(x + 3.5, y - 4); ctx.lineTo(x + 1.5, y + 0.5); ctx.closePath(); ctx.fill();
      break;
    case 'fruit': {
      // NK-129: a fruit tree; the crown sways with the wind wave that bends the ears, apples hang in it.
      const sway = windGust(now) * Math.sin(now * W.speed - (x + y * 0.6) * W.wave);
      oval(ctx, x + 3, y + 2.5, 9, 3.4, shade);
      ctx.fillStyle = col('trunk', t); ctx.fillRect(x - 1.3, y - 9, 2.6, 10);
      oval(ctx, x + sway, y - 13, 9.5, 8.5, col('leafDark', t));
      oval(ctx, x - 1.8 + sway, y - 15, 7, 6, col('leaf', t));
      const seed = (p.slot ?? 0) * 5 + Math.round(x);
      for (let k = 0; k < 4; k++) oval(ctx, x + sway + (rnd(seed, k) - 0.5) * 13, y - 13 + (rnd(seed, k + 4) - 0.5) * 10, 1.6, 1.6, col('cap', t));
      break;
    }
    case 'stump':
      oval(ctx, x + 1.2, y + 2.2, 5.2, 2.2, shade);
      oval(ctx, x, y + 0.8, 4.4, 2.8, col('trunk', t));
      oval(ctx, x, y - 0.6, 4.2, 2.5, col('stakeLight', t));
      oval(ctx, x, y - 0.6, 1.3, 0.8, col('stake', t));
      break;
    case 'yard':
      oval(ctx, x, y, 24, 14, col('lane', t, 0.85), p.a);
      oval(ctx, x, y, 24, 14, col('laneEdge', t, 0.35), p.a);
      oval(ctx, x - 2, y - 1, 19, 10, col('lane', t, 0.9), p.a);
      break;
    case 'dummy':
      // A straw training dummy on a post.
      oval(ctx, x + 2, y + 3, 5, 2, shade);
      ctx.fillStyle = col('trunk', t); ctx.fillRect(x - 1, y - 14, 2, 16);
      ctx.fillRect(x - 6, y - 10, 12, 1.8);
      oval(ctx, x, y - 6, 4.2, 5.2, col('field', t));
      oval(ctx, x, y - 14, 2.8, 2.8, col('field', t));
      oval(ctx, x - 0.8, y - 7, 1.6, 1.6, col('villager', t));
      break;
    case 'rack':
      // A rack with three spears.
      oval(ctx, x + 1.5, y + 2.5, 7, 2, shade);
      ctx.fillStyle = col('trunk', t);
      ctx.fillRect(x - 6, y - 3, 12, 1.8); ctx.fillRect(x - 6, y - 3, 1.6, 5); ctx.fillRect(x + 4.4, y - 3, 1.6, 5);
      ctx.strokeStyle = col('stake', t); ctx.lineWidth = 1.2;
      for (const dx of [-3.5, 0, 3.5]) { ctx.beginPath(); ctx.moveTo(x + dx, y + 1); ctx.lineTo(x + dx + 1, y - 15); ctx.stroke(); }
      ctx.fillStyle = col('rockLight', t);
      for (const dx of [-3.5, 0, 3.5]) { ctx.beginPath(); ctx.moveTo(x + dx + 1, y - 19); ctx.lineTo(x + dx + 2.4, y - 15); ctx.lineTo(x + dx - 0.2, y - 15); ctx.closePath(); ctx.fill(); }
      break;
    case 'stones':
      // Cut stone blocks, ready for the keep.
      oval(ctx, x + 2, y + 5, 13, 3.4, shade);
      for (const [dx, dy, w] of [[-7, 0, 8], [2, 0, 9], [-3, -6, 8]]) {
        ctx.fillStyle = col('rockShade', t); ctx.fillRect(x + dx, y + dy, w, 6);
        ctx.fillStyle = col('rockLight', t); ctx.fillRect(x + dx, y + dy, w, 2.2);
      }
      break;
    case 'ore':
      // A mine cart full of rock with gold glints.
      oval(ctx, x + 2, y + 4, 11, 3, shade);
      oval(ctx, x - 6, y + 2, 2.4, 2.4, col('trunk', t));
      oval(ctx, x + 6, y + 2, 2.4, 2.4, col('trunk', t));
      ctx.fillStyle = col('stake', t); ctx.fillRect(x - 9, y - 5, 18, 7);
      oval(ctx, x - 3, y - 6, 4.5, 3, col('rockShade', t));
      oval(ctx, x + 3, y - 6.5, 4.5, 3.2, col('rock', t));
      oval(ctx, x + 1, y - 8, 1.6, 1.3, P.oreGlint);
      oval(ctx, x - 4, y - 6.5, 1.2, 1, P.oreGlint);
      break;
    case 'torch': {
      // A torch post at the tower foot: dark by day, a flickering flame with warm light at night.
      oval(ctx, x + 1.5, y + 1.5, 3, 1.4, shade);
      ctx.fillStyle = col('trunk', t); ctx.fillRect(x - 1.1, y - 15, 2.2, 16);
      ctx.fillStyle = col('rockShade', t); ctx.fillRect(x - 2.2, y - 17, 4.4, 3);
      if (t > 0.05) {
        const f = 0.85 + 0.15 * Math.sin(now * 11 + p.phase) * Math.sin(now * 7.3 + p.phase * 2);
        if (glow) {
          ctx.globalAlpha = 0.55 * t * f;
          ctx.drawImage(glow, x - 30, y - 38, 60, 46);
          ctx.globalAlpha = 1;
        }
        oval(ctx, x, y - 20, 2.6 * f, 4 * f, P.flameOuter);
        oval(ctx, x, y - 19, 1.4, 2.4 * f, P.flameInner);
      }
      break;
    }
    case 'target':
      // NK-176: a straw target on a wooden stand, two arrows in it.
      oval(ctx, x + 2, y + 2.5, 7, 2.2, shade);
      ctx.fillStyle = col('trunk', t);
      ctx.fillRect(x - 4.5, y - 6, 1.6, 8); ctx.fillRect(x + 2.9, y - 6, 1.6, 8);
      oval(ctx, x, y - 9, 6, 6.4, col('field', t));
      oval(ctx, x, y - 9, 4.1, 4.4, col('snow', t));
      oval(ctx, x, y - 9, 2.2, 2.4, mix(P.awning[0], P.awning[1], t));
      ctx.strokeStyle = col('trunk', t); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(x - 1, y - 10); ctx.lineTo(x - 5, y - 13); ctx.moveTo(x + 2, y - 8); ctx.lineTo(x + 6.5, y - 10.5); ctx.stroke();
      break;
    case 'quiver':
      // NK-176: a barrel full of arrows, fletching up.
      oval(ctx, x + 1.5, y + 2.5, 6, 2, shade);
      ctx.fillStyle = col('stake', t); ctx.fillRect(x - 4, y - 7, 8, 8);
      oval(ctx, x, y + 1, 4, 1.6, col('stake', t));
      ctx.fillStyle = col('trunk', t); ctx.fillRect(x - 4, y - 5, 8, 1); ctx.fillRect(x - 4, y - 1.5, 8, 1);
      oval(ctx, x, y - 7, 4, 1.6, col('trunk', t));
      ctx.strokeStyle = col('stakeLight', t); ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (const dx of [-2.4, -0.8, 0.8, 2.4]) { ctx.moveTo(x + dx * 0.6, y - 7); ctx.lineTo(x + dx, y - 13); }
      ctx.stroke();
      ctx.fillStyle = col('snow', t);
      for (const dx of [-2.4, -0.8, 0.8, 2.4]) ctx.fillRect(x + dx - 0.6, y - 14.5, 1.2, 2.2);
      break;
    case 'rune': {
      // NK-176: a standing stone with a carved glyph; at night the glyph glows in the tower's colour and lights the grass.
      oval(ctx, x + 1.5, y + 1.5, 4.2, 1.6, shade);
      ctx.fillStyle = col('rockShade', t);
      ctx.beginPath(); ctx.moveTo(x - 3.2, y + 1); ctx.lineTo(x - 2.6, y - 9); ctx.quadraticCurveTo(x, y - 12, x + 2.6, y - 9); ctx.lineTo(x + 3.2, y + 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col('rock', t); ctx.fillRect(x - 2.4, y - 8.5, 2.2, 9);
      const lit = t > 0.05 ? t * (0.75 + 0.25 * Math.sin(now * 1.6 + p.phase)) : 0;
      if (lit) drawPool(ctx, x, y - 2, P.tower.glow, P.tower.glow * 0.6, 0.7 * lit, lightPool(p.rune));
      ctx.strokeStyle = lit ? p.rune : col('rockShade', 0, 0.9); ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x, y - 2); ctx.moveTo(x - 1.6, y - 6.5); ctx.lineTo(x + 1.6, y - 4); ctx.stroke();
      break;
    }
    case 'well':
      // A round stone well with a small roof on two posts and a bucket.
      oval(ctx, x + 2, y + 5, 14, 5, shade);
      oval(ctx, x, y + 2, 11, 7, col('rockShade', t));
      oval(ctx, x, y, 11, 7, col('rock', t));
      oval(ctx, x, y, 7.5, 4.5, col('water', t));
      oval(ctx, x - 2, y - 1, 3, 1.2, col('waterLight', t, 0.7));
      ctx.fillStyle = col('trunk', t);
      ctx.fillRect(x - 10, y - 20, 2, 20); ctx.fillRect(x + 8, y - 20, 2, 20);
      ctx.fillStyle = mix(P.roof[0], P.roof[1], t);
      ctx.beginPath(); ctx.moveTo(x - 14, y - 18); ctx.lineTo(x, y - 27); ctx.lineTo(x + 14, y - 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col('stake', t); ctx.fillRect(x + 1, y - 11, 4, 4);
      break;
    case 'market':
      drawStall(ctx, x, y, t, shade);
      break;
  }
}

/** NK-177: the trade props of slot `s` (sentry, stall and buyers, crates, sign, bench), drawn right after its building so the
 *  picture does not hide them. Returns the props (tests). */
export function slotTrades(state, T, s) {
  villageProps(state, T);
  return trades.get(s.id) ?? null;
}

/** Draws them; the layout is fresh because drawVillageProps ran earlier in the frame (no key rebuild per building). */
export function drawSlotTrades(ctx, s, now, t) {
  const own = trades.get(s.id);
  if (!own) return;
  const gust = windGust(now); const fade = Math.max(0, 1 - t / 0.6); // buyers and craftsmen go home at dusk
  for (const p of own) drawTrade(ctx, p, now, t, gust, s.id, fade);
}

/** How a building shows its damage: 'ruin', 'fire' (badly hit), 'smoke' (hit) or null (sound). */
export function damageLevel(hp, maxHp, ruined) {
  if (ruined) return 'ruin';
  if (!maxHp || hp >= maxHp * P.smokeBelow) return null;
  return hp < maxHp * P.fireBelow ? 'fire' : 'smoke';
}

/** NK-153: the fixed parts of a ruin from its seed – footing stubs per side (height, gap or not), two posts, rubble and embers (world px from the centre). */
export function ruinParts(seed) {
  const R = P.ruin;
  const h = R.half;
  // Four sides of the footing (back, right, front, left); one side is broken open.
  const open = Math.floor(rnd(seed, 1) * 4);
  const sides = [0, 1, 2, 3].map((i) => ({ i, stub: i === open ? 0 : R.stub[0] + rnd(seed, 2 + i) * (R.stub[1] - R.stub[0]) }));
  const posts = [[-h + 3, -h + 4], [h - 4, -h + 5]].map(([x, y], i) => ({ x, y, h: R.post[0] + rnd(seed, 7 + i) * (R.post[1] - R.post[0]) }));
  const stones = [];
  for (let i = 0; i < R.stones; i++) stones.push({ x: (rnd(seed, 10 + i) - 0.5) * h * 2.4, y: h * 0.6 + rnd(seed, 20 + i) * 7, r: 3 + rnd(seed, 30 + i) * 2.5 });
  const embers = [];
  for (let i = 0; i < R.embers; i++) embers.push({ x: (rnd(seed, 40 + i) - 0.5) * h * 1.3, y: (rnd(seed, 50 + i) - 0.5) * h, phase: rnd(seed, 60 + i) * 6.3 });
  return { half: h, sides, posts, stones, embers };
}

/** NK-165: the cobbles of a master-stage plinth (deterministic per slot), on two rings inside the plinth. */
export function plinthStones(seed) {
  const L = P.plinth;
  const out = [];
  for (let i = 0; i < L.cobbles; i++) {
    const ring = i % 2 ? 0.78 : 0.5;
    const a = (i / L.cobbles) * Math.PI * 2 + rnd(seed, 70 + i) * 0.3;
    out.push({ x: Math.cos(a) * L.rx * ring, y: Math.sin(a) * L.ry * ring, r: L.cobble[0] + rnd(seed, 90 + i) * (L.cobble[1] - L.cobble[0]) });
  }
  return out;
}

/** NK-165: a low cobbled stone plinth under a building at the master stage (level 3); t = 0 day .. 1 night.
 *  NK-169: `half` (level 2) draws only the stone kerb – grass stays inside, so the player sees one more stage is open. */
export function drawPlinth(ctx, s, t, half = false) {
  const id = s.id * 2 + (half ? 1 : 0);
  let key = plinthKeys.get(id);
  if (!key) { key = 'plinth|' + id; plinthKeys.set(id, key); }
  drawStamp(ctx, key, s.x, s.y + P.plinth.drop, t, paintPlinth, id, THEME.stamp.plinth);
}

const plinthKeys = new Map();
/** NK-190: the plinth picture of slot id >> 1 (half = id & 1) around (0, 0). */
function paintPlinth(c, n, id) {
  drawPlinthAt(c, id >> 1, 0, 0, n, id & 1);
}

/** The plinth of slot `seed` drawn as shapes around (x, y) (the stamp's painter; tested). */
export function drawPlinthAt(ctx, seed, x, y, t, half) {
  const L = P.plinth;
  if (half) {
    const rx = L.rx - L.kerb / 2, ry = L.ry - L.kerb / 2;
    ctx.lineWidth = L.kerb;
    for (const [dy, c] of [[L.rise, L.side], [0, L.mortar]]) {
      ctx.strokeStyle = mix(c[0], c[1], t);
      ctx.beginPath(); ctx.ellipse(x, y + dy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // Kerb stones: the light stone with short mortar joints between them.
    ctx.lineWidth = L.kerb - 2; ctx.strokeStyle = mix(L.stone[0], L.stone[1], t);
    ctx.setLineDash(L.kerbDash);
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    return;
  }
  const stones = plinthStones(seed);
  oval(ctx, x, y + L.rise, L.rx, L.ry, mix(L.side[0], L.side[1], t));
  oval(ctx, x, y, L.rx, L.ry, mix(L.mortar[0], L.mortar[1], t));
  oval(ctx, x, y, L.rx - 2, L.ry - 1.5, mix(L.top[0], L.top[1], t));
  const stone = mix(L.stone[0], L.stone[1], t), joint = mix(L.mortar[0], L.mortar[1], t);
  for (const c of stones) {
    oval(ctx, x + c.x, y + c.y, c.r + L.joint, (c.r + L.joint) * 0.6, joint);
    oval(ctx, x + c.x, y + c.y, c.r, c.r * 0.6, stone);
  }
}

const ruinCache = new Map();
/** NK-153: a ruin as a burnt house – broken footing, charred posts, rubble; embers glow at night (t = 0 day .. 1 night). */
export function drawRuin(ctx, s, now, t) {
  const R = P.ruin;
  let parts = ruinCache.get(s.id);
  if (!parts) { parts = ruinParts(s.id); ruinCache.set(s.id, parts); }
  const { half: h } = parts;
  const stone = mix(R.stone[0], R.stone[1], t), top = mix(R.stoneTop[0], R.stoneTop[1], t);
  oval(ctx, s.x, s.y + 6, h * 1.7, h * 1.0, mix(P.ash[0], P.ash[1], t, 0.8));
  ctx.save(); ctx.translate(s.x, s.y);
  // Charred floor inside the footing.
  ctx.fillStyle = alpha(P.char, 0.7);
  ctx.fillRect(-h + 2, -h + 2, 2 * h - 4, 2 * h - 4);
  // Footing stubs, back and sides first so the front stub covers the floor edge.
  for (const { i, stub } of parts.sides) {
    if (!stub) continue;
    const [x, y, w, d] = i === 0 ? [-h, -h, 2 * h, 4] : i === 2 ? [-h, h - 4, 2 * h, 4] : [i === 1 ? h - 4 : -h, -h, 4, 2 * h];
    ctx.fillStyle = stone; ctx.fillRect(x, y - stub, w, d + stub);
    ctx.fillStyle = top; ctx.fillRect(x, y - stub, w, d);
  }
  // Two charred posts with broken tops, and the fallen beams.
  ctx.fillStyle = P.char;
  for (const p of parts.posts) {
    ctx.beginPath();
    ctx.moveTo(p.x - 2.5, p.y); ctx.lineTo(p.x - 2.5, p.y - p.h); ctx.lineTo(p.x, p.y - p.h + 4); ctx.lineTo(p.x + 2.5, p.y - p.h - 2); ctx.lineTo(p.x + 2.5, p.y);
    ctx.fill();
  }
  for (const [a, dx] of [[0.5, -4], [-0.35, 5]]) {
    ctx.save(); ctx.translate(dx, 2); ctx.rotate(a); ctx.fillRect(-14, -2, 28, 4); ctx.restore();
  }
  ctx.restore();
  for (const st of parts.stones) {
    oval(ctx, s.x + st.x, s.y + st.y + 1.5, st.r + 0.5, st.r * 0.7, alpha(P.char, 0.5));
    oval(ctx, s.x + st.x, s.y + st.y, st.r, st.r * 0.75, stone);
    oval(ctx, s.x + st.x - 1, s.y + st.y - 1, st.r * 0.55, st.r * 0.4, top);
  }
  // Embers: faint by day, glowing at night; they flicker unless the player asks for less motion.
  for (const e of parts.embers) {
    const f = calm ? 0.8 : 0.65 + 0.35 * Math.sin(now * R.flicker + e.phase);
    oval(ctx, s.x + e.x, s.y + e.y, 2.6, 1.8, alpha(R.ember, (0.35 + 0.65 * t) * f));
    if (t > 0.3) oval(ctx, s.x + e.x, s.y + e.y, 1.2, 0.9, alpha(R.emberCore, t * f));
  }
  if (t > 0) drawPool(ctx, s.x, s.y + 2, R.glowRx, R.glowRy, R.emberGlow * t, lightPool(R.ember));
}

function plume(ctx, x, y, now, seed, level, t) {
  const dark = level !== 'ruin';
  const n = level === 'fire' ? 5 : 3;
  const rise = level === 'fire' ? 70 : level === 'smoke' ? 52 : 38;
  for (let i = 0; i < n; i++) {
    const k = (now * (dark ? 0.45 : 0.22) + i / n + rnd(seed, 2)) % 1;
    const px = x + Math.sin(now * 1.3 + i * 2 + seed) * 3 + k * 12;
    const py = y - k * rise;
    const a = (dark ? 0.6 : 0.35) * (1 - k);
    drawPuff(ctx, px, py, 3.5 + k * 8, 3 + k * 7, dark ? P.smokeDark : pal('smoke'), t, a);
  }
  if (level === 'fire') {
    for (let i = 0; i < 3; i++) {
      const f = 0.75 + 0.25 * Math.sin(now * 13 + i * 2.3 + seed);
      const fx = x + (i - 1) * 6;
      oval(ctx, fx, y + 4 - 3 * f, 2.8 * f, 5 * f, P.flameOuter);
      oval(ctx, fx, y + 5 - 2 * f, 1.4, 2.6 * f, P.flameInner);
    }
  }
}

/** NK-156: a thin, tall column of pale smoke over a ruin by day; fades out towards night (t), where the embers speak. */
function ruinColumn(ctx, x, y, now, seed, t) {
  const C = P.ruin.column;
  const day = 1 - t;
  if (day <= 0) return;
  for (let i = 0; i < C.puffs; i++) {
    const k = (now * C.speed + i / C.puffs + rnd(seed, 3)) % 1;
    const px = x + Math.sin(now * 0.9 + i * 1.7 + seed) * 2 + k * k * C.lean;
    drawPuff(ctx, px, y - k * C.rise, C.size[0] + k * C.size[1], C.size[0] * 0.85 + k * C.size[1] * 0.85,
      C.color, t, C.opacity * day * (1 - k * 0.7) * Math.min(1, k * 6));
  }
}

/** NK-156: does a tap at (wx, wy) hit the smoke column over this ruin? */
export function onRuinColumn(slot, wx, wy) {
  const C = P.ruin.column;
  if (!slot.building?.ruined) return false;
  // QA 15.12.: the price sign on top is part of the target.
  return Math.abs(wx - slot.x - C.lean / 2) <= C.hitHalf && wy <= slot.y && wy >= slot.y - 8 - C.rise - C.signGap - C.signHit;
}

/** QA 15.12.: by day a small price sign "⚒ 8" tops each ruin's smoke column – task and price without a tap. `poor` = not enough gold. */
export function ruinSigns(state) {
  if (state.phase !== 'day') return [];
  const C = P.ruin.column;
  const out = [];
  for (const s of state.slots) {
    const b = s.building;
    if (!b?.ruined || s.kind === 'wall') continue;
    const cost = rebuildCostOf(state, b.type, b.level, b.path);
    out.push({ x: s.x + 4 + C.lean, y: s.y - 8 - C.rise - C.signGap, text: '⚒ ' + cost, poor: state.gold < cost });
  }
  return out;
}

/** Smoke and flames over hit buildings and the keep; ruins smoulder; mended buildings (`smokeOf` > 0) smoke a little. Drawn above the buildings, below troops and enemies. */
export function drawDamage(ctx, state, now, t, keepTop, smokeOf = () => 0) {
  for (const s of state.slots) {
    const b = s.building;
    if (!b || s.kind === 'wall') continue;
    const level = damageLevel(b.hp, b.maxHp, b.ruined);
    if (level === 'ruin') ruinColumn(ctx, s.x + 4, s.y - 8, now, s.id, t);
    if (level) { plume(ctx, s.x + 4, s.y - (level === 'ruin' ? 4 : 22), now, s.id, level, t); continue; }
    // NK-112: in the morning the smoke of the night thins while a villager mends the building.
    const left = smokeOf(s.id);
    if (left <= 0) continue;
    ctx.globalAlpha = left;
    plume(ctx, s.x + 4, s.y - 22, now, s.id, 'smoke', t);
    ctx.globalAlpha = 1;
  }
  const level = damageLevel(state.castle.hp, state.castle.maxHp, false);
  if (level) {
    plume(ctx, -18, keepTop, now, 101, level, t);
    plume(ctx, 20, keepTop + 14, now, 202, level, t);
  }
}

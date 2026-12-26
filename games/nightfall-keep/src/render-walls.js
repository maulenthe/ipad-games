// NK-102 walls: the wall line by stage on a bank of earth, and a gate wherever a road passes through it.
// Draws only; `wallGates` is the pure layout (tested). Lit from the upper left like the rest of the village.
import { THEME } from './theme.js';
import { oval, drawPool, drawStamp, hitShake } from './drawing.js';
import { CONFIG } from './config.js';
import { col, lanePoint, pal, rnd } from './landscape.js';
import { crossing } from './sim/wall-shape.js';
import { damageLevel } from './village-props.js';

const TAU = Math.PI * 2;

/** v0.155 one family: what a wall is made of, by its level: 0 Holz, 1 Palisade, 2 Feldstein, 3 Quader, 4 Festung. */
export const wallLook = (building) => Math.max(0, Math.min(4, (building?.level ?? 1) - 1));
const isStone = (look) => look >= 2;
/** Coarse kind of a look for guards, torches and doors. */
const lookKind = (look) => (look < 2 ? 'wood' : look < 4 ? 'stone' : 'fort');

/** One gate per road section of a wall line: where the road passes, what it is made of, its damage. `side`: the road runs across the
 * screen, so the gate is seen from its side (two towers behind each other, the road goes through between them). */
export function wallGates(state, line, look = null) {
  const gates = [];
  for (const id of line.parts) {
    const s = state.slots[id];
    const b = s?.building;
    if (!b || s.pathId == null) continue;
    gates.push({ x: s.x, y: s.y, id, look: look ?? wallLook(b), side: Math.abs(s.ux) > THEME.wall.sideGate, damage: damageLevel(b.hp, b.maxHp, b.ruined), hit: Math.max(0, b.hit || 0),
      attackers: state.phase === 'night' ? state.enemies.filter(e => e.target?.kind === 'slot' && e.target.id === id).length : 0 });
  }
  return gates;
}

/** The stretches of a wall that stand beside its gates: [[start, end]] as points. */
export function solidRuns({ start, end }, gates, look = 0) {
  const len = Math.hypot(end.x - start.x, end.y - start.y) || 1;
  const { half } = THEME.wall.gate[look];
  const open = gates.map(g => offLine({ start, end }, g.x, g.y).d).sort((a, b) => a - b);
  const p = (d) => ({ x: start.x + (end.x - start.x) * d / len, y: start.y + (end.y - start.y) * d / len });
  const out = [];
  let from = 0;
  for (const d of open) { if (d - half - from > 4) out.push([p(from), p(d - half)]); from = Math.max(from, d + half); }
  if (len - from > 4) out.push([p(from), end]);
  return out;
}

/** NK-124: buildings under attack near a wall line (not the wall itself) as alarm points [{ x, y, attackers }]: the guards
 * on the wall turn their lanterns there, so the wall shows where the enemy strikes even off the road. Night only. */
export function wallAlarms(state, line) {
  const out = [];
  if (state.phase !== 'night') return out;
  const { watch } = THEME.wall.guard;
  for (const e of state.enemies) {
    const s = e.target?.kind === 'slot' ? state.slots[e.target.id] : null;
    if (!s?.building || s.building.ruined || s.building.type === 'palisade') continue;
    const hit = out.find(a => a.id === s.id);
    if (hit) { hit.attackers++; continue; }
    if (offLine(line, s.x, s.y).off <= watch) out.push({ id: s.id, x: s.x, y: s.y, attackers: 1 });
  }
  return out;
}

/** NK-162 (3.0 point 3/4, the village and its wall belong together): a small door wherever a village lane passes through
 * the wall line, away from its road gates and its ends. Villagers on that lane walk through it. Returns [{ x, y }]
 * (render-only layout, tested). `lanes` from villageLanes, `gates` from wallGates. */
export function wallPosterns(line, lanes, gates = []) {
  const P = THEME.wall.postern;
  const { start, end } = line;
  const out = [];
  const a = { x: 0, y: 0 }; const b = { x: 0, y: 0 };
  for (const lane of lanes) {
    [a.x, a.y] = lanePoint(lane, 0);
    for (let i = 1; i <= P.samples; i++) {
      [b.x, b.y] = lanePoint(lane, i / P.samples);
      const hit = crossing(start, end, a, b);
      a.x = b.x; a.y = b.y;
      if (!hit || Math.min(Math.hypot(hit.x - start.x, hit.y - start.y), Math.hypot(hit.x - end.x, hit.y - end.y)) < P.endClear) continue;
      if (gates.some(g => Math.hypot(g.x - hit.x, g.y - hit.y) < P.gateClear)) continue;
      if (out.some(p => Math.hypot(p.x - hit.x, p.y - hit.y) < P.merge)) continue;
      out.push({ x: hit.x, y: hit.y });
    }
  }
  return out;
}

/** NK-162: a postern – an arched plank door in the wall, a lamp on a hook beside it (lit at night). */
function drawPostern(ctx, x, y, stage, t, now, seed) {
  const P = THEME.wall.postern;
  // NK-191 (60 FPS): door, arch and hook are one still picture per stage; the lamp and its light stay live.
  drawStamp(ctx, posternKeys[stage], x, y, t, paintPostern, stage, P.box);
  const lx = x + P.half + P.lamp * 0.45; const ly = y - P.lampHeight;
  if (t > 0.05) {
    const f = 1 + THEME.wall.torch.flicker * Math.sin(now * 7 + seed);
    drawPool(ctx, lx, y + 3, P.poolR, P.poolR * 0.55, P.pool * t * f);
    drawPool(ctx, lx, ly + 3, P.poolR * 0.4, P.poolR * 0.4, P.pool * t * f);
  }
  oval(ctx, lx, ly + 3.5, 2.8, 3.4, t > 0.05 ? THEME.landscape.lamp : col('bridgeDark', t));
}

const posternKeys = { wood: 'postern|wood', stone: 'postern|stone', fort: 'postern|fort' };

/** The postern picture around its foot (0, 0); t = 0 day, 1 night. */
function paintPostern(ctx, t, stage) {
  const P = THEME.wall.postern;
  const x = 0; const y = 0;
  const w = P.half; const h = P.height[stage];
  const stone = stage !== 'wood';
  const top = y - h;
  // Dark opening with a round arch, then three planks and an iron band.
  ctx.fillStyle = col('bridgeDark', 1);
  ctx.beginPath(); ctx.moveTo(x - w - 1.5, y + 1); ctx.lineTo(x - w - 1.5, top + w); ctx.arc(x, top + w, w + 1.5, Math.PI, 0); ctx.lineTo(x + w + 1.5, y + 1); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w, top + w); ctx.arc(x, top + w, w, Math.PI, 0); ctx.lineTo(x + w, y); ctx.closePath(); ctx.clip();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = col(i === 1 ? 'stake' : 'stakeLight', t);
    ctx.fillRect(x - w + i * (2 * w / 3) + 0.4, top, 2 * w / 3 - 0.8, h + 1);
  }
  ctx.fillStyle = col('rockShade', t);
  ctx.fillRect(x - w, y - h * 0.4, 2 * w, 1.6);
  ctx.restore();
  oval(ctx, x + w * 0.45, y - h * 0.55, 1, 1, col('rockShade', t)); // ring handle
  // Stone walls get a lighter arch of voussoirs, a wooden wall a small gable roof over the door.
  if (stone) {
    ctx.strokeStyle = col('rockLight', t); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, top + w, w + 2.4, Math.PI, 0); ctx.stroke();
  } else {
    ctx.fillStyle = col('roof', t);
    ctx.beginPath(); ctx.moveTo(x - w - 4, top + 2); ctx.lineTo(x, top - P.roof); ctx.lineTo(x + w + 4, top + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col('bridgeDark', t); ctx.fillRect(x - w - 4, top + 1, 2 * w + 8, 1.6);
  }
  // The hook for the lamp.
  ctx.fillStyle = col('bridgeDark', t);
  ctx.fillRect(x + w + 1, y - P.lampHeight - 1, P.lamp * 0.45 - 1, 1.4);
}

/** Where a point lies against a wall line: `d` along it (clamped to the line) and `off` its distance from it. */
function offLine({ start, end }, x, y) {
  const dx = end.x - start.x; const dy = end.y - start.y; const len = Math.hypot(dx, dy) || 1;
  const d = Math.max(0, Math.min(len, ((x - start.x) * dx + (y - start.y) * dy) / len));
  return { d, off: Math.hypot(start.x + dx / len * d - x, start.y + dy / len * d - y) };
}

/** NK-121: the guards of a wall line as distances along it (render-only layout, tested). Each guard walks its own stretch back
 * and forth; enemies at a gate within reach call the nearest guards to its sides (`alarm`). NK-124: an alarm point off the
 * wall (a building under attack, see `wallAlarms`) calls them to the nearest place on the wall; `look` is where they shine.
 * Returns [{ d, alarm, look }]. */
export function wallGuards(line, stage, gates = [], now = 0, alarms = []) {
  const G = THEME.wall.guard;
  const { start, end } = line;
  const dx = end.x - start.x; const dy = end.y - start.y; const len = Math.hypot(dx, dy) || 1;
  const n = Math.max(1, Math.min(G.max, Math.round(len / G.span[stage])));
  const seg = len / n; const room = Math.max(0, seg - 2 * G.margin);
  const out = [];
  for (let i = 0; i < n; i++) {
    // Patrol: a triangle wave over the stretch, each guard at its own phase.
    const p = ((now * G.walk / Math.max(room, 1) + i * 0.37) % 2 + 2) % 2;
    out.push({ d: i * seg + G.margin + room * (p < 1 ? p : 2 - p), alarm: false, home: (i + 0.5) * seg, look: null });
  }
  for (const g of gates.concat(alarms)) {
    if (!g.attackers) continue;
    const { d: dg } = offLine(line, g.x, g.y);
    const near = out.filter(o => !o.alarm && Math.abs(o.home - dg) <= G.reach).sort((a, b) => Math.abs(a.home - dg) - Math.abs(b.home - dg));
    near.forEach((o, k) => {
      const side = k % 2 ? 1 : -1; const rank = Math.floor(k / 2) + 1;
      o.d = Math.max(G.margin, Math.min(len - G.margin, dg + side * rank * G.flank));
      o.alarm = true; o.look = { x: g.x, y: g.y };
    });
  }
  return out.map(({ d, alarm, look }) => ({ d, alarm, look }));
}

const guardAt = new Map(); // render-only: where each guard is now, so a call to the gate is a run, not a jump

/** NK-124: a lantern held toward an attack: a short cone of warm light from the guard to the target, a spot where it lands. */
function drawBeam(ctx, x, y, look, t, now, seed) {
  const B = THEME.wall.guard.beam;
  const dx = look.x - x; const dy = look.y - y; const dist = Math.hypot(dx, dy);
  if (dist < B.min) return;
  const len = Math.min(dist, B.length);
  const flicker = 0.85 + 0.15 * Math.sin(now * 9 + seed * 2.3);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx));
  drawPool(ctx, len / 2, 0, len / 2, len * B.width, B.light * flicker * t);
  drawPool(ctx, len, 0, B.spot, B.spot * 0.7, B.light * flicker * t);
  ctx.restore();
}

// NK-190: a guard is one picture per facing and leg step (`guard.steps` steps from −1 to 1), the lantern is drawn live.
const guardKeys = [[], []];

/** A guard on the wall: helmet, blue tabard, spear; a lantern at night. `step` swings the legs while walking. */
function drawGuard(ctx, x, y, face, step, t, now, seed) {
  const G = THEME.wall.guard;
  const k = Math.round((step + 1) / 2 * (G.steps - 1));
  const keys = guardKeys[face > 0 ? 1 : 0];
  keys[k] ??= 'guard|' + face + '|' + k;
  drawStamp(ctx, keys[k], x, y, t, paintGuard, (face > 0 ? 1 : -1) * (k + 1), G.box);
  if (t > 0.05) {
    // Lantern in the back hand: the guards' lights gather where the enemy strikes.
    const by = -2 - Math.abs(k / (G.steps - 1) * 2 - 1) * 0.6;
    const lx = x - face * 2.8 * G.scale; const ly = y + (by + 0.5) * G.scale;
    const flicker = 0.85 + 0.15 * Math.sin(now * 11 + seed * 1.7);
    drawPool(ctx, lx, ly + 3 * G.scale, G.lamp, G.lamp * 0.6, 0.8 * flicker * t);
    oval(ctx, lx, ly, 1.5 * G.scale, 1.8 * G.scale, THEME.landscape.lamp);
  }
}

/** The guard picture around (0, 0): `code` = ±(step index + 1), the sign is the facing. */
function paintGuard(ctx, t, code) {
  const G = THEME.wall.guard;
  const face = Math.sign(code);
  const step = (Math.abs(code) - 1) / (G.steps - 1) * 2 - 1;
  ctx.save(); ctx.scale(G.scale, G.scale);
  const by = -2 - Math.abs(step) * 0.6;
  oval(ctx, 1.5, 3.2, 3.8, 1.6, col('hillShade', t, 0.4));
  oval(ctx, -1.2 + step * 1.2, 1.4, 1, 1.7, col('hood', t));
  oval(ctx, 1.2 - step * 1.2, 1.4, 1, 1.7, col('hood', t));
  oval(ctx, 0, by, 2.9, 3.9, col('guard', t));
  oval(ctx, 0, by - 5.2, 2.1, 2.1, col('skin', t));
  oval(ctx, 0, by - 6.2, 2.5, 1.7, col('helm', t)); // helmet
  // Spear upright in the front hand.
  const hx = face * 2.6;
  ctx.strokeStyle = col('trunk', t); ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(hx, by + 3); ctx.lineTo(hx, by - 12); ctx.stroke();
  ctx.fillStyle = col('helm', t);
  ctx.beginPath(); ctx.moveTo(hx, by - 15); ctx.lineTo(hx + 1.1, by - 11.5); ctx.lineTo(hx - 1.1, by - 11.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** NK-116: torches along a wall line, on its village side, at a distance set by the wall's stage; none on a gate (its posts carry
 * their own). A torch near a hurt gate burns low or goes out: at night the dark stretch shows where the wall is weak.
 * Returns [{ x, y, lit }] with `lit` 0..1 (render-only layout, tested). */
export function wallTorches(line, stage, gates = []) {
  const T = THEME.wall.torch;
  const { start, end } = line;
  const dx = end.x - start.x; const dy = end.y - start.y; const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len;
  // The normal that points to the keep (the village side).
  const mx = (start.x + end.x) / 2; const my = (start.y + end.y) / 2;
  const inward = (-uy * -mx + ux * -my) > 0 ? 1 : -1;
  const nx = -uy * inward * T.inset; const ny = ux * inward * T.inset;
  const n = Math.max(1, Math.round(len / T.step[stage]));
  const out = [];
  for (let i = 0; i <= n; i++) {
    const x = start.x + ux * len * i / n; const y = start.y + uy * len * i / n;
    let near = null; let best = Infinity;
    for (const g of gates) {
      const d = Math.hypot(g.x - x, g.y - y);
      if (d < best) { best = d; near = g; }
    }
    if (best < T.gateClear) continue;
    const damage = best < T.reach ? near.damage : null;
    const lit = damage === 'fire' || damage === 'ruin' ? 0 : damage === 'smoke' ? (i % 2 ? 0 : T.low) : 1;
    out.push({ x: x + nx, y: y + ny, lit });
  }
  return out;
}

/** A torch on a pole: a warm pool on the ground and the wall, a small halo and a flickering flame. Out = a dark stub. */
function drawTorch(ctx, x, y, top, lit, t, now, seed) {
  const T = THEME.wall.torch;
  ctx.fillStyle = col('bridgeDark', t); ctx.fillRect(x - T.pole / 2, y - top, T.pole, top);
  if (lit <= 0) return;
  const f = 1 + T.flicker * Math.sin(now * 9 + seed * 2.1) * Math.sin(now * 5.3 + seed);
  drawPool(ctx, x, y + T.drop, T.poolRx, T.poolRy, T.pool * t * lit * f);
  drawPool(ctx, x, y - top - 3, T.halo, T.halo, T.pool * t * lit * f);
  ctx.globalAlpha = t * lit;
  const [rx, ry] = T.flame;
  oval(ctx, x, y - top - ry * 0.6, rx * f, ry * f, THEME.accent.fire);
  oval(ctx, x, y - top - ry * 0.45, rx * T.core * f, ry * T.core * f, THEME.accent.light);
  ctx.globalAlpha = 1;
}

/** A drawn wall line by stage: wooden stakes (level 1 and the spike path, with spikes), a stone wall
 * with battlements (stone 2) and a fortified wall with corner towers at both ends (stone 3).
 * NK-102: a bank of trodden earth carries the wall, and every road through it gets a gate. */
// The stone of the look being painted ('' = Quader, 'Field', 'Fine'); pictures are painted one at a time.
let tone = '';
const TONES = ['', '', 'Field', '', 'Fine'];
const sc = (key, t, a) => col(key + tone, t, a);

// --- NK-171 masonry: walls and gates as blocks of stone seen from above (pure geometry is exported and tested) ---

/** Footprint of a straight wall from a to b, `w` wide: four corners around the line. */
export function wallFootprint(a, b, w) {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = -(b.y - a.y) / len * w / 2; const ny = (b.x - a.x) / len * w / 2;
  return [{ x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny }, { x: b.x - nx, y: b.y - ny }, { x: a.x - nx, y: a.y - ny }];
}

/** Sides of a footprint the viewer sees when it stands up (outward normal points down the screen), with their shade:
 * 0 = turned to the light (upper left), 1 = turned away. Returns [{ i, a, b, len, shade }]. */
export function visibleFaces(pts) {
  let cx = 0; let cy = 0;
  for (const p of pts) { cx += p.x; cy += p.y; }
  cx /= pts.length; cy /= pts.length;
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]; const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 1e-6) continue;
    let nx = (b.y - a.y) / len; let ny = -(b.x - a.x) / len;
    if (nx * ((a.x + b.x) / 2 - cx) + ny * ((a.y + b.y) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
    if (ny > THEME.masonry.faceMin) out.push({ i, a, b, len, shade: Math.max(0, Math.min(1, 0.5 + 0.5 * nx)) });
  }
  return out;
}

/** Joints of a stone face `len` long and `h` high: courses of `course` px, blocks of `block` px, every second course offset
 * by half a block (± jitter), so no joint runs through two courses. Returns { rows, joints: [[d, y0, y1]] } (y up from the foot). */
export function courseJoints(len, h, seed = 0) {
  const M = THEME.masonry;
  const rows = Math.max(1, Math.round(h / M.course)); const ch = h / rows;
  const joints = [];
  for (let k = 0; k < rows; k++) {
    const off = (k % 2 ? M.block / 2 : 0) + (rnd(k, seed) - 0.5) * 2 * M.jitter * M.block + M.block / 2;
    for (let d = off; d < len - 2; d += M.block) if (d > 2) joints.push([d, k * ch, (k + 1) * ch]);
  }
  return { rows, joints };
}

function polyPath(ctx, pts, lift) {
  ctx.moveTo(pts[0].x, pts[0].y - lift);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y - lift);
  ctx.closePath();
}

/** Rough round stones of different size, laid in uneven rows over a dark joint (Feldstein). */
function fieldStones(ctx, { a, b, len, shade }, h, base, t, seed) {
  const ux = (b.x - a.x) / len; const uy = (b.y - a.y) / len;
  const rows = Math.max(1, Math.round(h / 6)); const rh = h / rows;
  ctx.fillStyle = col('mortar', t, 0.8);
  ctx.beginPath(); ctx.moveTo(a.x, a.y - base); ctx.lineTo(b.x, b.y - base); ctx.lineTo(b.x, b.y - base - h); ctx.lineTo(a.x, a.y - base - h); ctx.closePath(); ctx.fill();
  for (let k = 0; k < rows; k++) {
    for (let d = -rnd(k, seed) * 5, i = 0; d < len; i++) {
      const w = 6 + rnd(i * 7 + k, seed + 1) * 6; const c = rnd(i + k * 13, seed + 2);
      const d0 = Math.max(0, d) + 0.5; const d1 = Math.min(len, d + w) - 0.5; const y0 = base + k * rh + 0.4; const y1 = base + (k + 1) * rh - 0.4;
      d += w;
      if (d1 - d0 < 1.5) continue;
      const m = Math.min(1.8, (d1 - d0) / 3);
      const P = (q, y) => ctx.lineTo(a.x + ux * q, a.y + uy * q - y);
      ctx.beginPath(); P(d0 + m, y0); P(d1 - m, y0); P(d1, y0 + m); P(d1, y1 - m); P(d1 - m, y1); P(d0 + m, y1); P(d0, y1 - m); P(d0, y0 + m); ctx.closePath();
      ctx.fillStyle = c > 0.7 ? col('masonryTopField', t) : col('masonryField', t); ctx.fill();
      const dark = shade * 0.7 + (c < 0.25 ? 0.3 : 0);
      if (dark > 0.05) { ctx.fillStyle = col('masonryShadeField', t, Math.min(0.9, dark)); ctx.fill(); }
    }
  }
}

/** One block of masonry standing on `pts` (from `base` up to `base + h`): faces with shade, courses and joints, lit top. */
function drawMasonry(ctx, pts, h, t, seed, base = 0, joints = true) {
  const faces = visibleFaces(pts);
  for (const f of faces) {
    const { a, b } = f;
    const face = () => { ctx.beginPath(); ctx.moveTo(a.x, a.y - base); ctx.lineTo(b.x, b.y - base); ctx.lineTo(b.x, b.y - base - h); ctx.lineTo(a.x, a.y - base - h); ctx.closePath(); };
    face(); ctx.fillStyle = sc('masonry', t); ctx.fill();
    if (f.shade > 0.02) { ctx.fillStyle = sc('masonryShade', t, f.shade * 0.85); ctx.fill(); }
    if (tone === 'Field') { fieldStones(ctx, f, h, base, t, seed + f.i); continue; }
    if (!joints || f.len < THEME.masonry.block) continue;
    const ux = (b.x - a.x) / f.len; const uy = (b.y - a.y) / f.len;
    const { rows, joints: js } = courseJoints(f.len, h, seed + f.i);
    ctx.beginPath();
    for (let k = 1; k < rows; k++) { const y = base + k * h / rows; ctx.moveTo(a.x, a.y - y); ctx.lineTo(b.x, b.y - y); }
    for (const [d, y0, y1] of js) { const x = a.x + ux * d; const y = a.y + uy * d - base; ctx.moveTo(x, y - y0); ctx.lineTo(x, y - y1); }
    ctx.strokeStyle = col('mortar', t, 0.55); ctx.lineWidth = 0.8; ctx.stroke();
  }
  ctx.beginPath(); polyPath(ctx, pts, base + h); ctx.fillStyle = sc('masonryTop', t); ctx.fill();
  return faces;
}

/** Merlons (small blocks) on top of masonry at `base`, centred on `centres`, `len` along (ux, uy) and `depth` across.
 * Batched: one path per visible side and one for all tops. */
function drawMerlons(ctx, centres, ux, uy, base, t, len = THEME.masonry.merlon.len, depth = THEME.masonry.merlon.depth) {
  if (!centres.length) return;
  const mh = THEME.masonry.merlon.h;
  const corner = (c, k) => {
    const s = k === 0 || k === 3 ? -1 : 1; const q = k < 2 ? 1 : -1;
    return { x: c.x + ux * s * len / 2 - uy * q * depth / 2, y: c.y + uy * s * len / 2 + ux * q * depth / 2 };
  };
  const faces = visibleFaces([0, 1, 2, 3].map(k => corner({ x: 0, y: 0 }, k)));
  for (const f of faces) {
    ctx.beginPath();
    for (const c of centres) {
      const a = corner(c, f.i); const b = corner(c, (f.i + 1) % 4);
      ctx.moveTo(a.x, a.y - base); ctx.lineTo(b.x, b.y - base); ctx.lineTo(b.x, b.y - base - mh); ctx.lineTo(a.x, a.y - base - mh); ctx.closePath();
    }
    ctx.fillStyle = sc('masonry', t); ctx.fill();
    if (f.shade > 0.02) { ctx.fillStyle = sc('masonryShade', t, f.shade * 0.85); ctx.fill(); }
  }
  ctx.beginPath();
  for (const c of centres) polyPath(ctx, [0, 1, 2, 3].map(k => corner(c, k)), base + mh);
  ctx.fillStyle = sc('masonryTop', t); ctx.fill();
}

/** Moss tufts, ivy and fallen stones at the foot of the visible faces (in winter the moss is snow). */
function drawFoot(ctx, faces, t, seed) {
  const M = THEME.masonry;
  ctx.beginPath();
  const stones = [];
  for (const f of faces) {
    if (f.len < M.mossStep * 0.6) continue;
    const ux = (f.b.x - f.a.x) / f.len; const uy = (f.b.y - f.a.y) / f.len;
    for (let d = M.mossStep * 0.4, k = 0; d < f.len - 4; d += M.mossStep, k++) {
      const r = rnd(k + f.i * 31, seed);
      const x = f.a.x + ux * (d + r * 9); const y = f.a.y + uy * (d + r * 9);
      if (r < M.moss) {
        const climb = r > M.moss * 0.5 ? M.ivy * (0.5 + r) : 0; // some patches climb the face as ivy
        for (let s = 0; s <= climb; s += 2.6) {
          const wob = Math.sin(s * 0.9 + k) * 1.6; const rr = 2.4 - s / (climb + 6);
          ctx.moveTo(x + wob + rr, y - s); ctx.ellipse(x + wob, y - s, rr, rr * 0.8, 0, 0, TAU);
        }
        ctx.moveTo(x + 6, y + 0.5); ctx.ellipse(x + 2, y + 0.5, 4, 1.8, 0, 0, TAU);
      } else stones.push(x + 3, y + 2);
    }
  }
  ctx.fillStyle = col('moss', t); ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < stones.length; i += 2) { ctx.moveTo(stones[i] + 2.2, stones[i + 1]); ctx.ellipse(stones[i], stones[i + 1], 2.2, 1.5, 0, 0, TAU); }
  ctx.fillStyle = col('masonryShade', t); ctx.fill();
}

/** A round corner tower: body lit from the left in the wall's stone, rim of merlons; the Festung gives it a red roof. */
function drawRoundTower(ctx, p, t, seed, r, th, roof) {
  const T = THEME.masonry.tower; const ry = r * T.squash;
  oval(ctx, p.x + 5, p.y + 6, r + 5, ry + 1, col('hillShade', t, 0.5));
  ctx.save();
  ctx.beginPath(); ctx.moveTo(p.x - r, p.y - th); ctx.lineTo(p.x - r, p.y); ctx.ellipse(p.x, p.y, r, ry, 0, Math.PI, 0, true);
  ctx.lineTo(p.x + r, p.y - th); ctx.closePath();
  ctx.fillStyle = tone === 'Field' ? col('mortar', t) : sc('masonry', t); ctx.fill();
  ctx.clip();
  const rows = Math.round(th / (tone === 'Field' ? 6 : THEME.masonry.course)); const ch = th / rows;
  if (tone === 'Field') {
    for (let k = 0; k <= rows; k++) {
      for (let a = (k % 2) * 0.2 - 0.1, i = 0; a < Math.PI; i++) {
        const w = 0.34 + rnd(i + k * 11, seed) * 0.24; const m = a + w / 2; const c = rnd(i * 5 + k, seed + 3); a += w;
        oval(ctx, p.x - Math.cos(m) * r, p.y - (k + 0.5) * ch + Math.sin(m) * ry, Math.max(1.2, r * w * 0.5 * Math.sin(m)), ch * 0.46, col(c > 0.65 ? 'masonryTopField' : 'masonryField', t));
      }
    }
  }
  ctx.fillStyle = sc('masonryShade', t, 0.7); ctx.fillRect(p.x + r * 0.3, p.y - th - ry, r, th + ry * 2);
  ctx.fillStyle = sc('masonryShade', t, 0.32); ctx.fillRect(p.x - r * 0.15, p.y - th - ry, r * 0.45, th + ry * 2);
  ctx.fillStyle = sc('masonryTop', t, 0.4); ctx.fillRect(p.x - r, p.y - th - ry, r * 0.35, th + ry * 2);
  if (tone !== 'Field') {
    ctx.beginPath();
    for (let k = 1; k <= rows; k++) {
      const y = p.y - k * ch;
      ctx.moveTo(p.x - r, y); ctx.ellipse(p.x, y, r, ry, 0, Math.PI, 0, true);
      for (let a = (k % 2 ? 0.35 : 0.6) + rnd(k, seed) * 0.15; a < Math.PI - 0.1; a += 0.5) {
        const x = p.x + Math.cos(a) * r; const yy = y + Math.sin(a) * ry;
        ctx.moveTo(x, yy); ctx.lineTo(x, yy + ch);
      }
    }
    ctx.strokeStyle = col('mortar', t, 0.5); ctx.lineWidth = 0.8; ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = col('bridgeDark', t); ctx.fillRect(p.x - 1.5, p.y - th * 0.55, 3, 8); // arrow slit
  oval(ctx, p.x, p.y - th, r, ry, sc('masonryTop', t));
  oval(ctx, p.x + 1, p.y - th + 0.5, r - 4, ry - 3, sc('masonryShade', t, 0.7));
  const back = []; const front = [];
  for (let a = 0; a < T.merlons; a++) {
    const ang = (a / T.merlons) * TAU;
    (Math.sin(ang) < 0 ? back : front).push({ x: p.x + Math.cos(ang) * (r - 2.5), y: p.y - th + Math.sin(ang) * (ry - 1.5) });
  }
  drawMerlons(ctx, back, 1, 0, 0, t, 5, 4);
  if (roof) coneRoof(ctx, p.x, p.y - th - 3, r * 0.92, r * 1.75, t);
  drawMerlons(ctx, front, 1, 0, 0, t, 5, 4);
}

/** A pointed red roof with shingle rows and a gold tip: lit on the left, shaded on the right. */
function coneRoof(ctx, x, y, r, h, t) {
  const ry = r * 0.42;
  ctx.fillStyle = col('roof', t);
  ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x, y - h); ctx.lineTo(x + r, y); ctx.ellipse(x, y, r, ry, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = col('bridgeDark', t, 0.28);
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + r, y); ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 0.42); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = col('bridgeDark', t, 0.4); ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (const k of [0.4, 0.7, 1]) { ctx.moveTo(x + r * k, y - h * (1 - k)); ctx.ellipse(x, y - h * (1 - k), r * k, ry * k, 0, 0, Math.PI); }
  ctx.stroke();
  oval(ctx, x, y - h - 1, 1.9, 2.6, THEME.accent.gold);
}

const nodeKeys = new Map();
/** A corner or an open end of the walls in the wall's material: `corner` ones are larger. One still picture each. */
export function drawWallNode(ctx, x, y, look, corner, t, now) {
  const id = look * 100 + (corner ? 50 : 0) + (Math.abs(x * 3 + y * 7) | 0) % 6;
  let key = nodeKeys.get(id);
  if (!key) { key = 'node|' + id; nodeKeys.set(id, key); }
  drawStamp(ctx, key, x, y, t, paintWallNode, id, THEME.wall.node.box);
  if (t > 0.05 && corner) {
    const top = THEME.wall.node.torch[look];
    drawTorch(ctx, x + THEME.wall.node.r[look] * 0.8, y + 2, top, 1, t, now, x);
  }
}

function paintWallNode(ctx, t, id) {
  const look = Math.floor(id / 100); const corner = id % 100 >= 50; const seed = id % 50;
  const N = THEME.wall.node; const r = N.r[look] * (corner ? 1 : N.endScale); const h = N.h[look] * (corner ? 1 : 0.86);
  if (isStone(look)) {
    tone = TONES[look];
    drawRoundTower(ctx, { x: 0, y: 0 }, t, seed, r, h, look === 4 && corner);
    tone = '';
    return;
  }
  oval(ctx, 4, 4, r + 4, r * 0.55 + 1, col('hillShade', t, 0.45));
  if (look === 0) { // a thick corner post with a rope and a cap
    drawLog(ctx, 0, 3, r * 0.75, h, 6, t, seed, true);
    ctx.fillStyle = col('rope', t); ctx.fillRect(-r * 0.75 - 1, -h * 0.55, r * 1.5 + 2, 2.4);
    if (corner) for (const side of [-1, 1]) drawLog(ctx, side * r * 0.95, 5, r * 0.4, h * 0.6, 4, t, seed + side, false);
    return;
  }
  // Palisade: a drum of logs, with a plank floor behind the front row.
  const n = 9; const logs = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.2; logs.push([Math.cos(a) * r, Math.sin(a) * r * 0.55, i]); }
  logs.sort((p, q) => p[1] - q[1]);
  for (const [x, y, i] of logs) {
    if (i === logs[Math.floor(n / 2)][2]) oval(ctx, 0, -h * 0.62, r, r * 0.55, col('bridge', t));
    drawLog(ctx, x, y + 2, N.log, h, 6, t, i + seed, i % 3 === 0);
  }
  ctx.strokeStyle = col('rope', t); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -h * 0.45, r + N.log, r * 0.55 + 2, 0, 0.1, Math.PI - 0.1); ctx.stroke();
}

/** NK-171: the body of a stone wall (masonry, wall walk, merlons, moss; the Festung hangs out its banners). */
function paintStoneWall(ctx, { start, end }, look, t) {
  const M = THEME.masonry; const dim = M.walls[look];
  const dx = end.x - start.x; const dy = end.y - start.y; const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len;
  const seed = (start.x * 7 + start.y * 13) | 0;
  tone = TONES[look];
  // A wall that runs towards the viewer shows no face: it would lie there like a ribbon. Its shadow on the ground gives it height.
  const steep = 1 - Math.abs(ux);
  if (steep > M.shadow.from) {
    const reach = dim.h * M.shadow.reach * steep;
    ctx.beginPath(); polyPath(ctx, wallFootprint(start, end, dim.w).map(p => ({ x: p.x + reach, y: p.y + reach * M.shadow.drop })), 0);
    ctx.fillStyle = col('hillShade', t, M.shadow.alpha); ctx.fill();
  }
  const faces = drawMasonry(ctx, wallFootprint(start, end, dim.w), dim.h, t, seed);
  ctx.beginPath();
  for (let d = M.block * 1.5; d < len - 3; d += M.block * 1.5) {
    const x = start.x + ux * d; const y = start.y + uy * d - dim.h;
    ctx.moveTo(x - uy * dim.w * 0.25, y + ux * dim.w * 0.25); ctx.lineTo(x + uy * dim.w * 0.45, y - ux * dim.w * 0.45);
  }
  ctx.strokeStyle = col('mortar', t, 0.3); ctx.lineWidth = 0.8; ctx.stroke();
  const mx = (start.x + end.x) / 2; const my = (start.y + end.y) / 2;
  const out = (-uy * mx + ux * my) > 0 ? 1 : -1; // the castle stands at the world origin
  let later = null;
  // The wall walk: a darker band between two rows of merlons. The row towards the village is lower and wider apart (a parapet),
  // the row towards the enemy is the battlement.
  const edge = dim.w / 2 - M.merlon.depth / 2;
  ctx.strokeStyle = col('mortar', t, M.walk.alpha); ctx.lineWidth = dim.w - 2 * M.merlon.depth - 1; ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.moveTo(start.x + ux * 2, start.y + uy * 2 - dim.h); ctx.lineTo(end.x - ux * 2, end.y - uy * 2 - dim.h); ctx.stroke();
  for (const side of [-out, out]) {
    const merlons = [];
    const step = side === out ? M.merlon.step : M.merlon.step * M.walk.inner;
    for (let d = step / 2; d < len - M.merlon.len / 2; d += step) merlons.push({ x: start.x + ux * d - uy * side * edge, y: start.y + uy * d + ux * side * edge });
    // Back to front: the row further up the screen first.
    if (side === out ? -ux * out > 0 : ux * out > 0) drawMerlons(ctx, merlons, ux, uy, dim.h, t); else later = merlons;
  }
  if (later) drawMerlons(ctx, later, ux, uy, dim.h, t);
  drawFoot(ctx, faces, t, seed);
  if (look === 4) {
    for (const f of faces) {
      const n = Math.floor(f.len / M.bannerStep);
      for (let i = 0; i < n; i++) {
        const d = f.len * (i + 0.5) / n; const x = f.a.x + (f.b.x - f.a.x) * d / f.len; const y = f.a.y + (f.b.y - f.a.y) * d / f.len - dim.h;
        ctx.fillStyle = col('banner', t);
        ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.lineTo(x + 5, y + 15); ctx.lineTo(x, y + 19); ctx.lineTo(x - 5, y + 15); ctx.closePath(); ctx.fill();
        ctx.fillStyle = col('bannerHem', t); ctx.fillRect(x - 5, y, 10, 2); oval(ctx, x, y + 8, 2, 2.4, col('bannerHem', t));
      }
    }
  }
  tone = '';
}

/** Holz: a low fence of posts and three rails. */
function paintFence(ctx, a, b, t) {
  const F = THEME.wall.fence;
  if (b.y < a.y) [a, b] = [b, a];
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1; const ux = (b.x - a.x) / len; const uy = (b.y - a.y) / len;
  const n = Math.max(1, Math.round(len / F.step));
  ctx.lineCap = 'butt';
  for (let i = 0; i < n; i++) {
    const x0 = a.x + ux * len * i / n; const y0 = a.y + uy * len * i / n; const x1 = a.x + ux * len * (i + 1) / n; const y1 = a.y + uy * len * (i + 1) / n;
    // A cross brace between the posts, the rails over it; a steep fence shows its posts close together instead.
    for (const [w, c] of [[3.6, 'bridgeDark'], [2, 'stake']]) {
      ctx.strokeStyle = col(c, t); ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(x0, y0 - 3); ctx.lineTo(x1, y1 - F.height + 3); ctx.stroke();
    }
    for (const r of F.rails) {
      for (const [w, c] of [[5.4, 'bridgeDark'], [3.6, i % 2 ? 'stake' : 'stakeLight']]) {
        ctx.strokeStyle = col(c, t); ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(x0, y0 - F.height * r); ctx.lineTo(x1, y1 - F.height * r + (rnd(i, 4) - 0.5) * 2); ctx.stroke();
      }
    }
    drawLog(ctx, x0, y0 + 1, F.post, F.height + rnd(i, 5) * 3, 4, t, i, i % 2 === 0);
  }
  drawLog(ctx, b.x, b.y + 1, F.post, F.height, 4, t, n, true);
}

// Painted once per wall, look and day or night; drawn as a picture every frame and crossfaded at dusk (like the castle yard).
const wallPics = new Map();
function wallPic(line, look, night, gates = []) {
  const { start, end } = line; const M = THEME.masonry; const W = THEME.wall;
  const stone = isStone(look);
  let key = `${start.x},${start.y},${end.x},${end.y},${look},${night},${pal(stone ? 'masonryTop' : 'stakeCut')[night]}`;
  for (const g of gates) key += `|${g.x | 0},${g.y | 0}`;
  let pic = wallPics.get(key);
  const now = performance.now();
  if (pic) { pic.seen = now; return pic; }
  for (const [k, p] of wallPics) if (now - p.seen > M.keepMs) wallPics.delete(k); // pictures of walls gone or upgraded
  const dim = M.walls[look];
  const pad = (stone ? dim.w / 2 : W.walk.offset + W.walk.width) + M.pad;
  const up = (stone ? dim.h + M.ivy + M.merlon.h : W.height + W.jitter + W.tip + W.walk.lift) + M.pad;
  const x0 = Math.min(start.x, end.x) - pad; const y0 = Math.min(start.y, end.y) - pad - up;
  const w = Math.abs(end.x - start.x) + pad * 2; const h = Math.abs(end.y - start.y) + pad * 2 + up;
  const res = Math.min(M.res, M.maxPic / Math.max(w, h));
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res);
  const c = cv.getContext('2d'); c.scale(res, res); c.translate(-x0, -y0);
  paintWall(c, line, look, night, gates);
  pic = { cv, x0, y0, w, h, res, seen: now };
  if (wallPics.size >= M.cache) wallPics.delete(wallPics.keys().next().value);
  wallPics.set(key, pic);
  return pic;
}

/** The whole wall between its gates in the look's material. */
function paintWall(c, line, look, t, gates) {
  for (const [a, b] of solidRuns(line, gates, look)) {
    if (look === 0) paintFence(c, a, b, t);
    else if (look === 1) paintWoodWall(c, { start: a, end: b }, t);
    else paintStoneWall(c, { start: a, end: b }, look, t);
  }
}

/** NK-180: a wall stands among the buildings. It is cut into strips, each drawn at `key` = the lowest
 * foot of the wall in it, so a house behind the wall is drawn first and a house in front of it after. A flat wall is cut
 * upright (screen x from x0 to x1), a steep one across (screen y from y0 to y1, shifted up by the wall height `lift`: there
 * the top of the wall is what shows). The outer strips are open to the side. `d0`, `d1`: the strip's stretch along the wall. Pure, tested. */
export function stoneStrips({ start, end }, lift = THEME.masonry.walls[3].h, width = THEME.masonry.strip, slope = THEME.masonry.stripSlope) {
  const dx = end.x - start.x; const dy = end.y - start.y;
  const flat = Math.abs(dx) >= slope * (Math.hypot(dx, dy) || 1);
  const [a, b] = (flat ? dx > 0 : dy > 0) ? [start, end] : [end, start];
  const span = flat ? b.x - a.x : b.y - a.y;
  const n = Math.max(1, Math.round(span / width));
  const strips = [];
  const len = Math.hypot(dx, dy);
  for (let i = 0; i < n; i++) {
    const d0 = (a === start ? i : n - 1 - i) / n * len; const d1 = d0 + len / n;
    const ya = a.y + (b.y - a.y) * i / n; const yb = a.y + (b.y - a.y) * (i + 1) / n;
    const lo = i ? (flat ? a.x + (b.x - a.x) * i / n : ya - lift) : -Infinity;
    const hi = i < n - 1 ? (flat ? a.x + (b.x - a.x) * (i + 1) / n : yb - lift) : Infinity;
    strips.push(flat ? { x0: lo, x1: hi, y0: -Infinity, y1: Infinity, key: Math.max(ya, yb), d0, d1 }
      : { x0: -Infinity, x1: Infinity, y0: lo, y1: hi, key: Math.max(ya, yb), d0, d1 });
  }
  return strips;
}

/** Draw a cached wall picture (or only the part inside `strip`), crossfaded between day and night (t = 0 day .. 1 night). */
function drawWallPic(ctx, line, look, t, gates, strip) {
  const before = ctx.globalAlpha;
  for (const night of [0, 1]) {
    const a = night ? t : 1;
    if (a < 0.01 || (!night && t > 0.99)) continue;
    const { cv, x0, y0, w, h, res } = wallPic(line, look, night, gates);
    ctx.globalAlpha = before * a;
    if (!strip) { ctx.drawImage(cv, x0, y0, w, h); continue; }
    const l = Math.max(x0, strip.x0); const u = Math.max(y0, strip.y0);
    const sw = Math.min(x0 + w, strip.x1) - l; const sh = Math.min(y0 + h, strip.y1) - u;
    if (sw > 0 && sh > 0) ctx.drawImage(cv, (l - x0) * res, (u - y0) * res, sw * res, sh * res, l, u, sw, sh);
  }
  ctx.globalAlpha = before;
}

/** NK-173: the body of a wooden wall – plank walk on the village side, logs with rope lashings, grass at the foot. */
function paintWoodWall(ctx, { start, end }, t) {
  const W = THEME.wall; const { walk } = W;
  const dx = end.x - start.x; const dy = end.y - start.y; const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len;
  const mx = (start.x + end.x) / 2; const my = (start.y + end.y) / 2;
  const inward = (-uy * -mx + ux * -my) > 0 ? 1 : -1;
  const seed = (start.x * 7 + start.y * 13) | 0;
  const runs = [[0, len]];
  // Grass tufts along the outer foot (the village side is trodden).
  ctx.fillStyle = col('tuft', t);
  for (let d = W.tuftStep / 2; d < len; d += W.tuftStep) {
    if (rnd(seed + d, 3) < 0.35) continue;
    const o = -inward * (W.width / 2 + 2 + rnd(seed + d, 4) * 3);
    const x = start.x + ux * d - uy * o; const y = start.y + uy * d + ux * o + 2;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.moveTo(x + k * 2 - 1.2, y); ctx.lineTo(x + k * 2.6, y - 4.5 - (k === 0) * 2); ctx.lineTo(x + k * 2 + 1.2, y); ctx.fill();
    }
  }
  // Wall walk on the village side: a plank board on short posts behind (or in front of) the logs.
  const ox = -uy * inward * walk.offset; const oy = ux * inward * walk.offset - walk.lift;
  const board = () => {
    for (const [w, c] of [[walk.width + 2, 'bridgeDark'], [walk.width, 'bridge']]) {
      ctx.strokeStyle = col(c, t); ctx.lineWidth = w; ctx.lineCap = 'butt';
      ctx.beginPath();
      for (const [a, b] of runs) { ctx.moveTo(start.x + ux * a + ox, start.y + uy * a + oy); ctx.lineTo(start.x + ux * b + ox, start.y + uy * b + oy); }
      ctx.stroke();
    }
    ctx.fillStyle = col('bridgeDark', t);
    for (let d = 6; d < len - 3; d += walk.step) {
      const x = start.x + ux * d + ox; const y = start.y + uy * d + oy;
      ctx.fillRect(x - 1, y + walk.width / 2, 2, walk.lift); // post under the board
      ctx.fillRect(x - walk.width / 2 * Math.abs(uy) - 0.5, y - walk.width / 2 * Math.abs(ux), walk.width * Math.abs(uy) + 1, walk.width * Math.abs(ux) + 1); // plank seam
    }
  };
  if (oy + walk.lift <= 0) board(); // the walk lies behind the logs
  drawStakes(ctx, start, end, t);
  if (oy + walk.lift > 0) board();
}

/** The ground of a wall: a bank of trodden earth, then the shadow the wall casts to the lower right (light from the upper left).
 * QA 15.12.: drawn under every building, so a wall drawn among them never paints its shadow on a house. */
export function drawWallBank(ctx, { start, end }, t, look = 0) {
  const w = THEME.wall.bank[look];
  ctx.lineCap = 'round';
  ctx.strokeStyle = col('laneEdge', t); ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(start.x, start.y + 2); ctx.lineTo(end.x, end.y + 2); ctx.stroke();
  ctx.strokeStyle = col('hillShade', t, 0.5); ctx.lineWidth = w * 0.7;
  ctx.beginPath(); ctx.moveTo(start.x + 9, start.y + 5); ctx.lineTo(end.x + 9, end.y + 5); ctx.stroke();
}

/** How high the wall stands (its top, where a guard walks). */
export const wallTop = (look) => (isStone(look) ? THEME.masonry.walls[look].h : look ? THEME.wall.height : THEME.wall.fence.height);

/** Everything on a wall that moves or burns, laid out once per frame: { guards, torches, posterns }. */
export function wallLife(line, look, gates, now, alarms, posterns) {
  const guards = wallGuards(line, lookKind(look), gates, now, alarms); const torches = wallTorches(line, lookKind(look), gates);
  // A ring wall between the gates is quiet: one guard, every second torch (also cheaper to draw).
  return gates.length ? { posterns, guards, torches } : { posterns, guards: guards.filter((g, i) => !i || g.alarm), torches: torches.filter((q, i) => i % 2) };
}

/** A wall in the look's material. `strip` (stoneStrips) draws only that part with what stands on it; `life` from wallLife (null: the bare wall). */
export function drawWallLine(ctx, line, t, look = 0, gates = [], now = 0, life = null, strip = null) {
  const { start, end } = line;
  const dx = end.x - start.x; const dy = end.y - start.y; const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len;
  drawWallPic(ctx, line, look, t, gates, strip);
  if (!life) return;
  const here = (d) => !strip || (d >= strip.d0 && (d < strip.d1 || strip.d1 >= len - 0.01));
  const along = (p) => (p.x - start.x) * ux + (p.y - start.y) * uy;
  const kind = lookKind(look);
  // A door stands in the face of the wall that the viewer sees (its foot at the wall's lower edge); a wall that runs towards the
  // viewer shows no face, so there the door is left out and the lane simply passes.
  const half = isStone(look) ? THEME.masonry.walls[look].w / 2 : 0;
  if (Math.abs(ux) >= THEME.masonry.stripSlope) life.posterns.forEach((p, i) => { if (here(along(p))) drawPostern(ctx, p.x, p.y + half * Math.abs(ux), kind, t, now, i); });
  // NK-121: guards on the wall walk (wood) or on top of the masonry (stone), lantern in hand at night. The low fence has none.
  const G = THEME.wall.guard;
  const mx = (start.x + end.x) / 2; const my = (start.y + end.y) / 2;
  const inward = (-uy * -mx + ux * -my) > 0 ? 1 : -1;
  const { walk } = THEME.wall;
  const stone = isStone(look);
  const gx = stone ? 0 : -uy * inward * walk.offset; const gy = stone ? -wallTop(look) : ux * inward * walk.offset - (look ? walk.lift : 0);
  life.guards.forEach((guard, i) => {
    if (!here(guard.d)) return;
    const key = (start.x | 0) + ',' + (start.y | 0) + ',' + i;
    let g = guardAt.get(key);
    if (!g || now - g.last > 1) g = { d: guard.d, last: now, face: 1, moving: 0 };
    const dt = Math.min(0.1, Math.max(0, now - g.last));
    const want = guard.d - g.d; const max = G.run * dt;
    const move = Math.max(-max, Math.min(max, want));
    g.d += move; g.last = now; g.moving = Math.abs(move) > 1e-3;
    if (g.moving) g.face = Math.sign(move * (ux || 1)) || g.face;
    guardAt.set(key, g);
    const step = g.moving ? Math.sin(now * (Math.abs(want) > max ? 15 : 9) + i) : 0;
    const x = start.x + ux * g.d + gx; const y = start.y + uy * g.d + gy;
    const { look: eye } = guard;
    if (eye && !g.moving) g.face = Math.sign(eye.x - x) || g.face;
    if (eye && t > 0.05 && !g.moving) drawBeam(ctx, x - g.face * 2.8 * G.scale, y - 1.5 * G.scale, eye, t, now, i);
    drawGuard(ctx, x, y, g.face, step, t, now, i + start.x);
  });
  if (t > 0.05) {
    const clear = THEME.wall.postern.torchClear;
    life.torches.forEach((p, i) => {
      if (!here(along(p)) || life.posterns.some(q => Math.hypot(q.x - p.x, q.y - p.y) < clear)) return; // the door's lamp lights this stretch
      drawTorch(ctx, p.x, p.y, THEME.wall.torch.height, p.lit, t, now, i + start.x);
    });
  }
}

/** NK-173: where the logs of a palisade from a to b stand, back to front: `{ x, y, h, seed, d }`. Pure, tested. */
export function palisadeLogs(a, b) {
  const { gap, height, jitter, lean, zigzag } = THEME.wall;
  if (b.y < a.y) [a, b] = [b, a];
  const dx = b.x - a.x; const dy = b.y - a.y; const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len; const face = Math.abs(ux);
  // A wall running away from the viewer stands in two staggered rows, so it has body and every log shows its tip.
  const double = face < THEME.wall.doubleBelow;
  const n = Math.max(1, Math.round(len / gap)) * (double ? 2 : 1);
  const logs = [];
  for (let i = 0; i <= n; i++) {
    const d = (i / n) * len; const side = (rnd(i, 5) - 0.5) * 2 * lean + (i % 2 ? zigzag : -zigzag) * (double ? 1 : 1 - face);
    logs.push({ x: a.x + ux * d - uy * side, y: a.y + uy * d + ux * side, h: height + rnd(i, 3) * jitter, seed: i, d });
  }
  return double ? logs.sort((p, q) => p.y - q.y) : logs;
}

/** One log seen from the front: round body lit from the upper left, bark rings, a sharpened tip of cut wood (NK-173). */
function drawLog(ctx, x, y, w, h, tip, t, seed, dark = rnd(seed, 11) < THEME.wall.darkLog) {
  const top = y - h; const edge = col('bridgeDark', t);
  ctx.fillStyle = edge;
  ctx.beginPath(); ctx.moveTo(x - w - 1, y); ctx.lineTo(x - w - 1, top); ctx.lineTo(x, top - tip - 1.5);
  ctx.lineTo(x + w + 1, top); ctx.lineTo(x + w + 1, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col(dark ? 'bridge' : 'stake', t); ctx.fillRect(x - w, top, 2 * w, h - 1);
  ctx.fillStyle = col('stakeShade', t); ctx.fillRect(x + w * 0.3, top, w * 0.7, h - 1);
  ctx.fillStyle = col('stakeLight', t, 0.9); ctx.fillRect(x - w + 1, top + 1, 1.6, h - 3);
  ctx.fillStyle = col('bridgeDark', t, 0.55);
  for (let k = 0; k < THEME.wall.rings; k++) ctx.fillRect(x - w + 0.5, top + h * (0.2 + 0.6 * rnd(seed, 20 + k)), w * 1.3, 1);
  // The sharpened tip: a light facet to the light, a darker one away from it, and the bark edge as a V.
  ctx.fillStyle = col('stakeCut', t);
  ctx.beginPath(); ctx.moveTo(x - w, top); ctx.lineTo(x, top - tip); ctx.lineTo(x, top + 1.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col('stakeCutShade', t);
  ctx.beginPath(); ctx.moveTo(x, top - tip); ctx.lineTo(x + w, top); ctx.lineTo(x, top + 1.5); ctx.closePath(); ctx.fill();
}

/** Upright pointed logs from a to b, back to front, lit from the upper left; rope lashings where the wall faces the viewer. */
export function drawStakes(ctx, a, b, t) {
  const { width, tip, rails, knot } = THEME.wall;
  if (b.y < a.y) [a, b] = [b, a];
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const face = Math.abs(b.x - a.x) / len;
  const logs = palisadeLogs(a, b);
  const w = width / 2;
  for (const g of logs) drawLog(ctx, g.x, g.y, w, g.h, tip, t, g.seed);
  if (face < 0.2) return;
  // Two rope lashings across the logs: dark under-stroke, rope on top, a knot on every `knot`-th log.
  ctx.globalAlpha = face;
  ctx.lineCap = 'round';
  for (const [lw, c] of [[3, col('bridgeDark', t)], [1.6, col('rope', t)]]) {
    ctx.strokeStyle = c; ctx.lineWidth = lw;
    ctx.beginPath();
    for (const r of rails) {
      const lift = THEME.wall.height * r;
      ctx.moveTo(a.x, a.y - lift); ctx.lineTo(b.x, b.y - lift);
    }
    ctx.stroke();
  }
  for (let i = 0; i < logs.length; i += knot) {
    const g = logs[i];
    for (const r of rails) oval(ctx, g.x + 0.5, g.y - THEME.wall.height * r, 1.7, 2.2, col('rope', t));
  }
  ctx.globalAlpha = 1;
}

/** A gate seen from the front: two posts (wood) or two stone towers astride the road, a door or portcullis between them.
 * Damage shows on the door: planks missing with smoke (cracks in stone), broken open with fire. When hit (`hit` = seconds left)
 * the gate shakes and its door glows red – no white block, so the stage and the damage stay readable (NK-120). */
export function drawGate(ctx, gate, t, now = 0) {
  const { x: x0, y, look, side, damage, hit } = gate;
  const x = hit > 0 ? x0 + hitShake(hit, CONFIG.fx.hitFlash) : x0;
  const { half, height, post } = THEME.wall.gate[look];
  const broken = damage === 'fire' || damage === 'ruin';
  const doorTop = y - height * 0.62; const dw = half - post / 2;
  // NK-191 (60 FPS): the gate itself is one still picture per look, damage and stone pattern; door glow and torches stay live.
  const key = 'gate|' + look + (side ? 's' : '') + '|' + (damage ?? '') + '|' + (isStone(look) ? gateSeed(x0, y) : 0);
  drawStamp(ctx, key, x, y, t, side ? paintSideGate : paintGate, gate, THEME.wall.gateBox);
  if (hit > 0) {
    ctx.globalAlpha = THEME.hit.doorAlpha * Math.min(1, hit / CONFIG.fx.hitFlash); ctx.fillStyle = THEME.hit.door;
    ctx.beginPath(); if (side) ctx.rect(x - post / 2, y - half, post, half * 2); else doorPath(ctx, x, y, dw, doorTop, isStone(look)); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Torches on both posts: warm light at night. A gate broken open has lost its torches (NK-116).
  if (t > 0.05 && !broken) {
    const T = THEME.wall.torch;
    for (const k of [-1, 1]) {
      const px = x + (side ? post / 2 + 3 : k * (half + post / 2 + 2)); const py = y - height * (side ? 0.45 : 0.7) + (side ? k * half : 0);
      const f = 1 + T.flicker * Math.sin(now * 9 + k * 3 + x);
      drawPool(ctx, px, y + T.drop, T.poolRx, T.poolRy, T.pool * t * f);
      drawPool(ctx, px, py, T.halo, T.halo, T.pool * t * f);
      oval(ctx, px, py, 2.5 * f, 4.5 * f, THEME.accent.fire);
    }
  }
}

/** The stone pattern of a gate follows its place on the map (always from the unshaken spot). */
const gateSeed = (x, y) => (x * 3 + y) | 0;

/** The gate picture around its foot (0, 0): shadow, then the wooden or stone gate; n = 0 day, 1 night. */
function paintGate(ctx, n, { x, y, look, damage }) {
  const { half, height, post } = THEME.wall.gate[look];
  const broken = damage === 'fire' || damage === 'ruin';
  const doorTop = -height * 0.62; const dw = half - post / 2;
  oval(ctx, 4, 6, half + post, 9, col('hillShade', n, 0.45));
  if (isStone(look)) { tone = TONES[look]; drawStoneGate(ctx, 0, 0, look, damage, broken, doorTop, dw, n, gateSeed(x, y)); tone = ''; }
  else drawWoodGate(ctx, 0, 0, look, damage, broken, doorTop, dw, n);
}

/** A gate whose road runs across the screen: the far tower, the covered way over the road, the near tower in front. */
function paintSideGate(ctx, n, { x, y, look, damage }) {
  const { half, height, post, lintel } = THEME.wall.gate[look];
  const broken = damage === 'fire' || damage === 'ruin';
  const seed = gateSeed(x, y); const stone = isStone(look);
  const w = post * (stone ? 1.5 : 1.3); const deck = height * 0.74;
  // A shadow beside the gatehouse (not a pool over the road).
  oval(ctx, w * 0.75, 4, w * 0.8, half + 3, col('hillShade', n, 0.3));
  tone = TONES[look];
  const rect = (y0, y1, k = 1) => [{ x: -w / 2 * k, y: y0 }, { x: w / 2 * k, y: y0 }, { x: w / 2 * k, y: y1 }, { x: -w / 2 * k, y: y1 }];
  const tower = (cy, near) => {
    if (stone) {
      drawMasonry(ctx, rect(cy - post * 0.5, cy + post * 0.5), height, n, seed + near);
      ctx.fillStyle = col('bridgeDark', n); ctx.fillRect(-1.3, cy + post * 0.5 - height * 0.6, 2.6, 8);
      const top = cy - height;
      if (look === 4) hipRoof(ctx, 0, top + post * 0.5 + 1, w / 2 + 3, post * 1.7, n);
      else for (const yy of [cy - post * 0.36, cy + post * 0.36]) drawMerlons(ctx, [-1, 0, 1].map(k => ({ x: k * (w / 2 - 2.6), y: yy })), 1, 0, height, n, 4.6);
    } else {
      for (const k of [-1, 1]) drawLog(ctx, k * w * 0.32, cy + 3, post * 0.42, height + (look ? 6 : 0), post * 0.6, n, 7 + k + near, false);
    }
  };
  tower(-half, 0);
  // The way under the gate lies in shade; the door leaf stands across it.
  ctx.fillStyle = col('bridgeDark', n, 0.5); ctx.fillRect(-w / 2, -half + 2, w, half * 2 - 6);
  if (!broken) {
    ctx.fillStyle = col('stakeShade', n); ctx.fillRect(-2.5, -half - 2, 5, half * 2 - 4);
    ctx.fillStyle = col('stake', n); ctx.fillRect(-2.5, -half - 2, 2, half * 2 - 4);
  } else drawSplinters(ctx, 0, 2, w / 2, n);
  if (stone) {
    // The covered way between the towers: a walk with a parapet on both sides.
    drawMasonry(ctx, rect(-half + post * 0.4, half - post * 0.4, 0.86), lintel, n, seed + 5, deck);
    const rows = []; for (let yy = -half + post * 0.9; yy <= half - post * 0.9; yy += THEME.masonry.merlon.step * 0.8) rows.push(yy);
    for (const k of [-1, 1]) drawMerlons(ctx, rows.map(yy => ({ x: k * (w * 0.43 - 2.3), y: yy })), 0, 1, deck + lintel, n, 4.6);
  } else {
    ctx.fillStyle = col('bridgeDark', n); ctx.fillRect(-w / 2, -half - deck, w, half * 2 + lintel);
    ctx.fillStyle = col(look ? 'roof' : 'bridge', n); ctx.fillRect(-w / 2 + 1, -half - deck + 1, w - 2, half * 2 + lintel - 4);
    ctx.fillStyle = col('bridgeDark', n, 0.5);
    for (let d = 6; d < half * 2; d += 6) ctx.fillRect(-w / 2 + 1, -half - deck + d, w - 2, 1.1);
    ctx.fillStyle = col('stakeLight', n, 0.35); ctx.fillRect(-w / 2 + 1, -half - deck + 1, w * 0.4, half * 2 + lintel - 4);
  }
  tower(half, 1);
  // By day the gate stands open: its two leaves swing out towards the road, so the way through reads from above.
  // At night it is shut (the leaf across the way, drawn above).
  if (!n && !broken) {
    const side = x >= 0 ? 1 : -1; // the keep stands at the world origin: the leaves open outwards
    const leaf = half - post * 0.5 - 2; const tall = height * 0.46;
    for (const k of [-1, 1]) {
      const hx = side * (w / 2 + 0.5); const hy = k * (half - post * 0.5);
      const ex = hx + side * leaf * 0.86; const ey = hy - k * leaf * 0.3;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.lineTo(ex, ey - tall); ctx.lineTo(hx, hy - tall); ctx.closePath();
      ctx.fillStyle = col(k < 0 ? 'stake' : 'stakeLight', 0); ctx.fill();
      ctx.strokeStyle = col('bridgeDark', 0); ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.beginPath();
      for (const r of [0.3, 0.7]) { ctx.moveTo(hx, hy - tall * r); ctx.lineTo(ex, ey - tall * r); }
      ctx.strokeStyle = col('rockShade', 0); ctx.lineWidth = 1.4; ctx.stroke();
    }
  }
  if (damage) {
    ctx.strokeStyle = col('bridgeDark', 1, 0.85); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-2, half - height + 6); ctx.lineTo(2, half - height + 14); ctx.lineTo(-2, half - height + 21); ctx.lineTo(1, half - height + 29); ctx.stroke();
  }
  tone = '';
}

/** A steep square roof with its lit left half, shaded right half, shingle rows and a gold tip. */
function hipRoof(ctx, x, y, w, h, t) {
  ctx.fillStyle = col('roof', t);
  ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w, y); ctx.quadraticCurveTo(x, y + 4, x - w, y); ctx.fill();
  ctx.fillStyle = col('bridgeDark', t, 0.3);
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + w, y); ctx.quadraticCurveTo(x + w * 0.4, y + 3.6, x, y + 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = col('bridgeDark', t, 0.45); ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (const k of [0.35, 0.68]) { const yy = y - h * (1 - k); ctx.moveTo(x - w * k, yy); ctx.quadraticCurveTo(x, yy + 2.4 * k, x + w * k, yy); }
  ctx.stroke();
  oval(ctx, x, y - h - 1, 1.8, 2.4, THEME.accent.gold);
}

/** The door opening: a flat wooden arch, or a round stone arch. */
function doorPath(ctx, x, y, dw, doorTop, round) {
  ctx.moveTo(x - dw, y + 2);
  if (round) { ctx.lineTo(x - dw, doorTop + dw); ctx.arc(x, doorTop + dw, dw, Math.PI, 0); }
  else { ctx.lineTo(x - dw, doorTop + dw * 0.5); ctx.quadraticCurveTo(x, doorTop - dw * 0.4, x + dw, doorTop + dw * 0.5); }
  ctx.lineTo(x + dw, y + 2); ctx.closePath();
}

/** Broken open: splintered planks lie in the road. */
function drawSplinters(ctx, x, y, dw, t) {
  ctx.strokeStyle = col('stake', t); ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - dw + 2, y - 2); ctx.lineTo(x - 2, y + 4); ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + dw, y - 4); ctx.stroke();
}

function drawWoodGate(ctx, x, y, look, damage, broken, doorTop, dw, t) {
  const G = THEME.wall.gate[look]; const { half, height, post } = G;
  const dark = col('bridgeDark', t); const wood = col('stake', t); const light = col('stakeLight', t);
  ctx.fillStyle = col('bridgeDark', 1);
  ctx.beginPath(); doorPath(ctx, x, y, dw, doorTop, false); ctx.fill();
  if (!broken) {
    // Plank door with two iron bands; with smoke two planks are gone.
    for (let i = 0, n = 6; i < n; i++) {
      if (damage === 'smoke' && (i === 1 || i === 4)) continue;
      const px = x - dw + (i + 0.5) * (2 * dw / n);
      ctx.fillStyle = i % 2 ? wood : light;
      ctx.fillRect(px - dw / n + 0.5, doorTop + dw * 0.35 + rnd(i, 7) * 2, 2 * dw / n - 1, y + 1 - doorTop - dw * 0.35);
    }
    // NK-173: a Z-brace holds the planks; iron bands with studs.
    const bTop = doorTop + dw * 0.55; const bLow = y - height * 0.1;
    ctx.strokeStyle = dark; ctx.lineWidth = 4; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(x - dw + 2, bLow); ctx.lineTo(x + dw - 2, bTop); ctx.stroke();
    ctx.strokeStyle = col('stakeShade', t); ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - dw + 2, bLow); ctx.lineTo(x + dw - 2, bTop); ctx.stroke();
    ctx.fillStyle = col('rockShade', t);
    for (const k of [0.45, 0.2]) {
      ctx.fillRect(x - dw, y - height * k, dw * 2, 2.4);
      ctx.fillStyle = col('helm', t);
      for (let i = 0; i < 4; i++) ctx.fillRect(x - dw + 2 + i * (2 * dw - 5) / 3, y - height * k + 0.5, 1.4, 1.4);
      ctx.fillStyle = col('rockShade', t);
    }
  } else drawSplinters(ctx, x, y, dw, t);
  // NK-173: posts on both sides are two thick logs with sharpened tops, like the palisade.
  for (const side of [-1, 1]) drawLog(ctx, x + side * half, y + 2, post / 2, height + 2, post * 0.8, t, 7 + side, false);
  // Lintel with a little shingle roof over the gate.
  const ly = y - height * 0.78;
  ctx.fillStyle = dark; ctx.fillRect(x - half, ly - 1, half * 2, G.lintel + 2);
  ctx.fillStyle = wood; ctx.fillRect(x - half, ly, half * 2, G.lintel);
  ctx.fillStyle = light; ctx.fillRect(x - half, ly, half * 2, 1.6);
  if (!G.roof) return;
  const rt = ly - G.roof;
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.moveTo(x - half - post / 2 - 3, ly + 1); ctx.lineTo(x - half * 0.55, rt); ctx.lineTo(x + half * 0.55, rt);
  ctx.lineTo(x + half + post / 2 + 3, ly + 1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col('bridge', t);
  ctx.beginPath(); ctx.moveTo(x - half - post / 2 - 1, ly - 0.5); ctx.lineTo(x - half * 0.55 + 1, rt + 1.5); ctx.lineTo(x + half * 0.55 - 1, rt + 1.5);
  ctx.lineTo(x + half + post / 2 + 1, ly - 0.5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = dark; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 1; k < 3; k++) { const yy = rt + (ly - rt) * k / 3; const ww = half * 0.55 + (half + post / 2 - half * 0.55) * k / 3; ctx.moveTo(x - ww, yy); ctx.lineTo(x + ww, yy); }
  ctx.stroke();
}

/** How far down the portcullis hangs (0 = up in the arch, 1 = on the road): partly raised by day, dropped at night (NK-171). */
export function portcullisDrop(t) {
  const r = THEME.masonry.gate.raised;
  return r + (1 - r) * Math.max(0, Math.min(1, t));
}

/** NK-171: a stone gatehouse – coursed gate wall with a round arch of voussoirs and a keystone, a wooden portcullis with iron
 * spikes (raised by day, down at night), two square towers with merlons (fortified: pointed roofs and a pennant). */
function drawStoneGate(ctx, x, y, look, damage, broken, doorTop, dw, t, seed) {
  const M = THEME.masonry; const { half, height, post } = THEME.wall.gate[look];
  const depth = post * M.gate.depth;
  const rect = (x0, y0, x1, y1) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  const wallH = height * 0.8; const front = y - 1;
  drawMasonry(ctx, rect(x - half, front - depth * 0.8, x + half, front), wallH, t, seed);
  // Passage and portcullis inside the arch.
  ctx.fillStyle = col('bridgeDark', 1);
  ctx.beginPath(); doorPath(ctx, x, y, dw, doorTop, true); ctx.fill();
  if (!broken) {
    ctx.save();
    ctx.beginPath(); doorPath(ctx, x, y, dw, doorTop, true); ctx.clip();
    const bottom = doorTop + (y + 1 - doorTop) * portcullisDrop(t);
    ctx.beginPath();
    for (let gx = x - dw + 3; gx < x + dw - 1; gx += 4.5) { ctx.moveTo(gx, doorTop - 2); ctx.lineTo(gx, bottom); }
    for (let gy = bottom - 3; gy > doorTop; gy -= 5) { ctx.moveTo(x - dw, gy); ctx.lineTo(x + dw, gy); }
    ctx.strokeStyle = col('bridge', t); ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath();
    for (let gx = x - dw + 3; gx < x + dw - 1; gx += 4.5) { ctx.moveTo(gx - 1.2, bottom); ctx.lineTo(gx, bottom + 2.6); ctx.lineTo(gx + 1.2, bottom); }
    ctx.fillStyle = col('rockShade', t); ctx.fill();
    ctx.restore();
  } else drawSplinters(ctx, x, y, dw, t);
  // Voussoirs round the arch, keystone on top.
  const cy = doorTop + dw; const vr = dw + 2.4;
  ctx.strokeStyle = sc('masonryTop', t); ctx.lineWidth = 4.8; ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.arc(x, cy, vr, Math.PI, 0); ctx.stroke();
  ctx.beginPath();
  for (let k = 1; k < 7; k++) { const a = Math.PI + (k / 7) * Math.PI; ctx.moveTo(x + Math.cos(a) * (dw + 0.2), cy + Math.sin(a) * (dw + 0.2)); ctx.lineTo(x + Math.cos(a) * (vr + 2.4), cy + Math.sin(a) * (vr + 2.4)); }
  ctx.strokeStyle = col('mortar', t, 0.6); ctx.lineWidth = 0.9; ctx.stroke();
  ctx.fillStyle = sc('masonryTop', t); ctx.fillRect(x - 3, doorTop - 6, 6, 7.5);
  ctx.strokeStyle = col('mortar', t, 0.6); ctx.strokeRect(x - 3, doorTop - 6, 6, 7.5);
  const md = M.merlon.depth; const crest = [];
  for (let cx = x - half + post / 2 + 4; cx < x + half - post / 2 - 2; cx += 7) crest.push({ x: cx, y: front - md / 2 });
  drawMerlons(ctx, crest, 1, 0, wallH, t);
  // Towers on both sides.
  for (const side of [-1, 1]) {
    const px = x + side * half; const top = y - height;
    drawMasonry(ctx, rect(px - post / 2, y - depth, px + post / 2, y + 1), height, t, seed + side);
    ctx.fillStyle = col('bridgeDark', t); ctx.fillRect(px - 1.2, y - height * 0.62, 2.4, 8); // arrow slit
    if (look === 4) {
      hipRoof(ctx, px, top - depth / 2 + 1, post / 2 + 3, post * 1.6, t);
    } else {
      const ml = 4.5; const back = y - depth + md / 2; const fr = y + 1 - md / 2;
      drawMerlons(ctx, [{ x: px - post / 2 + ml / 2, y: back }, { x: px + post / 2 - ml / 2, y: back }], 1, 0, height, t, ml);
      drawMerlons(ctx, [{ x: px - post / 2 + ml / 2, y: fr }, { x: px + post / 2 - ml / 2, y: fr }], 1, 0, height, t, ml);
    }
  }
  if (damage) {
    // Cracks run down the towers once the wall is hurt.
    ctx.strokeStyle = col('bridgeDark', 1, 0.85); ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      const px = x + side * half - 2; const top = y - height + 4;
      ctx.moveTo(px, top); ctx.lineTo(px + 3, top + 7); ctx.lineTo(px - 1, top + 13); ctx.lineTo(px + 2, top + 20);
    }
    ctx.stroke();
  }
}

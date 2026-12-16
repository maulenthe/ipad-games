// NK-102 walls: the wall line by stage on a bank of earth, and a gate wherever a road passes through it.
// Draws only; `wallGates` is the pure layout (tested). Lit from the upper left like the rest of the village.
import { THEME } from './theme.js';
import { oval, drawPool, drawStamp, hitShake } from './drawing.js';
import { CONFIG } from './config.js';
import { col, lanePoint, pal, rnd } from './landscape.js';
import { intersection } from './sim/wall-line.js';
import { damageLevel } from './village-props.js';

const TAU = Math.PI * 2;

/** Gate stage of a wall: 'wood' (stakes, spikes), 'stone' (stone wall 2) or 'fort' (fortified wall 3). */
export function gateStage(building) {
  if (building?.path !== 'stone' || building.level < 2) return 'wood';
  return building.level >= 3 ? 'fort' : 'stone';
}

/** One gate per road section of a wall line: where the road passes, the wall's stage, and its damage. */
export function wallGates(state, line) {
  const gates = [];
  for (const id of line.parts) {
    const s = state.slots[id];
    const b = s?.building;
    if (!b || s.pathId == null) continue;
    gates.push({ x: s.x, y: s.y, stage: gateStage(b), damage: damageLevel(b.hp, b.maxHp, b.ruined), hit: Math.max(0, b.hit || 0),
      attackers: state.phase === 'night' ? state.enemies.filter(e => e.target?.kind === 'slot' && e.target.id === id).length : 0 });
  }
  return gates;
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
      const hit = intersection(start, end, a, b);
      a.x = b.x; a.y = b.y;
      if (!hit || Math.min(Math.hypot(hit.x - start.x, hit.y - start.y), Math.hypot(hit.x - end.x, hit.y - end.y)) < P.endClear) continue;
      if (gates.some(g => Math.hypot(g.x - hit.x, g.y - hit.y) < P.gateClear)) continue;
      if (out.some(p => Math.hypot(p.x - hit.x, p.y - hit.y) < P.merge)) continue;
      out.push(hit);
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

/** One block of masonry standing on `pts` (from `base` up to `base + h`): faces with shade, courses and joints, lit top. */
function drawMasonry(ctx, pts, h, t, seed, base = 0, joints = true) {
  const faces = visibleFaces(pts);
  for (const f of faces) {
    const { a, b } = f;
    const face = () => { ctx.beginPath(); ctx.moveTo(a.x, a.y - base); ctx.lineTo(b.x, b.y - base); ctx.lineTo(b.x, b.y - base - h); ctx.lineTo(a.x, a.y - base - h); ctx.closePath(); };
    face(); ctx.fillStyle = col('masonry', t); ctx.fill();
    if (f.shade > 0.02) { ctx.fillStyle = col('masonryShade', t, f.shade * 0.85); ctx.fill(); }
    if (!joints || f.len < THEME.masonry.block) continue;
    const ux = (b.x - a.x) / f.len; const uy = (b.y - a.y) / f.len;
    const { rows, joints: js } = courseJoints(f.len, h, seed + f.i);
    ctx.beginPath();
    for (let k = 1; k < rows; k++) { const y = base + k * h / rows; ctx.moveTo(a.x, a.y - y); ctx.lineTo(b.x, b.y - y); }
    for (const [d, y0, y1] of js) { const x = a.x + ux * d; const y = a.y + uy * d - base; ctx.moveTo(x, y - y0); ctx.lineTo(x, y - y1); }
    ctx.strokeStyle = col('mortar', t, 0.55); ctx.lineWidth = 0.8; ctx.stroke();
  }
  ctx.beginPath(); polyPath(ctx, pts, base + h); ctx.fillStyle = col('masonryTop', t); ctx.fill();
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
    ctx.fillStyle = col('masonry', t); ctx.fill();
    if (f.shade > 0.02) { ctx.fillStyle = col('masonryShade', t, f.shade * 0.85); ctx.fill(); }
  }
  ctx.beginPath();
  for (const c of centres) polyPath(ctx, [0, 1, 2, 3].map(k => corner(c, k)), base + mh);
  ctx.fillStyle = col('masonryTop', t); ctx.fill();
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

/** A round corner tower of a fortified wall: coursed body lit from the left, rim of merlons, floor and an arrow slit. */
function drawRoundTower(ctx, p, t, seed) {
  const T = THEME.masonry.tower; const { r } = T; const ry = r * T.squash; const th = T.h;
  oval(ctx, p.x + 5, p.y + 7, r + 5, ry + 1, col('hillShade', t, 0.5));
  ctx.save();
  ctx.beginPath(); ctx.moveTo(p.x - r, p.y - th); ctx.lineTo(p.x - r, p.y); ctx.ellipse(p.x, p.y, r, ry, 0, Math.PI, 0, true);
  ctx.lineTo(p.x + r, p.y - th); ctx.closePath();
  ctx.fillStyle = col('masonry', t); ctx.fill();
  ctx.clip();
  ctx.fillStyle = col('masonryShade', t, 0.75); ctx.fillRect(p.x + r * 0.25, p.y - th - ry, r, th + ry * 2);
  ctx.fillStyle = col('masonryShade', t, 0.35); ctx.fillRect(p.x - r * 0.15, p.y - th - ry, r * 0.4, th + ry * 2);
  ctx.fillStyle = col('masonryTop', t, 0.5); ctx.fillRect(p.x - r, p.y - th - ry, r * 0.35, th + ry * 2);
  // Courses follow the curve; joints are staggered round the tower.
  const rows = Math.round(th / THEME.masonry.course); const ch = th / rows;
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
  ctx.restore();
  ctx.fillStyle = col('bridgeDark', t); ctx.fillRect(p.x - 1.5, p.y - th * 0.62, 3, 9); // arrow slit
  // Top: rim, sunken floor, then merlons back to front.
  oval(ctx, p.x, p.y - th, r, ry, col('masonryTop', t));
  oval(ctx, p.x + 1, p.y - th + 0.5, r - 4, ry - 3, col('masonryShade', t, 0.7));
  const back = []; const front = [];
  for (let a = 0; a < T.merlons; a++) {
    const ang = (a / T.merlons) * TAU;
    (Math.sin(ang) < 0 ? back : front).push({ x: p.x + Math.cos(ang) * (r - 2.5), y: p.y - th + Math.sin(ang) * (ry - 1.5) });
  }
  drawMerlons(ctx, back, 1, 0, 0, t, 5, 4);
  drawMerlons(ctx, front, 1, 0, 0, t, 5, 4);
}

/** NK-171: the body of a stone wall (masonry, wall walk, merlons, moss, corner towers) – everything that changes only when
 * the wall is built or upgraded. */
function paintStoneWall(ctx, { start, end }, fort, t) {
  const M = THEME.masonry; const dim = fort ? M.fort : M.stone;
  const dx = end.x - start.x; const dy = end.y - start.y; const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len;
  const seed = (start.x * 7 + start.y * 13) | 0;
  const faces = drawMasonry(ctx, wallFootprint(start, end, dim.w), dim.h, t, seed);
  ctx.beginPath();
  for (let d = M.block * 1.5; d < len - 3; d += M.block * 1.5) {
    const x = start.x + ux * d; const y = start.y + uy * d - dim.h;
    ctx.moveTo(x - uy * dim.w * 0.25, y + ux * dim.w * 0.25); ctx.lineTo(x + uy * dim.w * 0.45, y - ux * dim.w * 0.45);
  }
  ctx.strokeStyle = col('mortar', t, 0.3); ctx.lineWidth = 0.8; ctx.stroke();
  const mx = (start.x + end.x) / 2; const my = (start.y + end.y) / 2;
  const out = (-uy * mx + ux * my) > 0 ? 1 : -1; // the castle stands at the world origin
  const edge = dim.w / 2 - M.merlon.depth / 2; const merlons = [];
  for (let d = M.merlon.step / 2; d < len - M.merlon.len / 2; d += M.merlon.step) {
    merlons.push({ x: start.x + ux * d - uy * out * edge, y: start.y + uy * d + ux * out * edge });
  }
  drawMerlons(ctx, merlons, ux, uy, dim.h, t);
  drawFoot(ctx, faces, t, seed);
  if (fort) {
    const [a, b] = start.y <= end.y ? [start, end] : [end, start];
    drawRoundTower(ctx, a, t, seed); drawRoundTower(ctx, b, t, seed + 1);
  }
}

// Painted once per wall, stage, look and day or night; drawn as a picture every frame and crossfaded at dusk (like the castle yard).
// `kind`: 'stone' | 'fort' (masonry, NK-171) or 'wood' | 'spikes2' | 'spikes3' (palisade, NK-173; gates leave a gap in the logs).
const wallPics = new Map();
function wallPic(line, kind, night, gates = []) {
  const { start, end } = line; const M = THEME.masonry; const W = THEME.wall;
  let key = `${start.x},${start.y},${end.x},${end.y},${kind},${night},${pal(kind === 'stone' || kind === 'fort' ? 'masonryTop' : 'stakeCut')[night]}`;
  for (const g of gates) key += `|${g.x | 0},${g.y | 0}`;
  for (const p of line.hide ?? []) key += `/${p.x | 0},${p.y | 0}`;
  let pic = wallPics.get(key);
  const now = performance.now();
  if (pic) { pic.seen = now; return pic; }
  for (const [k, p] of wallPics) if (now - p.seen > M.keepMs) wallPics.delete(k); // pictures of walls gone or upgraded
  const fort = kind === 'fort'; const stone = fort || kind === 'stone';
  const dim = fort ? M.fort : M.stone;
  const pad = (stone ? (fort ? M.tower.r + 6 : dim.w / 2) : W.walk.offset + W.walk.width + spikeReach(3)) + M.pad;
  const up = (stone ? (fort ? M.tower.h + M.tower.r * M.tower.squash : dim.h + M.ivy) + M.merlon.h : W.height + W.jitter + W.tip + W.walk.lift) + M.pad;
  const x0 = Math.min(start.x, end.x) - pad; const y0 = Math.min(start.y, end.y) - pad - up;
  const w = Math.abs(end.x - start.x) + pad * 2; const h = Math.abs(end.y - start.y) + pad * 2 + up;
  const res = Math.min(M.res, M.maxPic / Math.max(w, h));
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res);
  const c = cv.getContext('2d'); c.scale(res, res); c.translate(-x0, -y0);
  if (stone) paintStoneWall(c, line, fort, night);
  else paintWoodWall(c, line, night, gates, kind === 'wood' ? 0 : Number(kind.slice(-1)));
  pic = { cv, x0, y0, w, h, seen: now };
  if (wallPics.size >= M.cache) wallPics.delete(wallPics.keys().next().value);
  wallPics.set(key, pic);
  return pic;
}

/** NK-180: a stone wall stands among the buildings like a wooden one. It is cut into strips, each drawn at `key` = the lowest
 * foot of the wall in it, so a house behind the wall is drawn first and a house in front of it after. A flat wall is cut
 * upright (screen x from x0 to x1), a steep one across (screen y from y0 to y1, shifted up by the wall height `lift`: there
 * the top of the wall is what shows). The outer strips are open to the side. Pure, tested. */
export function stoneStrips({ start, end }, lift = THEME.masonry.stone.h, width = THEME.masonry.strip, slope = THEME.masonry.stripSlope) {
  const dx = end.x - start.x; const dy = end.y - start.y;
  const flat = Math.abs(dx) >= slope * (Math.hypot(dx, dy) || 1);
  const [a, b] = (flat ? dx > 0 : dy > 0) ? [start, end] : [end, start];
  const span = flat ? b.x - a.x : b.y - a.y;
  const n = Math.max(1, Math.round(span / width));
  const strips = [];
  for (let i = 0; i < n; i++) {
    const ya = a.y + (b.y - a.y) * i / n; const yb = a.y + (b.y - a.y) * (i + 1) / n;
    const lo = i ? (flat ? a.x + (b.x - a.x) * i / n : ya - lift) : -Infinity;
    const hi = i < n - 1 ? (flat ? a.x + (b.x - a.x) * (i + 1) / n : yb - lift) : Infinity;
    strips.push(flat ? { x0: lo, x1: hi, y0: -Infinity, y1: Infinity, key: Math.max(ya, yb) }
      : { x0: -Infinity, x1: Infinity, y0: lo, y1: hi, key: Math.max(ya, yb) });
  }
  return strips;
}

/** Draw a cached wall picture, crossfaded between day and night (t = 0 day .. 1 night). */
function drawWallPic(ctx, line, kind, t, gates) {
  for (const night of [0, 1]) {
    const a = night ? t : 1;
    if (a < 0.01 || (!night && t > 0.99)) continue;
    const pic = wallPic(line, kind, night, gates);
    ctx.globalAlpha = a; ctx.drawImage(pic.cv, pic.x0, pic.y0, pic.w, pic.h);
  }
  ctx.globalAlpha = 1;
}

const spikeReach = (level) => 8 + level * 3;

/** NK-173: the body of a wooden wall – plank walk on the village side, logs with rope lashings, grass at the foot and,
 * on the spikes path, sharpened poles leaning out (`spikes` = level, 0 = none). Painted once (or live for the build ghost). */
function paintWoodWall(ctx, { start, end, hide }, t, gates, spikes) {
  const W = THEME.wall; const { walk } = W;
  const dx = end.x - start.x; const dy = end.y - start.y; const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len;
  const mx = (start.x + end.x) / 2; const my = (start.y + end.y) / 2;
  const inward = (-uy * -mx + ux * -my) > 0 ? 1 : -1;
  const seed = (start.x * 7 + start.y * 13) | 0;
  // QA 15.12.: walk and spikes only where logs stand (`logRuns` counts from the end higher on screen).
  const flip = end.y < start.y;
  const runs = logRuns(palisadeLogs(start, end, gates, hide), len).map(([a, b]) => flip ? [len - b, len - a] : [a, b]);
  const standing = (d) => runs.some(([a, b]) => d >= a && d <= b);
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
      if (!standing(d)) continue;
      const x = start.x + ux * d + ox; const y = start.y + uy * d + oy;
      ctx.fillRect(x - 1, y + walk.width / 2, 2, walk.lift); // post under the board
      ctx.fillRect(x - walk.width / 2 * Math.abs(uy) - 0.5, y - walk.width / 2 * Math.abs(ux), walk.width * Math.abs(uy) + 1, walk.width * Math.abs(ux) + 1); // plank seam
    }
  };
  if (oy + walk.lift <= 0) board(); // the walk lies behind the logs
  drawStakes(ctx, start, end, t, gates, hide);
  if (oy + walk.lift > 0) board();
  if (!spikes) return;
  // Sharpened poles lean out to both sides: dark pole, light cut tip.
  const reach = spikeReach(spikes);
  for (const [w, c] of [[3, col('bridgeDark', t)], [1.6, col('stake', t)]]) {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let d = 4; d < len; d += 10) {
      if (!standing(d)) continue;
      const x = start.x + ux * d; const y = start.y + uy * d - 7;
      for (const side of [-1, 1]) {
        ctx.moveTo(x - uy * side * 6, y + ux * side * 6);
        ctx.lineTo(x - uy * side * reach + ux * 3, y + ux * side * reach + uy * 3 - 4);
      }
    }
    ctx.stroke();
  }
  const cut = col('stakeCut', t);
  for (let d = 4; d < len; d += 10) {
    if (!standing(d)) continue;
    const x = start.x + ux * d; const y = start.y + uy * d - 7;
    for (const side of [-1, 1]) oval(ctx, x - uy * side * reach + ux * 3, y + ux * side * reach + uy * 3 - 4, 1.6, 1.3, cut);
  }
}

/** The ground of a wall: a bank of trodden earth, then the shadow the wall casts to the lower right (light from the upper left).
 * QA 15.12.: drawn under every building, so a wall drawn among them never paints its shadow on a house. */
export function drawWallBank(ctx, { start, end }, t, building = null) {
  const towers = building?.path === 'stone' && building.level >= 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = col('laneEdge', t); ctx.lineWidth = THEME.wall.bank + (towers ? 6 : 0);
  ctx.beginPath(); ctx.moveTo(start.x, start.y + 2); ctx.lineTo(end.x, end.y + 2); ctx.stroke();
  ctx.strokeStyle = col('hillShade', t, 0.5); ctx.lineWidth = towers ? 16 : 12;
  ctx.beginPath(); ctx.moveTo(start.x + 9, start.y + 5); ctx.lineTo(end.x + 9, end.y + 5); ctx.stroke();
}

export function drawWallLine(ctx, line, t, glow, building = null, gates = [], now = 0, alarms = [], posterns = []) {
  const { start, end } = line;
  const dx = end.x - start.x; const dy = end.y - start.y; const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len;
  const stone = building?.path === 'stone' && building.level >= 2;
  const towers = stone && building.level >= 3;
  ctx.save();
  ctx.lineCap = 'round';
  // A wall drawn among the buildings (`hide`) had its ground drawn under them already (`drawWallBank`).
  if (!line.hide) drawWallBank(ctx, line, t, building);
  let top = 22; // where the torches sit
  const M = THEME.masonry; const dim = towers ? M.fort : M.stone;
  if (stone) {
    // NK-171: a block of masonry – coursed face, lit wall walk with slabs, merlons on the outer edge, moss at the foot.
    drawWallPic(ctx, line, towers ? 'fort' : 'stone', t);
    top = towers ? M.tower.h + 12 : dim.h + 10;
  } else {
    // NK-173: logs, lashings, walk and spikes as one picture; the build ghost (no building yet) is painted live.
    const spikes = building?.path === 'spikes' ? building.level : 0;
    if (building) drawWallPic(ctx, line, spikes ? 'spikes' + spikes : 'wood', t, gates);
    else paintWoodWall(ctx, line, t, gates, 0);
    top = THEME.wall.height + THEME.wall.tip + 4;
  }
  for (let i = 0; i < posterns.length; i++) drawPostern(ctx, posterns[i].x, posterns[i].y, towers ? 'fort' : stone ? 'stone' : 'wood', t, now, i);
  for (const gate of gates) drawGate(ctx, gate, t, glow, now);
  // NK-121: guards on the wall walk (wood) or on top of the masonry (stone), lantern in hand at night.
  {
    const G = THEME.wall.guard;
    const mx = (start.x + end.x) / 2; const my = (start.y + end.y) / 2;
    const inward = (-uy * -mx + ux * -my) > 0 ? 1 : -1;
    const { walk } = THEME.wall;
    const gx = stone ? 0 : -uy * inward * walk.offset; const gy = stone ? -dim.h : ux * inward * walk.offset - walk.lift;
    const guards = wallGuards(line, towers ? 'fort' : stone ? 'stone' : 'wood', gates, now, alarms);
    for (let i = 0; i < guards.length; i++) {
      const key = (start.x | 0) + ',' + (start.y | 0) + ',' + i;
      let g = guardAt.get(key);
      if (!g || now - g.last > 1) g = { d: guards[i].d, last: now, face: 1, moving: 0 };
      const dt = Math.min(0.1, Math.max(0, now - g.last));
      const want = guards[i].d - g.d; const max = G.run * dt;
      const move = Math.max(-max, Math.min(max, want));
      g.d += move; g.last = now; g.moving = Math.abs(move) > 1e-3;
      if (g.moving) g.face = Math.sign(move * (ux || 1)) || g.face;
      guardAt.set(key, g);
      const step = g.moving ? Math.sin(now * (Math.abs(want) > max ? 15 : 9) + i) : 0;
      const x = start.x + ux * g.d + gx; const y = start.y + uy * g.d + gy;
      if (hiddenAt(line.hide, start.x + ux * g.d, start.y + uy * g.d)) continue; // behind a building drawn first
      const look = guards[i].look;
      if (look && !g.moving) g.face = Math.sign(look.x - x) || g.face;
      if (look && t > 0.05 && !g.moving) drawBeam(ctx, x - g.face * 2.8 * G.scale, y - 1.5 * G.scale, look, t, now, i);
      drawGuard(ctx, x, y, g.face, step, t, now, i + start.x);
    }
  }
  if (t > 0.05) {
    // NK-116: torches along the wall; the corner towers of a fortified wall carry theirs on top.
    const torches = wallTorches(line, towers ? 'fort' : stone ? 'stone' : 'wood', gates);
    const clear = THEME.wall.postern.torchClear;
    for (let i = 0; i < torches.length; i++) {
      const p = torches[i];
      if (posterns.some(q => Math.hypot(q.x - p.x, q.y - p.y) < clear)) continue; // the door's lamp lights this stretch
      if (hiddenAt(line.hide, p.x, p.y)) continue;
      drawTorch(ctx, p.x, p.y, towers && (i === 0 || i === torches.length - 1) ? top : THEME.wall.torch.height, p.lit, t, now, i + start.x);
    }
  }
  ctx.restore();
}

/** NK-173: where the logs of a palisade from a to b stand, back to front: `{ x, y, h, seed, d }` (none within a gate). Pure, tested.
 * QA 15.12.: `hide` = buildings drawn before this wall. No log stands where it would stick into one of them: behind its foot
 * (the building covers it), and, for a wall running away from the viewer, so close in front that its tips spear the body. */
export function palisadeLogs(a, b, gates = [], hide = []) {
  const { gap, height, jitter, lean, zigzag } = THEME.wall; const H = THEME.wall.hide;
  if (b.y < a.y) [a, b] = [b, a];
  const dx = b.x - a.x; const dy = b.y - a.y; const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len; const face = Math.abs(ux);
  // A wall running away from the viewer stands in two staggered rows, so it has body and every log shows its tip.
  const double = face < THEME.wall.doubleBelow;
  const n = Math.max(1, Math.round(len / gap)) * (double ? 2 : 1);
  const logs = [];
  for (let i = 0; i <= n; i++) {
    const d = (i / n) * len; const side = (rnd(i, 5) - 0.5) * 2 * lean + (i % 2 ? zigzag : -zigzag) * (double ? 1 : 1 - face);
    const x = a.x + ux * d - uy * side; const y = a.y + uy * d + ux * side;
    if (gates.some(g => Math.hypot(g.x - x, g.y - y) < THEME.wall.gate.wood.half)) continue; // the road passes the gate
    const clear = double ? H.clear : 0;
    if (hide.some(p => Math.abs(p.x - x) < H.half && y > p.y - H.top && y < p.y + H.foot + clear)) continue;
    logs.push({ x, y, h: height + rnd(i, 3) * jitter, seed: i, d });
  }
  return double ? logs.sort((p, q) => p.y - q.y) : logs;
}

/** QA 15.12.: the stretches [d0, d1] along the wall (from the end higher on screen) where logs stand: rope, walk and spikes
 * stop at a gate and where a building hides the logs. */
export function logRuns(logs, len) {
  const { gap } = THEME.wall;
  const along = logs.slice().sort((p, q) => p.seed - q.seed);
  const runs = [];
  for (let i = 0; i < along.length; i++) {
    const first = along[i];
    while (i + 1 < along.length && along[i + 1].seed === along[i].seed + 1) i++;
    runs.push([first.d < gap ? 0 : first.d - gap / 2, along[i].d > len - gap ? len : along[i].d + gap / 2]);
  }
  return runs;
}

/** True when (x, y) on a wall stands behind one of the buildings in `hide` (a guard or torch there is covered by it). */
export function hiddenAt(hide, x, y) {
  const H = THEME.wall.hide;
  return !!hide?.some(p => Math.abs(p.x - x) < H.half && y > p.y - H.top && y < p.y + H.foot);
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
export function drawStakes(ctx, a, b, t, gates = [], hide = []) {
  const { width, tip, rails, knot } = THEME.wall;
  if (b.y < a.y) [a, b] = [b, a];
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const face = Math.abs(b.x - a.x) / len;
  const logs = palisadeLogs(a, b, gates, hide);
  const w = width / 2;
  for (const g of logs) drawLog(ctx, g.x, g.y, w, g.h, tip, t, g.seed);
  if (face < 0.2) return;
  // Two rope lashings across the logs: dark under-stroke, rope on top, a knot on every `knot`-th log.
  ctx.globalAlpha = face;
  ctx.lineCap = 'round';
  for (const [lw, c] of [[3, col('bridgeDark', t)], [1.6, col('rope', t)]]) {
    ctx.strokeStyle = c; ctx.lineWidth = lw;
    ctx.beginPath();
    // One rope per run of standing logs: it stops at a gate or a hidden stretch.
    const ux = (b.x - a.x) / len; const uy = (b.y - a.y) / len;
    for (const [d0, d1] of logRuns(logs, len)) {
      for (const r of rails) {
        const lift = THEME.wall.height * r;
        ctx.moveTo(a.x + ux * d0, a.y + uy * d0 - lift); ctx.lineTo(a.x + ux * d1, a.y + uy * d1 - lift);
      }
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
export function drawGate(ctx, gate, t, glow, now = 0) {
  const { x: x0, y, stage, damage, hit } = gate;
  const x = hit > 0 ? x0 + hitShake(hit, CONFIG.fx.hitFlash) : x0;
  const G = THEME.wall.gate[stage];
  const { half, height, post } = G;
  const stone = stage !== 'wood';
  const broken = damage === 'fire' || damage === 'ruin';
  const doorTop = y - height * 0.62; const dw = half - post / 2;
  // NK-191 (60 FPS): the gate itself is one still picture per stage, damage and stone pattern; door glow and torches stay live.
  const key = 'gate|' + stage + '|' + (damage ?? '') + '|' + (stone ? gateSeed(x0, y) : 0);
  drawStamp(ctx, key, x, y, t, paintGate, gate, THEME.wall.gate.box);
  if (hit > 0) {
    ctx.globalAlpha = THEME.hit.doorAlpha * Math.min(1, hit / CONFIG.fx.hitFlash); ctx.fillStyle = THEME.hit.door;
    ctx.beginPath(); doorPath(ctx, x, y, dw, doorTop, stone); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Torches on both posts: warm light at night. A gate broken open has lost its torches (NK-116).
  if (t > 0.05 && !broken) {
    const T = THEME.wall.torch;
    for (const side of [-1, 1]) {
      const px = x + side * (half + post / 2 + 2); const py = y - height * 0.7;
      const f = 1 + T.flicker * Math.sin(now * 9 + side * 3 + x);
      drawPool(ctx, px, y + T.drop, T.poolRx, T.poolRy, T.pool * t * f);
      drawPool(ctx, px, py, T.halo, T.halo, T.pool * t * f);
      oval(ctx, px, py, 2.5 * f, 4.5 * f, THEME.accent.fire);
    }
  }
}

/** The stone pattern of a gate follows its place on the map (always from the unshaken spot). */
const gateSeed = (x, y) => (x * 3 + y) | 0;

/** The gate picture around its foot (0, 0): shadow, then the wooden or stone gate; n = 0 day, 1 night. */
function paintGate(ctx, n, { x, y, stage, damage }) {
  const { half, height, post } = THEME.wall.gate[stage];
  const broken = damage === 'fire' || damage === 'ruin';
  const doorTop = -height * 0.62; const dw = half - post / 2;
  oval(ctx, 4, 6, half + post, 9, col('hillShade', n, 0.45));
  if (stage !== 'wood') drawStoneGate(ctx, 0, 0, stage, damage, broken, doorTop, dw, n, gateSeed(x, y));
  else drawWoodGate(ctx, 0, 0, damage, broken, doorTop, dw, n);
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

function drawWoodGate(ctx, x, y, damage, broken, doorTop, dw, t) {
  const G = THEME.wall.gate.wood; const { half, height, post } = G;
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
function drawStoneGate(ctx, x, y, stage, damage, broken, doorTop, dw, t, seed) {
  const M = THEME.masonry; const G = THEME.wall.gate[stage]; const { half, height, post } = G;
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
  ctx.strokeStyle = col('masonryTop', t); ctx.lineWidth = 4.8; ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.arc(x, cy, vr, Math.PI, 0); ctx.stroke();
  ctx.beginPath();
  for (let k = 1; k < 7; k++) { const a = Math.PI + (k / 7) * Math.PI; ctx.moveTo(x + Math.cos(a) * (dw + 0.2), cy + Math.sin(a) * (dw + 0.2)); ctx.lineTo(x + Math.cos(a) * (vr + 2.4), cy + Math.sin(a) * (vr + 2.4)); }
  ctx.strokeStyle = col('mortar', t, 0.6); ctx.lineWidth = 0.9; ctx.stroke();
  ctx.fillStyle = col('masonryTop', t); ctx.fillRect(x - 3, doorTop - 6, 6, 7.5);
  ctx.strokeStyle = col('mortar', t, 0.6); ctx.strokeRect(x - 3, doorTop - 6, 6, 7.5);
  const md = M.merlon.depth; const crest = [];
  for (let cx = x - half + post / 2 + 4; cx < x + half - post / 2 - 2; cx += 7) crest.push({ x: cx, y: front - md / 2 });
  drawMerlons(ctx, crest, 1, 0, wallH, t);
  // Towers on both sides.
  for (const side of [-1, 1]) {
    const px = x + side * half; const top = y - height;
    drawMasonry(ctx, rect(px - post / 2, y - depth, px + post / 2, y + 1), height, t, seed + side);
    ctx.fillStyle = col('bridgeDark', t); ctx.fillRect(px - 1.2, y - height * 0.62, 2.4, 8); // arrow slit
    if (stage === 'fort') {
      // Pointed roof: lit left half, shaded right half, eaves and two shingle rows; a pennant on the left tower.
      const ry = top - depth / 2 + 1; const apex = ry - post * 1.6; const l = px - post / 2 - 3; const r = px + post / 2 + 3;
      ctx.fillStyle = col('roof', t);
      ctx.beginPath(); ctx.moveTo(l, ry); ctx.lineTo(px, apex); ctx.lineTo(r, ry); ctx.quadraticCurveTo(px, ry + 4, l, ry); ctx.fill();
      ctx.fillStyle = col('bridgeDark', t, 0.3);
      ctx.beginPath(); ctx.moveTo(px, apex); ctx.lineTo(r, ry); ctx.quadraticCurveTo(px + post * 0.4, ry + 3.6, px, ry + 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = col('bridgeDark', t, 0.45); ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (const k of [0.35, 0.68]) { const yy = apex + (ry - apex) * k; const ww = (r - l) / 2 * k; ctx.moveTo(px - ww, yy); ctx.quadraticCurveTo(px, yy + 2.4 * k, px + ww, yy); }
      ctx.stroke();
      if (side < 0) {
        ctx.strokeStyle = col('bridgeDark', t); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(px, apex); ctx.lineTo(px, apex - 12); ctx.stroke();
        ctx.fillStyle = THEME.accent.preview;
        ctx.beginPath(); ctx.moveTo(px, apex - 12); ctx.lineTo(px + 11, apex - 9); ctx.lineTo(px, apex - 6); ctx.fill();
      }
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

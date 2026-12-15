// NK-102 walls: the wall line by stage on a bank of earth, and a gate wherever a road passes through it.
// Draws only; `wallGates` is the pure layout (tested). Lit from the upper left like the rest of the village.
import { THEME } from './theme.js';
import { oval, drawPool, hitShake } from './drawing.js';
import { CONFIG } from './config.js';
import { col, lanePoint, rnd } from './landscape.js';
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
  // The lamp on its hook, warm at night.
  const lx = x + w + P.lamp * 0.45; const ly = y - P.lampHeight;
  ctx.fillStyle = col('bridgeDark', t);
  ctx.fillRect(x + w + 1, ly - 1, P.lamp * 0.45 - 1, 1.4);
  if (t > 0.05) {
    const f = 1 + THEME.wall.torch.flicker * Math.sin(now * 7 + seed);
    drawPool(ctx, lx, y + 3, P.poolR, P.poolR * 0.55, P.pool * t * f);
    drawPool(ctx, lx, ly + 3, P.poolR * 0.4, P.poolR * 0.4, P.pool * t * f);
  }
  oval(ctx, lx, ly + 3.5, 2.8, 3.4, t > 0.05 ? THEME.landscape.lamp : col('bridgeDark', t));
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

/** A guard on the wall: helmet, blue tabard, spear; a lantern at night. `step` swings the legs while walking. */
function drawGuard(ctx, x, y, face, step, t, now, seed) {
  const G = THEME.wall.guard;
  ctx.save(); ctx.translate(x, y); ctx.scale(G.scale, G.scale);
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
  if (t > 0.05) {
    // Lantern in the back hand: the guards' lights gather where the enemy strikes.
    const lx = -face * 2.8; const ly = by + 0.5;
    const flicker = 0.85 + 0.15 * Math.sin(now * 11 + seed * 1.7);
    drawPool(ctx, lx, ly + 3, G.lamp / G.scale, G.lamp * 0.6 / G.scale, 0.8 * flicker * t);
    oval(ctx, lx, ly, 1.5, 1.8, THEME.landscape.lamp);
  }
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
export function drawWallLine(ctx, line, t, glow, building = null, gates = [], now = 0, alarms = [], posterns = []) {
  const { start, end } = line;
  const dx = end.x - start.x; const dy = end.y - start.y; const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len;
  const stone = building?.path === 'stone' && building.level >= 2;
  const towers = stone && building.level >= 3;
  ctx.save();
  ctx.lineCap = 'round';
  // Bank of trodden earth, then the shadow the wall casts to the lower right (light from the upper left).
  const { bank } = THEME.wall;
  ctx.strokeStyle = col('laneEdge', t); ctx.lineWidth = bank + (towers ? 6 : 0);
  ctx.beginPath(); ctx.moveTo(start.x, start.y + 2); ctx.lineTo(end.x, end.y + 2); ctx.stroke();
  ctx.strokeStyle = col('hillShade', t, 0.5); ctx.lineWidth = towers ? 16 : 12;
  ctx.beginPath(); ctx.moveTo(start.x + 9, start.y + 5); ctx.lineTo(end.x + 9, end.y + 5); ctx.stroke();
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
    // Wall walk on the village side: a plank board on short posts behind the stakes.
    const mx = (start.x + end.x) / 2; const my = (start.y + end.y) / 2;
    const inward = (-uy * -mx + ux * -my) > 0 ? 1 : -1; const { walk } = THEME.wall;
    const ox = -uy * inward * walk.offset; const oy = ux * inward * walk.offset - walk.lift;
    const board = () => {
      ctx.strokeStyle = col('bridgeDark', t); ctx.lineWidth = walk.width + 2; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(start.x + ox, start.y + oy); ctx.lineTo(end.x + ox, end.y + oy); ctx.stroke();
      ctx.strokeStyle = col('bridge', t); ctx.lineWidth = walk.width;
      ctx.beginPath(); ctx.moveTo(start.x + ox, start.y + oy); ctx.lineTo(end.x + ox, end.y + oy); ctx.stroke();
      ctx.fillStyle = col('bridgeDark', t);
      for (let d = 6; d < len - 3; d += walk.step) {
        const x = start.x + ux * d + ox; const y = start.y + uy * d + oy;
        ctx.fillRect(x - 1, y + walk.width / 2, 2, walk.lift); // post under the board
        ctx.fillRect(x - walk.width / 2 * Math.abs(uy) - 0.5, y - walk.width / 2 * Math.abs(ux), walk.width * Math.abs(uy) + 1, walk.width * Math.abs(ux) + 1); // plank seam
      }
    };
    if (oy + walk.lift <= 0) board(); // the walk lies behind the stakes
    drawStakes(ctx, start, end, t, gates);
    if (oy + walk.lift > 0) board();
    top = THEME.wall.height + THEME.wall.tip + 4;
    if (building?.path === 'spikes') {
      // Sharpened poles lean out to both sides.
      ctx.strokeStyle = col('bridgeDark', t); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      const reach = 8 + building.level * 3;
      ctx.beginPath();
      for (let d = 4; d < len; d += 10) {
        const x = start.x + ux * d; const y = start.y + uy * d - 7;
        for (const side of [-1, 1]) {
          ctx.moveTo(x - uy * side * 6, y + ux * side * 6);
          ctx.lineTo(x - uy * side * reach + ux * 3, y + ux * side * reach + uy * 3 - 4);
        }
      }
      ctx.stroke();
    }
  }
  for (let i = 0; i < posterns.length; i++) drawPostern(ctx, posterns[i].x, posterns[i].y, towers ? 'fort' : stone ? 'stone' : 'wood', t, now, i);
  for (const gate of gates) drawGate(ctx, gate, t, glow, now);
  // NK-121: guards on the wall walk (wood) or on top of the masonry (stone), lantern in hand at night.
  {
    const G = THEME.wall.guard;
    const mx = (start.x + end.x) / 2; const my = (start.y + end.y) / 2;
    const inward = (-uy * -mx + ux * -my) > 0 ? 1 : -1;
    const { walk } = THEME.wall;
    const gx = stone ? 0 : -uy * inward * walk.offset; const gy = stone ? -(towers ? 16 : 12) : ux * inward * walk.offset - walk.lift;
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
      drawTorch(ctx, p.x, p.y, towers && (i === 0 || i === torches.length - 1) ? top : THEME.wall.torch.height, p.lit, t, now, i + start.x);
    }
  }
  ctx.restore();
}

/** Upright pointed stakes from a to b, back to front, lit from the upper left; rails bind them where the wall faces the viewer. */
export function drawStakes(ctx, a, b, t, gates = []) {
  const { gap, width, height, jitter, tip, lean, zigzag, rails } = THEME.wall;
  if (b.y < a.y) [a, b] = [b, a];
  const dx = b.x - a.x; const dy = b.y - a.y; const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len;
  const n = Math.max(1, Math.round(len / gap));
  const dark = col('bridgeDark', t); const wood = col('stake', t); const light = col('stakeLight', t, 0.9);
  const w = width / 2; const face = Math.abs(ux);
  for (let i = 0; i <= n; i++) {
    // A wall running away from the viewer zigzags, so every stake shows its tip beside the one in front.
    const d = (i / n) * len; const side = (rnd(i, 5) - 0.5) * 2 * lean + (i % 2 ? zigzag : -zigzag) * (1 - face);
    const x = a.x + ux * d - uy * side; const y = a.y + uy * d + ux * side;
    if (gates.some(g => Math.hypot(g.x - x, g.y - y) < THEME.wall.gate.wood.half)) continue; // the road passes the gate
    const h = height + rnd(i, 3) * jitter; const top = y - h;
    // Outline, then lit and shaded halves of the log and its sharpened tip.
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(x - w - 1, y); ctx.lineTo(x - w - 1, top); ctx.lineTo(x, top - tip - 1.5);
    ctx.lineTo(x + w + 1, top); ctx.lineTo(x + w + 1, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = wood;
    ctx.beginPath(); ctx.moveTo(x - w, y - 1); ctx.lineTo(x - w, top); ctx.lineTo(x, top - tip);
    ctx.lineTo(x + w * 0.35, top - tip * 0.6); ctx.lineTo(x + w * 0.35, y - 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = light;
    ctx.fillRect(x - w + 1, top + 1, 1.6, h - 3);
  }
  if (face < 0.2) return;
  ctx.globalAlpha = face;
  ctx.strokeStyle = dark; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const r of rails) {
    const lift = height * r;
    ctx.moveTo(a.x, a.y - lift); ctx.lineTo(b.x, b.y - lift);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** A gate seen from the front: two posts or towers astride the road, a door (or portcullis) between them.
 * Damage shows on the door: planks missing with smoke, broken open with fire. When hit (`hit` = seconds left) the gate shakes and
 * its door glows red – no white block, so the stage and the damage stay readable (NK-120). */
export function drawGate(ctx, { x: x0, y, stage, damage, hit }, t, glow, now = 0) {
  const x = hit > 0 ? x0 + hitShake(hit, CONFIG.fx.hitFlash) : x0;
  const G = THEME.wall.gate[stage];
  const { half, height, post } = G;
  const dark = col('bridgeDark', t); const wood = col('stake', t); const light = col('stakeLight', t);
  const stone = stage !== 'wood';
  const face = stone ? col('rock', t) : wood; const shade = stone ? col('rockShade', t) : dark;
  const lit = stone ? col('rockLight', t) : light;
  oval(ctx, x + 4, y + 6, half + post, 9, col('hillShade', t, 0.45));
  // Door opening and the door itself.
  const doorTop = y - height * 0.62; const dw = half - post / 2;
  ctx.fillStyle = col('bridgeDark', 1);
  ctx.beginPath(); ctx.moveTo(x - dw, y + 2); ctx.lineTo(x - dw, doorTop + dw * 0.5);
  ctx.quadraticCurveTo(x, doorTop - dw * 0.4, x + dw, doorTop + dw * 0.5); ctx.lineTo(x + dw, y + 2); ctx.closePath(); ctx.fill();
  if (damage !== 'fire' && damage !== 'ruin') {
    if (stone) {
      // Portcullis: an iron grid in the arch.
      ctx.strokeStyle = col('rockShade', 1, 0.95); ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let gx = x - dw + 3; gx < x + dw - 1; gx += 4.5) { ctx.moveTo(gx, doorTop + 2); ctx.lineTo(gx, y + 1); }
      for (let gy = doorTop + 5; gy < y; gy += 5) { ctx.moveTo(x - dw + 1, gy); ctx.lineTo(x + dw - 1, gy); }
      ctx.stroke();
    } else {
      // Plank door with two iron bands; with smoke two planks are gone.
      for (let i = 0, n = 6; i < n; i++) {
        if (damage === 'smoke' && (i === 1 || i === 4)) continue;
        const px = x - dw + (i + 0.5) * (2 * dw / n);
        ctx.fillStyle = i % 2 ? wood : light;
        ctx.fillRect(px - dw / n + 0.5, doorTop + dw * 0.35 + rnd(i, 7) * 2, 2 * dw / n - 1, y + 1 - doorTop - dw * 0.35);
      }
      ctx.fillStyle = col('rockShade', t);
      ctx.fillRect(x - dw, y - height * 0.45, dw * 2, 2.2);
      ctx.fillRect(x - dw, y - height * 0.2, dw * 2, 2.2);
    }
  } else {
    // Broken open: splintered planks lie in the road.
    ctx.strokeStyle = wood; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - dw + 2, y - 2); ctx.lineTo(x - 2, y + 4); ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + dw, y - 4); ctx.stroke();
  }
  // Posts (wood) or towers (stone) on both sides, lit side to the upper left.
  for (const side of [-1, 1]) {
    const px = x + side * half; const top = y - height;
    ctx.fillStyle = shade; ctx.fillRect(px - post / 2 - 1, top, post + 2, height + 3);
    ctx.fillStyle = face; ctx.fillRect(px - post / 2, top + 1, post, height + 1);
    ctx.fillStyle = lit; ctx.fillRect(px - post / 2 + 1, top + 2, post * 0.3, height - 2);
    if (stone) {
      ctx.fillStyle = shade;
      for (let k = 1; k < 4; k++) ctx.fillRect(px - post / 2, top + k * height / 4, post, 1.2); // courses
      for (const cx of [px - post / 2, px + post / 2 - 4]) { ctx.fillStyle = shade; ctx.fillRect(cx, top - 5, 4, 5); ctx.fillStyle = lit; ctx.fillRect(cx, top - 5, 4, 1.6); }
      if (stage === 'fort') {
        // Pointed roof with a pennant on the left tower.
        ctx.fillStyle = col('roof', t);
        ctx.beginPath(); ctx.moveTo(px - post / 2 - 3, top - 4); ctx.lineTo(px, top - post * 1.5); ctx.lineTo(px + post / 2 + 3, top - 4); ctx.closePath(); ctx.fill();
        if (side < 0) {
          ctx.strokeStyle = dark; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(px, top - post * 1.5); ctx.lineTo(px, top - post * 1.5 - 12); ctx.stroke();
          ctx.fillStyle = THEME.accent.preview;
          ctx.beginPath(); ctx.moveTo(px, top - post * 1.5 - 12); ctx.lineTo(px + 11, top - post * 1.5 - 9); ctx.lineTo(px, top - post * 1.5 - 6); ctx.fill();
        }
      }
    } else {
      // Sharpened log top.
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(px - post / 2 - 1, top); ctx.lineTo(px, top - post * 0.8); ctx.lineTo(px + post / 2 + 1, top); ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.moveTo(px - post / 2, top); ctx.lineTo(px, top - post * 0.7); ctx.lineTo(px, top); ctx.fill();
    }
  }
  // Lintel (wood) or wall walk with battlements (stone) above the door.
  const ly = y - height * 0.78;
  ctx.fillStyle = shade; ctx.fillRect(x - half, ly - 1, half * 2, G.lintel + 2);
  ctx.fillStyle = face; ctx.fillRect(x - half, ly, half * 2, G.lintel);
  ctx.fillStyle = lit; ctx.fillRect(x - half, ly, half * 2, 1.6);
  if (!stone) {
    // A little shingle roof over the gate.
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
  } else {
    for (let cx = x - half + post / 2 + 3; cx < x + half - post / 2 - 3; cx += 7) {
      ctx.fillStyle = shade; ctx.fillRect(cx, ly - 4, 4, 4); ctx.fillStyle = lit; ctx.fillRect(cx, ly - 4, 4, 1.4);
    }
  }
  if (damage && stone) {
    // Cracks run down the towers once the wall is hurt.
    ctx.strokeStyle = col('bridgeDark', 1, 0.85); ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      const px = x + side * half - 2; const top = y - height + 4;
      ctx.moveTo(px, top); ctx.lineTo(px + 3, top + 7); ctx.lineTo(px - 1, top + 13); ctx.lineTo(px + 2, top + 20);
    }
    ctx.stroke();
  }
  if (hit > 0) {
    ctx.globalAlpha = THEME.hit.doorAlpha * Math.min(1, hit / CONFIG.fx.hitFlash); ctx.fillStyle = THEME.hit.door;
    ctx.beginPath(); ctx.moveTo(x - dw, y + 2); ctx.lineTo(x - dw, doorTop + dw * 0.5);
    ctx.quadraticCurveTo(x, doorTop - dw * 0.4, x + dw, doorTop + dw * 0.5); ctx.lineTo(x + dw, y + 2); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Torches on both posts: warm light at night. A gate broken open has lost its torches (NK-116).
  if (t > 0.05 && damage !== 'fire' && damage !== 'ruin') {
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

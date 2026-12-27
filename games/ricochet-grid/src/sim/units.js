// What units do in one tick: move on their path (most paths hang on the moving core), hit, shoot, burn.
import { CONFIG } from '../config.js';
import { emit } from './events.js';
import { eightPoint } from './state.js';
import { hurt } from './enemies.js';
import { value } from './mods.js';

const DT = 1 / CONFIG.tickRate;
const { w: W, h: H, top: TOP } = CONFIG.field; // TOP = upper edge of the field (the band of the numbers lies above it)
const PAUSE = CONFIG.ramPause * CONFIG.tickRate;
const MAX = CONFIG.tier.max;
/** Difference of two angles in (-π, π]. */
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function fire(state, x, y, ang, speed, dmg, pierce, slot) {
  const rt = state.rt;
  for (let i = 0; i < rt.shots.length; i++) {
    const s = rt.shots[i];
    if (s.alive) continue;
    s.alive = true; s.x = s.px = x; s.y = s.py = y;
    s.vx = Math.cos(ang) * speed; s.vy = Math.sin(ang) * speed;
    s.dmg = dmg; s.life = CONFIG.shotLife; s.pierce = pierce; s.last = -1; s.slot = slot;
    emit('shot', x, y, ang, slot);
    return;
  }
}

function wall(state, slot, x1, y1, x2, y2, dps, life) {
  const rt = state.rt, seg = rt.walls[rt.wallAt];
  rt.wallAt = (rt.wallAt + 1) % rt.walls.length;
  seg.x1 = x1; seg.y1 = y1; seg.x2 = x2; seg.y2 = y2;
  seg.born = rt.waveTick; seg.until = rt.waveTick + life * CONFIG.tickRate;
  seg.dmg = dps * (CONFIG.wall.check / CONFIG.tickRate); seg.slot = slot;
}

/** Squared distance of point p to the segment a–b. */
function segDist2(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = px - (ax + dx * t), qy = py - (ay + dy * t);
  return qx * qx + qy * qy;
}

/** Nearest living enemy to (x, y) within `range`, or null. */
function nearestTo(state, x, y, range) {
  const rt = state.rt;
  let near = null, best = range * range;
  for (let i = 0; i < rt.top; i++) {
    const e = rt.enemies[i];
    if (!e.alive) continue;
    const dx = e.x - x, dy = e.y - y, d2 = dx * dx + dy * dy;
    if (d2 < best) { best = d2; near = e; }
  }
  return near;
}

export function moveUnit(state, u, slot) {
  const def = CONFIG.units[u.type], me = state.rt.me;
  u.px = u.x; u.py = u.y;
  switch (def.path) {
    case 'orbit':
      u.oa += (u.spd / def.orbit) * DT;
      u.x = me.x + Math.cos(u.oa) * def.orbit; u.y = me.y + Math.sin(u.oa) * def.orbit;
      u.ang = u.oa + Math.PI / 2;
      break;
    case 'eight': { // constant speed along the curve: the angle advances by speed / |dP/dt|
      const dx = -Math.sin(u.oa) * def.eightW, dy = Math.cos(2 * u.oa) * def.eightH * 2;
      u.oa += (u.spd / Math.max(40, Math.hypot(dx, dy))) * DT;
      eightPoint(u, u.oa, me.x, me.y);
      break;
    }
    case 'lunge': { // out and back along `ha`; each time it is back at the core it picks the nearest enemy anew
      u.oa += (u.spd / def.out) * DT * 1.3;
      if (u.oa >= Math.PI) {
        u.oa -= Math.PI;
        const e = nearestTo(state, me.x, me.y, def.seek);
        u.ha = e ? Math.atan2(e.y - me.y, e.x - me.x) : u.ha + 2.4;
        u.wx = u.x; u.wy = u.y;
      }
      const s = Math.sin(u.oa) * def.out;
      u.x = me.x + Math.cos(u.ha) * s; u.y = me.y + Math.sin(u.ha) * s;
      u.ang = u.oa < Math.PI / 2 ? u.ha : u.ha + Math.PI;
      break;
    }
    case 'follow': { // beside the core, softly behind its steps, always looking at its target
      u.x += (me.x + def.side[0] - u.x) * def.ease; u.y += (me.y + def.side[1] - u.y) * def.ease;
      break;
    }
    case 'drift': {
      const dx = me.x - u.x, dy = me.y - u.y, d = Math.hypot(dx, dy), go = Math.min(u.spd * DT, Math.max(0, d - 30));
      if (d > 0) { u.x += (dx / d) * go; u.y += (dy / d) * go; }
      u.ang += 0.6 * DT;
      break;
    }
    default: {
      const side = advance(u, state.rt.inset);
      if (side >= 0) turnIn(u, me);
      u.ang = Math.atan2(u.vy, u.vx);
      if (side >= 0) {
        if (u.type === 'runner' && u.tier === MAX) u.hot = true;
        emit('bounce', touch.x, touch.y, side, slot);
      }
      return;
    }
  }
  if (u.y < TOP + def.r) u.y = TOP + def.r; // units that hang on the core slide along the upper edge of the field
}

/** Where the last advance() touched the frame. */
export const touch = { x: 0, y: 0 };

/** Moves a bouncer by one tick, the frame mirrors its course. Returns the edge it touched (0–3 = N E S W) or -1. */
export function advance(u, inset = 0) {
  const I = inset, r = CONFIG.units[u.type].r + I;
  let side = -1;
  u.x += u.vx * DT; u.y += u.vy * DT;
  // Far outside (the frame has just closed in) it only turns and flies back in.
  const sx = Math.abs(u.vx) * DT + 1e-6, sy = Math.abs(u.vy) * DT + 1e-6;
  if (u.x < r && u.vx < 0) { if (r - u.x < sx) u.x = 2 * r - u.x; u.vx = -u.vx; side = 3; touch.x = I; touch.y = u.y; }
  else if (u.x > W - r && u.vx > 0) { if (u.x - W + r < sx) u.x = 2 * (W - r) - u.x; u.vx = -u.vx; side = 1; touch.x = W - I; touch.y = u.y; }
  const top = Math.max(r, TOP + r - I); // the upper edge of the field is the lower edge of the band of the numbers
  if (u.y < top && u.vy < 0) { if (top - u.y < sy) u.y = 2 * top - u.y; u.vy = -u.vy; side = 0; touch.x = u.x; touch.y = Math.max(I, TOP); }
  else if (u.y > H - r && u.vy > 0) { if (u.y - H + r < sy) u.y = 2 * (H - r) - u.y; u.vy = -u.vy; side = 2; touch.x = u.x; touch.y = H - I; }
  return side;
}

/** After a bounce the course bends towards the core (a little beside it, left and right in turn). */
function turnIn(u, me) {
  const to = Math.atan2(me.y - u.y, me.x - u.x), miss = CONFIG.bounce.miss * u.dir;
  u.dir = -u.dir;
  const want = Math.atan2(me.y + Math.cos(to) * miss - u.y, me.x - Math.sin(to) * miss - u.x), now = Math.atan2(u.vy, u.vx);
  const a = now + wrap(want - now) * CONFIG.bounce.turn;
  u.vx = Math.cos(a) * u.spd; u.vy = Math.sin(a) * u.spd;
}

export function unitActs(state, u, slot) {
  const def = CONFIG.units[u.type], rt = state.rt, me = rt.me, top = u.tier === MAX;
  const twin = top && u.type === 'orbiter'; // a twin on the far side of the ring hits with its own pause (second half of hitAt)
  if (def.ram || def.cut) {
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive) continue;
      if (def.ram) {
        const reach = def.reach + e.r, dx = e.x - u.x, dy = e.y - u.y;
        if (dx * dx + dy * dy < reach * reach && rt.waveTick - e.hitAt[slot] >= PAUSE) {
          e.hitAt[slot] = rt.waveTick;
          u.dealt += hurt(state, e, def.ram * u.power * (u.hot ? CONFIG.chargedFactor : 1), def.path === 'orbit' ? u.oa : u.ang, def.knock);
          u.hot = false;
          continue;
        }
        if (!twin) continue;
        const tx = e.x - (2 * me.x - u.x), ty = e.y - (2 * me.y - u.y);
        if (tx * tx + ty * ty < reach * reach && rt.waveTick - e.hitAt[slot + CONFIG.slots] >= PAUSE) {
          e.hitAt[slot + CONFIG.slots] = rt.waveTick;
          u.dealt += hurt(state, e, def.ram * u.power, u.oa + Math.PI, def.knock);
        }
      } else { // weaver: the thread between unit and core cuts (★★★★: a mirrored second thread)
        if (rt.waveTick - e.hitAt[slot] < PAUSE) continue;
        const reach = e.r + CONFIG.cutWidth;
        if (segDist2(e.x, e.y, me.x, me.y, u.x, u.y) < reach * reach
          || (top && segDist2(e.x, e.y, me.x, me.y, 2 * me.x - u.x, 2 * me.y - u.y) < reach * reach)) {
          e.hitAt[slot] = rt.waveTick;
          u.dealt += hurt(state, e, def.cut * u.power, u.ang);
        }
      }
    }
  }
  u.cd -= DT;
  if (def.range) { // gunner: one shot at the nearest enemy
    const e = nearestTo(state, u.x, u.y, def.range);
    if (e) {
      u.ang = Math.atan2(e.y - u.y, e.x - u.x);
      if (u.cd <= 0) { u.cd = def.fireEvery / u.rate; fire(state, u.x, u.y, u.ang, def.shotSpeed, def.shot * u.power, top ? CONFIG.pierce : 0, slot); }
    }
  } else if (def.pulse && u.cd <= 0 && nearestTo(state, u.x, u.y, def.pulseRadius)) { // pulsar: a shock wave hits everything around it
    u.cd = def.pulseEvery / u.rate;
    const r2 = def.pulseRadius * def.pulseRadius;
    for (let i = 0, n = rt.top; i < n; i++) {
      const e = rt.enemies[i];
      if (!e.alive) continue;
      const dx = e.x - u.x, dy = e.y - u.y;
      if (dx * dx + dy * dy >= r2) continue;
      if (top) e.slowUntil = rt.waveTick + CONFIG.slowTime * CONFIG.tickRate;
      u.dealt += hurt(state, e, def.pulse * u.power, Math.atan2(dy, dx));
    }
    emit('pulse', u.x, u.y, def.pulseRadius, slot);
  }
  // Walls of light: the tracer always, the shuttle at ★★★★.
  if (def.burn && (u.type === 'tracer' || top) && rt.waveTick % CONFIG.wall.every === 0) {
    wall(state, slot, u.wx, u.wy, u.x, u.y, def.burn * u.power, def.wallLife * (top && u.type === 'tracer' ? 1.7 : 1));
    u.wx = u.x; u.wy = u.y;
  }
}

/** Glutkern: the core fires at the nearest enemy in its reach. */
export function coreFires(state) {
  const rt = state.rt, G = CONFIG.coreGun, me = rt.me;
  if (--rt.gunCd > 0) return;
  const e = nearestTo(state, me.x, me.y, G.range);
  if (!e) return;
  rt.gunCd = Math.round((G.every / (1 + value(rt.m, 'speed'))) * CONFIG.tickRate);
  fire(state, me.x, me.y, Math.atan2(e.y - me.y, e.x - me.x), G.speed, G.shot * (1 + G.growth * (state.wave - 1)) * (1 + value(rt.m, 'dmg')), 0, -1);
}

/** Walls of light and anchor fields burn every enemy that touches them (one burn per unit and check). */
export function burn(state) {
  const rt = state.rt;
  if (rt.waveTick % CONFIG.wall.check !== 0) return;
  for (let i = 0; i < rt.top; i++) rt.enemies[i].burnt = 0;
  for (let w = 0; w < rt.walls.length; w++) {
    const seg = rt.walls[w];
    if (seg.until <= rt.waveTick) continue;
    const bit = 1 << seg.slot;
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive || e.burnt & bit) continue;
      const reach = e.r + 4;
      if (segDist2(e.x, e.y, seg.x1, seg.y1, seg.x2, seg.y2) > reach * reach) continue;
      e.burnt |= bit;
      state.units[seg.slot].dealt += hurt(state, e, seg.dmg, Math.atan2(e.dy, e.dx) + Math.PI, 0, true);
    }
  }
  for (const u of state.units) {
    const def = CONFIG.units[u.type];
    if (!def.field || u.tier < MAX) continue;
    const r2 = def.field * def.field, dmg = def.fieldBurn * u.power * (CONFIG.wall.check / CONFIG.tickRate);
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive) continue;
      const dx = e.x - u.x, dy = e.y - u.y;
      if (dx * dx + dy * dy < r2) u.dealt += hurt(state, e, dmg, Math.atan2(dy, dx), 0, true);
    }
  }
}

export function moveShots(state) {
  const rt = state.rt;
  for (const s of rt.shots) {
    if (!s.alive) continue;
    s.px = s.x; s.py = s.y;
    s.x += s.vx * DT; s.y += s.vy * DT; s.life -= DT;
    if (s.x < 0 || s.y < TOP || s.x > W || s.y > H || s.life <= 0) { s.alive = false; continue; }
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive || i === s.last) continue;
      const dx = e.x - s.x, dy = e.y - s.y, reach = e.r + 5;
      if (dx * dx + dy * dy < reach * reach) {
        const took = hurt(state, e, s.dmg, Math.atan2(s.vy, s.vx), 6);
        if (s.slot >= 0) state.units[s.slot].dealt += took; // slot -1: the core itself shot (Glutkern)
        if (s.pierce > 0) { s.pierce--; s.last = i; } else { s.alive = false; break; }
      }
    }
  }
}

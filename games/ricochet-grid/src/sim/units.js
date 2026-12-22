// What units do in one tick: move on their path, hit, shoot, burn, collect.
import { CONFIG } from '../config.js';
import { emit } from './events.js';
import { lineReach, eightPoint, equip } from './state.js';
import { hurt } from './enemies.js';

const DT = 1 / CONFIG.tickRate;
const { w: W, h: H } = CONFIG.field;
const CX = W / 2, CY = H / 2;
const PAUSE = CONFIG.ramPause * CONFIG.tickRate;
const MAX = CONFIG.tier.max;

function fire(state, x, y, ang, speed, dmg, life, pierce) {
  const rt = state.rt;
  for (let i = 0; i < rt.shots.length; i++) {
    const s = rt.shots[i];
    if (s.alive) continue;
    s.alive = true; s.x = s.px = x; s.y = s.py = y;
    s.vx = Math.cos(ang) * speed; s.vy = Math.sin(ang) * speed;
    s.dmg = dmg; s.life = life; s.pierce = pierce; s.last = -1;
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

/** Adds light to the player (collected light is experience, too). */
export function gain(state, val, x, y, slot) {
  state.light += val;
  state.last.collected += val;
  state.stats.collected += val;
  state.xp += val;
  emit('collect', x, y, slot, val);
}

/** A unit touched the frame at edge `side` (0–3). */
function bounced(state, u, slot, side, x, y) {
  const rt = state.rt, shock = rt.m.bounceShock;
  emit('bounce', x, y, side, slot);
  if (u.type === 'runner' && u.tier === MAX) u.hot = true;
  if (shock) { // boost "Prallwelle": every bounce hurts what stands close
    const r2 = CONFIG.bounce.shockRadius * CONFIG.bounce.shockRadius;
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive) continue;
      const dx = e.x - u.x, dy = e.y - u.y;
      if (dx * dx + dy * dy < r2) hurt(state, e, shock, Math.atan2(dy, dx));
    }
    emit('pulse', u.x, u.y, CONFIG.bounce.shockRadius, slot);
  }
}

export function moveUnit(state, u, slot) {
  const def = CONFIG.units[u.type], rt = state.rt;
  u.px = u.x; u.py = u.y;
  // A Störer nearby takes most of the speed.
  let push = 1;
  // Flicked by the player: faster and harder until the push runs out.
  if (u.kick > 0) { push *= CONFIG.flick.speed; if (--u.kick === 0) equip(u, rt.m); }
  rt.jammed[slot] = 0;
  for (let j = 0; j < rt.jamN; j++) {
    const dx = rt.jams[j * 2] - u.x, dy = rt.jams[j * 2 + 1] - u.y;
    if (dx * dx + dy * dy < JAM2) { rt.jammed[slot] = 1; push *= CONFIG.jamShare; break; }
  }
  if (def.path === 'orbit') {
    u.oa += u.dir * (u.spd / u.orbit) * push * DT;
    u.x = CX + Math.cos(u.oa) * u.orbit;
    u.y = CY + Math.sin(u.oa) * u.orbit;
    u.ang = u.oa + u.dir * Math.PI / 2;
  } else if (def.path === 'line') {
    const I = rt.inset, reach = lineReach(u, I);
    u.s += u.dir * u.spd * push * DT;
    if (u.s * u.dir > reach) { // past the end of its axis (far past it when the frame has just closed in: then it only turns)
      if (u.s * u.dir - reach < u.spd * push * DT + 1e-6) u.s = u.dir * (2 * reach - Math.abs(u.s));
      u.dir = -u.dir;
      const ex = CX + Math.cos(u.ha) * -u.dir * reach, ey = CY + Math.sin(u.ha) * -u.dir * reach;
      const side = ey < I + def.r + 1 ? 0 : ey > H - I - def.r - 1 ? 2 : ex > CX ? 1 : 3;
      bounced(state, u, slot, side, side === 1 ? W - I : side === 3 ? I : ex, side === 0 ? I : side === 2 ? H - I : ey);
    }
    u.x = CX + Math.cos(u.ha) * u.s;
    u.y = CY + Math.sin(u.ha) * u.s;
    u.ang = u.dir > 0 ? u.ha : u.ha + Math.PI;
  } else if (def.path === 'eight') {
    // Constant speed along the curve: the angle advances by speed / |dP/dt|.
    const dx = -Math.sin(u.oa) * def.eightW, dy = Math.cos(2 * u.oa) * def.eightH * 2;
    u.oa += u.dir * (u.spd * push / Math.max(40, Math.hypot(dx, dy))) * DT;
    eightPoint(u, u.oa);
    if (u.dir < 0) u.ang += Math.PI;
  } else {
    const side = advance(u, state, push);
    if (side >= 0) bounced(state, u, slot, side, touch.x, touch.y);
    u.ang = Math.atan2(u.vy, u.vx);
  }
}
const JAM2 = CONFIG.enemies.jammer.jam * CONFIG.enemies.jammer.jam;

/** Where the last advance() touched something. */
export const touch = { x: 0, y: 0 };

/**
 * Moves a bouncer by one tick: the frame turns it back.
 * Returns the edge it touched (0–3 = N E S W) or -1. The path preview uses the same code.
 */
export function advance(u, state, push = 1) {
  const I = state.rt.inset, r = CONFIG.units[u.type].r + I;
  let side = -1;
  u.x += u.vx * push * DT; u.y += u.vy * push * DT;
  // A unit turns back at the frame. Far outside (the frame has just closed in) it only turns and flies back in.
  const sx = Math.abs(u.vx) * push * DT + 1e-6, sy = Math.abs(u.vy) * push * DT + 1e-6;
  if (u.x < r && u.vx < 0) { if (r - u.x < sx) u.x = 2 * r - u.x; u.vx = -u.vx; side = 3; touch.x = I; touch.y = u.y; }
  else if (u.x > W - r && u.vx > 0) { if (u.x - W + r < sx) u.x = 2 * (W - r) - u.x; u.vx = -u.vx; side = 1; touch.x = W - I; touch.y = u.y; }
  if (u.y < r && u.vy < 0) { if (r - u.y < sy) u.y = 2 * r - u.y; u.vy = -u.vy; side = 0; touch.x = u.x; touch.y = I; }
  else if (u.y > H - r && u.vy > 0) { if (u.y - H + r < sy) u.y = 2 * (H - r) - u.y; u.vy = -u.vy; side = 2; touch.x = u.x; touch.y = H - I; }
  return side;
}

export function unitActs(state, u, slot) {
  const def = CONFIG.units[u.type];
  const rt = state.rt, m = rt.m, top = u.tier === MAX;
  const sense = def.range || def.pulseRadius || 0;
  // Orbiter ★★★★: a twin on the far side of the ring hits with its own pause (second half of hitAt).
  const twin = top && u.type === 'orbiter';
  let nearest = null, best = sense * sense;
  for (let i = 0; i < rt.top; i++) {
    const e = rt.enemies[i];
    if (!e.alive) continue;
    const dx = e.x - u.x, dy = e.y - u.y, d2 = dx * dx + dy * dy;
    if (def.ram) {
      const reach = def.reach + e.r;
      if (d2 < reach * reach && rt.waveTick - e.hitAt[slot] >= PAUSE) {
        e.hitAt[slot] = rt.waveTick;
        hurt(state, e, def.ram * u.power * (u.hot ? CONFIG.chargedFactor : 1), u.ang);
        u.hot = false;
        continue;
      }
      if (twin) {
        const tx = e.x - (2 * CX - u.x), ty = e.y - (2 * CY - u.y);
        if (tx * tx + ty * ty < reach * reach && rt.waveTick - e.hitAt[slot + CONFIG.slots] >= PAUSE) {
          e.hitAt[slot + CONFIG.slots] = rt.waveTick;
          hurt(state, e, def.ram * u.power, u.ang + Math.PI);
          continue;
        }
      }
    }
    if (def.cut) { // weaver: the thread between unit and core cuts (★★★★: a mirrored second thread)
      const reach = e.r + CONFIG.cutWidth;
      const hit = segDist2(e.x, e.y, CX, CY, u.x, u.y) < reach * reach
        || (top && segDist2(e.x, e.y, CX, CY, 2 * CX - u.x, 2 * CY - u.y) < reach * reach);
      if (hit && rt.waveTick - e.hitAt[slot] >= PAUSE) {
        e.hitAt[slot] = rt.waveTick;
        hurt(state, e, def.cut * u.power, u.ang);
        continue;
      }
    }
    if (d2 < best) { best = d2; nearest = e; }
  }
  u.cd -= DT;
  if (def.range && u.cd <= 0 && nearest) { // gunner: one shot at the nearest enemy
    u.cd = def.fireEvery / u.rate;
    const ang = Math.atan2(nearest.y - u.y, nearest.x - u.x);
    fire(state, u.x, u.y, ang, def.shotSpeed, def.shot * u.power * u.shotMul, CONFIG.shotLife, top ? CONFIG.pierce : 0);
    emit('shot', u.x, u.y, ang, slot);
  } else if (def.pulse && u.cd <= 0 && nearest) { // pulsar: a shock wave hits everything around it
    u.cd = def.pulseEvery / u.rate;
    const r2 = sense * sense;
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive) continue;
      const dx = e.x - u.x, dy = e.y - u.y;
      if (dx * dx + dy * dy >= r2) continue;
      if (top) e.slowUntil = rt.waveTick + CONFIG.slowTime * CONFIG.tickRate;
      hurt(state, e, def.pulse * u.power, Math.atan2(dy, dx));
    }
    emit('pulse', u.x, u.y, sense, slot);
  }
  // Walls of light: the tracer always, the shuttle at ★★★★.
  if (rt.waveTick % CONFIG.wall.every === 0) {
    if (def.burn && (def.path !== 'line' || top)) {
      const jump = Math.abs(u.x - u.wx) + Math.abs(u.y - u.wy) > u.spd * DT * CONFIG.wall.every * 2.5;
      const life = def.wallLife * (top && u.type === 'tracer' ? 2 : 1);
      if (!jump) wall(state, slot, u.wx, u.wy, u.x, u.y, def.burn * u.power * u.burnMul, life);
    }
    u.wx = u.x; u.wy = u.y;
  }
  // Light on the path is collected in passing.
  const reach = CONFIG.collectRadius * (1 + (m.collect || 0)), cr = reach * reach;
  for (let i = 0; i < rt.shardTop; i++) {
    const s = rt.shards[i];
    if (!s.alive) continue;
    const dx = s.x - u.x, dy = s.y - u.y;
    if (dx * dx + dy * dy > cr) continue;
    s.alive = false;
    gain(state, s.val, s.x, s.y, slot);
  }
}

/** Glutkern: the core fires at the nearest enemy in its reach. */
export function coreFires(state) {
  const rt = state.rt, G = CONFIG.coreGun;
  if (--rt.gunCd > 0) return;
  let nearest = null, best = G.range * G.range;
  for (let i = 0; i < rt.top; i++) {
    const e = rt.enemies[i];
    if (!e.alive) continue;
    const dx = e.x - CX, dy = e.y - CY, d2 = dx * dx + dy * dy;
    if (d2 < best) { best = d2; nearest = e; }
  }
  if (!nearest) { rt.gunCd = 0; return; }
  const m = rt.m, ang = Math.atan2(nearest.y - CY, nearest.x - CX);
  rt.gunCd = Math.round((G.every / Math.max(0.2, 1 + (m.rate || 0))) * CONFIG.tickRate);
  const dmg = G.shot * (1 + G.growth * (state.wave - 1)) * Math.max(0.1, 1 + (m['dmg.all'] || 0)) * Math.max(0.1, 1 + (m.shot || 0));
  fire(state, CX, CY, ang, G.speed, dmg, CONFIG.shotLife, 0);
  emit('shot', CX, CY, ang, -1);
}

/** Walls of light and anchor fields burn every enemy that touches them (one burn per unit and check). */
export function burn(state) {
  const rt = state.rt;
  if (rt.waveTick % CONFIG.wall.check !== 0) return;
  for (let i = 0; i < rt.top; i++) {
    const e = rt.enemies[i], reach = e.alive ? CONFIG.enemies[e.type].erase : 0;
    e.burnt = 0;
    if (!reach) continue;
    // Löscher: every wall of light in its reach goes out.
    for (let w = 0; w < rt.walls.length; w++) {
      const seg = rt.walls[w];
      if (seg.until <= rt.waveTick) continue;
      const dx = (seg.x1 + seg.x2) / 2 - e.x, dy = (seg.y1 + seg.y2) / 2 - e.y;
      if (dx * dx + dy * dy < reach * reach) { seg.until = rt.waveTick; emit('erase', seg.x1, seg.y1, 0, 0); }
    }
  }
  for (let w = 0; w < rt.walls.length; w++) {
    const seg = rt.walls[w];
    if (seg.until <= rt.waveTick) continue;
    const bit = 1 << seg.slot;
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive || e.leap || e.burnt & bit) continue; // a Springer leaps over the wall
      const reach = e.r + 3;
      if (segDist2(e.x, e.y, seg.x1, seg.y1, seg.x2, seg.y2) > reach * reach) continue;
      e.burnt |= bit;
      hurt(state, e, seg.dmg, Math.atan2(e.dy, e.dx) + Math.PI, true);
    }
  }
  for (let k = 0; k < state.units.length; k++) {
    const u = state.units[k], def = CONFIG.units[u.type];
    if (!def.field || u.tier < MAX) continue;
    const r2 = def.field * def.field, dmg = def.fieldBurn * u.power * u.burnMul * (CONFIG.wall.check / CONFIG.tickRate);
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive) continue;
      const dx = e.x - u.x, dy = e.y - u.y;
      if (dx * dx + dy * dy < r2) hurt(state, e, dmg, Math.atan2(dy, dx), true);
    }
  }
}

export function moveShots(state) {
  const rt = state.rt;
  for (const s of rt.shots) {
    if (!s.alive) continue;
    s.px = s.x; s.py = s.y;
    s.x += s.vx * DT; s.y += s.vy * DT; s.life -= DT;
    if (s.x < 0 || s.y < 0 || s.x > W || s.y > H || s.life <= 0) s.alive = false;
    if (!s.alive) continue;
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive || i === s.last) continue;
      const dx = e.x - s.x, dy = e.y - s.y, reach = e.r + 5;
      if (dx * dx + dy * dy < reach * reach) {
        hurt(state, e, s.dmg, Math.atan2(s.vy, s.vx));
        if (s.pierce > 0) { s.pierce--; s.last = i; } else { s.alive = false; break; }
      }
    }
  }
}

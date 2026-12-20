// What units do in one tick: move on their path, hit, shoot, burn, collect.
import { CONFIG } from '../config.js';
import { emit } from './events.js';
import { lineReach, eightPoint, equip } from './state.js';
import { hurt } from './enemies.js';
import { random } from '../engine/rng.js';

const DT = 1 / CONFIG.tickRate;
const { w: W, h: H } = CONFIG.field;
const CX = W / 2, CY = H / 2;
const INWARD = [Math.PI / 2, Math.PI, -Math.PI / 2, 0]; // direction into the field per edge N E S W
const PAUSE = CONFIG.ramPause * CONFIG.tickRate;
const MAX = CONFIG.tier.max;

function fire(state, x, y, ang, speed, dmg, life, pierce, bounces) {
  const rt = state.rt;
  for (let i = 0; i < rt.shots.length; i++) {
    const s = rt.shots[i];
    if (s.alive) continue;
    s.alive = true; s.x = s.px = x; s.y = s.py = y;
    s.vx = Math.cos(ang) * speed; s.vy = Math.sin(ang) * speed;
    s.dmg = dmg; s.life = life; s.pierce = pierce; s.bounces = bounces; s.last = -1;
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

/** Adds light to the player (wager: light of this wave counts more; collected light is experience). */
export function gain(state, val, x, y, slot, xp = true) {
  const rt = state.rt;
  if (rt.lightMul > 1) { rt.lightBank += val * (rt.lightMul - 1); const extra = Math.floor(rt.lightBank); rt.lightBank -= extra; val += extra; }
  state.light += val;
  state.last.collected += val;
  state.stats.collected += val;
  if (xp) state.xp += val;
  emit('collect', x, y, slot, val);
}

/** A unit touched the frame at edge `side` (0–3), mirror wall `wall` (side 4) or the inner ring (side 5). */
function bounced(state, u, slot, side, x, y, wall) {
  const def = CONFIG.units[u.type];
  const rt = state.rt, m = rt.m;
  emit('bounce', x, y, side, slot);
  if (side > 3) emit('wall', x, y, side, wall); // the wave runs along the wall or the ring, not along the frame
  if (u.type === 'runner' && u.tier === MAX) u.hot = true;
  if (def.tags.includes('abprall')) { // modules with the keyword "Abprall" answer every bounce
    if (m.bounceBoost) u.boost = CONFIG.bounce.boostTime * CONFIG.tickRate;
    if (m.stack && rt.stacks[slot] < CONFIG.bounce.stackMax) rt.stacks[slot]++;
    if (m.twin) { // Zwillingsfunke: two sparks fly on, left and right of the new course
      const B = CONFIG.bounce, ang = def.path === 'line' ? u.ang + Math.PI : Math.atan2(u.vy, u.vx);
      for (let k = -1; k <= 1; k += 2) fire(state, u.x, u.y, ang + k * B.twinSpread, B.twinSpeed, m.twin * u.power * u.shotMul, B.twinLife, 0, 0);
    }
    if (m.dynamo && ++rt.bounces % CONFIG.bounce.dynamoEvery === 0) gain(state, m.dynamo, u.x, u.y, slot, false);
    if (m.bounceShock) {
      const r2 = CONFIG.bounce.shockRadius * CONFIG.bounce.shockRadius;
      for (let i = 0; i < rt.top; i++) {
        const e = rt.enemies[i];
        if (!e.alive) continue;
        const dx = e.x - u.x, dy = e.y - u.y;
        if (dx * dx + dy * dy < r2) hurt(state, e, m.bounceShock, Math.atan2(dy, dx));
      }
      emit('pulse', u.x, u.y, CONFIG.bounce.shockRadius, slot);
    }
  }
  if (def.fan) { // splitter: a fan of splinters back into the field
    for (let i = 0; i < def.fan; i++) {
      const ang = (side < 4 ? INWARD[side] : Math.atan2(u.vy, u.vx)) + def.fanSpread * (i / (def.fan - 1) - 0.5);
      fire(state, u.x, u.y, ang, def.shotSpeed, def.shot * u.power * u.shotMul, def.shotLife, m.pierce || 0, u.tier === MAX ? 1 : 0);
    }
  }
}

export function moveUnit(state, u, slot) {
  const def = CONFIG.units[u.type], rt = state.rt;
  u.px = u.x; u.py = u.y;
  // Schwungrad: a short push after every bounce. A Störer nearby takes most of the speed.
  let push = u.boost > 0 ? (u.boost--, 1 + rt.m.bounceBoost) : 1;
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
    if (side >= 0) bounced(state, u, slot, side, touch.x, touch.y, touch.wall);
    u.ang = Math.atan2(u.vy, u.vx);
  }
}
const JAM2 = CONFIG.enemies.jammer.jam * CONFIG.enemies.jammer.jam;

/** Where the last advance() touched something. */
export const touch = { x: 0, y: 0, wall: 0 };

/**
 * Moves a bouncer by one tick: frame, mirror walls and the inner ring turn it back.
 * Returns what it touched (0–3 frame edge N E S W, 4 mirror wall, 5 inner ring) or -1. The path preview uses the same code.
 */
export function advance(u, state, push = 1) {
  const I = state.rt.inset, r = CONFIG.units[u.type].r + I, ox = u.x, oy = u.y;
  let side = -1;
  const curve = state.rt.m.curve;
  if (curve) { // module "Kurve": the course turns a little every tick
    const c = Math.cos(curve * push * DT), s = Math.sin(curve * push * DT), vx = u.vx * c - u.vy * s;
    u.vy = u.vx * s + u.vy * c; u.vx = vx;
  }
  u.x += u.vx * push * DT; u.y += u.vy * push * DT;
  // A unit turns back at the frame. Far outside (the frame has just closed in) it only turns and flies back in.
  const sx = Math.abs(u.vx) * push * DT + 1e-6, sy = Math.abs(u.vy) * push * DT + 1e-6;
  if (u.x < r && u.vx < 0) { if (r - u.x < sx) u.x = 2 * r - u.x; u.vx = -u.vx; side = 3; touch.x = I; touch.y = u.y; }
  else if (u.x > W - r && u.vx > 0) { if (u.x - W + r < sx) u.x = 2 * (W - r) - u.x; u.vx = -u.vx; side = 1; touch.x = W - I; touch.y = u.y; }
  if (u.y < r && u.vy < 0) { if (r - u.y < sy) u.y = 2 * r - u.y; u.vy = -u.vy; side = 0; touch.x = u.x; touch.y = I; }
  else if (u.y > H - r && u.vy > 0) { if (u.y - H + r < sy) u.y = 2 * (H - r) - u.y; u.vy = -u.vy; side = 2; touch.x = u.x; touch.y = H - I; }
  for (let b = 0; b < state.bands.length; b++) {
    const band = state.bands[b], ang = band.a * CONFIG.band.step, tx = Math.cos(ang), ty = Math.sin(ang);
    const d0 = (oy - band.y) * tx - (ox - band.x) * ty, d1 = (u.y - band.y) * tx - (u.x - band.x) * ty; // signed distance to the wall line
    if (d0 * d1 >= 0) continue;
    const f = d0 / (d0 - d1), px = ox + (u.x - ox) * f, py = oy + (u.y - oy) * f;
    if (Math.abs((px - band.x) * tx + (py - band.y) * ty) > CONFIG.band.len / 2) continue;
    // Mirror position and speed at the wall (normal = (-ty, tx)).
    u.x += 2 * d1 * ty; u.y -= 2 * d1 * tx;
    const vn = u.vy * tx - u.vx * ty;
    u.vx += 2 * vn * ty; u.vy -= 2 * vn * tx;
    side = 4; touch.x = px; touch.y = py; touch.wall = b;
  }
  if (state.rt.m.innerRing) {
    const R = CONFIG.innerRing, d0 = Math.hypot(ox - CX, oy - CY), d1 = Math.hypot(u.x - CX, u.y - CY);
    if ((d0 - R) * (d1 - R) < 0) { // crossed the ring: back to where it was, speed mirrored at the ring
      const nx = (u.x - CX) / (d1 || 1), ny = (u.y - CY) / (d1 || 1), vn = u.vx * nx + u.vy * ny;
      u.vx -= 2 * vn * nx; u.vy -= 2 * vn * ny;
      u.x = ox; u.y = oy;
      side = 5; touch.x = CX + nx * R; touch.y = CY + ny * R;
    }
  }
  return side;
}

export function unitActs(state, u, slot) {
  const def = CONFIG.units[u.type];
  const rt = state.rt, m = rt.m, top = u.tier === MAX;
  // Tree node "Zielsuche": every bouncer without a nose of its own looks a short way for prey.
  const homing = m.homing && def.path === 'bounce' && !def.seek ? m.homing : 0;
  const far = 1 + (m.range || 0), pulseR = def.pulseRadius ? def.pulseRadius * (1 + (m.pulseR || 0)) : 0;
  const sense = def.range * far || pulseR || (def.seek ? def.seek * (top ? 2 : 1) : homing ? CONFIG.homingReach : 0);
  // Orbiter IV: a twin on the far side of the ring hits with its own pause (second half of hitAt).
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
        // Aufladung: every bounce since the last blow makes this one harder.
        hurt(state, e, def.ram * u.power * (u.hot ? CONFIG.chargedFactor : 1) * (1 + (m.stack || 0) * rt.stacks[slot]), u.ang);
        u.hot = false; rt.stacks[slot] = 0;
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
    if (def.cut) { // weaver: the thread between unit and core cuts (IV: a mirrored second thread)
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
    // Echo: some shots fall twice (the second one a little to the side).
    for (let k = m.echo && random(state) < m.echo ? 1 : 0; k >= 0; k--) {
      fire(state, u.x, u.y, ang + k * 0.12, def.shotSpeed, def.shot * u.power * u.shotMul, CONFIG.shotLife * far, (top ? CONFIG.pierce : 0) + (m.pierce || 0), 0);
    }
    emit('shot', u.x, u.y, ang, slot);
  } else if (def.pulse && u.cd <= 0 && nearest) { // pulsar: a shock wave hits everything around it
    u.cd = def.pulseEvery / u.rate;
    const r2 = pulseR * pulseR;
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive) continue;
      const dx = e.x - u.x, dy = e.y - u.y;
      if (dx * dx + dy * dy >= r2) continue;
      if (top) e.slowUntil = rt.waveTick + CONFIG.slowTime * CONFIG.tickRate;
      hurt(state, e, def.pulse * u.power, Math.atan2(dy, dx));
    }
    emit('pulse', u.x, u.y, pulseR, slot);
  } else if (def.beam && u.cd <= 0) { // lancer: a beam along its way, through everything (it waits for a target)
    let any = false;
    for (let dir = 0; dir < (top ? 2 : 1); dir++) {
      const len = def.beamLen * far, ang = u.ang + dir * Math.PI, bx = u.x + Math.cos(ang) * len, by = u.y + Math.sin(ang) * len;
      let hits = 0;
      for (let i = 0; i < rt.top; i++) {
        const e = rt.enemies[i];
        if (!e.alive) continue;
        const reach = e.r + CONFIG.beamWidth;
        if (segDist2(e.x, e.y, u.x, u.y, bx, by) < reach * reach) { hits++; hurt(state, e, def.beam * u.power * u.shotMul, ang); }
      }
      if (hits) { any = true; emit('beam', u.x, u.y, ang, len); }
    }
    if (any) u.cd = def.beamEvery / u.rate;
  }
  if ((def.seek || homing) && nearest && best < (def.seek ? sense * sense : CONFIG.homingReach * CONFIG.homingReach)) {
    // Hunter (and every bouncer with "Zielsuche"): turns towards its prey, but only so fast.
    const want = Math.atan2(nearest.y - u.y, nearest.x - u.x);
    let diff = want - Math.atan2(u.vy, u.vx);
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const step = (def.seek ? def.turn * (top ? 2 : 1) : homing) * DT, turn = diff > step ? step : diff < -step ? -step : diff;
    const c = Math.cos(turn), s = Math.sin(turn), vx = u.vx * c - u.vy * s;
    u.vy = u.vx * s + u.vy * c; u.vx = vx;
  }
  // Walls of light: the tracer always, the shuttle at tier IV, every bouncer with the module "Nachbild".
  if (rt.waveTick % CONFIG.wall.every === 0) {
    const own = def.burn && (def.path !== 'line' || top), after = !own && m.afterimage && def.tags.includes('abprall');
    if (own || after) {
      const jump = Math.abs(u.x - u.wx) + Math.abs(u.y - u.wy) > u.spd * DT * CONFIG.wall.every * 2.5;
      const life = own ? def.wallLife * (top && u.type === 'tracer' ? 2 : 1) * (1 + (m.wallLife || 0)) : CONFIG.bounce.afterLife;
      if (!jump) wall(state, slot, u.wx, u.wy, u.x, u.y, (own ? def.burn * u.power : m.afterimage) * u.burnMul, life);
    }
    u.wx = u.x; u.wy = u.y;
  }
  // Light on the path is collected in passing. The collector reaches far and adds a share on top.
  const reach = (def.collect || CONFIG.collectRadius) * (1 + (m.collect || 0)), cr = reach * reach;
  for (let i = 0; i < rt.shardTop; i++) {
    const s = rt.shards[i];
    if (!s.alive) continue;
    const dx = s.x - u.x, dy = s.y - u.y;
    if (dx * dx + dy * dy > cr) continue;
    s.alive = false;
    let val = s.val;
    if (def.bonus) { u.bank += val * def.bonus[u.tier - 1]; const extra = Math.floor(u.bank); u.bank -= extra; val += extra; }
    gain(state, val, s.x, s.y, slot);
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
  fire(state, CX, CY, ang, G.speed, dmg, CONFIG.shotLife, m.pierce || 0, 0);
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
  const slow = (rt.m.wallSlow || 0) * CONFIG.tickRate;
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
      if (slow) e.slowUntil = rt.waveTick + slow; // Zunder: the wall holds on to what it burns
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
    if (s.x < 0 || s.y < 0 || s.x > W || s.y > H) {
      if (s.bounces > 0) { // splitter IV: one bounce off the frame
        s.bounces--;
        if (s.x < 0 || s.x > W) { s.vx = -s.vx; s.x = s.x < 0 ? -s.x : 2 * W - s.x; }
        if (s.y < 0 || s.y > H) { s.vy = -s.vy; s.y = s.y < 0 ? -s.y : 2 * H - s.y; }
        s.life += 0.5;
      } else s.alive = false;
    }
    if (s.life <= 0) s.alive = false;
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

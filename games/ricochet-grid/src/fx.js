// Effects that live outside the game state: trails, frame ripples, splinters, flying light.
// The sim reports events through sim/events.js; this module turns them into short-lived visuals.
// All pools have a fixed size (ART.md: never more than 400 particles).
import { CONFIG } from './config.js';

export const TRAIL = 54;          // ticks of trail per unit (0.9 s)
const PARTS = 400, RIPPLES = 24, FLIES = 64, NUMS = 10;
const SLOTS = CONFIG.slots;        // index SLOTS = the core (light it pulls in at the end of a wave)
export const NUM_TIME = 0.6;       // seconds a number needs to fly to the counter
const CX = CONFIG.field.w / 2, CY = CONFIG.field.h / 2;
const INWARD = [Math.PI / 2, Math.PI, -Math.PI / 2, 0]; // direction into the field per edge N E S W

export function createFx() {
  const fx = {
    trail: new Float32Array(CONFIG.slots * TRAIL * 2),
    trailHead: 0, trailCount: 0,
    ripples: Array.from({ length: RIPPLES }, () => ({ t: 9, x: 0, y: 0, side: 0, wall: 0 })), rippleAt: 0,
    parts: Array.from({ length: PARTS }, () => ({ life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, kind: 0 })), partAt: 0,
    flies: Array.from({ length: FLIES }, () => ({ t: 9, x: 0, y: 0, slot: 0 })), flyAt: 0,
    pulses: Array.from({ length: 8 }, () => ({ t: 9, x: 0, y: 0, r: 0 })), pulseAt: 0,
    beams: Array.from({ length: 8 }, () => ({ t: 9, x: 0, y: 0, ang: 0, len: 0 })), beamAt: 0,
    freeze: 0,          // seconds the picture stands still (boss falls)
    blast: 9,           // seconds since the core pulse went off
    denied: 9,          // seconds since the player wanted a flick without focus
    boom: 9, boomX: 0, boomY: 0,
    ring: 9,            // seconds since the wave-start ring left the core
    coreHit: 9,         // seconds since the core was hit
    hitAng: 0,
    lost: 9,
    gained: 0,          // light collected since the HUD last looked (for the counter pulse)
    thin: false,        // true at 2× speed: half the particles
    inset: 0,           // how far the frame has closed in (eased towards state.rt.inset)
    // Collected light flies to the counter as a number: light of one unit within a short moment becomes one number.
    nums: Array.from({ length: NUMS }, () => ({ t: 9, x: 0, y: 0, val: 0 })), numAt: 0,
    acc: new Float32Array(SLOTS + 1), accT: new Float32Array(SLOTS + 1), accX: new Float32Array(SLOTS + 1), accY: new Float32Array(SLOTS + 1),
    mergeT: 9, mergeSlot: -1, mergeUp: false,   // a part was bought: two signs pull into one, a ring runs out at a new tier
  };

  function burst(n, x, y, ang, spread, lo, hi, kind, life) {
    if (fx.thin) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const p = fx.parts[fx.partAt];
      fx.partAt = (fx.partAt + 1) % PARTS;
      const a = ang + (Math.random() - 0.5) * spread, v = lo + Math.random() * (hi - lo);
      p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
      p.max = p.life = life * (0.7 + Math.random() * 0.6); p.kind = kind;
    }
  }

  /** Listener for sim/events.js. Particle kind 0 = ember, 1 = ion, 2 = volt, 3 = rose. */
  fx.on = (kind, x, y, a, b) => {
    switch (kind) {
      case 'bounce': {
        if (a > 3) break; // a mirror wall or the inner ring: 'wall' follows with the wall itself
        const r = fx.ripples[fx.rippleAt];
        fx.rippleAt = (fx.rippleAt + 1) % RIPPLES;
        r.t = 0; r.x = x; r.y = y; r.side = a;
        burst(3, x, y, INWARD[a], 1.6, 60, 200, 1, 0.25);
        break;
      }
      case 'wall': { // a = 4: mirror wall `b` · a = 5: inner ring. The wave runs along the wall, sparks fly to all sides.
        const r = fx.ripples[fx.rippleAt];
        fx.rippleAt = (fx.rippleAt + 1) % RIPPLES;
        r.t = 0; r.x = x; r.y = y; r.side = a; r.wall = b;
        burst(3, x, y, 0, Math.PI * 2, 60, 200, 1, 0.25);
        break;
      }
      case 'hit': burst(2, x, y, a, 1.2, 80, 220, 0, 0.18); break;
      case 'kill': burst(7 + Math.min(5, b / 5 | 0), x, y, a, 1.5, 120, 460, 0, 0.36); break;
      case 'coreHit': // the frame flashes, the struck side of the integrity ring breaks into splinters
        fx.coreHit = 0; fx.hitAng = a; burst(8, x, y, a, 2.4, 80, 260, 0, 0.4);
        burst(5, CX + Math.cos(a) * 46, CY + Math.sin(a) * 46, a, 1.8, 60, 220, 0, 0.35);
        break;
      case 'collect': case 'sweep': {
        const f = fx.flies[fx.flyAt];
        fx.flyAt = (fx.flyAt + 1) % FLIES;
        f.t = 0; f.x = x; f.y = y; f.slot = kind === 'sweep' ? -1 : a;
        const k = kind === 'sweep' || a < 0 ? SLOTS : a;
        if (fx.acc[k] === 0) fx.accT[k] = 0.25;
        fx.acc[k] += b; fx.accX[k] = kind === 'sweep' ? CX : x; fx.accY[k] = kind === 'sweep' ? CY : y;
        break;
      }
      case 'pulse': { const p = fx.pulses[fx.pulseAt]; fx.pulseAt = (fx.pulseAt + 1) % 8; p.t = 0; p.x = x; p.y = y; p.r = a; break; }
      case 'beam': { const b2 = fx.beams[fx.beamAt]; fx.beamAt = (fx.beamAt + 1) % 8; b2.t = 0; b2.x = x; b2.y = y; b2.ang = a; b2.len = b; break; }
      case 'shielded': burst(10, x, y, a, 2.6, 100, 300, 1, 0.3); break;
      case 'block': burst(3, x, y, a + Math.PI, 1.4, 120, 260, 1, 0.16); break;
      case 'bossStop': burst(14, x, y, INWARD[a], 2.2, 80, 300, 3, 0.4); break;
      case 'bossDown': fx.freeze = 0.09; fx.boom = 0; fx.boomX = x; fx.boomY = y; burst(70, x, y, 0, Math.PI * 2, 100, 620, 3, 0.9); break;
      case 'flick': { // a flicked unit leaves a ring and a fan of sparks along its new course
        const p = fx.pulses[fx.pulseAt]; fx.pulseAt = (fx.pulseAt + 1) % 8; p.t = 0; p.x = x; p.y = y; p.r = 80;
        burst(14, x, y, a, 0.7, 260, 760, 1, 0.35);
        break;
      }
      case 'corePulse': fx.blast = 0; burst(36, x, y, 0, Math.PI * 2, 300, 900, 1, 0.45); break;
      case 'waveStart': fx.ring = 0; fx.trailCount = 0; fx.inset = 0; break;
      case 'revive': fx.ring = 0; burst(40, x, y, 0, Math.PI * 2, 120, 520, 1, 0.7); break;
      case 'steal': burst(4, x, y, 0, Math.PI * 2, 40, 140, 2, 0.3); break;
      case 'stolen': burst(8, x, y, 0, Math.PI * 2, 60, 200, 2, 0.4); break;
      case 'shrink': fx.boom = 0; fx.boomX = x; fx.boomY = y; fx.coreHit = 0.12; break; // the frame flashes, no jolt
      case 'lost': fx.lost = 0; burst(60, x, y, 0, Math.PI * 2, 80, 520, 1, 0.9); break;
    }
  };

  /** Once per sim tick: remember where every unit is (ring buffer). */
  fx.tick = (state) => {
    const base = fx.trailHead * 2;
    for (let i = 0; i < state.units.length; i++) {
      fx.trail[i * TRAIL * 2 + base] = state.units[i].x;
      fx.trail[i * TRAIL * 2 + base + 1] = state.units[i].y;
    }
    fx.trailHead = (fx.trailHead + 1) % TRAIL;
    if (fx.trailCount < TRAIL) fx.trailCount++;
    fx.inset += (state.rt.inset - fx.inset) * 0.1;
  };

  /** Once per frame with real seconds. */
  fx.update = (dt) => {
    fx.ring += dt; fx.coreHit += dt; fx.lost += dt;
    for (const r of fx.ripples) r.t += dt;
    for (const f of fx.flies) f.t += dt;
    for (const p of fx.pulses) p.t += dt;
    for (const b of fx.beams) b.t += dt;
    fx.boom += dt; fx.mergeT += dt; fx.blast += dt; fx.denied += dt;
    for (let k = 0; k <= SLOTS; k++) { // a moment after the first piece: one number for all of it
      if (fx.acc[k] === 0 || (fx.accT[k] -= dt) > 0) continue;
      const n = fx.nums[fx.numAt];
      fx.numAt = (fx.numAt + 1) % NUMS;
      if (n.t < NUM_TIME) fx.gained += n.val; // an old number that is still on its way arrives at once
      n.t = 0; n.x = fx.accX[k]; n.y = fx.accY[k]; n.val = fx.acc[k]; fx.acc[k] = 0;
    }
    for (const n of fx.nums) {
      if (n.t >= NUM_TIME) continue;
      n.t += dt;
      if (n.t >= NUM_TIME) fx.gained += n.val; // arrived: the counter jumps
    }
    for (const p of fx.parts) {
      if (p.life <= 0) continue;
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.94; p.vy *= 0.94;
    }
  };

  fx.reset = () => {
    fx.trailCount = 0; fx.ring = fx.coreHit = fx.lost = 9; fx.gained = 0;
    for (const p of fx.parts) p.life = 0;
    for (const r of fx.ripples) r.t = 9;
    for (const f of fx.flies) f.t = 9;
    for (const p of fx.pulses) p.t = 9;
    for (const b of fx.beams) b.t = 9;
    fx.boom = 9; fx.freeze = 0; fx.inset = 0; fx.mergeT = 9; fx.blast = fx.denied = 9;
    for (const n of fx.nums) n.t = 9;
    fx.acc.fill(0);
  };
  /** A part went into the unit in `slot` (`up` = it reached a new tier). */
  fx.merge = (slot, up) => { fx.mergeT = 0; fx.mergeSlot = slot; fx.mergeUp = up; };
  fx.core = { x: CX, y: CY };
  return fx;
}

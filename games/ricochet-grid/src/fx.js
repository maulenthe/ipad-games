// Effects that live outside the game state: trails, frame ripples, splinters, flying light.
// The sim reports events through sim/events.js; this module turns them into short-lived visuals.
// All pools have a fixed size (ART.md: never more than 400 particles).
import { CONFIG } from './config.js';

export const TRAIL = 36;          // ticks of trail per unit (0.6 s)
const PARTS = 400, RIPPLES = 24, FLIES = 64;
const CX = CONFIG.field.w / 2, CY = CONFIG.field.h / 2;
const INWARD = [Math.PI / 2, Math.PI, -Math.PI / 2, 0]; // direction into the field per edge N E S W

export function createFx() {
  const fx = {
    trail: new Float32Array(CONFIG.slots * TRAIL * 2),
    trailHead: 0, trailCount: 0,
    ripples: Array.from({ length: RIPPLES }, () => ({ t: 9, x: 0, y: 0, side: 0 })), rippleAt: 0,
    parts: Array.from({ length: PARTS }, () => ({ life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, kind: 0 })), partAt: 0,
    flies: Array.from({ length: FLIES }, () => ({ t: 9, x: 0, y: 0, slot: 0 })), flyAt: 0,
    pulses: Array.from({ length: 8 }, () => ({ t: 9, x: 0, y: 0, r: 0 })), pulseAt: 0,
    beams: Array.from({ length: 8 }, () => ({ t: 9, x: 0, y: 0, ang: 0, len: 0 })), beamAt: 0,
    freeze: 0,          // seconds the picture stands still (boss falls)
    boom: 9, boomX: 0, boomY: 0,
    ring: 9,            // seconds since the wave-start ring left the core
    coreHit: 9,         // seconds since the core was hit
    hitAng: 0,
    lost: 9,
    gained: 0,          // light collected since the HUD last looked (for the counter pulse)
    thin: false,        // true at 2× speed: half the particles
    inset: 0,           // how far the frame has closed in (eased towards state.rt.inset)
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
        const r = fx.ripples[fx.rippleAt];
        fx.rippleAt = (fx.rippleAt + 1) % RIPPLES;
        r.t = 0; r.x = x; r.y = y; r.side = a;
        burst(3, x, y, INWARD[a], 1.6, 60, 200, 1, 0.25);
        break;
      }
      case 'hit': burst(2, x, y, a, 1.2, 80, 220, 0, 0.18); break;
      case 'kill': burst(6 + Math.min(4, b / 4 | 0), x, y, a, 1.5, 90, 340, 0, 0.3); break;
      case 'coreHit': fx.coreHit = 0; fx.hitAng = a; burst(8, x, y, a, 2.4, 80, 260, 0, 0.4); break;
      case 'collect': case 'sweep': {
        const f = fx.flies[fx.flyAt];
        fx.flyAt = (fx.flyAt + 1) % FLIES;
        f.t = 0; f.x = x; f.y = y; f.slot = kind === 'sweep' ? -1 : a;
        if (kind === 'collect') fx.gained += b;
        break;
      }
      case 'pulse': { const p = fx.pulses[fx.pulseAt]; fx.pulseAt = (fx.pulseAt + 1) % 8; p.t = 0; p.x = x; p.y = y; p.r = a; break; }
      case 'beam': { const b2 = fx.beams[fx.beamAt]; fx.beamAt = (fx.beamAt + 1) % 8; b2.t = 0; b2.x = x; b2.y = y; b2.ang = a; b2.len = b; break; }
      case 'shielded': burst(10, x, y, a, 2.6, 100, 300, 1, 0.3); break;
      case 'block': burst(3, x, y, a + Math.PI, 1.4, 120, 260, 1, 0.16); break;
      case 'bossStop': burst(14, x, y, INWARD[a], 2.2, 80, 300, 3, 0.4); break;
      case 'bossDown': fx.freeze = 0.09; fx.boom = 0; fx.boomX = x; fx.boomY = y; burst(70, x, y, 0, Math.PI * 2, 100, 620, 3, 0.9); break;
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
    fx.boom += dt;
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
    fx.boom = 9; fx.freeze = 0; fx.inset = 0;
  };
  fx.core = { x: CX, y: CY };
  return fx;
}

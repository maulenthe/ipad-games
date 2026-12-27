// Effects that live outside the game state: trails, frame ripples, splinters, flying light.
// The sim reports events through sim/events.js; this module turns them into short-lived visuals.
// All pools have a fixed size (ART.md: never more than 400 particles).
import { CONFIG } from './config.js';

export const TRAIL = 60;          // ticks of trail per unit (1 s)
const PARTS = 400, RIPPLES = 24, FLIES = 64, DMGS = 6;
const F = CONFIG.feel;
export const CORE_TRAIL = CONFIG.slots;  // index of the core in the trail buffer
export const DMG_TIME = 0.55;      // seconds a number splinter of a heavy blow stays
export const HIT_TIME = 1.1;       // seconds the number of a hit on the core stays (`own`)
const CX = CONFIG.field.w / 2, CY = CONFIG.field.h / 2;
const INWARD = [Math.PI / 2, Math.PI, -Math.PI / 2, 0]; // direction into the field per edge N E S W
/** Particle colours: 0 ember · 1 ion · 2 volt · 3 rose. */
export const EMBER = 0, ION = 1, VOLT = 2, ROSE = 3;

export function createFx() {
  const fx = {
    trail: new Float32Array((CONFIG.slots + 1) * TRAIL * 2),
    trailHead: 0, trailCount: 0,
    ripples: Array.from({ length: RIPPLES }, () => ({ t: 9, x: 0, y: 0, side: 0, slot: 0 })), rippleAt: 0,
    parts: Array.from({ length: PARTS }, () => ({ life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, kind: 0 })), partAt: 0,
    flies: Array.from({ length: FLIES }, () => ({ t: 9, x: 0, y: 0 })), flyAt: 0, // light that flies home at the end of a wave
    pulses: Array.from({ length: 8 }, () => ({ t: 9, x: 0, y: 0, r: 0, slot: 0 })), pulseAt: 0,
    freeze: 0,          // seconds the picture stands still (only when a boss falls)
    sinceNum: 9,        // seconds since the last number splinter
    joltT: 9, joltLen: 1, joltAmp: 0, joltAng: 0, // the picture is pushed `joltAmp` px towards `joltAng`, fading over `joltLen` s
    warnT: 9,           // a boss is about to arrive
    dmgs: Array.from({ length: DMGS }, () => ({ t: 9, x: 0, y: 0, text: '', own: false, kind: -1, bolt: false })), dmgAt: 0,
    byKind: -1, byBolt: false, // who hit the core last (index into CONFIG.enemies, or its bolt)
    boom: 9, boomX: 0, boomY: 0,
    ring: 9,            // seconds since the wave-start ring left the core
    took: 9,            // seconds since the core took light (it flashes gold)
    coreHit: 9,         // seconds since the core was hit
    x: CX, y: CY,       // where the core was at the last event of its own (start, hit, end)
    finale: 9, finaleWon: false, finaleOn: false, // seconds since the run ended (the end scene), and how
    gained: 0,          // light collected since the HUD last looked (for the counter pulse)
    inset: 0,           // how far the frame has closed in (eased towards state.rt.inset)
  };

  function burst(n, x, y, ang, spread, lo, hi, kind, life) {
    for (let i = 0; i < n; i++) {
      const p = fx.parts[fx.partAt];
      fx.partAt = (fx.partAt + 1) % PARTS;
      const a = ang + (Math.random() - 0.5) * spread, v = lo + Math.random() * (hi - lo);
      p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
      p.max = p.life = life * (0.7 + Math.random() * 0.6); p.kind = kind;
    }
  }
  const ALL = Math.PI * 2;
  function jolt(kind, ang) { const [amp, len] = F.jolt[kind]; fx.joltT = 0; fx.joltAmp = amp; fx.joltLen = len; fx.joltAng = ang; }
  const num = (x, y, text, own) => { const n = fx.dmgs[fx.dmgAt]; fx.dmgAt = (fx.dmgAt + 1) % DMGS; n.t = 0; n.x = x; n.y = y; n.text = text; n.own = own; n.kind = own ? fx.byKind : -1; n.bolt = own && fx.byBolt; };
  const pulse = (x, y, r, slot) => { const p = fx.pulses[fx.pulseAt]; fx.pulseAt = (fx.pulseAt + 1) % 8; p.t = 0; p.x = x; p.y = y; p.r = r; p.slot = slot; };

  /** Listener for sim/events.js. */
  fx.on = (kind, x, y, a, b) => {
    switch (kind) {
      case 'bounce': {
        const r = fx.ripples[fx.rippleAt];
        fx.rippleAt = (fx.rippleAt + 1) % RIPPLES;
        r.t = 0; r.x = x; r.y = y; r.side = a; r.slot = b;
        burst(3, x, y, INWARD[a], 1.6, 60, 200, ION, 0.25);
        break;
      }
      case 'hit': burst(2, x, y, a, 1.2, 80, 220, EMBER, 0.18); break;
      case 'kill': burst(7 + Math.min(5, b / 5 | 0), x, y, a, 1.5, 120, 460, EMBER, 0.36); break;
      case 'fade': burst(4, x, y, 0, ALL, 40, 160, EMBER, 0.4); break; // the wave is over: what is left falls apart
      case 'hitBy': fx.byKind = a; fx.byBolt = !!b; break;
      case 'coreHit': // the frame flashes, a ring throws the pack back, splinters fly towards the blow
        fx.coreHit = 0; fx.x = x; fx.y = y; jolt('coreHit', a + Math.PI);
        burst(16, x, y, a, 2.4, 120, 420, EMBER, 0.45);
        pulse(x, y, CONFIG.core.shove, -2);
        if (b > 0) num(x, y > CONFIG.field.top + 150 ? y - 52 : y + 96, `−${Math.round(b)}`, true); // what the hit cost stands at the core (below it when the core is close under the numbers)
        break;
      case 'collect': fx.took = 0; fx.gained += b; burst(2, x, y, 0, ALL, 30, 110, VOLT, 0.22); break;
      case 'sweep': { const f = fx.flies[fx.flyAt]; fx.flyAt = (fx.flyAt + 1) % FLIES; f.t = 0; f.x = x; f.y = y; fx.gained += b; break; }
      case 'pulse': pulse(x, y, a, b); break;
      case 'dash': burst(10, x, y, a + Math.PI, 0.9, 120, 420, EMBER, 0.35); break;
      case 'bossStop': burst(14, x, y, a, 2.2, 80, 300, ROSE, 0.4); break;
      case 'big': // a heavy blow: now and then its number
        if (fx.sinceNum >= F.numGap) {
          fx.sinceNum = 0;
          num(x, y - 24, String(Math.round(a)), false);
        }
        break;
      case 'bossWarn': fx.warnT = 0; break;
      case 'bossDown': fx.freeze = F.bossDown; jolt('bossDown', Math.atan2(CY - y, CX - x)); fx.boom = 0; fx.boomX = x; fx.boomY = y; burst(70, x, y, 0, ALL, 100, 620, ROSE, 0.9); break;
      case 'waveStart': fx.ring = 0; fx.x = x; fx.y = y; fx.trailCount = 0; fx.inset = 0; break;
      case 'waveEnd': fx.x = x; fx.y = y; break;
      case 'shrink': fx.boom = 0; fx.boomX = x; fx.boomY = y; fx.coreHit = 0.12; break; // the frame flashes, no jolt
      case 'lost': fx.x = x; fx.y = y; burst(60, x, y, 0, ALL, 80, 520, ION, 0.9); break;
    }
  };

  /** Once per sim tick: remember where every unit and the core are (ring buffer). */
  fx.tick = (state) => {
    const base = fx.trailHead * 2, T = fx.trail;
    for (let i = 0; i < state.units.length; i++) { T[i * TRAIL * 2 + base] = state.units[i].x; T[i * TRAIL * 2 + base + 1] = state.units[i].y; }
    T[CORE_TRAIL * TRAIL * 2 + base] = state.rt.me.x; T[CORE_TRAIL * TRAIL * 2 + base + 1] = state.rt.me.y;
    fx.trailHead = (fx.trailHead + 1) % TRAIL;
    if (fx.trailCount < TRAIL) fx.trailCount++;
    fx.inset += (state.rt.inset - fx.inset) * 0.1;
  };

  /** Once per frame with real seconds. */
  fx.update = (dt) => {
    fx.ring += dt; fx.coreHit += dt; fx.finale += dt; fx.took += dt;
    fx.boom += dt; fx.sinceNum += dt; fx.joltT += dt; fx.warnT += dt;
    for (const r of fx.ripples) r.t += dt;
    for (const f of fx.flies) f.t += dt;
    for (const p of fx.pulses) p.t += dt;
    for (const n of fx.dmgs) n.t += dt;
    for (const p of fx.parts) {
      if (p.life <= 0) continue;
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.94; p.vy *= 0.94;
    }
  };

  fx.reset = () => {
    fx.trailCount = fx.gained = fx.freeze = fx.inset = 0; fx.finaleOn = false;
    fx.ring = fx.coreHit = fx.finale = fx.took = fx.boom = fx.sinceNum = fx.joltT = fx.warnT = 9;
    for (const p of fx.parts) p.life = 0;
    for (const list of [fx.ripples, fx.flies, fx.pulses, fx.dmgs]) for (const o of list) o.t = 9;
  };
  return fx;
}

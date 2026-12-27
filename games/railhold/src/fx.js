// Short effects on the canvas: what just happened. Lives only in the renderer, never in the sim state.
import { TEXT } from './text.js';

const MAX = 220;

export function createFx() {
  const list = [], pops = new Map(), awake = new Map();
  const add = (k, x, y, life, a, b, c) => { if (list.length >= MAX) list.shift(); list.push({ k, x, y, t: 0, life, a, b, c }); };
  return {
    list, pops, awake,
    pop(id, v = 1) { pops.set(id, { t: 0, v }); },
    snap(id) { pops.set(id, { t: 0, v: 1, ring: true }); },
    /** A tower that found no place flies back into the bar. */
    back(ware, x, y) { add('back', x, y, 0.22, ware); },
    release(id) { pops.set(id, { t: 0, v: -0.5 }); },
    /** Sim events of this tick. */
    take(ev, state) {
      for (const e of ev) {
        if (e.k === 'bolt') add('bolt', e.x, e.y, 0.14, e.a, e.b);
        else if (e.k === 'shell') add('puff', e.x, e.y - 40, 0.4, 9);
        else if (e.k === 'boom') { add('boom', e.x, e.y, 0.45, e.a); }
        else if (e.k === 'dead') { const r = e.a === 'brute' ? 17 : e.a === 'swarm' ? 6 : 9; add('ink', e.x, e.y, 1.5, r, Math.random() * 6); }
        else if (e.k === 'line') { const l = state.lines.find((x) => x.id === e.a); if (l) add('run', 0, 0, 0.35 + l._path.len / 900, l.id); }
        else if (e.k === 'give' || e.k === 'load') add('give', e.x, e.y, 0.5, e.a);
        else if (e.k === 'wake') { add('ring', e.x, e.y, 0.6, e.a, 80); const t = state.towers.find((q) => q.x === e.x && q.y === e.y); if (t) pops.set(t.id, { t: 0, v: 1.6 }); }
        else if (e.k === 'take') { pops.set(state.yards.find((q) => q.kind === e.a)?.id, { t: 0, v: 0.8 }); add('sacks', e.x, e.y, 0.5, e.b); }
        else if (e.k === 'gold') { // a second sum at the same place joins the first, so the numbers never lie on each other
          const p = list.find((q) => q.k === 'plus' && q.x === e.x && q.y === e.y - 30 && q.t < 0.8);
          if (p) { p.b += e.a; p.a = TEXT.plus(p.b); p.t = 0; } else add('plus', e.x, e.y - 30, 1.3, TEXT.plus(e.a), e.a);
        }
        else if (e.k === 'broken') { add('smoke', e.x, e.y, 1.2); pops.set(e.a, { t: 0, v: -1.4 }); }
        else if (e.k === 'mend') { const t = [...state.towers, ...state.yards].find((q) => q.x === e.x && q.y === e.y); if (t) pops.set(t.id, { t: 0, v: 1.6 }); add('glow', e.x, e.y, 0.6); }
        else if (e.k === 'yard') { add('glow', e.x, e.y, 0.9); pops.set(`y${e.a}`, { t: 0, v: 1, rise: true }); }
        else if (e.k === 'tower' || e.k === 'depot') { add('ring', e.x, e.y, 0.9, e.a, 120); const t = [...state.towers, ...state.depots].find((q) => q.x === e.x && q.y === e.y); if (t) pops.set(t.id, { t: 0, v: 1, rise: true }); }
        else if (e.k === 'up') add('ring', e.x, e.y, 0.6, e.a, 90);
        else if (e.k === 'hurt') { add('hurt', e.x, e.y, 0.5); pops.set('gate', { t: 0, v: -1.2 }); }
      }
      ev.length = 0;
    },
    tick(dt) {
      for (let i = list.length - 1; i >= 0; i--) { list[i].t += dt; if (list[i].t >= list[i].life) { list[i] = list[list.length - 1]; list.pop(); } }
      for (const [id, p] of pops) { p.t += dt; if (p.t > 0.9) pops.delete(id); }
    },
    /** Scale of a station right now: one damped swing. */
    scale(id) {
      const p = pops.get(id);
      if (!p) return 1;
      if (p.rise) { const t = Math.min(1, p.t / 0.5); return 1 - (1 - t) ** 3 * Math.cos(t * 7) * 0.9; }
      return 1 + p.v * 0.16 * Math.exp(-p.t * 7) * Math.cos(p.t * 22);
    },
  };
}

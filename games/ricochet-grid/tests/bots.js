// Bots for balance tests: hands (called before every tick of a wave) and shoppers (called once per shop).
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/step.js';
import { createState, slotCount } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { random } from '../src/engine/rng.js';
import { canBuy, owned, rerollCost } from '../src/sim/shop.js';

const { w: W, h: H } = CONFIG.field;

export const noShop = () => {};
export const stand = () => {};

/** Buys whatever a coin says, never plans. Uses its own RNG stream so the game seed stays untouched. */
export function randomShop(seed = 7) {
  const own = { rng: seed };
  return (state) => {
    for (let n = 0; n < 6; n++) {
      const i = Math.floor(random(own) * (CONFIG.shop.offers + 1));
      if (i === CONFIG.shop.offers) { if (random(own) < 0.3) applyAction(state, { type: 'reroll' }); } else applyAction(state, { type: 'buy', i });
    }
  };
}

/** A sensible shopper: new units first, then stars, then items that help it kill or live; spare light rolls new offers. */
export function goodShop(prefer = ['orbiter', 'gunner', 'weaver', 'pulsar', 'runner', 'shuttle', 'tracer', 'anchor']) {
  const items = ['force', 'lens', 'plate', 'heart', 'spring', 'giant', 'boots', 'glass', 'sprint', 'lead', 'rush', 'magnet'];
  return (state) => {
    for (let n = 0; n < 40; n++) {
      const open = state.shop.offers.map((o, i) => ({ o, i })).filter(({ i }) => canBuy(state, i));
      const by = (list, key) => list.sort((a, b) => key.indexOf(a.o.type) - key.indexOf(b.o.type))[0];
      const fresh = by(open.filter(({ o }) => o.kind === 'unit' && !owned(state, o.type) && !(o.type === 'anchor' && state.units.length < 4)), prefer);
      const star = by(open.filter(({ o }) => o.kind === 'unit' && owned(state, o.type)), prefer);
      const item = state.units.length >= Math.min(3, slotCount(state)) && by(open.filter(({ o }) => o.kind === 'item'), items);
      const pick = fresh || star || item;
      if (pick) applyAction(state, { type: 'buy', i: pick.i });
      else if (state.light >= rerollCost(state) + 14) applyAction(state, { type: 'reroll' });
      else break;
    }
  };
}

/**
 * Hands of a player: every `every` ticks (a human sees, then moves) it looks in 16 directions and at standing still and
 * runs where the next half second is safest; light nearby pulls. `greed` = 0 only dodges.
 */
export function runner(every = 10, greed = 1) {
  return (state) => {
    const rt = state.rt, me = rt.me;
    if (rt.waveTick % every) return;
    const v = CONFIG.core.speed * (1 + (rt.m.move || 0));
    let bx = 0, by = 0, best = Infinity;
    for (let k = 0; k <= 16; k++) {
      const a = (k / 16) * Math.PI * 2, sx = k === 16 ? 0 : Math.cos(a), sy = k === 16 ? 0 : Math.sin(a);
      let cost = 0;
      for (const t of [0.18, 0.45]) {
        const x = me.x + sx * v * t, y = me.y + sy * v * t, lo = rt.inset + 26;
        if (x < lo || y < Math.max(lo, CONFIG.core.top) || x > W - lo || y > H - lo) cost += 6; // the core cannot go into the band of the HUD
        const wall = Math.min(x - rt.inset, y - rt.inset, W - rt.inset - x, H - rt.inset - y);
        if (wall < 130) cost += (130 - wall) / 60;
        for (let i = 0; i < rt.top; i++) {
          const e = rt.enemies[i];
          if (!e.alive) continue;
          const def = CONFIG.enemies[e.type], run = e.mode && def.dash ? def.dash : def.charge && e.mode ? def.charge : e.speed;
          const ex = e.x + e.dx * run * t, ey = e.y + e.dy * run * t, d = Math.hypot(ex - x, ey - y) - e.r;
          if (d < 170) cost += (170 - d) * (170 - d) / 9000 + (d < 26 ? 8 : 0);
          if (((def.ai === 'charge' && e.mode === 1) || def.ai === 'ram')) { // out of the lane
            const lx = x - e.x, ly = y - e.y, along = lx * e.dx + ly * e.dy, off = Math.abs(lx * e.dy - ly * e.dx);
            if (along > 0 && along < (def.ai === 'ram' ? 1400 : 420) && off < e.r + 40) cost += 5;
          }
        }
        for (const b of rt.bolts) if (b.alive) { const d = Math.hypot(b.x + b.vx * t - x, b.y + b.vy * t - y); if (d < 60) cost += (60 - d) / 8; }
      }
      if (greed) for (let i = 0; i < rt.shardTop; i++) {
        const s = rt.shards[i];
        if (!s.alive || s.pull) continue;
        const d = Math.hypot(s.x - me.x - sx * 60, s.y - me.y - sy * 60);
        cost -= greed * Math.min(4, s.val) * 40 / (60 + d);
      }
      if (cost < best) { best = cost; bx = sx; by = sy; }
    }
    applyAction(state, { type: 'move', x: bx, y: by });
  };
}

/** Plays a whole run. Returns { won, wave, seconds, light, state, damage (per wave) }. */
export function playRun(seed, shop, hands, { core = 'prisma', danger = 0 } = {}) {
  const state = createState(seed, { core, danger });
  let ticks = 0;
  const damage = [], alive = [];
  while (state.phase === 'shop') {
    if (state.wave > 1) shop(state);
    applyAction(state, { type: 'startWave' });
    let most = 0;
    while (state.phase === 'wave') { hands(state); step(state); ticks++; if (state.rt.alive > most) most = state.rt.alive; }
    damage.push(state.last.damage); alive.push(most);
  }
  return { won: state.phase === 'won', wave: state.wave, seconds: ticks / CONFIG.tickRate, light: state.light, damage, alive, state };
}

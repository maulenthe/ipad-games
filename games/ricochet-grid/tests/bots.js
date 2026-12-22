// Bots for balance tests. A bot is a function (state) => void that acts in the workshop through applyAction.
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/step.js';
import { createState, slotCount } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { random } from '../src/engine/rng.js';
import { canBuy, owned, rerollCost } from '../src/sim/shop.js';
import { canTake } from '../src/sim/tree.js';
import { steerKind } from '../src/sim/place.js';
import { waveDef } from '../src/sim/waves.js';

export const passive = () => {};
const NODES = Object.values(CONFIG.tree).flatMap(b => b.nodes.map(n => n.id));

/** Buys whatever a coin says, never plans; takes a random open tree node. Uses its own RNG stream so the game seed stays untouched. */
export function randomBot(seed = 7) {
  const own = { rng: seed };
  return (state) => {
    for (let n = 0; n < 6; n++) {
      const i = Math.floor(random(own) * (CONFIG.shop.offers + 1));
      if (i === CONFIG.shop.offers) { if (random(own) < 0.3) applyAction(state, { type: 'reroll' }); } else applyAction(state, { type: 'buy', i });
    }
    const open = NODES.filter(id => canTake(state, id));
    if (open.length) applyAction(state, { type: 'tree', id: open[Math.floor(random(own) * open.length)] });
  };
}

/**
 * A sensible player: fighters first (a second path beats a stronger unit while enemies fall to one hit),
 * then stars for the units it owns; the anchor only on a board that can fight; boosts on a standing board;
 * spare light goes into new offers. Tree points: damage first, then the core.
 */
export function goodBot(prefer = ['orbiter', 'weaver', 'gunner', 'shuttle', 'pulsar', 'runner', 'tracer', 'anchor']) {
  const tree = ['schaden', 'huelle', 'tempo', 'takt', 'sold', 'wucht', 'zins', 'schild', 'glut', 'sog', 'lenken', 'puls'];
  return (state) => {
    for (const id of tree) applyAction(state, { type: 'tree', id });
    const slots = slotCount(state); // the board is "standing" two slots before it is full
    for (let n = 0; n < 30; n++) {
      const open = state.shop.offers.map((o, i) => ({ o, i })).filter(({ i }) => canBuy(state, i));
      const units = open.filter(({ o }) => o.kind === 'unit');
      const fresh = units.filter(({ o }) => !owned(state, o.type) && !(o.type === 'anchor' && state.units.length < slots - 1))
        .sort((a, b) => prefer.indexOf(a.o.type) - prefer.indexOf(b.o.type));
      const parts = units.filter(({ o }) => owned(state, o.type)).sort((a, b) => prefer.indexOf(a.o.type) - prefer.indexOf(b.o.type));
      const mods = open.filter(({ o }) => o.kind === 'mod' && state.units.length >= slots - 2);
      const pick = fresh[0] ?? parts[0] ?? mods[0];
      if (pick) applyAction(state, { type: 'buy', i: pick.i });
      else if (state.light >= rerollCost(state) + 16) applyAction(state, { type: 'reroll' });
      else break;
    }
  };
}

const CX = CONFIG.field.w / 2, CY = CONFIG.field.h / 2;
const ENTRY = { N: [CX, 0], E: [CONFIG.field.w, CY], S: [CX, CONFIG.field.h], W: [0, CY] };

/** Before a wave: every bouncer points at the middle of an edge the wave comes from (one unit per edge in turn). */
export function aimAll(state) {
  const edges = [...waveDef(state.wave, state.danger).edges];
  state.units.forEach((u, k) => {
    if (steerKind(u.type) !== 'aim') return;
    const [x, y] = ENTRY[edges[k % edges.length]];
    applyAction(state, { type: 'place', id: u.id, x, y });
  });
}

/**
 * Hands of a player inside a wave, called before every tick. Every `every` ticks (a human needs time to see and
 * drag) it flicks the bouncer nearest to the enemy that is closest to the core, straight at it, and fires the
 * core pulse when three enemies are in reach or one is about to hit.
 */
export function pilot(every = 90) {
  return (state) => {
    const rt = state.rt;
    if (rt.waveTick % every) return;
    let near = null, nd = Infinity, close = 0;
    for (let i = 0; i < rt.top; i++) {
      const e = rt.enemies[i];
      if (!e.alive) continue;
      const d = Math.hypot(e.x - CX, e.y - CY);
      if (d < nd) { nd = d; near = e; }
      if (d < CONFIG.pulse.radius * 0.8) close++;
    }
    if (!near) return;
    if (rt.pulseCd <= 0 && (close >= 3 || nd < CONFIG.core.r + 70)) applyAction(state, { type: 'pulse' });
    if (rt.focus < 1 || !near.alive) return;
    const dist = (u) => Math.hypot(u.x - near.x, u.y - near.y) + (CONFIG.units[u.type].path === 'bounce' ? 0 : 2000);
    const u = state.units.filter(o => !(o.kick > 0)).sort((a, b) => dist(a) - dist(b))[0];
    if (u && applyAction(state, { type: 'grab', id: u.id })) applyAction(state, { type: 'flick', x: near.x, y: near.y });
  };
}

/** Plays a whole run (options: core, danger, hands = pilot for the waves). Returns { won, wave, hp, light, hpByWave }. */
export function playRun(seed, bot, { maxTicks = 60 * 240, core = 'prisma', danger = 0, hands = null, intro = false } = {}) {
  const state = createState(seed, { core, danger, intro });
  const hpByWave = [], ticks = [];
  while (state.phase === 'shop') {
    bot(state);
    if (hands) aimAll(state);
    applyAction(state, { type: 'startWave' });
    let guard = 0;
    while (state.phase === 'wave' && guard++ < maxTicks) { if (hands) hands(state); step(state); }
    if (state.phase === 'wave') throw new Error(`Welle ${state.wave} endet nicht`);
    hpByWave.push(state.core.hp); ticks.push(guard);
  }
  return { won: state.phase === 'won', wave: state.wave, hp: state.core.hp, light: state.light, hpByWave, ticks, state };
}

// The guided first game and the one-line tips: which sentence stands now and what it points at.
// No DOM and no drawing in here. main.js feeds it the state once per frame and shows the sentence (text.js);
// render.js draws the finger and the ring. The steps are data (CONFIG.guide.steps); this file knows when each is done.
import { CONFIG } from './config.js';
import { markAt } from './sim/ground.js';
import { lapOf, price, station, upPrice } from './sim/state.js';

const G = CONFIG.guide;
const WAITS = ['tower', 'line', 'mill', 'buy', 'link']; // steps that wait for the finger
const P = { x: 0, y: 0, a: 0 };

const linked = (s, id) => s.lines.some((l) => l.stops.includes(id));
/** Since when (game time) each linked tower is empty: a tower that only waits for its first train needs no advice. */
const dry = new Map();
function watch(s) { for (const t of s.towers) if (t.stock >= 1 || t.down || !linked(s, t.id)) dry.delete(t.id); else if (!(dry.get(t.id) <= s.t)) dry.set(t.id, s.t); }
const passedBy = (s, t) => { const l = s.lines.find((q) => q.stops.includes(t.id)); return l && s.t - dry.get(t.id) > lapOf(l._path.len, l.stops.length) + CONFIG.train.start; };

const TIP = { // when a tip is due, and what it points at
  raid: (s) => [...s.yards, ...s.towers].find((x) => x.down),
  hungry: (s) => s.wave >= 2 && s.gold >= Math.min(price(s, 'train'), price(s, 'wagon')) && s.towers.find((t) => dry.has(t.id) && passedBy(s, t)),
  tough: (s) => s.wave >= 2 && !!s.plan,
  up: (s) => s.wave >= 3 && s.towers.length >= 2 && s.towers.every((t) => t.level === 1) && s.gold >= upPrice(s.towers[0]) && s.towers[0],
  rich: (s) => s.gold >= CONFIG.tips.rich && s.towers.reduce((m, t) => (upPrice(t) <= s.gold && !(m && m.level <= t.level) ? t : m), null),
  // What comes is said before it comes: the plan of the next attack is known.
  brute: (s) => s.plan?.groups.find((q) => q.brute > 0),
  roads: (s) => s.plan?.groups.length >= 2 && s.plan.groups[1],
  shell: (s) => s.depots.find((d) => d.ware === 'shell'),
  swarm: (s) => s.plan?.groups.find((q) => q.swarm > 0),
  three: (s) => s.plan?.groups.length >= 3 && s.plan.groups[2],
  last: (s) => s.plan?.n >= CONFIG.waves.count && s.plan.groups[3],
};

/** `meta` = { guided, tips } of the player; `keep()` stores it. */
export function createGuide(meta, keep = () => {}) {
  // step: id from CONFIG.guide.steps or '' · tip: id from CONFIG.tips.order or '' · bold: shown again, bolder
  const g = { step: '', tip: '', t: 0, bold: false, done: {}, over: false }; // done = steps that only show and have had their time

  /** The step this state asks for. 'over' = the intro has said everything. */
  function want(s) {
    if (s.phase === 'intro') return !s.towers.length ? (g.done.goal ? 'tower' : 'goal') : 'line';
    if (s.phase !== 'play' || s.wave > 3 || !s.towers.length) return 'over';
    if (!s.stats.scouts || (s.wave === 0 && s.enemies.length > 0)) return 'fire';
    const begun = s.stats.earned > 0 || s.towers.length > 1 || s.yards.some((y) => linked(s, y.id)); // an intro picked up later does not go back
    if (!begun && !g.done.loot) return 'loot';
    if (!begun && !g.done.foe && s.plan) return 'foe';
    if (!s.stats.earned && !s.yards.some((y) => linked(s, y.id))) return 'mill';
    if (s.towers.length < 2) return s.gold >= price(s, 'bolt') ? 'buy' : 'gold';
    if (s.towers.some((t) => !linked(s, t.id))) return 'link';
    return !g.done.raid ? 'raid' : !g.done.end ? 'end' : 'over';
  }

  /** A new game begins (or a saved one is opened). */
  g.begin = () => { dry.clear(); g.step = ''; g.tip = ''; g.t = 0; g.bold = false; g.done = {}; g.over = false; };
  /** The player has seen where the gate is and reaches for the tower. */
  g.seen = () => { g.done.goal = true; };
  /** The player did something else than the step asks for: show it again, bolder. */
  g.wrong = () => { if (WAITS.includes(g.step)) g.bold = true; };
  /** The sentence on the screen is a step of the intro (not a tip). */
  g.guiding = () => g.step !== '';

  /**
   * Once per frame while the game runs. `dt` = seconds on the screen (not game time).
   * Returns true when the sentence or its boldness changed. Sets g.over when the intro is done:
   * main.js then ends it in the state (action `guide`).
   */
  g.update = (dt, s) => {
    const was = g.step, wasTip = g.tip, wasBold = g.bold;
    if (s.guide) {
      const id = want(s);
      g.tip = '';
      if (id === 'over') { g.step = ''; g.over = true; if (!meta.guided) { meta.guided = true; keep(); } }
      else if (id !== g.step) { g.step = id; g.t = 0; g.bold = false; }
      else {
        g.t += dt;
        const def = G.steps.find((x) => x.id === id);
        if (def.time && g.t >= def.time) g.done[id] = true;
        else if (!g.bold && g.t >= G.nudge && WAITS.includes(id)) g.bold = true;
      }
    } else {
      g.step = ''; g.bold = false;
      if (!meta.tips.hungry) watch(s);
      if (g.tip) { // a tip stays for a few seconds, then it is known for good
        g.t += dt;
        if (g.t >= CONFIG.tips.time || s.phase !== 'play') { meta.tips[g.tip] = true; keep(); g.tip = ''; }
      } else if (s.phase === 'play') {
        const id = CONFIG.tips.order.find((k) => !meta.tips[k] && TIP[k](s));
        if (id) { g.tip = id; g.t = 0; }
      }
    }
    return g.step !== was || g.tip !== wasTip || g.bold !== wasBold;
  };

  /** Where the ring goes: { x, y, r } in world px, or null (the purse and the bar are marked in the DOM). */
  g.ring = (s, out) => {
    let at = null, r = 52;
    if (g.tip) at = TIP[g.tip](s) || null;
    else if (g.step === 'goal' || g.step === 'end') { at = CONFIG.gate; r = 68; }
    else if (g.step === 'fire') at = s.towers[0];
    else if (g.step === 'raid') at = s.yards.find((y) => y.kind === 'mine');
    else if (g.step === 'foe' && s.plan) at = s.plan.groups[0];
    if (at && at.road && at.x === undefined) { at = markAt(at.road, P); r = 34; } // a group of the plan: its mark at the road
    if (!at || at.x === undefined) return null;
    out.x = at._x ?? at.x; out.y = at._y ?? at.y; out.r = at._x !== undefined ? 30 : r;
    return out;
  };

  /**
   * The move the finger shows: { from, to, ware } in world px, or null. `slot` = place of the tower in the bar,
   * A line is pulled on from its last stop.
   */
  g.finger = (s, slot) => {
    const first = s.lines.find((l) => l.stops.some((id) => id[0] === 't')) ?? s.lines[0], end = first && station(s, first.stops.at(-1));
    if (g.step === 'tower') return { from: slot, to: CONFIG.hills[0], ware: 'bolt' };
    if (g.step === 'line') return { from: s.depots[0], to: s.towers[0] };
    if (g.step === 'mill') return { from: s.freeLines > 0 || !end ? s.depots[0] : end, to: s.yards[0] };
    if (g.step === 'buy') { // a hill at another road than the first tower: the next attack will come there
      const hill = CONFIG.hills[s.towers.some((t) => Math.hypot(t.x - CONFIG.hills[1].x, t.y - CONFIG.hills[1].y) < 140) ? 0 : 1];
      return { from: slot, to: hill, ware: 'bolt' };
    }
    if (g.step === 'link' && end) { const t = s.towers.find((q) => !linked(s, q.id)); return t ? { from: end, to: t } : null; }
    return null;
  };
  return g;
}

// The guided first game and the one-line tips: which sentence stands now and what it points at.
// No DOM and no drawing in here. main.js feeds it the state once per frame and shows the sentence (text.js);
// render.js draws the finger and the ring. The steps are data (CONFIG.guide.steps); this file knows when each is done.
import { CONFIG } from './config.js';
import { ROADS } from './sim/ground.js';
import { sample } from './sim/route.js';
import { price, upPrice } from './sim/state.js';

const G = CONFIG.guide, TAIL = G.steps.filter((x) => x.time && x.id !== 'goal').map((x) => x.id); // steps that only show
const WAITS = ['tower', 'line', 'mill', 'buy', 'link']; // steps that wait for the finger
const HILL = { nw: 0, sw: 1, ne: 2, se: 3 };
const P = { x: 0, y: 0, a: 0 };

const linked = (s, id) => s.lines.some((l) => l.stops.includes(id));
const TIP = { // when a tip is due, and what it points at
  raid: (s) => [...s.yards, ...s.towers].find((x) => x.down),
  hungry: (s) => s.wave >= 2 && s.gold >= Math.min(price(s, 'train'), price(s, 'wagon')) && s.towers.find((t) => !t.down && t.stock < 1 && linked(s, t.id)),
  up: (s) => s.wave >= 3 && s.towers.length >= 2 && s.towers.every((t) => t.level === 1) && s.gold >= upPrice(s.towers[0]) && s.towers[0],
  brute: (s) => s.enemies.find((e) => e.kind === 'brute' && e.d > 120),
  shell: (s) => s.depots.find((d) => d.ware === 'shell'),
  swarm: (s) => s.enemies.find((e) => e.kind === 'swarm' && e.d > 120),
};

/** `meta` = { guided, tips } of the player; `keep()` stores it. */
export function createGuide(meta, keep = () => {}) {
  // step: id from CONFIG.guide.steps or '' · tip: id from CONFIG.tips.order or '' · bold: shown again, bolder
  const g = { step: '', tip: '', t: 0, bold: false, goal: false, tail: 0, over: false };

  /** The step this state asks for. 'over' = the intro has said everything. */
  function want(s) {
    if (s.phase === 'intro') return !s.towers.length ? (g.goal ? 'tower' : 'goal') : 'line';
    if (s.phase !== 'play' || s.wave > 3 || !s.towers.length) return 'over';
    if (!s.stats.scouts || (s.wave === 0 && s.enemies.length > 0)) return 'fire';
    if (!s.stats.earned && !s.yards.some((y) => linked(s, y.id))) return 'mill';
    if (s.towers.length < 2) return s.gold >= price(s, 'bolt') ? 'buy' : 'gold';
    if (s.towers.some((t) => !linked(s, t.id))) return 'link';
    return TAIL[g.tail] ?? 'over';
  }

  /** A new game begins (or a saved one is opened). */
  g.begin = () => { g.step = ''; g.tip = ''; g.t = 0; g.bold = false; g.goal = false; g.tail = 0; g.over = false; };
  /** The player has seen where the gate is and reaches for the tower. */
  g.seen = () => { g.goal = true; };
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
        if (def.time && g.t >= def.time) { if (id === 'goal') g.goal = true; else g.tail++; }
        else if (!g.bold && g.t >= G.nudge && WAITS.includes(id)) g.bold = true;
      }
    } else {
      g.step = ''; g.bold = false;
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
    else if (g.step === 'foe' && s.plan) { at = sample(ROADS[s.plan.groups[0].road], CONFIG.arrowAt, P); r = 34; }
    if (!at) return null;
    out.x = at._x ?? at.x; out.y = at._y ?? at.y; out.r = at._x !== undefined ? 30 : r;
    return out;
  };

  /**
   * The move the finger shows: { from, to, ware } in world px, or null. `slot` = place of the tower in the bar,
   * `handle(line, out)` = place of the round handle at the end of a line.
   */
  g.finger = (s, slot, handle) => {
    const first = s.lines.find((l) => l.stops.some((id) => id[0] === 't')) ?? s.lines[0];
    if (g.step === 'tower') return { from: slot, to: CONFIG.hills[0], ware: 'bolt' };
    if (g.step === 'line') return { from: s.depots[0], to: s.towers[0] };
    if (g.step === 'mill') return { from: s.freeLines > 0 || !first ? s.depots[0] : handle(first, P), to: s.yards[0] };
    if (g.step === 'buy' && s.plan) {
      const hill = CONFIG.hills[HILL[s.plan.groups[0].road]];
      return s.towers.some((t) => Math.hypot(t.x - hill.x, t.y - hill.y) < CONFIG.site.tower) ? null : { from: slot, to: hill, ware: 'bolt' };
    }
    if (g.step === 'link' && first) { const t = s.towers.find((q) => !linked(s, q.id)); return t ? { from: handle(first, P), to: t } : null; }
    return null;
  };
  return g;
}

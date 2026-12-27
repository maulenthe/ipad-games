// Guided first run: which step stands now, what it points at and when it moves on. No DOM and no drawing in here –
// main.js feeds it what it sees, shows the sentence of the step (texts.js) and its mark (render.js, ui.js).
// The steps and their order are data (CONFIG.guide.steps); this file only knows when each one is done.
import { CONFIG } from './config.js';

const G = CONFIG.guide, STEPS = G.steps;
const CLOCK = 6; // the clock is shown in the last seconds of the wave
const WAITS = { goal: 1, mate: 1, move: 1, light: 1, pick: 1, buy: 1, go: 1 }; // steps that wait for the player (they nag after a while)

export function createGuide() {
  // step: index in STEPS, -1 = nothing to say now · t: seconds in this step · bold: shown again, bolder ·
  // did: steps that have stood once (a step of the first wave is never said twice)
  const g = { on: false, step: -1, t: 0, bold: false, done: false, did: {} };
  const at = () => (g.on && g.step >= 0 ? STEPS[g.step] : null);
  const go = (id) => { g.step = STEPS.findIndex(s => s.id === id); g.t = 0; g.bold = false; g.did[id] = true; };
  const rest = () => { g.step = -1; g.t = 0; g.bold = false; };

  /** Id of the step that stands now ('' = none). */
  g.id = () => (at() ? at().id : '');
  /** What the step points at: core | finger | foe | unit | light | clock | card | buy | star | go | cross | life | ''. */
  g.mark = () => (at() ? at().mark : '');
  /** The wave stands still until this step is done. */
  g.hold = () => !!(at() && at().hold);

  /** Starts (or picks up) the guide for a run: a fresh run begins at the top, a run loaded in its first shop goes on there. */
  g.begin = (state) => {
    g.on = true; g.done = false; g.did = {};
    if (state.wave === 1) go('goal');
    else if (state.wave === 2 && state.phase === 'shop') go(state.units.length > 1 || state.items.length ? 'go' : 'pick');
    else g.finish();
  };
  /** The player skips it, or its last step is over. */
  g.finish = () => { g.on = false; g.step = -1; g.done = true; };
  g.reset = () => { g.on = false; g.step = -1; g.done = false; g.did = {}; };

  /**
   * Once per frame while the game is not paused. `dt` = seconds, `see` = what main.js sees:
   * { phase, wave, ok (the step was confirmed: its button or a touch on the field), pulling, foes (enemies on the field),
   * kills, lying, collected, left, marks, offer, afford (the chosen card can be paid), bought, unit (a unit was bought),
   * canBuy (any card can be paid) }.
   * Returns true when the step (or its boldness) changed – then main.js shows the new sentence.
   */
  g.update = (dt, see) => {
    if (!g.on) return false;
    const was = g.step, wasBold = g.bold, step = at(), id = step ? step.id : '';
    g.t += dt;
    if (id === 'light' && !see.lying) g.t = 0; // nothing lies there to run to
    if (see.phase === 'shop') {
      if (see.wave !== 2) g.finish();
      else if (!step || step.at !== 'shop') go(see.bought || !see.canBuy ? 'go' : 'pick');
      else if (see.bought) { // a unit: first what its star means, then the way on
        if (id === 'star') { if (g.t >= step.time) go('go'); } else if (id !== 'go') go(see.unit ? 'star' : 'go');
      }
      else if (id === 'pick' && see.offer >= 0 && see.afford) go('buy');
      else if (id === 'buy' && !(see.offer >= 0 && see.afford)) go('pick'); // put back, or one that is too dear
    } else if (see.phase !== 'wave') rest(); // the run is over
    else if (see.wave > 2) g.finish();
    else if (see.wave === 2) {
      if (id !== 'life') go('life'); // from now on the core can fall
      else if (g.t >= step.time) g.finish();
    } else if (id === 'goal') { if (see.ok) go('mate'); } // the goal stands until the player has said yes
    else if (id === 'mate') { if (see.ok) go('move'); }   // and so does the unit: it is yours, before it flies
    else if (id === 'move') { if (see.pulling) go('stop'); }
    else if (see.left <= CLOCK) { if (id !== 'clock') go('clock'); }
    else if (id === 'stop') { if ((!see.pulling && g.t > 0.4) || g.t >= step.time) rest(); }
    else if (id === 'cross') { if (!see.marks || g.t >= step.time) rest(); } // it stands exactly while a cross does
    else if (id === 'dodge') { if (see.kills > 0) go('unit'); }
    else if (id === 'unit') { if (g.t >= step.time) rest(); }
    else if (id === 'light') { if (see.collected >= step.need) rest(); }
    else if (!id) { // between two steps of the first wave: each thing is said in the moment it happens
      if (see.marks && !g.did.cross) go('cross');            // the first sign of an arrival
      else if (see.kills > 0 && !g.did.unit) go('unit');     // the first kill: the unit fights by itself
      else if (see.foes > 0 && !see.kills && !g.did.dodge) go('dodge');
      else if (g.did.unit && see.lying > 0 && !g.did.light) go('light');
    }
    // Nothing happened for a while: a step that waits for the player shows itself again, bolder.
    if (g.step === was && WAITS[g.id()] && !g.bold && g.t >= G.nudge) g.bold = true;
    return g.step !== was || g.bold !== wasBold || g.done;
  };
  return g;
}

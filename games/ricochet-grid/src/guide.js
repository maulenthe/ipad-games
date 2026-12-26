// Guided first run: which step stands now, what it points at and when it moves on. No DOM and no drawing in here –
// main.js feeds it what it sees, shows the sentence of the step (texts.js) and its mark (render.js, ui.js).
// The steps and their order are data (CONFIG.guide.steps); this file only knows when each one is done.
import { CONFIG } from './config.js';

const G = CONFIG.guide, STEPS = G.steps;
const CLOCK = 6; // the clock is shown in the last seconds of the wave

export function createGuide() {
  // step: index in STEPS, -1 = nothing to say now · t: seconds in this step · bold: shown again, bolder
  const g = { on: false, step: -1, t: 0, bold: false, done: false };
  const at = () => (g.on && g.step >= 0 ? STEPS[g.step] : null);
  const go = (id) => { g.step = STEPS.findIndex(s => s.id === id); g.t = 0; g.bold = false; };

  /** Id of the step that stands now ('' = none). */
  g.id = () => (at() ? at().id : '');
  /** What the step points at: core | finger | unit | light | clock | card | buy | go | cross | life | ''. */
  g.mark = () => (at() ? at().mark : '');
  /** The wave stands still until this step is done. */
  g.hold = () => !!(at() && at().hold);

  /** Starts (or picks up) the guide for a run: a fresh run begins at the top, a run loaded in its first shop goes on there. */
  g.begin = (state) => {
    g.on = true; g.done = false;
    if (state.wave === 1) go('goal');
    else if (state.wave === 2 && state.phase === 'shop') go(state.units.length > 1 || state.items.length ? 'go' : 'pick');
    else g.finish();
  };
  /** The player skips it, or its last step is over. */
  g.finish = () => { g.on = false; g.step = -1; g.done = true; };
  g.reset = () => { g.on = false; g.step = -1; g.done = false; };

  /**
   * Once per frame while the game is not paused. `dt` = seconds, `see` = what main.js sees:
   * { phase, wave, pulling, kills, lying, collected, left, marks, offer, afford (the chosen card can be paid),
   * bought, canBuy (any card can be paid) }.
   * Returns true when the step (or its boldness) changed – then main.js shows the new sentence.
   */
  g.update = (dt, see) => {
    if (!g.on) return false;
    const was = g.step, wasBold = g.bold, step = at();
    g.t += dt;
    if (step && step.id === 'light' && !see.lying) g.t = 0; // nothing lies there to run to
    if (see.phase === 'shop') {
      if (see.wave !== 2) g.finish();
      else if (!step || step.at !== 'shop') go(see.bought || !see.canBuy ? 'go' : 'pick');
      else if (see.bought) { if (step.id !== 'go') go('go'); }
      else if (step.id === 'pick' && see.offer >= 0 && see.afford) go('buy');
      else if (step.id === 'buy' && !(see.offer >= 0 && see.afford)) go('pick'); // put back, or one that is too dear
    } else if (see.phase === 'wave') {
      if (see.wave > 2) g.finish();
      else if (see.wave === 2) {
        if (!step || step.at !== 'wave' || step.id === 'clock') { g.step = -1; if (see.marks) go('cross'); }
        else if (step.id === 'cross' && g.t >= step.time) go('life');
        else if (step.id === 'life' && g.t >= step.time) g.finish();
      } else if (!step) { if (see.left <= CLOCK) go('clock'); } // between two steps of wave 1
      else if (step.id === 'goal' && (g.t >= step.time || see.pulling)) go('move');
      else if (step.id === 'move' && see.pulling) go('foe');
      else if (step.id === 'foe' && (see.lying > 0 || see.kills > 0)) go('light');
      else if (step.id === 'light' && see.collected >= step.need) g.step = -1;
      else if ((step.id === 'foe' || step.id === 'light') && see.left <= CLOCK) go('clock');
    } else g.step = -1; // the run is over
    // Nothing happened for a while: the step shows itself again, bolder (only steps that wait for the player).
    const waits = at() && !at().time && at().id !== 'foe' && at().id !== 'clock' && at().id !== 'goal';
    if (g.step === was && waits && !g.bold && g.t >= G.nudge) g.bold = true;
    return g.step !== was || g.bold !== wasBold || g.done;
  };
  return g;
}

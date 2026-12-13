// Guided first match (STANDARDS §7): pure step logic, no DOM. The steps are data in
// CONFIG.tutorial.steps; main.js shows them, ui.js draws the card and the spotlight.
import { CONFIG } from './config.js';
import { t } from './i18n.js';

const STEPS = () => CONFIG.tutorial.steps;

export function stepCount() {
  return STEPS().length;
}

/**
 * Codex-Review 10.12. (CEO 12.12.): in a build step the out-of-network message must not send the player to a depot
 * the build bar does not offer – it names the bright network area instead. Other reasons stay.
 */
export function placeReason(index, reason) {
  const step = stepAt(index);
  return step?.build && step.build !== 'depot' && reason === t('Außerhalb des Netzes. Baue zuerst ein Depot in der Nähe.')
    ? t('Außerhalb des Netzes. Wähle ein Feld im hellen Bereich.') : reason;
}

/** The step at index, or null when the tutorial is over. */
export function stepAt(index) {
  return typeof index === 'number' ? STEPS()[index] ?? null : null;
}

/** Has the player done what the step asks? Steps with a button end only by the button. */
export function stepDone(step, state) {
  if (!step || step.next) return false;
  if (step.build) return state.buildings.filter((b) => b.type === step.build).length >= (step.count ?? 1);
  if (step.until?.wave) return state.wave >= step.until.wave;
  if (step.until?.cleared) return waveCleared(state, step.until.cleared);
  return false;
}

/** Is wave n over (Erstspieler-Pass: the first fight is watched to its end)? */
function waveCleared(state, n) {
  return state.wave > n || (state.wave === n && state.phase !== 'wave');
}

/**
 * QA 2026-12-01: a step with `auto` ends by itself – after auto.seconds on screen or auto.waves new waves.
 * seconds = time the card is on screen, wavesSince = waves started since the card came.
 */
export function autoEnds(step, seconds, wavesSince) {
  const a = step?.auto;
  if (!a) return false;
  return (a.seconds != null && seconds >= a.seconds) || (a.waves != null && wavesSince >= a.waves);
}

/** Skips steps the player has already done (e.g. built ahead). Returns the new index. */
export function settle(index, state) {
  let i = index;
  while (i < stepCount() && stepDone(STEPS()[i], state)) i++;
  return i;
}

/**
 * QA 2026-12-03: after a reload the match may be older than the tutorial step (the step saves at once, the match
 * every few seconds). Returns the first earlier step whose build or wave the match does not show, else index.
 * Steps that end by a button or by time are never repeated.
 */
export function rewind(index, state) {
  if (typeof index !== 'number') return index;
  const last = Math.min(index, stepCount());
  for (let i = 0; i < last; i++) {
    const step = STEPS()[i];
    // A watched wave (until.cleared) is never asked again: the wave call before it carries the rewind.
    if (step.next || !(step.build || step.until?.wave)) continue;
    if (!stepDone(step, state)) return i;
  }
  return index;
}

/**
 * Tutorial progress for the meta save when the game boots: null (never decided) starts the
 * tutorial only in a fresh match; an existing match marks it done (the menu can restart it).
 */
export function initialProgress(progress, state) {
  if (progress !== null && progress !== undefined) return progress;
  const fresh = state.wave === 0 && state.buildings.length === 1;
  return fresh ? 0 : 'done';
}

/**
 * QA 2026-12-03 (wave 1 takes 60 s at 1× without a task): the second half of a step (step.then) – from then.kills
 * defeated enemies on, while the game runs slower than its speed focus („speed:2“). Else null.
 */
function thenOf(step, state, speed) {
  const th = step?.then;
  if (!th || !state || (state.stats?.kills ?? 0) < th.kills) return null;
  const m = /^speed:(\d+)$/.exec(th.focus?.ui ?? '');
  return m && speed >= Number(m[1]) ? null : th;
}

/** Speed a waitFocus on a speed button asks for („speed:3“ → 3), else null. */
function waitSpeed(step) {
  const m = /^speed:(\d+)$/.exec(step.waitFocus?.ui ?? '');
  return m ? Number(m[1]) : null;
}

/**
 * What the spotlight shows: { tile: [c, r, w, h] } | { ui: key } | null. speed: the game speed now (1, 2, 3).
 * Outside step.focusIn: step.waitFocus (QA 2026-12-03: 3× in wave 1), gone once the game runs that fast.
 * placed (Erstspieler-Pass): the asked building stands as a valid preview – the spotlight moves on to ✓.
 * A focus on a speed button goes once the game runs that fast.
 */
export function focusOf(step, tool, state = null, speed = 1, placed = false) {
  if (!step) return null;
  const th = thenOf(step, state, speed);
  if (th) return th.focus ?? null;
  if (step.focusIn && state && state.phase !== step.focusIn) {
    const want = waitSpeed(step);
    return step.waitFocus && !(want && speed >= want) ? step.waitFocus : null;
  }
  if (step.build) return tool !== step.build ? { ui: `build:${step.build}` } : placed ? { ui: 'confirm' } : { tile: step.tile };
  const fast = /^speed:(\d+)$/.exec(step.focus?.ui ?? '');
  if (fast && speed >= Number(fast[1])) return null;
  return step.focus ?? null;
}

/**
 * ART H4.2: the theme sign left of the card text – { kind: 'building', type } for a build step (and the first fight:
 * the crossbow), { kind: 'foe' } for path and gate, { kind: 'wave' } for the wave button and the tempo, else null.
 */
export function stepSign(step) {
  if (!step) return null;
  if (step.build) return { kind: 'building', type: step.build };
  if (step.gate || step.view === 'route') return { kind: 'foe' };
  if (step.id === 'flow') return { kind: 'building', type: 'crossbow' };
  const ui = step.focus?.ui ?? '';
  if (ui === 'wave' || ui.startsWith('speed:')) return { kind: 'wave' };
  if (ui === 'net') return { kind: 'building', type: 'depot' };
  if (ui === 'tech') return { kind: 'building', type: 'lab' };
  return null;
}

/** ART H4.2: card text split at „…“ (English “…”) into [{ text, key }] – the quoted keyword is drawn in gold. */
export function keyParts(text) {
  const out = [];
  const re = /„[^“]+“|“[^”]+”/g; // German „…“, English “…”
  let at = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > at) out.push({ text: text.slice(at, m.index), key: false });
    out.push({ text: m[0], key: true });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at), key: false });
  return out;
}

/** Is the spotlight a place to tap now (build button, field, ✓, wave or speed button)? The welcome frame is not. */
export function focusTaps(step) {
  return !!step && (!step.next || !!step.focus?.ui);
}

/**
 * The card text: the waiting text while the asked action is not possible yet (step.focusIn).
 * QA 2026-12-01: a build step names the button the player sees. Is the building's tab closed (openTab = id of
 * the open build tab, tool = chosen building), the text starts with that tab: „Tippe auf „Verarbeitung“, dann …“.
 */
export function stepText(step, state, openTab = null, tool = null, speed = 1) {
  const th = thenOf(step, state, speed);
  if (th) return th.text;
  if (step.focusIn && step.waitText && state.phase !== step.focusIn) {
    const want = waitSpeed(step);
    return want && speed >= want && step.waitFast ? step.waitFast : step.waitText;
  }
  if (!step.build || openTab === null || tool === step.build) return step.text;
  const tab = CONFIG.buildTabs.find((t) => t.items.includes(step.build));
  if (!tab || tab.id === openTab) return step.text;
  const open = t('Tippe auf „{tab}“', { tab: tab.name });
  const tap = t('Tippe auf „');
  return step.text.startsWith(tap) ? t('{open}, dann auf „{rest}', { open, rest: step.text.slice(tap.length) }) : `${open}. ${step.text}`;
}

/** Should the build countdown stop? Never when the player cannot pay the asked building
 *  (no income comes before the wave – a stopped countdown would lock the match). */
export function wantsHold(step, state) {
  if (!step?.hold || state.phase !== 'build') return false;
  if (step.build) return state.gold >= CONFIG.buildings[step.build].cost;
  return true;
}

/** Is the wave button dimmed? Only during the tutorial, in the steps before CONFIG.tutorial.waveFrom. */
export function waveDimmed(progress) {
  if (typeof progress !== 'number') return false;
  const from = STEPS().findIndex((st) => st.id === CONFIG.tutorial.waveFrom);
  return from > 0 && progress < from;
}

/**
 * QA 2026-12-02: the guided first match calls no wave without defence. Before CONFIG.tutorial.waveFrom the wave
 * button is locked in the build phase (a tap only shows CONFIG.tutorial.waveLock). The countdown can still start
 * the wave (wantsHold) – so the match never locks.
 */
export function waveLocked(progress, phase) {
  return phase === 'build' && waveDimmed(progress);
}

/**
 * QA 2026-12-02 (Kohlental 1/10–3/10): the locked wave button names the same next step as the tutorial card.
 * A build step has its own `lock` („Baue zuerst ein Sägewerk“), a card with a button asks for that button.
 * Returns { sub, toast } for the button and the toast after a tap.
 */
export function lockText(progress) {
  const lock = CONFIG.tutorial.waveLock;
  const step = stepAt(progress);
  const sub = step?.lock ?? (step?.next ? t('Tippe zuerst auf „{next}“', { next: step.next }) : null);
  return sub ? { sub, toast: `${sub}. ${lock.then}` } : { sub: lock.sub, toast: lock.toast };
}

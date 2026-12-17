// Staged learning on campaign maps (VISION §0 point 3, SL-022): systems open one after another.
// A stage lists what it opens (building types, 'research', 'upgrade') and when it opens:
//   when.built: type – a building of this type exists;  when.after: n – wave n is over.
// Texts: locked (why it is not there yet), title, text (what it does), tip (when it pays off).
// Opened stages stay open (state.learned), even if the trigger building is torn down later.
import { CONFIG } from '../config.js';
import { t } from '../i18n.js';
import { buildCost } from './talents.js';

const NONE = [];

/**
 * QA-SOFORT 17.12. (Kohlental after W9: „Jetzt … ≈ 190 Gold“, the player had 64): a stage with `price` (building types)
 * and `tipPoor` shows tipPoor while the gold now does not pay the price.
 */
export function stageTip(state, stage) {
  if (!stage.tipPoor || !stage.price) return stage;
  const cost = stage.price.reduce((sum, type) => sum + buildCost(state, type), 0);
  return (state.gold ?? 0) >= cost ? stage : { ...stage, tip: stage.tipPoor };
}

/** Stages of this match (only campaign maps with a `learn` list have any). */
export function learnStages(state) {
  if (state.rules !== 'campaign') return NONE;
  return CONFIG.maps[state.mapId]?.campaign?.learn ?? NONE;
}

/**
 * SL-053 rollout: a rule with a stage of the same id (e.g. 'bonds', 'veterans' on Kohlental) works only once the
 * stage is open – the first match keeps the tutorial free of new rules. Without such a stage the rule is open.
 */
export function stageOpen(state, id) {
  for (const st of learnStages(state)) if (st.id === id) return !!state.learned?.[id];
  return true;
}

/** The closed stage that holds `what` back (building type, 'research' or 'upgrade'), or null. */
export function learnBlock(state, what) {
  for (const st of learnStages(state)) {
    if (!state.learned?.[st.id] && st.opens.includes(what)) return st;
  }
  return null;
}

/**
 * Art 2026-12-02: a locked upgrade button names the lock and the price, so the player can plan ahead,
 * e.g. "🔒 Welle 4 · 25 Gold" or "🔒 Forschung · 60 Gold". `why` is a stage or a short text.
 */
export function lockPrice(why, cost) {
  const text = typeof why === 'string' ? why : why?.when?.after ? t('Welle {n}', { n: why.when.after }) : lockShort(why);
  return `🔒 ${text} · ${t('{n} Gold', { n: cost })}`;
}

/** Short lock text for a button (QA 2026-11-30: the reason stands on the locked button), e.g. "nach Welle 4". */
export function lockShort(stage) {
  if (!stage) return '';
  if (stage.when?.after) return t('nach Welle {n}', { n: stage.when.after });
  if (stage.when?.built) return t('nach {name}', { name: CONFIG.buildings[stage.when.built]?.short ?? CONFIG.buildings[stage.when.built]?.name ?? t('Bau') });
  return t('noch gesperrt');
}

function triggered(state, when) {
  if (when.built) return state.buildings.some((b) => b.type === when.built);
  return state.wave > when.after || (state.wave === when.after && state.phase !== 'wave');
}

/** Opens every stage whose trigger is met. Returns true if a stage opened. */
export function stepLearn(state) {
  const stages = learnStages(state);
  if (!stages.length) return false;
  let opened = false;
  for (const st of stages) {
    if (state.learned[st.id] || !triggered(state, st.when)) continue;
    state.learned[st.id] = true;
    opened = true;
  }
  return opened;
}

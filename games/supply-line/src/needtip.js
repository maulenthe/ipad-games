// Bedarf sichtbar (Gesellschafter 20.12.): the tip behind the red sign – what is missing, the way out in one sentence,
// one button. Built from the same parts as the panel row and the warnings (feedcause.js, netplan.js dryStep, the
// Kettenplan), so every place names the same cause. Pure view data (no DOM, no state change).
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { def } from './sim/network.js';
import { needOf } from './sim/need.js';
import { chainPlan } from './sim/chainplan.js';
import { feedCause, makerOf } from './feedcause.js';
import { dryStep, chainAdvice } from './netplan.js';

/** „Holz fehlt“ / „Bolzen fehlen“. */
export function lackText(good) {
  const name = CONFIG.goods[good].name;
  return CONFIG.missingLink.plural.includes(good) ? t('{good} fehlen', { good: name }) : t('{good} fehlt', { good: name });
}

/**
 * The tip for building b: { id, good, head („Bolzen fehlen“), step (one sentence), act (button text | null), go }.
 * go – what the button does (needflow.js): { fix: id } the step of feedcause.js (build tool of the missing maker, the
 * busy node, the depot ghost), { chain: tower } the Kettenplan of that tower (ghosts + „Kette bauen ✓“),
 * { tool } a build tool, { id } select that building. null when b lacks nothing.
 */
export function needTip(state, b) {
  const d = def(b.type);
  const feed = feedCause(state, b);
  const good = needOf(state, b) ?? feed?.good;
  if (!good) return null;
  const head = lackText(good);
  // „Holz fehlt. Baue ein Sägewerk …“: the step of a missing link starts with the head – say it once.
  const step = feed?.step?.startsWith(`${head}. `) ? feed.step.slice(head.length + 2) : feed?.step ?? null;
  const tip = { id: b.id, good, head, step, act: feed?.act ?? null, go: feed?.target ? { fix: b.id } : null };
  if (!d.tower) return tip;
  // A tower whose chain has a gap: one tap plans the whole chain (not only the next link).
  const plan = feed?.kind === 'chain' ? chainPlan(state, b.type) : null;
  if (plan?.steps.length && !plan.reason) {
    return { ...tip, step: t('Die Kette für {good} ist nicht komplett.', { good: CONFIG.goods[good].name }), act: t('Kette bauen ›'), go: { chain: b.type } };
  }
  if (plan?.reason) return { ...tip, step: plan.reason, act: null, go: null };
  if (tip.step) return tip;
  // The chain stands: it makes too little, a node is busy, or the way is long (the step of the warning, netplan.js).
  const ds = dryStep(state, b.type, [b.id]);
  if (ds?.kind === 'node') return { ...tip, step: ds.text, act: t('Zum Ausbau ›'), go: { id: ds.node } };
  if (ds?.kind === 'steer') return { ...tip, step: ds.text, act: ds.maker != null ? t('Zeigen ›') : null, go: ds.maker != null ? { id: ds.maker } : null };
  if (ds?.kind === 'net') return { ...tip, step: ds.text, act: t('Depot ›'), go: { tool: 'depot' } };
  const more = ds?.kind === 'chain' ? chainAdvice(state, good)?.types?.[0] : null;
  const maker = more ?? makerOf(good);
  return { ...tip, step: ds?.text ?? t('Die Kette liefert zu wenig {good}.', { good: CONFIG.goods[good].name }), act: maker ? t('Bauen ›') : null, go: maker ? { tool: maker } : null };
}

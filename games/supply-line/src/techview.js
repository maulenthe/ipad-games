// Clean-Pass 2026-12-03 (Art, Forschung): every number once. A node shows its price in one line (none when researched),
// the button of the detail card carries the state („Erforschen · 120 FP“ or „Noch 108 FP“). No state chip, no extra line.
// Pure: no DOM, no state access.
import { t } from './i18n.js';

/**
 * n: node of techModel() – { state: 'done' | 'ok' | 'poor' | 'locked' | 'soon' | 'closed', cost, missing, reason, requires }
 * Returns {
 *   foot: price line under the node ('' when researched), footTone: 'afford' | 'short' | '',
 *   button: { label, ok } for the detail card,
 * }
 */
export function techNodeView(n, pairName = null) {
  // Probe „Forschung mit Weiche“: the closed side of a switch shows no price – it cannot be bought any more.
  // SLC-022 Scheibe 3: the Forschungsakte makes the next Weiche free (cost 0) – „gratis“ instead of „0 FP“.
  const price = n.cost === 0 ? t('gratis') : t('{n} FP', { n: n.cost });
  const foot = n.state === 'done' ? '' : n.state === 'soon' ? t('bald') : n.state === 'closed' ? t('nicht gewählt') : price;
  const footTone = n.state === 'ok' ? 'afford' : n.state === 'done' ? '' : 'short';
  let label;
  if (n.state === 'done') label = t('Erforscht ✓');
  // POLISH 3 (QA 05.12.): the closed side names the side the player took.
  else if (n.state === 'closed') label = pairName ? t('Weiche: „{name}“ gewählt', { name: pairName }) : t('Weiche: andere Wahl');
  else if (n.state === 'ok' && n.repeat) label = t('Stufe {l} · {n} FP', { l: (n.level ?? 0) + 1, n: n.cost }); // SLC-018
  else if (n.state === 'ok') label = n.cost === 0 ? t('Erforschen · gratis') : t('Erforschen · {n} FP', { n: n.cost });
  else if (n.state === 'poor') label = n.missing > 0 ? t('Noch {n} FP', { n: n.missing }) : (n.reason || t('Nicht möglich')).replace(/\.$/, '');
  else if (n.state === 'locked') label = t('🔒 Gesperrt');
  else label = t('Bald');
  // SLC-018 Wiederholbare Forschung: the level as a badge on the disc (none before the first level)
  const badge = n.repeat && n.level > 0 ? String(n.level) : '';
  return { foot, footTone, badge, button: { label, ok: n.state === 'ok' } };
}

/**
 * POLISH 3 (QA 05.12.): the prerequisite line of the detail card. Met → { met: true, names } („✓ Fließband“: for an
 * `anyOf` node only the side taken); open → { met: false, items: [{ name, met }], or } („Braucht: A oder B“); none → null.
 * stateOf(id) → node state, nameOf(id) → name.
 */
export function reqView(n, stateOf, nameOf) {
  if (!n.requires?.length) return null;
  const done = n.requires.filter((r) => stateOf(r) === 'done');
  if (n.anyOf ? done.length > 0 : done.length === n.requires.length) return { met: true, names: done.map(nameOf) };
  return { met: false, or: !!n.anyOf, items: n.requires.map((r) => ({ name: nameOf(r), met: stateOf(r) === 'done' })) };
}

/** Depth of a node in the tree from the prerequisites this map offers (a given chain does not push a node down). */
export function offeredDepth(id, nodes, offered) {
  const req = (nodes[id]?.requires ?? []).filter((r) => offered.has(r));
  const d = req.length ? 1 + Math.max(...req.map((r) => offeredDepth(r, nodes, offered))) : 0;
  // Probe „Forschung mit Weiche“: a switch has no predecessor (QA-Spaß 04.12.), but it keeps its own row below the
  // branch – both sides side by side with „oder“; in the first row a branch with 4 nodes would not fit its column.
  return nodes[id]?.pair && offered.has(nodes[id].pair) ? Math.max(1, d) : d;
}

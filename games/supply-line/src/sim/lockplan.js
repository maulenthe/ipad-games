// SL-050 (QA 2026-12-03): what locking or freeing a depot link changes, before the player sees it in the load bars.
// QA: „Die Sperre ändert nichts, was ich sehe. Ich weiß nicht, ob das HQ voll ist und ob der Umweg hilft.“
// Model: the routes that carried goods lately (logistics.routeTraffic) move to the shortest route of the network
// with the new locks; their traffic leaves the depots of the old route and loads the depots of the new one.
import { CONFIG } from '../config.js';
import { t } from '../i18n.js';
import { getNetwork, networkWithLocks, linkKey, depotStats } from './network.js';
import { routeTraffic } from './logistics.js';
import { talentMul } from './talents.js';

function same(p, q) {
  if (!p || !q || p.length !== q.length) return false;
  for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return false;
  return true;
}

/** Short name of a depot for the toast: HQ, Vorposten or Depot. */
export function depotName(b) {
  if (b.outpost) return CONFIG.buildings.hq.outpost.name;
  return b.type === 'hq' ? 'HQ' : CONFIG.buildings[b.type].name;
}

/**
 * Effect of setting the link a–b to `locked`. Returns
 * { moved (tokens/s that change their way), longer (max extra depots of a new route), relief, strain }
 * where relief / strain = null | { id, name, before, after } (load 0..1+, the depot that gains / loses most).
 */
export function lockEffect(state, a, b, locked) {
  const key = linkKey(a, b);
  const locks = (state.locks ?? []).filter((k) => k !== key);
  if (locked) locks.push(key);
  const now = getNetwork(state);
  const next = networkWithLocks(state, locks);
  const delta = new Map();
  const add = (id, v) => delta.set(id, (delta.get(id) ?? 0) + v);
  let moved = 0;
  let longer = 0;
  for (const r of routeTraffic(state)) {
    const s = r.ids[0];
    const e = r.ids[r.ids.length - 1];
    const was = now.route(s, e);
    const will = next.route(s, e);
    if (!will || same(was, will)) continue;
    moved += r.rate;
    longer = Math.max(longer, will.length - r.ids.length);
    for (const id of r.ids) add(id, -r.rate);
    for (const id of will) add(id, r.rate);
  }
  const hub = talentMul(state, 'throughput');
  let relief = null;
  let strain = null;
  for (const [id, v] of delta) {
    if (Math.abs(v) < 1e-9) continue;
    const d = now.depotById.get(id);
    const st = d && depotStats(d);
    if (!st) continue;
    const before = Math.max(0, d.load);
    const after = Math.max(0, before + v / (st.throughput * hub));
    const row = { id, name: depotName(d), before, after, change: after - before };
    if (row.change < 0 && (!relief || row.change < relief.change)) relief = row;
    if (row.change > 0 && (!strain || row.change > strain.change)) strain = row;
  }
  return { moved, longer, relief, strain };
}

const pct = (x) => Math.round(Math.min(1, x) * 100);

/**
 * One line for the toast after a tap on a link chip (Spielersprache, Vorher → Nachher).
 * QA 04.12. (Bergpass W10, POLISH 1): a lock that frees no depot only costs – the verdict comes first:
 * „Verbindung gesperrt · lohnt nicht: kein Depot wird frei · Umweg +1 Depot · Depot 35 % → 43 %“, a useful lock says
 * „… · entlastet HQ 100 % → 70 %“.
 */
export function linkLockText(effect, locked) {
  const head = locked ? t('Verbindung gesperrt') : t('Verbindung frei');
  if (effect.moved < CONFIG.logistics.trafficMin) {
    return locked ? t('Verbindung gesperrt – hier lief zuletzt nichts, die Sperre ändert gerade nichts') : head;
  }
  const parts = [head];
  const freed = effect.relief ? `${effect.relief.name} ${pct(effect.relief.before)} % → ${pct(effect.relief.after)} %` : null;
  if (locked) parts.push(freed ? t('entlastet {what}', { what: freed }) : t('lohnt nicht: kein Depot wird frei'));
  else if (freed) parts.push(freed);
  if (effect.longer > 0) parts.push(effect.longer === 1 ? t('Umweg +1 Depot') : t('Umweg +{n} Depots', { n: effect.longer }));
  if (effect.strain && effect.strain.after >= CONFIG.logistics.loadFull) parts.push(t('{name} dann voll', { name: effect.strain.name }));
  else if (effect.strain && !effect.relief) parts.push(`${effect.strain.name} ${pct(effect.strain.before)} % → ${pct(effect.strain.after)} %`);
  return parts.join(' · ');
}

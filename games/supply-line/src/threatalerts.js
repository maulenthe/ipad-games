// Threat alerts (moved out of main.js, Code-Atlas Scheibe 9): the map line about enemies that attack the network –
// saboteurs (cut a link), sappers (jam a depot), jammers (radio hole), the thaw (ways over the ice) and the enemy
// convoy – plus the rings of netfoes.js for the next wave. Pure functions of the state, no DOM.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { getMap } from './sim/map.js';
import { sabotageThreat, worstCut } from './sim/sabotage.js';
import { sapThreat, worstJam } from './sim/sapper.js';
import { jamZone } from './sim/jammer.js';
import { thawAhead, iceLinks } from './sim/thaw.js';
import { convoyOf, isConvoy, convoyPct } from './sim/convoy.js';
import { waveCount, wavePreview, waveGroups, routeOf, nextNetWave } from './sim/waves.js';

// The path scan of the next wave runs again only when the map, the wave or the network changed.
let memo = { key: '', threat: null, sap: null, jam: null };
const keyOf = (s) => `${s.mapId}|${s.wave}|${s.netRev}`;
const fresh = (s) => s.phase === 'build' && memo.key === keyOf(s);

/** Key of the link the next wave's saboteurs aim at, in the build phase (netfoes.js rings it), else null. */
export const threatAim = (s) => (fresh(s) ? memo.threat?.link?.key ?? null : null);

/** QA-Spaß 04.12. (Probe Störsender): the radio-hole zone of the next wave in the build phase (netfoes.js), else null. */
export const threatJam = (s) => (fresh(s) ? memo.jam : null);

/** SL-052 Sappeur: id of the depot the next wave's sappers aim at, in the build phase (netfoes.js rings it), else null. */
export const threatDepot = (s) => (fresh(s) ? memo.sap?.depot?.id ?? null : null);

/**
 * QA-Spaß 04.12. (Probe Saboteur): during a cut the line says how long the link carries nothing; in the build phase
 * before a wave with saboteurs it says that they aim at a link. „Zeigen ›“ (focus `link:<key>`) glides there.
 */
export function sabotageAlert(s) {
  const cut = worstCut(s);
  if (cut) {
    return { kind: 'warn', id: 'cut', focus: `link:${cut.link.key}`,
      text: t('Verbindung gekappt · noch {n} s', { n: Math.ceil(cut.left) }),
      act: t('Ein Turm an der Kreuzung stoppt Saboteure.') };
  }
  const jam = worstJam(s); // SL-052 Sappeur: a jammed depot, with the seconds until it works again
  if (jam) {
    return { kind: 'warn', id: 'jam', focus: jam.depot.id,
      text: t('Depot lahm · noch {n} s', { n: Math.ceil(jam.left) }),
      act: t('Ein Turm am Depot stoppt Sappeure.') };
  }
  if (s.phase !== 'build' || s.wave >= waveCount(s)) return null;
  const key = keyOf(s);
  if (memo.key !== key) {
    const piers = getMap(s.mapId).piers;
    const preview = wavePreview(s.wave + 1, piers ? piers.length : 1, s);
    memo = { key, threat: sabotageThreat(s, preview), sap: sapThreat(s, preview), jam: jamZone(s, preview) };
  }
  if (memo.threat?.link) {
    return { kind: 'warn', id: 'sabotage', focus: `link:${memo.threat.link.key}`,
      text: t('Saboteure in Welle {w}', { w: s.wave + 1 }),
      // POLISH 1 (QA 05.12.): names the target mode; QA 15.12. (Vorposten W20): short, the long sentence was cut
      act: t('Turm an der Kreuzung, Ziel „Netz“.') };
  }
  if (memo.sap?.depot) {
    return { kind: 'warn', id: 'sapper', focus: memo.sap.depot.id,
      text: t('Sappeure in Welle {w}', { w: s.wave + 1 }),
      act: t('Ein Turm am Depot stoppt sie.') };
  }
  // QA-Spaß 04.12. (Probe Störsender): which ways lie in the radio hole – a visible choice before the wave.
  const zone = memo.jam;
  if (!zone) return null;
  const n = zone.links.length;
  return { kind: 'warn', id: 'jammer', focus: 'jamzone:',
    // ≤ 30 characters: the line is cut at 1180 × 820 beyond that
    text: n > 1 ? t('Funkloch in Welle {w}: {n} Wege', { w: s.wave + 1, n })
      : n ? t('Funkloch in Welle {w}: 1 Weg', { w: s.wave + 1 }) : t('Störsender in Welle {w}', { w: s.wave + 1 }),
    act: n ? t('Wege abseits vom Pfad fahren weiter.') : t('Volle Magazine überbrücken das Funkloch.') };
}

/**
 * Map 12 „Eisgang“: from `CONFIG.thaw.warn` build phases before the thaw, the ways over the ice and the wave after
 * which they break. „Zeigen ›“ shows the first of them in the network view.
 */
export function thawAlert(s) {
  const at = thawAhead(s);
  if (at == null || s.wave < at - CONFIG.thaw.warn) return null;
  const ice = iceLinks(s);
  if (!ice.length) return null;
  const n = ice.length;
  return { kind: 'warn', id: 'thaw', focus: `link:${ice[0].key}`,
    // ≤ 30 characters: the line is cut at 1180 × 820 beyond that
    text: n > 1 ? t('Eisgang nach Welle {w}: {n} Wege', { w: at, n }) : t('Eisgang nach Welle {w}: 1 Weg', { w: at }),
    act: t('Baue vorher einen Brücken-Weg.') };
}

/** Probe Tross: route of the first supply wagon of wave num, -1 without one. */
export function convoyRoute(s, num) {
  const routes = getMap(s.mapId).routes.length;
  const groups = waveGroups(num, s);
  const gi = groups.findIndex((g) => isConvoy(g.type));
  return gi < 0 ? -1 : routeOf(gi, 0, routes, groups[gi].front);
}

/**
 * Probe „Feindlicher Tross“: one line about the enemy supply. In a wave with a wagon on the path: what it decides.
 * In the build phase: what the last wagon did to this wave, else a wagon in the next wave. „Zeigen ›“ glides to the
 * wagon (wave) or to the entry of its path (build phase).
 */
export function convoyAlert(s) {
  const shift = Math.round(CONFIG.enemies.convoy.convoy.shift * 100);
  if (s.phase === 'wave') {
    if (!s.enemies.some((e) => e.hp > 0 && isConvoy(e.type))) return null;
    return { kind: 'warn', id: 'convoy', focus: 'convoy:',
      text: t('Tross unterwegs: fällt er, hat Welle {w} −{p} %', { w: s.wave + 1, p: shift }),
      act: t('Kommt er durch: +{p} % Lebenspunkte.', { p: shift }) };
  }
  if (s.phase !== 'build' || s.wave >= waveCount(s)) return null;
  const next = convoyOf(s).next;
  if (next > 0) { // a wagon that fell was told by its toast; only the stronger wave is a warning
    return { kind: 'warn', id: 'convoy', focus: null,
      text: t('Welle {w}: {pct} Lebenspunkte durch den Tross', { w: s.wave + 1, pct: convoyPct(next) }),
      act: t('Der Tross ist durchgekommen.') };
  }
  if (convoyRoute(s, s.wave + 1) < 0) return null;
  return { kind: 'warn', id: 'convoy', focus: 'convoy:',
    text: t('Tross in Welle {w}', { w: s.wave + 1 }),
    act: t('Fällt er: Welle {n} −{p} %. Kommt er durch: +{p} %.', { n: s.wave + 2, p: shift }) };
}

/** QA-Spaß 05.12.: what target mode „Netz“ does and costs, before the choice (one line under „Ziel“). */
export function netHint(s) {
  const next = nextNetWave(s, s.phase === 'wave' ? s.wave : s.wave + 1);
  return next ? t('Netz: zuerst Netz-Gegner ({n} in Welle {w}) · Läufer laufen weiter', { n: next.n, w: next.wave })
    : t('Netz: keine Netz-Gegner mehr · schießt wie „Erster“');
}

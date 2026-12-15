// Match news (moved out of main.js updateUI, Code-Atlas Scheibe 4b): one toast per event of a match – a field runs
// dry, a saboteur cuts a link, a sapper jams a depot, a jammer stops carriers, the first rank-up, the ice breaks, a
// convoy wagon falls or gets through. Each event is told once per state object, so a new match starts fresh.
import { CONFIG } from './config.js';
import { t, low } from './i18n.js';
import { newlyEmpty } from './sim/reserves.js';
import { thawChoice } from './netgap.js';

const emptySeen = new WeakMap(); // SL-055: state -> Set of worked-out fields already announced
const regrowSeen = new WeakSet(); // Endlos II: states whose regrowing fields were announced (once per match view)
const cutsSeen = new WeakMap(); // SL-052: saboteur cuts already told, per state object
const jamsSeen = new WeakMap(); // SL-052 Sappeur: jammed depots already told, per state object
const slowSeen = new WeakMap(); // SL-052 Störsender: slowed carriers already told, per state object
const ranksSeen = new WeakMap(); // SL-053: rank-ups already told, per state object
const thawSeen = new WeakMap(); // map 12 „Eisgang“: the break of the ice already told, per state object
const convoySeen = new WeakMap(); // Probe Tross: wagons caught/through already told, per state object

/** host = { toast (ui.showToast), modalOpen (ui.isModalOpen), openThaw } – called once per UI update. */
export function tellNews(state, host) {
  // SL-055 map 8: one toast when a field runs dry (per state object, so a new match starts fresh).
  if (state.reserves) {
    if (!emptySeen.has(state)) emptySeen.set(state, new Set());
    for (const g of newlyEmpty(state, emptySeen.get(state))) {
      const good = low(CONFIG.goods[g].name); // QA 15.12.: en „One wood field is empty.“ (de keeps „Holz“)
      host.toast(state.endless
        ? t('Ein Feld ist leer: {good}. Es wächst nach jeder Welle um {n} % nach. Mehr {good} bringt ein zweites Feld.', { good, n: Math.round(CONFIG.reserves.endlessRegrow * 100) })
        : t('Ein Feld ist leer: {good}. Reiß die Werke dort ab und baue auf dem nächsten Feld.', { good }), 4200, false, true);
    }
    if (state.stats.regrow && !regrowSeen.has(state)) {
      regrowSeen.add(state);
      host.toast(t('Endlos: Die Felder wachsen nach. Nach jeder Welle +{n} % ihres Vorrats.', { n: Math.round(CONFIG.reserves.endlessRegrow * 100) }), 4200, false, true);
    }
  }
  // SL-052: one toast when a saboteur cuts a link (per state object).
  const cutsNow = state.stats.cuts ?? 0;
  if (cutsNow > (cutsSeen.get(state) ?? cutsNow)) {
    host.toast(t('Ein Saboteur hat eine Verbindung gekappt. Sie trägt {n} s lang nichts.', { n: CONFIG.enemies.saboteur.saboteur.cut }), 4200, false, true);
  }
  cutsSeen.set(state, cutsNow);
  // SL-052 Sappeur: one toast when a sapper jams a depot (per state object).
  const jamsNow = state.stats.jams ?? 0;
  if (jamsNow > (jamsSeen.get(state) ?? jamsNow)) {
    host.toast(t('Ein Sappeur hat ein Depot lahmgelegt. Es gibt {n} s lang nichts weiter.', { n: CONFIG.enemies.sapper.sapper.jam }), 4200, false, true);
  }
  jamsSeen.set(state, jamsNow);
  // SL-052 Störsender: one toast when a jammer slows the first carrier of a match.
  const slowNow = state.stats.jammed ?? 0;
  if (slowNow > 0 && (slowSeen.get(state) ?? slowNow) === 0) {
    host.toast(t('Ein Störsender hält deine Träger an. Im violetten Kreis stehen sie still, bis er weiterzieht oder fällt.'), 4200, false, true);
  }
  slowSeen.set(state, slowNow);
  // SL-053 probe: one toast at the first rank-up of a match (the map shows every later one with ring and word).
  const ranksNow = state.stats.rankUps ?? 0;
  if (ranksNow > 0 && (ranksSeen.get(state) ?? ranksNow) === 0) {
    host.toast(t('Rang I: Dieser Turm hat {n} Gegner besiegt und macht jetzt +{p} % Schaden. Reißt du ihn ab, ist der Rang verloren.',
      { n: CONFIG.veterans.ranks[0], p: Math.round(CONFIG.veterans.damage * 100) }), 4200, false, true);
  }
  ranksSeen.set(state, ranksNow);
  // Map 12 „Eisgang“: one toast when the ice breaks (the network view shows the gaps that it left).
  const thawNow = !!state.thawed;
  if (thawNow && thawSeen.get(state) === false && thawChoice(state) && !host.modalOpen()) {
    host.openThaw(); // a bank lost its way: the card with both ways tells the break itself
  } else if (thawNow && thawSeen.get(state) === false) {
    const n = state.stats.thawLinks ?? 0;
    host.toast(n > 1 ? t('Das Eis ist gebrochen: {n} Wege über den Fluss sind weg. Nur die Brücken führen hinüber.', { n })
      : n ? t('Das Eis ist gebrochen: 1 Weg über den Fluss ist weg. Nur die Brücken führen hinüber.')
        : t('Das Eis ist gebrochen. Nur die Brücken führen noch über den Fluss.'), 4800, n > 0, true);
  }
  thawSeen.set(state, thawNow);
  // Probe Tross: one toast per wagon that fell or got through.
  const cv = (state.stats.convoyCaught ?? 0) * 1000 + (state.stats.convoyPassed ?? 0);
  const cvSeen = convoySeen.get(state) ?? cv;
  if (cv !== cvSeen) {
    const p = Math.round(CONFIG.enemies.convoy.convoy.shift * 100);
    const caught = Math.floor(cv / 1000) > Math.floor(cvSeen / 1000);
    host.toast(caught
      ? t('Trosswagen gefallen: Beute ins HQ. Die nächste Welle hat −{p} % Lebenspunkte.', { p })
      : t('Ein Trosswagen ist durchgekommen. Die nächste Welle hat +{p} % Lebenspunkte.', { p }), 4200, false, true);
  }
  convoySeen.set(state, cv);
}

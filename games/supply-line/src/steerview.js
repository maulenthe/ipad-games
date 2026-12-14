// Code-Atlas (Scheibe 31, 13.12.): the ★ question of the wave preview (Vorrang for one works before an air or ground
// wave, tried on copies) and the ★ text of a factory panel, out of main.js. Texts and rules stay as they were.
// host: state() → the running match, fc (forecast run, `fc.key`). Returns { steerPreview(st), steerGainText(r),
// updateSteerTrial(ms), steerModel(steer), shownTrial(id) }.
import { CONFIG } from './config.js';
import { t, low } from './i18n.js';
import { def } from './sim/network.js';
import { forecastable } from './sim/forecast.js';
import { steerAhead, steerTrialStart, steerTrialStep, steerTrialResult, swapTrialStart, swapTrialResult } from './sim/steertrial.js';
import { goodName } from './infomodel.js';

export function createSteerView({ state, fc }) {
  /**
   * QA-Spaß 06.12. (Frostsee): the preview line „Luft-Welle: ★ Flakwerk?“ with one tap, when the next wave wants the
   * other works first (sim/steer.js steerHint). CEO 06.12. („3 von 17 ♥ sagt nicht, wie viel ★ ändert“): the question
   * looks one wave further (a ground wave before an air wave) and shows only after both choices were played on copies
   * (sim/steertrial.js) and ★ saves lives; the note gives both numbers. { id, rivals, text, note } or null.
   */
  function steerPreview(st) {
    if (swapMap(st)) return swapPreview(st);
    const h = steerAhead(st);
    const r = h && sq.of === st && sq.key === steerKey(h) ? sq.shown : null;
    if (!r || r.gain <= 0) return null;
    const name = def(h.type).name;
    const n = h.wave;
    let text;
    if (n === st.wave + 1) text = h.air ? t('Luft-Welle: ★ {name}?', { name }) : t('Boden-Welle: ★ {name}?', { name });
    else text = h.air ? t('Welle {n} ist eine Luft-Welle: ★ {name} schon jetzt?', { n, name }) : t('Welle {n} ist eine Boden-Welle: ★ {name} schon jetzt?', { n, name });
    // POLISH (QA 06.12., Frostsee W8): one number for „ohne ★“ – the forecast above. The ★ line gives only what ★ saves.
    return { id: h.id, rivals: h.rivals, text, note: steerGainText(r), ...steerCostLine(r) };
  }

  /** POLISH (QA 06.12.): what ★ saves up to the trial's last wave – „★ rettet bis Welle 9: +14 ♥“. */
  function steerGainText(r) {
    if (r.way) return t('bis Welle {n}: {res}', { n: r.until, res: wayResult(r.way) });
    return t('★ rettet bis Welle {n}: +{g} ♥', { n: r.until, g: r.gain });
  }

  // Probe „★ als Tausch“ (QA-Spaß 14.12., Frostsee W18): on a map with `prioYield` the question shows both ways with
  // their ♥ – „★ Gießerei ✓ 17 ♥ · ★ Flakwerk ✗ Niederlage“ – one tap on a way gives that works ★.
  const swapMap = (st) => !!CONFIG.maps[st.mapId]?.prioYield;
  const wayResult = (w) => (w.lost ? t('✗ Niederlage') : t('{n} ♥', { n: w.lives }));

  /** { text, ways: [{ id, rivals, name, result, best, lost, now }] } when the two ways end with different ♥, else null. */
  function swapPreview(st) {
    const r = sq.of === st && sq.key === swapKey() ? sq.shown : null;
    if (!r || r.ways[0].lives === r.ways[1].lives) return null;
    const best = Math.max(...r.ways.map((w) => w.lives));
    const ways = r.ways.map((w) => ({ id: w.id, rivals: w.rivals, name: def(w.type).name, result: wayResult(w), best: w.lives === best, lost: w.lost,
      now: !!st.buildings.find((b) => b.id === w.id)?.prio }));
    // QA-Spaß 14.12. (6/10, „der Wechsel in W21 fällt nur auf, wenn ich die Vorschau jede Welle lese“): the ★ stands
    // on the weaker way – one line names the way that holds better now.
    const lead = ways.some((w) => w.now && !w.best) ? ways.find((w) => w.best) : null;
    return {
      // QA-Spaß 14.12. (5/10): „7 ♥ las ich zuerst als Verlust“ – the head names the wave the ♥ belong to.
      text: t('★ an welches Werk? ♥ nach Welle {n}:', { n: r.until }),
      ways,
      flip: lead ? t('Neu: ★ {name} hält jetzt besser.', { name: lead.name }) : null,
    };
  }

  /**
   * QA-Spaß 06.12. (Frostsee, „die Zeile nennt auch den Preis von ★“): which towers ★ fills and which it leaves empty,
   * from the trial (steertrial.js steerCost). { cost: „Mit ★: Flak leer 1 → 0 · Mörser leer 0 → 2“, price: bool }.
   */
  function steerCostLine(r) {
    const row = (x) => t('{name} leer {a} → {b}', { name: def(x.type).name, a: x.from, b: x.to });
    const parts = [...r.relief.map(row), ...r.price.map(row)];
    if (!r.price.length) parts.push(t('Preis: keiner'));
    return { cost: t('Mit ★: {list}', { list: parts.join(' · ') }), price: r.price.length > 0 };
  }

  // CEO 06.12. (Frostsee W8): trial of the ★ question – both choices on copies up to steerHorizon, stepped in slices
  // after the forecast like the build trial. Runs again when buildings, ★ or the wave change (forecastKey).
  const sq = { of: null, key: '', job: null, shown: null };
  const steerKey = (h) => `${fc.key}|${h.id}|${h.wave}|${h.rivals.join(',')}`;
  // QA 14.12. (Frostsee W17): a tap on a way only moves the ★ – both ways are already played, so ★ is not in the key.
  const swapKey = () => fc.key.replaceAll('*', '');
  function updateSteerTrial(budgetMs) {
    const st = state();
    const swap = swapMap(st);
    const h = !swap && forecastable(st) ? steerAhead(st) : null;
    const key = swap ? (forecastable(st) ? swapKey() : '') : h ? steerKey(h) : '';
    if (sq.of !== st || key !== sq.key) {
      Object.assign(sq, { of: st, key, job: !key ? null : swap ? swapTrialStart(st) : steerTrialStart(st, h), shown: null });
    }
    if (!sq.job) return;
    const t0 = performance.now();
    while (!steerTrialStep(sq.job, CONFIG.forecast.sliceTicks) && performance.now() - t0 < budgetMs);
    if (sq.job.done) { sq.shown = swap ? swapTrialResult(sq.job) : steerTrialResult(sq.job); sq.job = null; }
  }

  /** Probe Werk-Vorrang: panel text of the ★ toggle of a factory (sim/steer.js steerOf), or null. */
  function steerModel(st) {
    if (!st) return null;
    const goods = st.goods.map((g) => low(goodName(g))).join(' + ');
    let note;
    const n = CONFIG.maps[state().mapId]?.prioYield;
    if (st.prio && n && goods) note = t('Bekommt {k} von {n} Lieferungen {goods}, die anderen Werke den Rest.', { k: n - 1, n, goods });
    else if (st.prio) note = goods ? t('Bekommt {goods} vor allen anderen Werken.', { goods }) : t('Bekommt seine Güter vor allen anderen Werken.');
    else if (st.taker) note = t('{good} geht zuerst an: {name}. ★ Vorrang holt es hierher.', { good: goodName(st.taker.good), name: def(st.taker.type).name });
    else note = t('★ Vorrang: Dieses Werk bekommt seine Güter vor den anderen Werken.');
    return { prio: st.prio, note, warn: !st.prio && !!st.taker };
  }

  /** onSteer: the finished trial of this ★ question (its ♥ go into the toast), or null. */
  function shownTrial(id) {
    if (sq.of !== state() || !sq.shown) return null;
    const way = sq.shown.ways?.find((w) => w.id === id);
    if (way) return { way, until: sq.shown.until };
    return sq.shown.id === id && sq.shown.gain > 0 ? sq.shown : null;
  }

  return { steerPreview, steerGainText, updateSteerTrial, steerModel, shownTrial };
}

// Eisgang (map 12) decision card (QA idea 05.12.): the ice broke and a bank lost its way to the HQ – both ways with the
// numbers of this match. Pure model for ui.openThaw (moved out of main.js, Code-Atlas Scheibe 4b).
import { CONFIG } from './config.js';
import { t, low } from './i18n.js';
import { fmt } from './ui.js';
import { getMap } from './sim/map.js';
import { depotStats } from './sim/network.js';
import { isUnlocked } from './sim/buildings.js';
import { buildCost } from './sim/talents.js';
import { wavePreview } from './sim/waves.js';
import { challengeOf, challengeText } from './sim/challenge.js';
import { gapFor, thawChoice, gapCostsStar } from './netgap.js';

/** One row per good of the cut-off bank: the only source (red) or how many makers are left. */
function thawGoods(goods, give) {
  return goods.map((g) => {
    const name = CONFIG.goods[g.good].name;
    const text = g.left === 0 ? (give ? t('{g} fehlt dann ganz', { g: name }) : t('{g}: deine einzige Quelle', { g: name }))
      : g.left === 1 ? t('{g}: noch 1 Werk im Netz', { g: name }) : t('{g}: noch {n} Werke im Netz', { g: name, n: g.left });
    return { good: g.good, text, bad: give && g.left === 0 };
  });
}

/**
 * QA 06.12. (Eisgang card): the defence on each side – the towers the bank feeds (kept or dry), the free fields of the
 * lost raw good, and the next wave with the gold that is left for towers. Rows { text, lead, towers, bad }.
 */
function thawDefence(state, c, give, goldAfter) {
  const rows = [];
  if (c.starve.length) {
    const gone = c.goods.filter((g) => g.left === 0).map((g) => low(CONFIG.goods[g.good].name)).join(', ');
    rows.push(give ? { lead: gone ? t('Ohne {g}:', { g: gone }) : '', towers: c.starve, text: t('laufen leer'), bad: true }
      : { lead: '', towers: c.starve, text: t('bleiben versorgt'), bad: false });
  }
  if (give) {
    for (const f of c.fields) {
      const g = CONFIG.goods[f.good].name;
      rows.push({ text: f.inNet ? (f.inNet === 1 ? t('{g} gibt es noch: 1 freies Feld im Netz', { g }) : t('{g} gibt es noch: {n} freie Felder im Netz', { g, n: f.inNet }))
        : (f.out === 1 ? t('{g} gibt es noch: 1 Feld außerhalb – Depots nötig', { g }) : t('{g} gibt es noch: {n} Felder außerhalb – Depots nötig', { g, n: f.out })), bad: false });
    }
    for (const g of c.goods) {
      if (g.left === 0 && !c.fields.some((f) => f.good === g.good) && rawGood(g.good)) rows.push({ text: t('Kein freies Feld mit {g} mehr', { g: low(CONFIG.goods[g.good].name) }), bad: true });
    }
  }
  const piers = getMap(state.mapId).piers;
  const next = wavePreview(state.wave + 1, piers ? piers.length : 1, state);
  if (next.length) {
    const n = next.reduce((a, p) => a + p.count, 0);
    const boss = next.some((p) => CONFIG.enemies[p.type].boss);
    const left = Math.max(0, goldAfter);
    const v = { w: state.wave + 1, n, g: fmt(left) };
    const cheapest = Math.min(...Object.keys(CONFIG.buildings).filter((k) => CONFIG.buildings[k].tower && isUnlocked(state, k)).map((k) => buildCost(state, k)));
    rows.push({ text: boss ? t('Welle {w}: {n} Gegner mit Boss – dann {g} Gold für Türme', v) : t('Welle {w}: {n} Gegner – dann {g} Gold für Türme', v),
      bad: left < cheapest });
  }
  return rows;
}

/** A good an extractor takes from a field (no inputs). */
function rawGood(good) {
  return Object.values(CONFIG.buildings).some((d) => d.recipe?.out?.[good] && !Object.keys(d.recipe.in).length);
}

/**
 * QA idea 05.12. (Eisgang-Entscheidungskarte): the ice broke and a bank lost its way to the HQ. Both ways with the
 * numbers of this match: the depots of the way back and their gold, or the refund of giving the bank up.
 * Returns { card, first (id of the building the way back starts at, or null) } or null.
 */
export function thawCard(state) {
  const c = thawChoice(state);
  if (!c) return null;
  const gold = state.gold;
  const short = c.cost - gold;
  const way = {
    name: c.bridge ? t('Brücken-Weg') : t('Depot-Weg'),
    plus: t('Das Ufer arbeitet weiter'),
    goods: thawGoods(c.goods, false),
    minus: c.depots === 1 ? t('1 Depot · {g} Gold', { g: fmt(c.cost) }) : t('{n} Depots · {g} Gold', { n: c.depots, g: fmt(c.cost) }),
    minusNow: c.idle || !c.found ? [] : [short > 0 ? t('Gold {a} – dir fehlen {n}', { a: fmt(gold), n: fmt(short) })
      : t('Gold {a} → {b}', { a: fmt(gold), b: fmt(gold - c.cost) })],
    off: c.idle ? t('Die Depots dort versorgen nichts mehr.') : c.found ? null : t('Kein Depot-Weg gefunden.'),
    short: short > 0,
    act: t('Tippen: erstes Depot setzen ›'),
    defense: c.idle || !c.found ? [] : thawDefence(state, c, false, gold - c.cost),
  };
  if (c.idle || !c.found) way.minus = t('kein Weg');
  // QA 2026-12-08 (Eisgang): the way back over the depot limit costs the third star – the card says so on both ways.
  const star = !c.idle && c.found && gapCostsStar(state) ? challengeText(challengeOf(state)) : null;
  if (star) way.star = t('★ verfehlt: {text}', { text: star });
  const give = {
    name: t('Ufer aufgeben'),
    plus: t('{g} Gold zurück', { g: fmt(c.refund) }),
    plusNow: [t('Gold {a} → {b}', { a: fmt(gold), b: fmt(gold + c.refund) }), ...(star ? [t('★ bleibt: {text}', { text: star })] : [])],
    minus: c.n === 1 ? t('1 Gebäude wird abgerissen') : t('{n} Gebäude werden abgerissen', { n: c.n }),
    lost: c.lost,
    goods: thawGoods(c.goods, true),
    act: t('Tippen: aufgeben'),
    confirm: t('Nochmal tippen: aufgeben'),
    defense: thawDefence(state, c, true, gold + c.refund),
  };
  const first = state.buildings.find((b) => !depotStats(b) && gapFor(state, b)?.ashore) ?? null;
  const card = {
    title: t('Das Eis ist gebrochen'),
    now: t('♥ {lives} · {gold} Gold', { lives: state.lives, gold: fmt(gold) }),
    text: c.n === 1 ? t('1 Gebäude am anderen Ufer hat keinen Weg mehr zum HQ. Baue den Weg neu oder gib das Ufer auf.')
      : t('{n} Gebäude am anderen Ufer haben keinen Weg mehr zum HQ. Baue den Weg neu oder gib das Ufer auf.', { n: c.n }),
    later: t('Später entscheiden'),
    way, give,
  };
  return { card, first: first?.id ?? null };
}

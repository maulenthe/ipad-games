// ART H3 Ende-Bildschirm mit Bühne (Art 05.12.): pure model of the stage band at the top of the end window – picture
// of the chapter, verdict, star slots with their timing. No DOM (ui.js builds it, style.css animates it).
import { CONFIG } from './config.js';
import { chapterOf } from './campaignview.js';

/** Index of the chapter whose last campaign map is `mapId` (Eisenkessel, Hafenfestung, Polarnacht), else -1. */
export function chapterEnd(mapId) {
  const order = CONFIG.campaign.order;
  const i = order.indexOf(mapId);
  if (i < 0) return -1;
  const k = chapterOf(mapId);
  return i === order.length - 1 || chapterOf(order[i + 1]) !== k ? k : -1;
}

/**
 * The stage of the end window.
 * won: victory (not endless). stars: the victory stars of main.js (marks, before, challenge, …) or null.
 * slots: after a defeat in the campaign { challenge } – the empty slots show which stars the map has; null elsewhere.
 * Returns { chapter, image, chapterWon, slots: [{ key, on, kept, fresh, delay }], after } – delays in s (CONFIG.anim.end),
 * `after` = when the report below fades in; every move ends by CONFIG.anim.end.limit.
 */
export function endStage(mapId, won, stars, slots = null) {
  const E = CONFIG.anim.end;
  const k = chapterOf(mapId);
  const ch = k >= 0 ? CONFIG.campaign.chapters[k] : null;
  const chapterWon = !!(won && stars && !stars.before?.win && chapterEnd(mapId) >= 0);
  const image = ch ? (chapterWon ? ch.won ?? ch.menu : ch.menu) : null;
  const hasChallenge = stars ? !!stars.challenge : !!slots?.challenge;
  const keys = hasChallenge ? ['win', 'lives', 'challenge'] : ['win', 'lives'];
  const out = !stars && !slots ? [] : keys.map((key, i) => {
    const on = !!stars?.marks?.[key];
    const kept = !on && !!stars?.before?.[key];
    return { key, on, kept, fresh: on && !stars?.before?.[key], delay: Math.min(E.limit - E.pop, E.star0 + i * E.starGap) };
  });
  const last = out.length ? out[out.length - 1].delay + E.pop : E.stage[1];
  return { chapter: ch, image, chapterWon, slots: out, after: Math.min(E.limit - E.report, last) };
}

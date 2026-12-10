// Goal of the match (moved out of main.js, Code-Atlas Scheibe 10): the wave track with boss marks and stars in the
// top bar (hudGoal), the shift of endless mode (shiftView) and the text of the goal card (goalText). Pure functions
// of the state, no DOM.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { level } from './sim/difficulty.js';
import { waveCount, waveGroups } from './sim/waves.js';
import { challengeStatus, challengeProgress } from './sim/challenge.js';
import { goalModel, endlessGoal, livesForStar, livesToSpare } from './campaign.js';
import { shiftOf, shiftLabel } from './shiftview.js';

const isBoss = (g) => CONFIG.enemies[g.type].boss;
let bossCache = { key: '', waves: [] };

/** Waves 1..total that bring a boss (cached per map and length). */
export function bossWaves(s, total) {
  const key = `${s.mapId}|${total}`;
  if (bossCache.key !== key) {
    const waves = [];
    for (let w = 1; w <= total; w++) if (waveGroups(w, s).some(isBoss)) waves.push(w);
    bossCache = { key, waves };
  }
  return bossCache.waves;
}

/** Name of the boss of wave w, '' without one. */
export function bossNameOf(s, w) {
  const g = waveGroups(w, s).find(isBoss);
  return g ? CONFIG.enemies[g.type].name : '';
}

/** ART J1.2: the shift for the wave bar and its card: { idx, label, line } or null outside endless. */
export function shiftView(s) {
  const sh = shiftOf(s);
  if (!sh) return null;
  const label = shiftLabel(sh);
  return { idx: sh.idx, label, line: t('{shift} · Wechsel nach Welle {n}', { shift: label, n: sh.until }) };
}

/**
 * HUD goal (Design-Grundsatz 8): wave track with boss marks and the stars the lives left are worth.
 * endlessBase() – the record wave endless mode has to beat (asked only in endless mode).
 */
export function hudGoal(s, endlessBase) {
  const total = waveCount(s);
  const running = s.phase === 'wave';
  return goalModel({
    done: running ? s.wave - 1 : s.wave, running, total, lives: s.lives,
    startLives: level(s.difficulty).lives, bossWaves: bossWaves(s, total), endless: s.endless,
    challenge: challengeStatus(s),
    // QA 2026-12-03: in endless mode the record replaces the campaign stars as the goal.
    record: s.endless ? endlessGoal(s.wave - (running ? 1 : 0), endlessBase()) : null,
    shift: shiftView(s),
  });
}

/** Text of the goal card for the goal model g (hudGoal): title, line, the three stars and the endless shift. */
export function goalText(s, g) {
  const start = level(s.difficulty).lives;
  const st = challengeStatus(s);
  const stars = [
    { on: g.marks.win, text: t('Sieg') },
    { on: g.marks.lives, text: g.livesState === 'risk'
      ? t('Mindestens {min} von {start} Leben (jetzt {now}, noch {spare} ♥ Puffer)', { min: livesForStar(start), start, now: s.lives, spare: livesToSpare(s.lives, start) })
      : t('Mindestens {min} von {start} Leben (jetzt {now})', { min: livesForStar(start), start, now: s.lives }), warn: g.livesState === 'risk' },
    st ? { on: g.marks.challenge, text: t('Herausforderung: {text} · {progress}', { text: st.text, progress: challengeProgress(st) }), bad: st.broken } : { on: true, text: t('Keine Herausforderung auf dieser Karte') },
  ];
  // QA 2026-12-03: the endless goal is the record (the stars of the victory are final).
  if (g.endless || g.done > g.total) {
    const r = g.record;
    const text = r?.beaten ? t('{rec}. Jede weitere Welle zählt.', { rec: r.text }) : t('Halte mehr als {n} Wellen, dann hast du einen neuen Rekord.', { n: r?.wave ?? g.total });
    return { title: t('Endlos'), text, stars, shift: g.shift?.line ?? null, shiftIdx: g.shift?.idx ?? 0 };
  }
  const bosses = g.bossWaves.map((w) => t('Welle {n}: {boss}', { n: w, boss: bossNameOf(s, w) })).join(', ');
  const left = g.total - g.done;
  return {
    title: t('Ziel: {n} Wellen überstehen', { n: g.total }),
    text: [left === 1 ? t('Noch 1 Welle.') : t('Noch {n} Wellen.', { n: left }), bosses ? t('Boss in {list}.', { list: bosses }) : '',
      t('Verlierst du alle Leben, ist die Karte verloren.')].filter(Boolean).join(' '),
    stars,
  };
}

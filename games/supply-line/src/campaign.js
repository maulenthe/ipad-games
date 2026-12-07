// Campaign progress for the meta save (VISION §0.2, SL-020). Pure: main.js keeps the result in
// meta.stars = { [mapId]: { [difficulty]: { win, lives, challenge } } } next to the records in meta.best.
import { CONFIG } from './config.js';
import { recordTotal } from './records.js';
import { level } from './sim/difficulty.js';
import { t } from './i18n.js';

const C = CONFIG.campaign;

/** Maps in campaign order (only maps that exist). */
export function campaignOrder() {
  return C.order.filter((id) => CONFIG.maps[id]);
}

/**
 * Stars of a match end (FEEDBACK Gesellschafter 2026-11-30): ★ victory, ★ few lives lost
 * (lives ≥ livesForStar), ★ map challenge kept. Returns { win, lives, challenge } (all false without a victory).
 */
export function starMarks(won, lives, startLives, challengeKept = false) {
  if (!won) return { win: false, lives: false, challenge: false };
  return { win: true, lives: lives >= livesForStar(startLives), challenge: !!challengeKept };
}

/** Number of stars of a mark set. */
export function countMarks(m) {
  return m ? (m.win ? 1 : 0) + (m.lives ? 1 : 0) + (m.challenge ? 1 : 0) : 0;
}

/** Stars for a match end: 0 without a victory, else 1–3. */
export function starsFor(won, lives, startLives, challengeKept = false) {
  return countMarks(starMarks(won, lives, startLives, challengeKept));
}

/** Star marks of one map and difficulty ({ win, lives, challenge }, all false when not won). */
export function marksOf(stars, mapId, difficulty) {
  const m = stars?.[mapId]?.[difficulty];
  return { win: !!m?.win, lives: !!m?.lives, challenge: !!m?.challenge };
}

/**
 * QA 2026-12-07 (Sieg-Fahrt, „Mein Sieg ist weg“): the marks a map shows on one difficulty. Won there: its own marks
 * (level null). Not won there but on another level: the best marks of that level and its id (shown with a level sign).
 * byLevel = { [difficulty]: marks }.
 */
export function shownMarks(byLevel, difficulty) {
  const own = byLevel?.[difficulty];
  if (own?.win) return { marks: own, level: null };
  let best = null;
  for (const d of CONFIG.difficulty.order) {
    const m = byLevel?.[d];
    if (d !== difficulty && m?.win && countMarks(m) > countMarks(best?.marks)) best = { marks: m, level: d };
  }
  return best ?? { marks: own ?? {}, level: null };
}

/** Stars of one map and difficulty (0 when not won). */
export function starsOf(stars, mapId, difficulty) {
  return countMarks(marksOf(stars, mapId, difficulty));
}

/**
 * Art 2026-12-01: look of a campaign card at one glance – 'locked' (lock, pale plan), 'won' (tick on the plan,
 * at least one star on this difficulty) or 'open' (free, not won yet).
 */
export function cardState(unlocked, marks) {
  if (!unlocked) return 'locked';
  return marks?.win ? 'won' : 'open';
}

/** Is the map won on any difficulty? */
function wonAny(stars, mapId) {
  return Object.values(stars?.[mapId] ?? {}).some((m) => m?.win);
}

/** Did the player ever play this map (any record)? */
function played(best, mapId) {
  return Object.keys(best?.[mapId] ?? {}).length > 0;
}

/** Adds marks (logical or): every star counts once it was earned in any match. */
function merge(table, mapId, d, m) {
  if (!m.win) return;
  const o = marksOf(table, mapId, d);
  (table[mapId] ??= {})[d] = { win: true, lives: o.lives || m.lives, challenge: o.challenge || m.challenge };
}

/**
 * Cleans the star table. Versions before v0.27 kept a number 1–3 per map: it keeps its stars
 * (2 = victory + lives, 3 = all three), so no player loses a star. Victories that even older
 * versions only kept as records (meta.best) give the victory star and the lives star by their
 * lives (an endless record only the victory star: its lives are from the endless run). Never lowers stars.
 */
export function normalizeStars(stars, best) {
  const out = {};
  if (stars && typeof stars === 'object') {
    for (const [mapId, v] of Object.entries(stars)) {
      if (!v || typeof v !== 'object') continue;
      for (const [d, n] of Object.entries(v)) {
        if (Number.isInteger(n) && n >= 1 && n <= 3) merge(out, mapId, d, { win: true, lives: n >= 2, challenge: n >= 3 });
        else if (n && typeof n === 'object' && n.win === true) merge(out, mapId, d, { win: true, lives: !!n.lives, challenge: !!n.challenge });
      }
    }
  }
  for (const [mapId, v] of Object.entries(best ?? {})) {
    for (const [d, r] of Object.entries(v ?? {})) {
      if (!r?.won) continue;
      const endless = r.wave > recordTotal(r);
      merge(out, mapId, d, { win: true, lives: !endless && r.lives >= livesForStar(level(d).lives), challenge: false });
    }
  }
  return out;
}

/** A map is free if it is the first one, the map before it is won (any difficulty), or it was played. */
export function isMapUnlocked(stars, best, mapId) {
  const order = campaignOrder();
  const i = order.indexOf(mapId);
  if (i <= 0) return true; // first map, or a map outside the campaign
  return wonAny(stars, order[i - 1]) || played(best, mapId);
}

/**
 * Map for "Neues Spiel": the first free map without a victory on this difficulty.
 * When every map is won: the last played map (if free), else the last map.
 */
export function nextMap(stars, best, difficulty, lastMap = null, anyLevel = false) {
  const order = campaignOrder();
  // QA 2026-12-04: a player who never chose a level (first victory on Leicht, then Normal) goes on with the first
  // map not won on any level – the menu never sends him back to a map he has won.
  const won = (id) => (anyLevel ? CONFIG.difficulty.order.some((d) => starsOf(stars, id, d) > 0) : starsOf(stars, id, difficulty) > 0);
  for (const id of order) {
    if (!isMapUnlocked(stars, best, id)) break;
    if (!won(id)) return id;
  }
  return lastMap && order.includes(lastMap) && isMapUnlocked(stars, best, lastMap) ? lastMap : order[order.length - 1];
}

/**
 * QA (Gesellschafter: „Will ich nach einer Karte sofort die nächste starten?“): the campaign map after mapId,
 * if it is free. null on the last map or outside the campaign.
 */
export function mapAfter(stars, best, mapId) {
  const order = campaignOrder();
  const i = order.indexOf(mapId);
  if (i < 0 || i >= order.length - 1) return null;
  return isMapUnlocked(stars, best, order[i + 1]) ? order[i + 1] : null;
}

/**
 * Enters a victory. Returns { stars, gained, prev, marks, before, unlocked }: the new table, the stars of
 * this match, the stars before, the marks of this match and of the table before, and the ids of maps
 * that this victory set free. Stars of different matches add up (one match for lives, one for the challenge).
 * best may already hold the record of this match: older records turn into stars only on load
 * (normalizeStars), so this match never counts as "before".
 */
export function enterVictory(stars, best, mapId, difficulty, lives, startLives, challengeKept = false) {
  const table = normalizeStars(stars, null);
  const open = new Set(campaignOrder().filter((id) => isMapUnlocked(table, best, id)));
  const before = marksOf(table, mapId, difficulty);
  const marks = starMarks(true, lives, startLives, challengeKept);
  merge(table, mapId, difficulty, marks);
  const unlocked = campaignOrder().filter((id) => !open.has(id) && isMapUnlocked(table, best, id));
  return { stars: table, gained: countMarks(marks), prev: countMarks(before), total: starsOf(table, mapId, difficulty), marks, before, unlocked };
}

/**
 * Säule 6: a victory on a guest map of the daily order (map not unlocked yet). The stars count for the daily result
 * only: the star table stays as it is, nothing is unlocked; before = marks, so the reveal shows no „neu“.
 */
export function guestVictory(lives, startLives, challengeKept = false) {
  const marks = starMarks(true, lives, startLives, challengeKept);
  const n = countMarks(marks);
  return { gained: n, prev: n, total: n, marks, before: marks, unlocked: [], guest: true };
}

/**
 * Spielgefühl 2026-11-30: the end screen reveals the stars one after another. Returns one row per star
 * (win, lives, challenge – the last only with a challenge): on = got in this match, kept = from an
 * earlier match, fresh = new on this map and difficulty, delay = seconds until the row appears.
 */
export function starReveal(marks, before, hasChallenge = true) {
  const { step, lead } = CONFIG.anim.starReveal;
  const keys = hasChallenge ? ['win', 'lives', 'challenge'] : ['win', 'lives'];
  const rows = keys.map((key, i) => {
    const on = !!marks?.[key];
    const kept = !on && !!before?.[key];
    return { key, on, kept, fresh: on && !before?.[key], delay: lead + i * step };
  });
  return { rows, after: lead + rows.length * step };
}

/**
 * Spielgefühl (Gesellschafter: „Will ich nach einer Karte sofort weiterspielen?“): stars still open on a won map,
 * in star order – ['lives'], ['challenge'] or both. Empty when the map has all its stars (or was not won).
 */
export function openStars(marks, hasChallenge = true) {
  if (!marks?.win) return [];
  return (hasChallenge ? ['lives', 'challenge'] : ['lives']).filter((k) => !marks[k]);
}

/**
 * Erstspieler-Pass 2026-12-03: the guided first match – the tutorial map on the default difficulty while no map is
 * won on any difficulty. It forgives (CONFIG.tutorial.guided): the countdown waits, the preview names the build step.
 */
export function isGuided(stars, state) {
  const D = CONFIG.difficulty;
  return state.rules === 'campaign' && !state.endless && state.mapId === CONFIG.tutorialMap
    && (state.difficulty === D.default || state.difficulty === D.first) && !Object.keys(stars ?? {}).length;
}

/**
 * CEO 2026-12-03 (Erstspieler-Pass): the difficulty the main menu and the campaign start with. Until the first
 * victory on any map it is CONFIG.difficulty.first (Leicht), unless the player chose a level (meta.diffChosen).
 * After that it is the chosen level (meta.difficulty) as before.
 */
export function menuDifficulty(meta) {
  if (!meta.diffChosen && !Object.keys(meta.stars ?? {}).length) return CONFIG.difficulty.first;
  return level(meta.difficulty ?? CONFIG.difficulty.default).id;
}

/**
 * Difficulty of the „Weiter“ button after a victory. A player who never chose a level goes on with the menu level
 * (after the first victory on Leicht that is Normal: `up` is true, the button names it). Otherwise the match level.
 */
export function nextDifficulty(meta, matchDifficulty) {
  const id = meta.diffChosen ? matchDifficulty : menuDifficulty(meta);
  return { id, up: id !== matchDifficulty };
}

/**
 * QA 2026-12-04: stars for the main menu. On the menu level as before; with none there but stars on another level,
 * the level with the most stars and its name (`level`), so a first victory on Leicht never reads „0 von 15“.
 */
export function menuStars(stars, difficulty) {
  const own = starTotal(stars, difficulty);
  if (own.got > 0) return { ...own, level: null };
  let best = null;
  for (const d of CONFIG.difficulty.order) {
    const s = starTotal(stars, d);
    if (s.got > (best?.got ?? 0)) best = { ...s, level: level(d).name };
  }
  return best ?? { ...own, level: null };
}

/**
 * QA-Spaß 2026-12-04: the step from one level to the next as one line – „Ab jetzt Normal: 20 ♥ statt 30 · 260 Gold
 * statt 320 · Gegner +33 % Lebenspunkte“. Campaign enemy factors (campaignHp). null for the same level.
 */
export function levelChange(from, to) {
  if (from === to) return null;
  const a = level(from);
  const b = level(to);
  const hp = Math.round(100 * (b.campaignHp / a.campaignHp - 1));
  const parts = [t('{n} ♥ statt {m}', { n: b.lives, m: a.lives }), t('{n} Gold statt {m}', { n: b.gold, m: a.gold })];
  if (hp) parts.push(hp > 0 ? t('Gegner +{p} % Lebenspunkte', { p: hp }) : t('Gegner −{p} % Lebenspunkte', { p: -hp }));
  return `${t('Ab jetzt {name}', { name: b.name })}: ${parts.join(' · ')}`;
}

/** Sum of stars on one difficulty and the maximum (main menu). */
export function starTotal(stars, difficulty) {
  const order = campaignOrder();
  return { got: order.reduce((n, id) => n + starsOf(stars, id, difficulty), 0), max: order.length * 3 };
}

/** Lowest lives that still give the lives star at a victory. */
export function livesForStar(startLives) {
  return Math.ceil(C.stars.lives * startLives - 1e-9);
}

/**
 * Goal and progress of a match for the HUD (Design-Grundsatz 8): one segment per wave (done, now, todo; boss marked),
 * the stars a victory gives now (marks: victory, lives, challenge), the lives the lives star needs (keep)
 * and the challenge status (challengeStatus in sim/challenge.js, or null).
 * done = waves survived, running = a wave is in progress, bossWaves = wave numbers with a boss.
 */
export function goalModel({ done, running, total, lives, startLives, bossWaves = [], endless = false, challenge = null, talents = null, record = null, shift = null }) {
  const alive = lives > 0;
  const marks = { win: alive, lives: alive && lives >= livesForStar(startLives), challenge: alive && !!challenge && !challenge.broken };
  const keep = livesForStar(startLives);
  const livesState = livesStarState(lives, startLives);
  const segments = [];
  for (let w = 1; w <= total; w++) {
    segments.push({ wave: w, state: w <= done ? 'done' : running && w === done + 1 ? 'now' : 'todo', boss: bossWaves.includes(w) });
  }
  return { done, wave: done + (running ? 1 : 0), total, running: !!running, endless, stars: countMarks(marks), marks, keep, livesState, challenge, segments, bossWaves, talents, record, shift };
}

/**
 * QA 2026-12-03 (Messingküste, Endlos W16–21): the goal in endless mode is the record. base: best wave of this map and
 * difficulty when endless started; done: waves held. { wave, beaten, text } – beaten from the first wave above base.
 */
export function endlessGoal(done, base) {
  const beaten = done > base;
  const wave = beaten ? done : base;
  return { wave, beaten, text: (beaten ? C.endlessGoal.beaten : C.endlessGoal.base).replace('{n}', String(wave)) };
}

/**
 * Spielgefühl (v0.49.0): state of the lives star during a match.
 * 'safe' = enough lives, 'risk' = only a few lives (warnShare of the start lives) above the limit, 'lost' = below.
 */
export function livesStarState(lives, startLives) {
  const keep = livesForStar(startLives);
  if (lives < keep) return 'lost';
  const warn = Math.max(1, Math.ceil(C.stars.warnShare * startLives - 1e-9));
  return lives < keep + warn ? 'risk' : 'safe';
}

/** Lives you may still lose and keep the lives star (0 = the next lost life takes it). */
export function livesToSpare(lives, startLives) {
  return Math.max(0, lives - livesForStar(startLives));
}

/**
 * QA 2026-12-02: phases in which a change of the lives star shows. The last enemies can reach the gate
 * in the frame the wave ends – then the phase is already 'build'. Lives never change in the build phase
 * otherwise, so the change always belongs to the wave that just ended.
 */
export function livesStarNotice(phase, from, to, lives, startLives) {
  if (phase !== 'wave' && phase !== 'build') return null;
  return livesStarText(from, to, lives, startLives);
}

/** Toast text when the lives star changes during a wave (null = no toast). */
export function livesStarText(from, to, lives, startLives) {
  if (to === 'lost' && from !== 'lost') return t('★ Leben-Stern verloren: Du hast weniger als {n} ♥.', { n: livesForStar(startLives) });
  if (to === 'risk' && from === 'safe') {
    const n = livesToSpare(lives, startLives);
    return n ? t('★ Leben-Stern in Gefahr: Du darfst noch {n} ♥ verlieren.', { n }) : t('★ Leben-Stern in Gefahr: Du darfst kein ♥ mehr verlieren.');
  }
  return null;
}

/**
 * The three star goals of a campaign map in star order (victory, lives, challenge) as short chip texts.
 * Clean-Pass (Art 2026-12-03): the campaign head explains the stars and the talent point once, each card shows
 * one row of chips „★ Sieg“, „★ 15 ♥“, „★ Höchstens 4 Depots“. [{ key, text, title }]; without a challenge two chips.
 */
export function starRows(lives, challenge) {
  return [
    { key: 'win', text: t('Sieg'), title: t('Sieg') },
    { key: 'lives', text: `${lives} ♥`, title: t('Mindestens {n} Leben', { n: lives }) },
    ...(challenge ? [{ key: 'challenge', text: challenge, title: t('Herausforderung: {text}', { text: challenge }) }] : []),
  ];
}

/**
 * Clean-Pass (CEO 2026-12-03, Codex-Review): a campaign card shows its star count and only its own challenge.
 * Win and lives are the same on every card – they stand once in the head (starHead).
 * → { stars: [{ key, on, title }] (order of the head: win, lives, challenge), challenge: text | null, got, max }
 */
export function cardStars(marks, lives, challenge) {
  const k = marks ?? {};
  const stars = starRows(lives, challenge).map((r) => ({ key: r.key, on: !!k[r.key], title: r.title }));
  return { stars, challenge: challenge ?? null, got: stars.filter((s) => s.on).length, max: stars.length };
}

/** Clean-Pass (Art 2026-12-03): the one sentence in the campaign head about stars and talent points. */
export function starHead(lives) {
  return t('3 Sterne je Karte: Sieg · mindestens {n} ♥ · Herausforderung. Jeder Stern = 1 Talentpunkt.', { n: lives });
}

/**
 * QA 2026-12-03 (Rostfluss, Sackgasse): the rewards of a victory as the end screen shows them.
 * New talent points are a button „+2 TP verteilen ›“ (opens the commander before the next map), a map that the
 * button „Weiter: <Karte> ›“ already names gets no own sign. gained: new stars, unlocked: names, nextName: name or null.
 * → { tp: { n, label } | null, unlocked: [names] }
 */
export function victoryRewards(gained, unlocked = [], nextName = null) {
  return {
    tp: gained > 0 ? { n: gained, label: gained === 1 ? t('+1 Talentpunkt verteilen ›') : t('+{n} Talentpunkte verteilen ›', { n: gained }) } : null,
    unlocked: unlocked.filter((n) => n !== nextName),
  };
}

/**
 * H1 (Art 04.12.): chapter heads of the campaign. maps = campaign maps in order ({ id, unlocked, lockedBy, marks }).
 * One entry per chapter: { ...chapter, maps: [indices into maps], got, max, locked, soon, lockedBy }.
 * A chapter runs from its first map to the next chapter's first map. soon = no maps yet (always locked).
 */
export function chapterHeads(maps, difficulty, chapters = C.chapters) {
  const starts = chapters.map((c) => (c.first ? maps.findIndex((m) => m.id === c.first) : -1));
  return chapters.map((c, k) => {
    const from = starts[k];
    let to = maps.length;
    for (let j = k + 1; j < chapters.length; j++) if (starts[j] > from) { to = starts[j]; break; }
    const idx = [];
    if (from >= 0) for (let i = from; i < to; i++) idx.push(i);
    const own = idx.map((i) => maps[i]);
    const got = own.reduce((n, m) => n + countMarks(m.marks?.[difficulty]), 0);
    const soon = own.length === 0;
    return { ...c, maps: idx, got, max: own.length * 3, soon, locked: soon || !own[0].unlocked, lockedBy: own[0]?.lockedBy ?? '' };
  });
}

/** Third line of a chapter head: stars and maps, the lock condition, or „Kommt bald“. */
export function chapterLine(h) {
  if (h.soon) return t('Kommt bald');
  if (h.locked) return t('Gewinne zuerst {map}', { map: h.lockedBy });
  // Kapitel III starts with one map: „1 Karte“, not „1 Karten“.
  if (h.maps.length === 1) return t('★ {got} / {max} · 1 Karte', { got: h.got, max: h.max });
  return t('★ {got} / {max} · {n} Karten', { got: h.got, max: h.max, n: h.maps.length });
}

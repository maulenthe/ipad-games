// End of a match (moved out of main.js, Code-Atlas Scheibe 35): record and stars, the end screen and its buttons
// (Karte ansehen, Endlos, Nochmal, nächste Karte, Partie um den offenen Stern).
// createEndFlow(host) → { record, open, reset }
//   host: { state: () => state, meta, saver, ui: () => ui, cam, glideTo, breachView, newGame, look, startEndless }
//   record(): writes the result of the match (record, stars) and returns the record badge.
//   open(): opens the end screen. reset(): a new match (no stars to show).
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { mapName } from './menumodel.js';
import { endlessOffered } from './sim/endless.js';
import { shiftOf } from './shiftview.js';
import { summarize, idleGold, spareGold } from './sim/stats.js';
import { getMap } from './sim/map.js';
import { enterResult, recordOf, pointsOf } from './records.js';
import { scoreOf } from './sim/score.js';
import { scoreFactor } from './sim/modifiers.js';
import { level } from './sim/difficulty.js';
import { waveCount } from './sim/waves.js';
import { campaignOrder, mapAfter, enterVictory, nextDifficulty, levelChange, livesForStar, openStars } from './campaign.js';
import { challengeOf, challengeText, mapChallenge, crossbowRoom } from './sim/challenge.js';

export function createEndFlow(host) {
  const T = CONFIG.world.tile;
  const { meta, saver, cam, breachView } = host;
  let endStars = null; // stars of the finished match for the end screen (SL-020)
  // SLC-003.2: best points of this map and difficulty before the match (endless writes the record every wave).
  let pointsFrom = null; // { of: state, points }

  /** Camera to the gate where the front broke (end screen "Karte ansehen" after a defeat). */
  function lookAtBreach() {
    const b = breachView();
    if (!b) return;
    const g = b.gate; // SL-032 map 5: the gate of the front that broke
    const k = CONFIG.alarm.gateView;
    host.glideTo({ x: b.gate.x * T - g.dx * k * cam.viewW / cam.zoom, y: b.gate.y * T - g.dy * k * cam.viewH / cam.zoom, zoom: cam.zoom });
  }

  function pointsBefore() {
    const state = host.state();
    if (pointsFrom?.of !== state) pointsFrom = { of: state, points: pointsOf(recordOf(meta.best, state.mapId, level(state.difficulty).id)) };
    return pointsFrom.points;
  }

  /** End-stage points: { points, factor, best (before the match, null = first match), isNew }. */
  function scoreView() {
    const state = host.state();
    const points = scoreOf(state);
    const best = pointsBefore();
    return { points, factor: scoreFactor(state.modifiers), best, isNew: best !== null && points > best };
  }

  /** Best result on this map so far (src/records.js); the end stage shows the points record (scoreView). */
  function record() {
    const state = host.state();
    const won = state.phase === 'won' || state.endless; // endless mode starts after the victory
    const diff = level(state.difficulty);
    pointsBefore();
    const r = enterResult(meta.best, state.mapId, { wave: state.wave, won, lives: state.lives, total: waveCount(state), points: scoreOf(state) }, diff.id);
    meta.best = r.best;
    endStars = null;
    if (state.phase === 'won' && !state.endless) {
      // SL-020: stars for the victory; the endless mode afterwards never changes them.
      const v = enterVictory(meta.stars, meta.best, state.mapId, diff.id, state.lives, diff.lives, !state.challenge?.broken);
      meta.stars = v.stars;
      const c = challengeOf(state);
      endStars = {
        gained: v.gained, prev: v.prev, total: v.total, marks: v.marks, before: v.before,
        need: livesForStar(diff.lives), challenge: c ? challengeText(c) : null, unlocked: v.unlocked.map(mapName),
      };
    }
    saver.saveMeta(meta);
    return r.badge;
  }

  /** End screen model; QA 2026-12-02: with the red stretch outside the network the gold line keeps one depot back. */
  function endSummary() {
    const state = host.state();
    const m = summarize(state);
    const b = breachView();
    if (m.idle && b?.offNet) m.idle = idleGold(spareGold(state), state.lives, m.startLives, crossbowRoom(state), true);
    // QA 2026-12-02 (Kohlental W13): too little ammo → the gold line names the factories of the reason, not crossbows.
    if (m.idle && b?.reason === 'ammo' && b.fix) m.idle = { ...m.idle, fix: b.fix };
    return m;
  }

  function open() {
    const state = host.state();
    const ui = host.ui();
    ui.setEndMap(false);
    ui.clearReport();
    ui.openEnd(endSummary(), {
      total: waveCount(state),
      waves: { mapId: state.mapId, rules: state.rules },
      mapName: getMap(state.mapId).name,
      stars: endStars,
      shift: shiftOf(state), // ART J1.2: the endless end picture darkens to the shift reached
      slots: lostSlots(), // ART H3.1: after a defeat the empty star slots show which stars the map has
      score: scoreView(), // SLC-003: points and the record of the points
      unlocked: endStars?.unlocked ?? [],
      breach: breachView(),
      onLook: () => {
        host.look(); // main menu closed, no tool, no selection, no network view
        ui.setEndMap(true);
        if (host.state().phase === 'lost') lookAtBreach();
      },
      onEndless: endlessOffered(state) ? host.startEndless : null,
      onRetry: state.phase === 'lost' && !state.endless ? retryMap : null,
      replay: replayView(),
      next: nextView(),
    });
  }

  /** ART H3.1: stars of the map after a defeat ({ challenge, need }), null for endless and victories. */
  function lostSlots() {
    const state = host.state();
    if (state.phase !== 'lost' || state.endless) return null;
    const c = challengeOf(state);
    return { challenge: c ? challengeText(c) : null, need: livesForStar(level(state.difficulty).lives) };
  }

  /** After a victory: the next campaign map as a button with preview, idea and challenge (null if none). */
  function nextView() {
    const state = host.state();
    if (state.phase !== 'won' && !state.endless) return null;
    const id = mapAfter(meta.stars, meta.best, state.mapId);
    if (!id) return null;
    // CEO 2026-12-03: after the first victory on Leicht (no level chosen) the button offers Normal (a line „Ab jetzt Normal: …“ above the buttons).
    const { id: difficulty, up } = nextDifficulty(meta, state.difficulty);
    return {
      id, name: mapName(id), no: campaignOrder().indexOf(id) + 1, idea: CONFIG.maps[id].idea ?? '',
      challenge: challengeText(mapChallenge(id)),
      change: up ? levelChange(state.difficulty, difficulty) : null, // QA-Spaß 04.12.: what the new level means
      difficulty,
      from: state.mapId, // the won map: its new tracks grow in the Feldzug (Sieg-Fahrt, ui.js nextButton)
    };
  }

  /**
   * Spielgefühl: after a victory with stars still open on this map – the same map again with the open star as its goal.
   * { start } or null (all stars, endless or no victory); the goal shows in the toast of the new match.
   */
  function replayView() {
    const state = host.state();
    if (state.phase !== 'won' || state.endless || !endStars) return null;
    const open = openStars(endStars.marks, !!endStars.challenge);
    if (!open.length) return null;
    const { need, challenge } = endStars; // copied: newGame() clears endStars
    const goals = open.map((k) => (k === 'lives' ? t('Gewinne mit mindestens {need} Leben', { need }) : challenge));
    const mapId = state.mapId;
    const difficulty = state.difficulty;
    return {
      start: () => {
        host.newGame(false, mapId, difficulty);
        host.ui().showToast(t('Ziel dieser Partie: {list}', { list: goals.map((g) => `★ ${g}`).join(' · ') }), CONFIG.stats.retryTipSeconds * 1000);
      },
    };
  }

  /** QA 2026-11-30: "Nochmal" after a defeat – same map, same difficulty, with the advice of the lost match. */
  function retryMap() {
    const state = host.state();
    const b = breachView();
    const advice = b ? t('Letzte Partie · {title}. {text}', { title: b.title, text: b.text }) : summarize(state).tip;
    host.newGame(false, state.mapId, state.difficulty);
    if (advice) host.ui().showToast(advice, CONFIG.stats.retryTipSeconds * 1000);
  }

  return { record, open, reset: () => { endStars = null; } };
}

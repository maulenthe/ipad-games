// Match watchers (moved out of main.js, Code-Atlas Scheibe 14): things the HUD shows once when they change – the boss
// card (announcement and entrance, SL-025), the boss bar (ART E3.1), the shift chip of endless mode (ART J1.1) and the
// lives-star toast (v0.49.0). Each remembers what it showed per state object, so a new or loaded match starts fresh.
// createWatchers(ui, getState, tutorialActive) → { bossEntrance, announceBoss, updateBossBar, watchShift,
//   watchLivesStar, starLostWave }.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { isOver } from './sim/state.js';
import { startLives } from './sim/difficulty.js';
import { bossFacts, nextBoss, bossBar } from './boss.js';
import { shiftOf, shiftLabel } from './shiftview.js';
import { livesStarNotice } from './campaign.js';
import { fmt } from './uiparts.js';

export function createWatchers(ui, getState, tutorialActive) {
  let bossSeen = { st: null, ids: new Set() };
  /** First frame a boss lives: the card „{name} ist da!“ and (once per wave) the vignette. */
  function bossEntrance(boss) {
    const state = getState();
    if (bossSeen.st !== state) bossSeen = { st: state, ids: new Set() };
    if (bossSeen.ids.has(boss.id)) return;
    bossSeen.ids.add(boss.id);
    if (bossSeen.vig !== state.wave) { bossSeen.vig = state.wave; ui.bossVignette(); } // ART E3.2: once per wave
    ui.showBossCard(boss.type, t('Boss'), t('{name} ist da!', { name: CONFIG.enemies[boss.type].name }), bossFacts(boss.type, boss.maxHp).map((f) => (typeof f === 'number' ? t('{n} LP', { n: fmt(f) }) : f)), CONFIG.anim.bossCardSeconds * 1000);
  }
  /** Build phase before a boss wave: the announcement card. */
  function announceBoss() {
    const next = nextBoss(getState());
    if (!next) return;
    ui.showBossCard(next.type, t('Ankündigung'), t('Welle {n}: {name}', { n: next.wave, name: CONFIG.enemies[next.type].name }), next.facts, CONFIG.anim.bossCardSeconds * 1000 * 1.5);
  }

  // boss bar rows (boss.js bossBar); the ids shown last frame, per state. Returns the first living boss or null.
  const bossBarSeen = { st: null, ids: new Set() };
  function updateBossBar() {
    const state = getState();
    if (bossBarSeen.st !== state) { bossBarSeen.st = state; bossBarSeen.ids.clear(); }
    const m = bossBar(state, bossBarSeen.ids);
    ui.setBoss(m.list, m.gone);
    return m.first;
  }

  // a new shift (after the milestone window) shows one chip under the wave bar; a loaded save shows none.
  const shiftSeen = { of: null, step: -1 };
  function watchShift() {
    const state = getState();
    const s = shiftOf(state);
    const step = s?.step ?? -1;
    if (shiftSeen.of !== state) { shiftSeen.of = state; shiftSeen.step = step; return; }
    if (step === shiftSeen.step) return;
    const up = step > shiftSeen.step;
    shiftSeen.step = step;
    if (s && up) ui.showShiftChip(s.idx, shiftLabel(s));
  }

  // Spielgefühl (v0.49.0): the lives star in the goal bar glows orange when it is at risk; a toast tells
  // when it comes into risk or is lost during a wave (not in the tutorial, not after the victory).
  // QA 2026-12-02: the last enemies can reach the gate in the frame the wave ends – the phase is then
  // already 'build'. The change still shows (the new toast replaces an old risk toast at once), and
  // lostWave marks the wave for the wave report („★ Leben-Stern verloren“).
  const starWatch = { of: null, last: null, lostWave: 0 };
  function watchLivesStar(g) {
    const state = getState();
    if (starWatch.of !== state) { starWatch.of = state; starWatch.last = g.livesState; starWatch.lostWave = 0; return; }
    const from = starWatch.last;
    if (g.livesState === from) return;
    starWatch.last = g.livesState;
    if (tutorialActive() || g.endless || g.done > g.total || isOver(state)) return; // QA 06.12.: the end window says it
    const text = livesStarNotice(state.phase, from, g.livesState, state.lives, startLives(state));
    if (!text) return;
    // QA 07.12. (Salzküste W10): „verloren“ shows at once and removes the „in Gefahr“ warning (it is no longer true).
    if (g.livesState === 'lost') { starWatch.lostWave = state.wave; ui.replaceToast(text, 3200, true, 'star'); }
    else ui.showToast(text, 3200, false, true, 'star');
  }

  return { bossEntrance, announceBoss, updateBossBar, watchShift, watchLivesStar, starLostWave: () => starWatch.lostWave };
}

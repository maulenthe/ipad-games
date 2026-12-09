import { chainsOf } from './hallview.js';
import { endlessOffered } from './sim/endless.js';
import { drawSlopeFlash, slopeFlashStrength } from './slopeview.js';
import { coneEffect } from './sim/corrosion.js';
// Wiring: state <-> loop <-> input <-> render <-> UI <-> save.
import { ammoComing } from './marks.js';
import { reserveInfo, reserveText, newlyEmpty } from './sim/reserves.js';
import { milestoneDelta } from './sim/milestonedelta.js';
import { CONFIG, GAME } from './config.js';
import { harmless, crashText } from './crash.js';
import { t, LANG, LOCALE, low, fill } from './i18n.js';
import { THEME } from './theme.js';
import { createState, step, isOver } from './sim/state.js';
import { depotView } from './depotview.js';
import { factoryView } from './factoryview.js';
import { offeredDepth } from './techview.js';
import { applyAction, refundFor, abandonOffer } from './sim/actions.js';
import { supplyOffers, defaultSupply, deliveryLine, deliveryWhat, deliveryName, deliveryPlan, worthText } from './sim/front.js';
import { checkPlacement, buildingAt, kindOf, isUnlocked, isAvailable } from './sim/buildings.js';
import { chainPlan } from './sim/chainplan.js';
import { steerOf } from './sim/steer.js';
import { steerAhead, steerTrialStart, steerTrialStep, steerTrialResult } from './sim/steertrial.js';
import { getNetwork, def, depotStats, centerOf, netRadius, linkHit, linkMid } from './sim/network.js';
import { sabotageThreat, worstCut } from './sim/sabotage.js';
import { sapThreat, worstJam } from './sim/sapper.js';
import { convoyOf, isConvoy, convoyPct } from './sim/convoy.js';
import { thawAhead, iceLinks } from './sim/thaw.js';
import { buildCost, talentAdd, talentMul } from './sim/talents.js';
import { capOf, hqCap, checkResearch, nextDepotStage, depotBranching, recipeTime, hasTech, ammoUse, techAllowed, closedBy, techCost, missingReqs, missingText, switchLadder, techLevel } from './sim/tech.js';
import { waveCount, earlyBonus, wavePreview, waveGroups, strengthRatio, countChange, newEnemyTypes, surgeTypes, routeOf, planHasNetFoes, nextNetWave } from './sim/waves.js';
import { createLoop, simSpeed, resumeSpeed } from './engine/loop.js';
import { settingsModel, devAllowed } from './settings.js';
import { attachInput } from './engine/input.js';
import { pathTilesUnder, pickSlot } from './dodge.js';
import { forecastJump, quietJump, jumpNoise, emptyJump, makeJumpPop, jumpBadgeOn, drawJumpPop } from './forecastjump.js';
import { waveProgress, leadEnemy, forecastLine, forecastLevel, forecastHead, barLevel, needBar, livesCause, emptyLine, fireFirst, callCost, FORECAST_OK_HINT, holdsView, showsAdvice, plainCover, goldPlanView } from './wavebar.js';
import { createCamera, setViewport, screenToWorld, worldToScreen, panBy, zoomAt, clampCamera, fitRowsView, revealLeftOf, fitBoxView, clearView, zoomTries, belowBar, snapTop, startRows } from './engine/camera.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { lockEffect, linkLockText } from './sim/lockplan.js';
import { drawNetFoes } from './netfoes.js';
import { drawVeterans } from './veteranview.js';
import { rankInfo, rankName } from './sim/veterans.js';
import { bondOn, bondCount, bondBonus, bondMul, bondPreview, bondLoad, bondGroup } from './sim/bonds.js';
import { drawBonds } from './bondview.js';
import { drawWayCarts, waysDrawCarriers } from './wayview.js';
import { drawFactories, puffsAlive } from './factoryglow.js';
import { fxAlive } from './fxview.js';
import { createUI, formatTime, fmt } from './ui.js';
import { bossFacts, nextBoss, bossBar } from './boss.js';
import { bossRoutes, bossPointers, clearOfSigns } from './bossview.js';
import { shiftOf, shiftLabel } from './shiftview.js';
import { applyTheme } from './theme.js';
import { ammoBalance, upgradeBalance, missingLink, linkAdvice } from './sim/supply.js';
import { createFlowSampler } from './flow.js';
import { createSoonWatch, soonStep } from './ammosoon.js';
import { towerStats, tiersOf, nextTier, checkTowerUpgrade, signalFactor, towerRange, upgradeDelta, topTier, tier3NeedsTech, armsMul } from './sim/towers.js';
import { depotLoadLevel, depotCap, depotGoods } from './sim/logistics.js';
import { learnBlock, learnStages, lockPrice } from './sim/learn.js';
import { stepAt, stepCount, settle, rewind, initialProgress, focusOf, focusTaps, wantsHold, waveDimmed, waveLocked, lockText, stepText, autoEnds, stepSign } from './tutorial.js';
import { bannerFor, mapAlert, trackLoss, lossFading, threatLine, enemyAdvise, actDry } from './hints.js';
import { createPanHint, panHintDue, panHintBottom, panHintYields, mapFits } from './panhint.js';
import { idleTail, restOffer } from './sim/idletail.js';
import { summarize, waveReport, idleGold, dryText, supplyCheck, supplyLine } from './sim/stats.js';
import { forecastable, forecastKey, forecastStart, forecastStep, forecastResult, fireStep } from './sim/forecast.js';
import { trialStep, trialSteps, trialStart, trialStepJob, trialResult, trialBetter, duelFireSteps, duelBetter, firePrice, goldPlanStart, goldPlanBetter } from './sim/trial.js';
import { foesUnder } from './signfit.js';
import { TERRAIN, getMap, gateSpot, gatesOf, exitRoute, routeLen, routeBox, entriesOf, entrySpot } from './sim/map.js';
import { gateSigns, gateName, entryName, signRoutes, signHalfW } from './gatesign.js';
import { normalizeBest, enterResult, recordText, recordOf, pointsOf } from './records.js';
import { scoreOf } from './sim/score.js';
import { scoreFactor } from './sim/modifiers.js';
import { level, difficultyId, startLives } from './sim/difficulty.js';
import { campaignOrder, normalizeStars, isMapUnlocked, nextMap, mapAfter, enterVictory, isGuided, menuDifficulty, nextDifficulty, menuStars, levelChange, starTotal, starsOf, marksOf, goalModel, endlessGoal, livesForStar, livesStarNotice, livesToSpare, openStars } from './campaign.js';
import { breachReport, frontBreak, coverageHint, forecastAmmoCause, armorWord, stormLine } from './sim/breach.js';
import { challengeOf, challengeIntro, challengeText, challengeStatus, challengeProgress, mapChallenge, wouldBreak, buildLimit, crossbowRoom } from './sim/challenge.js';
import { placementPreview, confirmPlace, buildTap, coversBuildable } from './placement.js';
import { feedCause } from './feedcause.js';
import { radioHole, jamZone } from './sim/jammer.js';
import { techDelta, ladderText } from './techdelta.js';
import { depotSuggestions, wayGain, suggestionText, supplyStep, stepTarget, depotSpotFor, breachStep, breachFire, breachGold, breachSlow } from './netplan.js';
import { netGaps, gapFor, gapText, gapAlert, thawChoice, gapCostsStar } from './netgap.js';
import { drawNetAims } from './netaimview.js';
import { servedCount, modeOf, rateFactor, ammoFactor, hallOf } from './sim/service.js';
import { createShowcase, stepShowcase, showcaseView } from './sim/showcase.js';
import { fieldsOpenedBy } from './sim/fields.js';
import { heldPlan, drawHeld, flagPose, arrowLoud, coinCount, goldShown, homeCount, homeProgress } from './heldfx.js';

applyTheme(document.documentElement);
const canvas = document.getElementById('game');
const saver = createSaver(GAME.slug);
let state = saver.load() ?? createState(Date.now(), CONFIG.defaultMap, CONFIG.difficulty.default, 'campaign');
let speed = 1;
let speedBeforeModal = 1;

// UI-only state (not saved)
let tool = null; // building type being placed
let ghost = null; // placement preview (src/placement.js): follows the finger while dragging, pinned after a tap (SL-030)
let selectedId = null;
let validGrid = null;
let validKey = '';
let prevPhase = state.phase;
// ART R1 „Die Welle ist gehalten“ (heldfx.js): { of: state, at (s), plan, gold, coins, report } of the last held wave.
let held = null;
let waveStartAt = 0; // s: the running wave started (the HQ flag sinks)
let flagPhase = 0; // the flag's wave phase (it waves faster for a moment without jumping)
let flagLast = 0;
let endShown = false;
let netOverlay = false;
let netPeekUntil = 0; // QA-Spaß 04.12. (Saboteur): „Zeigen ›“ at a link shows the network view for a moment
let linkHintShown = false; // SL-050: the lock hint of the network view, once per visit
let devOn = false; // developer overlay (menu)
const perf = { simMs: 0, renderMs: 0, frameMs: 0, fps: 60, lastFrame: 0, lastText: 0 };
let crashed = false; // after an unexpected error: autosave paused until the player decides
const flow = createFlowSampler();
const soonWatch = createSoonWatch(); // QA 04.12.: only towers whose supply does not keep up

// Meta save (survives "Neues Spiel"): tutorial progress and seen context tips (STANDARDS §7).
// tutorial: index of the current step | 'done' | null (never decided).
// SL-020: stars per map and difficulty, the difficulty of the main menu, the last played map.
const meta = saver.loadMeta({ tutorial: null, tipsOn: true, tipsSeen: {}, best: {}, stars: {} });
meta.tutorial = rewind(initialProgress(meta.tutorial, state), state); // QA 2026-12-03: the step fits the loaded match
meta.best = normalizeBest(meta.best); // v0.9 kept one record (Kohlental)
meta.stars = normalizeStars(meta.stars, meta.best); // victories before v0.14 become stars
meta.difficulty = difficultyId(meta.difficulty ?? state.difficulty);
// CEO 2026-12-03: a player with a victory keeps his level – only the first match without a choice starts on Leicht.
meta.diffChosen ??= Object.keys(meta.stars).length > 0;
meta.lastMap ??= state.mapId;
delete meta.talents; // Gesellschafter 07.12.: the Kommandant is gone
delete meta.dailyHistory; delete meta.dailyRivals; // … and the Tagesbefehl
saver.saveMeta(meta);
let tip = { id: null, since: 0 }; // tip on screen and since when (ms)
let endStars = null; // stars of the finished match for the end screen (SL-020)
let camBeforeTitle = null; // camera of the match while the main menu shows
let camFresh = false; // the loaded match has not been shown yet: its first view settles on the start view (U9)

const T = CONFIG.world.tile;
let routeView = null; // Art 2026-12-01: tutorial step whose route view is on screen (null = none)
const startView = () => getMap(state.mapId).camera;
const cam = createCamera({
  x: (startView().col + 0.5) * T,
  y: (startView().row + 0.5) * T,
  zoom: CONFIG.camera.startZoom,
  minZoom: CONFIG.camera.minZoom,
  maxZoom: CONFIG.camera.maxZoom,
  bounds: { minX: 0, minY: 0, maxX: state.world.cols * T, maxY: state.world.rows * T },
});

const renderer = createRenderer(canvas);

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.resize(w, h);
  setViewport(cam, w, h);
}
window.addEventListener('resize', resize);
resize();

function dispatch(action) {
  const kept = !state.challenge?.broken;
  const before = jumpSpotOf(action, null); // a demolished building is gone after the action
  const result = applyAction(state, action);
  // Ernte 07.12.: where the next change of the forecast pops („+5 ♥“, forecastjump.js).
  if (result.ok && state.phase === 'build' && !NO_JUMP.has(action.type)) jumpAt = { of: state, spot: jumpSpotOf(action, result) ?? before, gain: GAIN.has(action.type), ...towerOf(action, result) };
  if (!result.ok && result.reason) ui.showToast(result.reason);
  // QA 2026-12-03: a build, an upgrade or a wave call is saved at once, so a reload (Safari on the iPad may
  // reload without warning) never loses it – the tutorial step and the match stay together.
  if (result.ok && SAVE_NOW.has(action.type)) saver.save(state);
  // Third star: say at once when an action breaks the map challenge (it stays broken).
  if (result.ok && kept && state.challenge?.broken && !tutorialActive()) {
    challengeToast = t('Herausforderung verfehlt: {text}', { text: challengeText(challengeOf(state)) });
  }
  return result;
}
let challengeToast = null; // shown after the action's own toast
// Ernte 07.12. (CEO: „Die Vorschau nimmt die Entscheidung ab“): the player builds, the forecast answers with a pop.
const NO_JUMP = new Set(['startWave', 'hold', 'noop', 'endless', 'supply']);
const GAIN = new Set(['build', 'upgradeTower', 'upgradeDepot', 'research']); // QA 07.12.: actions that only add (jumpNoise)
let jumpAt = null; // { of: state, spot: { x, y } | null } of the last action that may change the forecast
let jumpPop = null; // the pop of forecastjump.js ({ text, sub, level, x, y, at }) or null
/** QA 07.12. (Frostsee W8): the tower a build or upgrade touched – its pop says when it stays empty (emptyJump). */
function towerOf(action, result) {
  if (action.type !== 'build' && action.type !== 'upgradeTower') return {};
  const b = state.buildings.find((x) => x.id === (action.id ?? result?.id));
  return b && def(b.type).tower ? { id: b.id, type: b.type } : {};
}
/** Tile centre of the building an action touched (by id, the new building, or the tile), or null. */
function jumpSpotOf(action, result) {
  const id = action.id ?? result?.id;
  const b = id != null ? state.buildings.find((x) => x.id === id)
    : action.col != null ? buildingAt(state, action.col, action.row) : null;
  if (!b) return null;
  const c = centerOf(b);
  // POLISH 5 (QA 07.12., Kohlental W12): a tower upgrade raises „Stufe II“ over the tower – the pop goes one line higher.
  return action.type === 'upgradeTower' ? { x: c.x, y: c.y, stage: true } : c;
}
const emptySeen = new WeakMap(); // SL-055: state -> Set of worked-out fields already announced
const regrowSeen = new WeakSet(); // Endlos II: states whose regrowing fields were announced (once per match view)
const cutsSeen = new WeakMap(); // SL-052: saboteur cuts already told, per state object
const jamsSeen = new WeakMap(); // SL-052 Sappeur: jammed depots already told, per state object
const slowSeen = new WeakMap(); // SL-052 Störsender: slowed carriers already told, per state object
const ranksSeen = new WeakMap(); // SL-053: rank-ups already told, per state object
const thawSeen = new WeakMap(); // map 12 „Eisgang“: the break of the ice already told, per state object
const convoySeen = new WeakMap(); // Probe Tross: wagons caught/through already told, per state object
const WAVE_RUN = { show: t('Vordersten zeigen ›'), coming: t('Sie kommen gleich') };
const SAVE_NOW = new Set(['build', 'demolish', 'startWave', 'upgradeTower', 'upgradeDepot', 'research', 'milestone']);

/** Puts the camera on the start view of the current map. */
function resetCamera() {
  const v = startView();
  cam.x = (v.col + 0.5) * T;
  cam.y = (v.row + 0.5) * T;
  cam.zoom = CONFIG.camera.startZoom;
  // Art 2026-12-01: the start view is centred in the free area between the top bar and the build bar
  // (and the wave card), not in the screen centre – fewer fields lie under the HUD.
  const top = document.querySelector('.hud-bar')?.getBoundingClientRect().bottom || 0;
  const barTop = document.querySelector('.build-tabs')?.getBoundingClientRect().top || document.querySelector('.build-bar')?.getBoundingClientRect().top || cam.viewH;
  if (!v.rows) cam.y -= ((top + Math.min(barTop, cam.viewH)) / 2 - cam.viewH / 2) / cam.zoom;
  // Clean-Pass 2026-12-03 (CEO, Eisenkessel W9): no map row lies under the top bar at the start. A plain view that
  // would put the map top under the bar shows the rows from the map top to CONFIG.camera.focusBelow rows below its
  // focus instead (startRows in camera.js).
  const rows = startRows(v, worldToScreen(cam, 0, 0).y < top, state.world.rows, CONFIG.camera);
  // QA 2026-12-01: a map may name rows that must be visible at the start (Eisenkessel: ore and coal
  // behind both fronts). Zoom out just enough to show them between the top bar and the build bar.
  if (rows) {
    // QA 2026-12-01 (Messingküste): the rows also stay above the wave preview (bottom right, over the wave button),
    // so the south pier is visible at the start. The preview may not be drawn yet: reserve its wave-1 height.
    const btnTop = document.querySelector('.wave-btn')?.getBoundingClientRect().top || cam.viewH;
    const bottom = Math.min(barTop, btnTop - CONFIG.camera.previewReserve, cam.viewH);
    const width = v.cols ? (v.cols[1] - v.cols[0] + 1) * T : 0;
    const fit = fitRowsView(cam, rows[0] * T, (rows[1] + 1) * T, top, bottom, CONFIG.camera.startZoom, width);
    if (v.cols) cam.x = ((v.cols[0] + v.cols[1] + 1) / 2) * T;
    cam.y = fit.y;
    cam.zoom = fit.zoom;
  }
  // U9 „Karte frei“ (POLISH 2): no path tile and no HQ under the HUD – the view pans, then zooms out a little.
  {
    const C = CONFIG.camera;
    const hq = getMap(state.mapId).hq;
    const board = { w: state.world.cols * T, h: state.world.rows * T };
    // A map with named rows (v.rows) keeps them: its view may only zoom out (down to the camera's own limit).
    const lo = v.rows ? C.minZoom : Math.min(C.clearMinZoom, cam.zoom);
    const zooms = zoomTries(cam.zoom, lo, v.rows ? cam.zoom : Math.max(cam.zoom, C.startZoom), C.clearZoomStep);
    const o = { T, zooms, reach: C.clearReach, step: C.clearStep, top, edge: C.edgeTiles * T, bottom: Math.min(barTop, cam.viewH) };
    const v2 = clearView(cam, view(), pathPoints(), hqBox(hq), hudRects(), board, o);
    cam.x = v2.x; cam.y = v2.y; cam.zoom = v2.zoom;
  }
  // The last guard: the zoom limit may leave the band taller than the free area – the map top still wins.
  cam.y = belowBar({ x: cam.x, y: cam.y, zoom: cam.zoom }, cam.viewH, top).y;
  cam.bounds = { minX: 0, minY: 0, maxX: state.world.cols * T, maxY: state.world.rows * T };
  // POLISH 2 „Kamera zeigt Schwarz“: panning and glides show at most edgeTiles of table beside the board.
  cam.edge = CONFIG.camera.edgeTiles * T;
  cam.top = top;
  cam.bottom = Math.min(barTop, cam.viewH);
  setViewport(cam, cam.viewW, cam.viewH);
}

// --- Free area (Art 2026-12-01): fields, signs and gates never lie under a HUD element -----------
/** Visible rect of the first matching, shown element, or null. */
function rectOf(sel) {
  const e = document.querySelector(sel);
  if (!e || e.classList.contains('hidden')) return null;
  const r = e.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? r : null;
}

/** Screen rect free of HUD: below the top bar, above build bar and wave card, left of an open panel. */
function freeArea() {
  const m = CONFIG.camera.freeMargin;
  const bottoms = ['.build-tabs', '.build-bar', '.preview', '.wave-btn'].map((s) => rectOf(s)?.top ?? cam.viewH);
  return {
    left: m,
    top: (rectOf('.hud-bar')?.bottom ?? 0) + m,
    right: (rectOf('.info') ? rectOf('.info').left : cam.viewW) - m,
    bottom: Math.min(cam.viewH, ...bottoms) - m,
  };
}

/** U9 „Karte frei“ (POLISH 2): HUD elements that may cover the map – top bar, build bar, wave card, boss bar. */
const HUD_COVER = ['.hud-bar', '.build-tabs', '.build-bar', '.preview', '.wave-btn', '.net-btn', '.boss'];

/** U9: centres of all path tiles of the map (world px) – the start view keeps them out from under the HUD. */
function pathPoints() {
  const map = getMap(state.mapId);
  const pts = [];
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) if (map.terrain[r * map.cols + c] === TERRAIN.path) pts.push([(c + 0.5) * T, (r + 0.5) * T]);
  }
  return pts;
}

/** U9: world box of the HQ plus CONFIG.camera.hqPad tiles – the start view shows the whole HQ, free of the HUD. */
function hqBox(hq) {
  const p = CONFIG.camera.hqPad;
  const s = def('hq').size;
  return { x0: (hq.col - p) * T, y0: (hq.row - p) * T, x1: (hq.col + s + p) * T, y1: (hq.row + s + p) * T };
}

/**
 * U9: screen rects of the HUD (HUD_COVER, freeMargin px larger), plus the wave preview over the wave button:
 * at the start it may not be drawn yet (QA 2026-12-01), so its wave-1 height is reserved.
 */
function hudRects() {
  const m = CONFIG.camera.freeMargin;
  const out = [];
  for (const sel of HUD_COVER) {
    for (const e of document.querySelectorAll(sel)) {
      if (e.classList.contains('hidden')) continue;
      const r = e.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) out.push({ left: r.left - m, top: r.top - m, right: r.right + m, bottom: r.bottom + m });
    }
  }
  const btn = rectOf('.wave-btn');
  if (btn) out.push({ left: btn.left - m, top: btn.top - CONFIG.camera.previewReserve - m, right: btn.right + m, bottom: btn.top });
  return out;
}

/** Path tiles in view and those whose centre lies under a HUD element ({ path, off, hidden, where, zoom }). */
function hudCover() {
  const map = getMap(state.mapId);
  const rects = HUD_COVER.flatMap((sel) => [...document.querySelectorAll(sel)].filter((e) => !e.classList.contains('hidden'))
    .map((e) => [sel, e.getBoundingClientRect()])).filter(([, r]) => r.width > 0 && r.height > 0);
  let path = 0, off = 0, hidden = 0;
  const where = {};
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (map.terrain[r * map.cols + c] !== TERRAIN.path) continue;
      path++;
      const p = worldToScreen(cam, (c + 0.5) * T, (r + 0.5) * T);
      if (p.x < 0 || p.y < 0 || p.x > cam.viewW || p.y > cam.viewH) { off++; continue; }
      const hit = rects.find(([, b]) => p.x >= b.left && p.x <= b.right && p.y >= b.top && p.y <= b.bottom);
      if (hit) { hidden++; where[hit[0]] = (where[hit[0]] ?? 0) + 1; }
    }
  }
  return { path, off, hidden, where: JSON.stringify(where), zoom: cam.zoom };
}

/** QA 2026-12-05 (Eisgang W8): screen band for the gap labels on the map – under the top bar, above the build bar. */
function gapLabelBox() {
  if (!netGaps(state).some((g) => g.spot)) return null;
  const m = CONFIG.camera.freeMargin;
  const bottoms = ['.build-tabs', '.build-bar'].map((sel) => rectOf(sel)?.top ?? cam.viewH);
  return { top: (rectOf('.hud-bar')?.bottom ?? 0) + m, bottom: Math.min(cam.viewH, ...bottoms) - m };
}

/** „Netz-Ansicht“: the camera glides to show all buildings in the free area. */
function frameNet() {
  if (!state.buildings.length) return;
  const pad = CONFIG.camera.netPad;
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const b of state.buildings) {
    const s = def(b.type).size;
    box.x0 = Math.min(box.x0, (b.col - pad) * T);
    box.y0 = Math.min(box.y0, (b.row - pad) * T);
    box.x1 = Math.max(box.x1, (b.col + s + pad) * T);
    box.y1 = Math.max(box.y1, (b.row + s + pad) * T);
  }
  glideTo(fitBoxView(cam, box, freeArea(), CONFIG.camera.startZoom));
}

let revealedId = null; // the selection the camera already moved for (once per selection: the player may pan back)
/** Art 2026-12-01: a selected building under the open panel glides left of the panel. */
function revealSelection() {
  if (selectedId === revealedId) return;
  revealedId = selectedId;
  const b = selectedId === null ? null : state.buildings.find((x) => x.id === selectedId);
  const panel = b && rectOf('.info');
  if (!panel) return;
  const at = { ...cam, ...(glide ? glide.to : view()) }; // where the camera is going
  const s = def(b.type).size;
  const top = worldToScreen(at, 0, b.row * T).y;
  const bottom = worldToScreen(at, 0, (b.row + s) * T).y;
  if (bottom < panel.top || top > panel.bottom) return;
  const x = revealLeftOf(at, b.col * T, (b.col + s) * T, panel.left, CONFIG.camera.panelGap);
  if (x !== at.x) glideTo({ x, y: at.y, zoom: at.zoom });
}

// --- Camera glide (QA): overview at the match start, tap on the alarm arrow ---------------
let glide = null; // { from, to, t0, hold, dur } – camera views { x, y, zoom }; touch input cancels it
const view = () => ({ x: cam.x, y: cam.y, zoom: cam.zoom });

function glideTo(to, hold = 0, dur = CONFIG.camera.glideSeconds) {
  glide = { from: view(), to, t0: performance.now() / 1000, hold, dur };
}

/**
 * U9 „Karte frei“: the start view of the map, measured against the HUD as it stands now (the camera stays). A glide
 * with `home` takes this view as its goal when the hold ends – then the build bar and the wave preview are laid out.
 */
function homeView() {
  const keep = view();
  resetCamera();
  const home = view();
  Object.assign(cam, keep);
  return home;
}

function stepGlide(now) {
  if (!glide) return;
  if (glide.home && now >= glide.t0 + glide.hold) {
    glide.home = false;
    glide.to = homeView();
    glide.from = view();
  }
  const k = Math.max(0, Math.min(1, (now - glide.t0 - glide.hold) / glide.dur));
  const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; // ease in-out
  const { from: a, to: b } = glide;
  cam.zoom = a.zoom + (b.zoom - a.zoom) * e;
  cam.x = a.x + (b.x - a.x) * e;
  cam.y = a.y + (b.y - a.y) * e;
  clampCamera(cam);
  if (k >= 1) glide = null;
}

/** New match: the camera shows the whole map (path, gate, HQ), then glides to the start view. */
function startIntro() {
  const start = view();
  const mw = state.world.cols * T;
  const mh = state.world.rows * T;
  cam.zoom = Math.max(CONFIG.camera.minZoom, Math.min(cam.viewW / mw, cam.viewH / mh));
  cam.x = mw / 2;
  cam.y = mh / 2;
  const I = CONFIG.camera.intro;
  glideTo(start, I.holdSeconds, I.glideSeconds);
  glide.home = true;
}

// v1.1: build prices of a match (kits and modifiers change some). One object per match, so the build bar updates only on a new match.
let priceCache = { state: null, prices: null };
function pricesOf(s) {
  // SLC-022 Scheibe 3: kits of the start delivery make builds free until they are used – part of the cache key.
  const kits = s.kits ? Object.entries(s.kits).join() : '';
  if (priceCache.state !== s || priceCache.kits !== kits) {
    const prices = {};
    let changed = false;
    for (const type in CONFIG.buildings) { prices[type] = buildCost(s, type); changed ||= prices[type] !== CONFIG.buildings[type].cost; }
    if (changed && kits) prices.kits = { ...s.kits };
    priceCache = { state: s, kits, prices: changed ? prices : null };
  }
  return priceCache.prices;
}

/**
 * Starts a new match. The tutorial always runs on CONFIG.tutorialMap and the default difficulty – before the first
 * victory on the menu level (CEO 2026-12-03: Leicht, menuDifficulty).
 */
let lightOnAt = -1e9; // ART O2: performance.now() of the last new match – the tutorial finder waits for the HQ lamp
function newGame(withTutorial = false, mapId = state.mapId, difficulty = state.difficulty, modifiers = [], supply = 'auto') {
  ui.setEndMap(false);
  const id = withTutorial ? CONFIG.tutorialMap : (CONFIG.maps[mapId] ? mapId : CONFIG.defaultMap);
  const guideLevel = Object.keys(meta.stars).length ? CONFIG.difficulty.default : menuDifficulty(meta);
  state = createState(Date.now(), id, withTutorial ? guideLevel : difficulty, 'campaign', modifiers);
  // SLC-022 Feldzug-Karte (probe): one delivery from a won neighbour map as the start bonus. 'auto' = the delivery of
  // the map played last, else the best one (the „Weiter“ of the end screen brings the map just won); null = none.
  let delivery = withTutorial ? null : pickSupply(id, supply);
  if (delivery && !applyAction(state, { type: 'supply', from: delivery.from, stars: delivery.stars }).ok) delivery = null;
  if (withTutorial) { meta.tutorial = 0; meta.tipsSeen = {}; }
  meta.lastMap = id;
  saver.saveMeta(meta);
  camBeforeTitle = null;
  camFresh = false;
  closeTitle();
  resetCamera();
  startIntro();
  lightOnAt = performance.now();
  routeView = null;
  flow.reset();
  ui.clearReport();
  tool = null;
  selectedId = null;
  endShown = false;
  endStars = null;
  prevPhase = state.phase;
  saver.save(state);
  const c = challengeOf(state);
  // QA: no challenge while the tutorial runs; setTutorial explains it at the end.
  // QA 2026-12-01: soft – it waits while a build hint is open (the goal bar keeps the challenge visible).
  // SLC-022: the delivery shares the start toast with the challenge (one toast at a time).
  const lines = [];
  if (c && !tutorialActive() && playedBefore()) lines.push(t('★ Herausforderung: {text}', { text: challengeText(c) }));
  if (delivery) lines.push(deliveryLine(delivery));
  if (lines.length) ui.showToast(lines.join(' · '), 3600 + (lines.length - 1) * 1400, false, true);
}

/** U6 (03.12.): the player has finished a match before (a record or a star exists). The first match shows no challenge toast. */
function playedBefore() {
  return Object.keys(meta.best ?? {}).length > 0 || Object.keys(meta.stars ?? {}).length > 0;
}

/** SLC-022: the delivery a start takes – 'auto' (see newGame), a map id the player picked, or null (none). */
function pickSupply(mapId, supply) {
  if (!supply) return null;
  const offers = supplyOffers(meta.stars, mapId);
  return supply === 'auto' ? defaultSupply(offers, meta.lastMap) : offers.find((o) => o.from === supply) ?? null;
}

// --- Main menu (SL-020, VISION §0.1) -------------------------------------------------
/** Shows the main menu. The match stands still; the camera drifts over its map. */
function openTitle() {
  ui.setEndMap(false);
  if (ui.isTitleOpen()) { ui.renderTitle(); return; }
  tool = null;
  ghost = null;
  selectedId = null;
  glide = null;
  camBeforeTitle = { x: cam.x, y: cam.y, zoom: cam.zoom };
  speed = 0;
  ui.setSpeed(speed);
  ui.openTitle();
}

/** Hides the main menu and lets the match run (camera back where the player left it). */
function closeTitle() {
  if (!ui.isTitleOpen()) return;
  ui.closeTitle();
  if (camBeforeTitle) Object.assign(cam, camBeforeTitle);
  camBeforeTitle = null;
  clampCamera(cam);
  // QA 07.12. (Frostsee W15 nach Laden): after a load the camera settles on the start view once the HUD is laid out.
  if (camFresh) { camFresh = false; glideTo(view(), CONFIG.camera.loadSettle); glide.home = true; }
  speed = resumeSpeed(state.phase, CONFIG.sim.resumePausedPhases);
  ui.setSpeed(speed);
  if (speed === 0) ui.showToast(CONFIG.sim.pausedNote, 3500);
}

/** Camera path behind the main menu: a slow figure around the HQ, which sits right of the buttons. */
function driftCamera(t) {
  const M = CONFIG.menu;
  const hq = getMap(state.mapId).hq;
  cam.zoom = M.zoom;
  cam.x = (hq.col + 1) * T - (cam.viewW * 0.22) / cam.zoom + Math.sin(t * M.drift.speed) * M.drift.tilesX * T;
  cam.y = (hq.row + 1) * T + Math.sin(t * M.drift.speed * 1.7) * M.drift.tilesY * T;
  clampCamera(cam, true); // the HQ stays right of the menu buttons, also near the board edge
}

// Art 2026-12-01: without a running match the main menu shows a fixed showcase network (src/sim/showcase.js).
let showcase = null;
let showcaseLast = 0;
let showcaseAcc = 0;

/** The showcase state for this frame, or null while a match runs (then the menu drifts over its map). */
function showcaseFrame(t) {
  if (!ui.isTitleOpen() || (!isOver(state) && (state.wave > 0 || state.buildings.length > 1))) { showcaseLast = 0; return null; }
  const S = CONFIG.menu.showcase;
  showcase ??= createShowcase(S);
  const dt = 1 / CONFIG.sim.tickRate;
  if (showcaseLast) showcaseAcc = Math.min(showcaseAcc + (t - showcaseLast), dt * S.maxStepsPerFrame);
  showcaseLast = t;
  while (showcaseAcc >= dt) { stepShowcase(showcase, dt, S); showcaseAcc -= dt; }
  const v = showcaseView(cam.viewW, t, S);
  cam.zoom = v.zoom;
  cam.x = v.x;
  cam.y = v.y;
  return showcase;
}

/** Map names for the campaign cards: who unlocks whom. */
function mapName(id) { return CONFIG.maps[id]?.name ?? id; }

/** Result word of a finished match for the main menu. */
function lastResult() {
  if (state.endless) return t('Endlos');
  return state.phase === 'won' ? t('Sieg') : t('Niederlage');
}

function titleModel() {
  const total = waveCount(state);
  const l = level(menuDifficulty(meta));
  const running = !isOver(state) && (state.wave > 0 || state.buildings.length > 1);
  const wave = state.endless ? t('Welle {n}/∞', { n: state.wave }) : state.wave > 0 ? t('Welle {n}/{total}', { n: state.wave, total }) : t('vor Welle 1');
  // QA 07.12.: one „next map“ everywhere – the newest open front (as the Sieg-Fahrt), on every level.
  const next = nextMap(meta.stars, meta.best, l.id, meta.lastMap, true);
  return {
    cont: running ? `${mapName(state.mapId)} · ${wave} · ${level(state.difficulty).name}` : null,
    contMap: running ? state.mapId : null, // ART H2.5: the plan of the running map in „Weiterspielen“
    stageMap: running ? state.mapId : next, // ART H2.5: the menu shows the picture of this map's chapter
    // QA 2026-11-30: a finished match waits behind this button, never as a window over the menu.
    // POLISH 4: one short line – the difficulty only when it differs from the one of the main button.
    last: isOver(state) ? `${lastResult()} · ${mapName(state.mapId)} · ${wave}${state.difficulty !== l.id ? ` · ${level(state.difficulty).name}` : ''}` : null,
    next: { id: next, name: mapName(next) },
    again: state.phase === 'lost' && next === state.mapId, // QA 2026-12-03: after a defeat the same map is no „next map“
    first: !Object.keys(meta.stars ?? {}).length, // Erstspieler-Pass: „Spielen“ until the first victory – there is no „next“ map yet
    difficulty: l.id,
    diffName: l.name,
    // Erstspieler-Pass 2026-12-03: a newcomer sees one button („Spielen“) – no campaign yet.
    fresh: meta.tutorial !== 'done' && !Object.keys(meta.stars ?? {}).length && !Object.keys(meta.best ?? {}).length,
    stars: menuStars(meta.stars, l.id), // QA 2026-12-04: a first victory on Leicht shows its stars („· Leicht“)
  };
}

const ui = createUI(document.getElementById('ui'), {
  onSpeed(s) { speed = s; ui.setSpeed(speed); },
  // QA-Spaß 07.12.: „Rest 3×“ – the fastest tempo for the rest of this wave; the wave end gives back the tempo from before.
  onMilestone() { if (state.milestoneOffer && !isOver(state) && !ui.isModalOpen()) openMilestone(); },
  onRest() { rest.from = speed; speed = Math.max(...CONFIG.sim.speeds); ui.setSpeed(speed); ui.setRestOffer(false); },
  onModal(open) {
    if (open) { speedBeforeModal = speed; speed = 0; } else { speed = speedBeforeModal; }
    ui.setSpeed(speed);
  },
  onNewGame: (mapId, difficulty, modifiers, supply = 'auto') => newGame(false, mapId, difficulty, modifiers, supply),
  // SLC-022 Feldzug-Karte (probe): the deliveries before a start and the one a start takes without a pick.
  supplyOffers: (mapId) => supplyOffers(meta.stars, mapId).map((o) => ({ ...o, map: mapName(o.from), what: deliveryWhat(o), name: deliveryName(o), plan: deliveryPlan(o), worth: worthText(o) })),
  defaultSupply: (mapId) => defaultSupply(supplyOffers(meta.stars, mapId), meta.lastMap)?.from ?? null,
  maps: () => campaignOrder().map((id, i, order) => ({
    id, name: CONFIG.maps[id].name, blurb: CONFIG.maps[id].blurb,
    unlocked: isMapUnlocked(meta.stars, meta.best, id),
    lockedBy: i > 0 ? mapName(order[i - 1]) : '',
    stars: Object.fromEntries(CONFIG.difficulty.order.map((d) => [d, starsOf(meta.stars, id, d)])),
    marks: Object.fromEntries(CONFIG.difficulty.order.map((d) => [d, marksOf(meta.stars, id, d)])),
    challenge: challengeText(mapChallenge(id)),
    waves: waveCount({ rules: 'campaign', mapId: id }), // SLC-003: what a victory brings (ui.js scorePreview)
    lives: Object.fromEntries(CONFIG.difficulty.order.map((d) => [d, livesForStar(level(d).lives)])),
    // UX-Pass U11: no record line before the first match (null = empty line).
    records: Object.fromEntries(CONFIG.difficulty.order.map((d) => { const r = recordOf(meta.best, id, d); return [d, r ? recordText(r) : null]; })),
    points: Object.fromEntries(CONFIG.difficulty.order.map((d) => [d, pointsOf(recordOf(meta.best, id, d))])), // SLC-003.2: best points
  })),
  suggestMap: (difficulty) => nextMap(meta.stars, meta.best, difficulty, meta.lastMap, true),
  difficulties: () => CONFIG.difficulty.order.map((d) => level(d)),
  currentDifficulty: () => menuDifficulty(meta),
  onDifficulty(id) { meta.difficulty = difficultyId(id); meta.diffChosen = true; saver.saveMeta(meta); },
  // ART H2.3 „Gleis wächst“: the tracks the campaign has shown per difficulty (null = never opened, nothing grows).
  campTracks: (d) => meta.campTracks?.[d] ?? null,
  onCampTracks(d, keys) { meta.campTracks = { ...(meta.campTracks ?? {}), [d]: keys }; saver.saveMeta(meta); },
  titleModel,
  onContinue: () => closeTitle(),
  onLastMatch() {
    closeTitle();
    if (endShown) openEndScreen(); // else updateUI opens it in the next frame (first time after a load)
  },
  onMainMenu: () => openTitle(),
  devOn: () => devOn,
  matchRunning: () => !isOver(state) && (state.wave > 0 || state.buildings.length > 1),
  onRestartTutorial: () => newGame(true),
  tipsOn: () => meta.tipsOn,
  // Clean-Pass 2026-12-03: the switch shows the state, no toast.
  onToggleTips() {
    meta.tipsOn = !meta.tipsOn;
    saver.saveMeta(meta);
  },
  settingsModel: () => settingsModel({ tipsOn: meta.tipsOn, devAllowed: devAllowed(location.search), devOn, lang: LANG }),
  // CEO 2026-12-03: the language is picked once at start (config.js) – save, store the choice, load the page again.
  onLang(lang) {
    meta.lang = lang;
    saver.saveMeta(meta);
    saver.save(state);
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    location.replace(url.href);
  },
  onTipClose(id) { markTipSeen(id); },
  goalText(g) {
    const start = level(state.difficulty).lives;
    const st = challengeStatus(state);
    const stars = [
      { on: g.marks.win, text: t('Sieg') },
      { on: g.marks.lives, text: g.livesState === 'risk'
        ? t('Mindestens {min} von {start} Leben (jetzt {now}, noch {spare} ♥ Puffer)', { min: livesForStar(start), start, now: state.lives, spare: livesToSpare(state.lives, start) })
        : t('Mindestens {min} von {start} Leben (jetzt {now})', { min: livesForStar(start), start, now: state.lives }), warn: g.livesState === 'risk' },
      st ? { on: g.marks.challenge, text: t('Herausforderung: {text} · {progress}', { text: st.text, progress: challengeProgress(st) }), bad: st.broken } : { on: true, text: t('Keine Herausforderung auf dieser Karte') },
    ];
    // QA 2026-12-03: the endless goal is the record (the stars of the victory are final).
    if (g.endless || g.done > g.total) {
      const r = g.record;
      const text = r?.beaten ? t('{rec}. Jede weitere Welle zählt.', { rec: r.text }) : t('Halte mehr als {n} Wellen, dann hast du einen neuen Rekord.', { n: r?.wave ?? g.total });
      return { title: t('Endlos'), text, stars, shift: g.shift?.line ?? null, shiftIdx: g.shift?.idx ?? 0 };
    }
    const bosses = g.bossWaves.map((w) => t('Welle {n}: {boss}', { n: w, boss: bossNameOf(w) })).join(', ');
    const left = g.total - g.done;
    return {
      title: t('Ziel: {n} Wellen überstehen', { n: g.total }),
      text: [left === 1 ? t('Noch 1 Welle.') : t('Noch {n} Wellen.', { n: left }), bosses ? t('Boss in {list}.', { list: bosses }) : '',
        t('Verlierst du alle Leben, ist die Karte verloren.')].filter(Boolean).join(' '),
      stars,
    };
  },
  onCoachNext() {
    if (typeof meta.tutorial !== 'number' || !stepAt(meta.tutorial)?.next) return;
    setTutorial(meta.tutorial + 1);
  },
  onCoachSkip() {
    setTutorial('done');
    ui.showToast(t('Tutorial übersprungen. Du startest es im Menü neu.'), 2600);
  },
  onTool(type) {
    if (!isUnlocked(state, type)) {
      ui.showToast(t('Erforsche zuerst „{name}“ (Knopf Forschung)', { name: CONFIG.tech.nodes[def(type).tech].name }), 2600);
      return;
    }
    tool = tool === type ? null : type;
    ghost = null;
    selectedId = null;
  },
  onToolCancel() { tool = null; ghost = null; },
  onChainPlan: buildChainPlan,
  /** Picks a building to place (never toggles it off) – e.g. „Labor wählen“ in the research panel. */
  onPickTool(type) {
    if (tool !== type) this.onTool(type);
  },
  onConfirm: confirmBuild,
  onDeselect() { selectedId = null; },
  /** QA 2026-12-01: tap on the preview line while a build waits for ✓ – drop the pin, the tool stays chosen. */
  onUnpin() { if (ghost?.pinned) ghost = null; },
  onDemolish(id) {
    const r = dispatch({ type: 'demolish', id });
    if (r.ok) { ui.showToast(t('Abgerissen: +{n} Gold', { n: fmt(r.refund) })); selectedId = null; }
  },
  onAbandon: abandonBank,
  onTarget(id, mode) { dispatch({ type: 'setTarget', id, mode }); },
  onStore(id, on) { dispatch({ type: 'setStore', id, on }); },
  onPriority(id, high) {
    const r = dispatch({ type: 'setPriority', id, high });
    const tower = !!def(state.buildings.find((b) => b.id === id)?.type ?? 'hq').tower;
    if (r.ok) ui.showToast(!high ? t('Vorrang aufgehoben') : tower ? t('Dieser Turm bekommt jetzt zuerst Nachschub')
      : t('Dieses Werk bekommt jetzt zuerst Nachschub'));
  },
  onLabPause(id, on) {
    const r = dispatch({ type: 'pauseLab', id, on });
    if (r.ok) ui.showToast(on ? t('Labor pausiert. Es nimmt keine Güter mehr.') : t('Labor forscht wieder'));
  },
  onService(id, mode) {
    const r = dispatch({ type: 'setService', id, mode });
    if (r.ok) ui.showToast(t('{hall}: {mode}', { hall: CONFIG.buildings.servicehall.name, mode: CONFIG.buildings.servicehall.service.modes[mode].name }));
  },
  onToggleNet() {
    netOverlay = !netOverlay;
    if (netOverlay) frameNet();
    // SL-050: say once per visit how to lock a link (only when there is a link to lock).
    if (netOverlay && !linkHintShown && getNetwork(state).links.length) {
      linkHintShown = true;
      ui.showToast(t('Tippe auf den Punkt zwischen zwei Depots, um die Verbindung zu sperren.'));
    }
  },
  /** Art 2026-11-30: tap on the warning line – the camera shows the tower, its panel gives the advice. */
  // Also the wave report: „Zeigen ›“ at the bottleneck goes to the tower that stood empty longest.
  onAlertTap(id) {
    if (typeof id === 'string' && id.startsWith('link:')) { showLink(id.slice(5)); return; }
    if (id === 'gap:') { fixGap(null); return; }
    if (id === 'shore:') { openThaw(); return; }
    if (id === 'convoy:') { showConvoy(); return; }
    if (id === 'jammer:') { showJammer(); return; }
    if (id === 'jamzone:') { showJamZone(); return; }
    const b = state.buildings.find((x) => x.id === id);
    if (!b) return;
    tool = null;
    ghost = null;
    selectedId = b.id;
    const c = centerOf(b);
    glideTo({ x: c.x * T, y: c.y * T, zoom: cam.zoom });
  },
  onBossTap(id) { // ART E3.1: tap on the boss bar – the camera glides to that boss
    const e = state.enemies.find((x) => x.id === id && x.hp > 0);
    if (e) glideTo({ x: e.x * T, y: e.y * T, zoom: cam.zoom }, 0, CONFIG.anim.boss.glideSeconds);
  },
  onAlarm() {
    if (alarm.spot) { glideTo({ x: alarm.spot.x * T, y: alarm.spot.y * T, zoom: cam.zoom }); return; }
    glideToGate(alarm.gate ?? 0);
  },
  onGateSign(route, kind) { if (kind === 'entry') glideToEntry(route); else glideToGate(route); },
  onSupplyTap() { showDryTowers(); },
  /** QA-Spaß 06.12. (Frostsee): ★ from the wave preview – this works first, the rivals lose their ★. */
  onSteer(id, rivals) {
    for (const r of rivals ?? []) dispatch({ type: 'setPriority', id: r, high: false });
    // POLISH (QA 06.12.): the confirmation names the ♥ of the question (its trial), not only the rule.
    const trial = sq.of === state && sq.shown?.id === id && sq.shown.gain > 0 ? sq.shown : null;
    const r = dispatch({ type: 'setPriority', id, high: true });
    const name = low(def(state.buildings.find((b) => b.id === id)?.type ?? 'hq').name);
    if (r.ok) ui.showToast(trial ? t('★ Vorrang: {name} zuerst · {gain}', { name, gain: steerGainText(trial) })
      : t('★ Vorrang: {name} bekommt jetzt zuerst Nachschub', { name }), trial ? CONFIG.steerTrial.toastMs : undefined);
  },
  onShowCause() { showCause(); },
  onFixGap() { fixCause(selectedId); },
  onToggleDev() { devOn = !devOn; if (!devOn) ui.setDev(null); },
  getTechModel: techModel,
  onResearch(node) {
    const r = applyAction(state, { type: 'research', node });
    if (!r.ok) return r.reason;
    // Feel 2026-12-01: the toast names the fields that open now; their signs light up on the map.
    const opened = fieldsOpenedBy(getMap(state.mapId), node).map((g) => CONFIG.goods[g].name);
    ui.showToast(t('Erforscht: {name}', { name: CONFIG.tech.nodes[node].name }) + (opened.length ? t(' · Neue Felder: {list}', { list: opened.join(', ') }) : ''));
    return null;
  },
  onTowerUpgrade(id, path) {
    // POLISH 5 (QA 07.12.): no „Ausgebaut“ toast – „Stufe II“ rises over the tower and the forecast pop answers.
    dispatch({ type: 'upgradeTower', id, path });
  },
  onUpgrade(id, branch = 0) {
    const r = dispatch({ type: 'upgradeDepot', id, branch });
    if (r.ok) ui.showToast(t('Auf Stufe {n} ausgebaut', { n: ROMAN[r.level] }));
  },
  onStartWave() {
    if (isOver(state)) { openEndScreen(); return; } // after "Karte ansehen": the button reopens the statistics
    if (state.phase === 'wave') { // Spielgefühl (v0.46.0): the camera shows the front of the wave
      const lead = leadEnemy(state);
      if (lead) glideTo({ x: lead.x * T, y: lead.y * T, zoom: cam.zoom });
      return;
    }
    // QA 2026-12-02: the tutorial calls no wave before the crossbows stand.
    // UX-Pass U12: the button already names the next step – a tap only lights it up, no second text as a toast.
    if (tutorialActive() && waveLocked(meta.tutorial, state.phase)) { ui.nudgeWave(); return; }
    if (!ui.waveTap()) return; // QA 2026-12-01: a waiting „Neu: …“ card opens first
    const r = dispatch({ type: 'startWave' });
    // QA 07.12. (Kohlental W1): the bonus stands in the wave banner (a toast at the same place hid the banner).
    if (r.ok && r.bonus) { callBonus = r.bonus; flyFromHq(1, r.bonus, true); } // ART R1.4: the call gold flies as its own coin
  },
});
ui.setSpeed(speed);

function tileAt(x, y) {
  const w = screenToWorld(cam, x, y);
  return { col: Math.floor(w.x / T), row: Math.floor(w.y / T) };
}

/**
 * SL-050 (Gesellschafter 03.12.): in the network view a tap on the chip in the middle of a depot link locks or
 * frees it. Returns true if the tap hit a link.
 */
function tapLink(x, y) {
  const { col, row } = tileAt(x, y);
  if (buildingAt(state, col, row)) return false; // QA 2026-12-03: a tap on a building opens the building
  const w = screenToWorld(cam, x, y);
  const l = linkHit(getNetwork(state).links, w.x / T, w.y / T, CONFIG.logistics.linkTapPx / (T * cam.zoom));
  if (!l) return false;
  // QA 2026-12-03: the toast says what the lock changes (load before → after, detour), measured before the tap.
  const effect = lockEffect(state, l.a.id, l.b.id, !l.locked);
  const r = dispatch({ type: 'lockLink', a: l.a.id, b: l.b.id, locked: !l.locked });
  if (r.ok) ui.showToast(linkLockText(effect, !l.locked));
  return true;
}

function select(x, y) {
  const { col, row } = tileAt(x, y);
  const b = buildingAt(state, col, row);
  selectedId = b && b.id !== selectedId ? b.id : null;
}

function build(col, row) {
  const r = dispatch({ type: 'build', building: tool, col, row });
  if (r.ok && tool === 'depot') applyAction(state, { type: 'setStore', id: r.id, on: true }); // a depot of the player stores from the start
  // POLISH 4 (QA 06.12., Eisgang W7): the player built the depot the way back pointed at – pin the next one.
  const chained = r.ok && tool === 'depot' && gapFix?.col === col && gapFix?.row === row;
  if (r.ok && state.gold < buildCost(state, tool)) tool = null; // out of money -> leave build mode
  if (chained) nextGapDepot();
  else if (r.ok) gapFix = null;
  return r;
}

/**
 * Kettenplan mit einem Tipp (Gesellschafter 07.12.): with a tower chosen whose ammo chain is not complete, the missing
 * buildings stand as ghosts on the map (sim/chainplan.js); one tap on „Kette bauen“ builds them all. Planned again
 * after every change of the network.
 */
let planMemo = { key: '', plan: null };
function shownPlan() {
  if (!tool || !def(tool).tower || isOver(state)) return null;
  const key = `${tool}|${state.netRev}|${state.buildings.length}|${state.wave}|${state.mapId}`;
  if (planMemo.key !== key || planMemo.of !== state) planMemo = { key, of: state, plan: chainPlan(state, tool) };
  return planMemo.plan;
}
function chainPlanView() {
  const p = shownPlan();
  if (!p) return null;
  const count = {};
  for (const st of p.steps) count[st.type] = (count[st.type] ?? 0) + 1;
  return { types: Object.keys(count), count, steps: p.steps.length, cost: p.cost, gold: state.gold, reason: p.reason, good: p.good };
}
function buildChainPlan() {
  const p = shownPlan();
  if (!p?.steps.length || p.reason) return;
  if (state.gold < p.cost) { ui.showToast(t('Nicht genug Gold ({n} benötigt)', { n: p.cost })); return; }
  for (const st of p.steps) {
    const r = dispatch({ type: 'build', building: st.type, col: st.col, row: st.row });
    if (!r.ok) return;
    if (st.type === 'depot') applyAction(state, { type: 'setStore', id: r.id, on: true }); // as build(): a depot of the player stores
  }
  ghost = null;
  ui.showToast(t('Kette gebaut: Jetzt den Turm setzen.'), 2400);
}

/** Is the finger over the open map (not over the build bar, a panel or a button)? */
function overMap(x, y) {
  const r = canvas.getBoundingClientRect();
  return document.elementFromPoint(r.left + x, r.top + y) === canvas;
}

/** Placement preview at the finger (SL-018): ghost building with range and network radius. */
function setGhost(x, y) {
  if (!tool) { ghost = null; return; }
  const { col, row } = tileAt(x, y);
  const off = !overMap(x, y);
  if (ghost && !ghost.pinned && ghost.col === col && ghost.row === row && ghost.type === tool && ghost.rev === state.netRev && ghost.off === off) return;
  ghost = { ...placementPreview(state, tool, col, row), off, rev: state.netRev, n: state.buildings.length };
}

/** SL-030: pins the preview on a tile. Nothing is built until the player taps ✓. */
function pinGhost(col, row) {
  ghost = { ...placementPreview(state, tool, col, row), off: false, rev: state.netRev, n: state.buildings.length, pinned: true };
  if (!ghost.ok && ghost.reason) ui.showToast(ghost.reason);
}

/** Keeps a pinned preview up to date (gold, network and buildings change while it waits). */
function refreshGhost() {
  if (ghost && ghost.type !== tool) ghost = null;
  if (ghost?.pinned && (ghost.rev !== state.netRev || ghost.n !== state.buildings.length)) {
    const { col, row } = ghost;
    ghost = { ...placementPreview(state, tool, col, row), off: false, rev: state.netRev, n: state.buildings.length, pinned: true };
  }
}

/** SL-030: the ✓ button builds the pinned preview. The tool stays chosen for the next building. */
function confirmBuild() {
  if (!tool || !ghost?.pinned) return;
  if (!ghost.ok) { if (ghost.reason) ui.showToast(ghost.reason); return; }
  const { col, row } = ghost;
  const type = tool;
  const was = ghost;
  const r = build(col, row);
  if (!r.ok) return;
  if (ghost === was) ghost = null; // POLISH 4: a way back may have pinned its next depot (nextGapDepot)
  // QA-Spaß 04.12.: a new bond says what it brings – fire rate and the shared magazine (load per trip).
  const nb = bondOn(state) ? state.buildings.at(-1) : null;
  const n = nb && nb.type === type ? bondCount(state, nb) : 0;
  // QA-Spaß 07.12.: no „Gebaut: …“ toast – the eye is at the new building, which is confirmation enough. The place
  // under the goal bar stays free for the messages that matter (star at risk, front breaks).
  if (n) ui.showToast(t('Verbund: {k} Türme · +{p} % Feuerrate · {m} je Fahrt', { k: bondGroup(state, nb).length, p: Math.round(bondBonus(n) * 100), m: bondLoad(state, nb) }), 2400);
}

// SL-030 build mode: a tap pins the preview, ✓ builds. One finger always moves the map;
// hold a finger still to pick up the preview and drag it. Two fingers move and zoom.
attachInput(canvas, {
  onTap(x, y) {
    if (isOver(state)) return;
    if (!tool && netOverlay && tapLink(x, y)) return;
    if (tool) {
      const { col, row } = tileAt(x, y);
      const t = buildTap(state, col, row);
      if (t.select) { tool = null; ghost = null; selectedId = t.select.id; return; } // own building: show it
      pinGhost(col, row);
      return;
    }
    select(x, y);
  },
  onLongPress(x, y) {
    if (isOver(state)) return false;
    if (tool) { setGhost(x, y); return true; } // hold still, then drag the preview
    select(x, y);
    return false;
  },
  onDragStart() { return false; }, // one finger pans the map, also in build mode
  onDragMove(x, y) { setGhost(x, y); },
  onDragEnd(x, y) {
    if (!tool) { ghost = null; return; }
    setGhost(x, y);
    if (ghost.off) { ghost = null; return; }
    pinGhost(ghost.col, ghost.row);
  },
  onCancel() { if (ghost && !ghost.pinned) ghost = null; },
  onPan: (dx, dy) => { glide = null; panBy(cam, dx, dy); panFound(); },
  onZoom: (x, y, f) => { glide = null; zoomAt(cam, x, y, f); panFound(); },
});

// POLISH 1.5 (CEO 03.12.): the one-time gesture hint from map 2 on. The first pan or zoom ends it for good.
const panHint = createPanHint(document.getElementById('ui'));
let panDueAt = 0;
function panFound() {
  if (meta.tipsSeen.panZoom) return;
  panHint.hide();
  markTipSeen('panZoom');
}
function updatePanHint() {
  const now = performance.now();
  // QA 07.12. (Frostsee W7): a chosen tool, its ghost with „✓ Bauen“ or a tower panel always stay free. The hint
  // hides without counting as seen – it comes back once the player stops working (full time again).
  const working = panHintYields({ tool, ghost, selected: selectedId });
  if (panHint.open) {
    if (working) { panHint.hide(); panDueAt = 0; return; }
    if (!panHint.tick(now)) markTipSeen('panZoom');
    return;
  }
  const due = panHintDue({ seen: !!meta.tipsSeen.panZoom, tutorial: tutorialActive(), mapId: state.mapId, phase: state.phase,
    busy: ui.isTitleOpen() || ui.isModalOpen() || ui.cardOpen(), working, calm: !glide && now >= quietUntil,
    fits: mapFits(state.world.cols, state.world.rows, T, 1, cam.viewW, cam.viewH) }); // at zoom 1: the start view zooms out to fit
  if (!due) { panDueAt = 0; return; }
  if (!panDueAt) panDueAt = now + CONFIG.panHint.delay * 1000;
  if (now >= panDueAt) { // CEO 07.12.: above the build bar's tab row, never over a button
    const barTop = document.querySelector('.build-tabs')?.getBoundingClientRect().top || document.querySelector('.build-bar')?.getBoundingClientRect().top || 0;
    panHint.show(now, panHintBottom(window.innerHeight, barTop));
  }
}

// --- Derived view data -------------------------------------------------------

/** QA 2026-12-01: challenge limits on the build cards ("4 / 4 ★"), { type: { value, n, full } }; null without one. */
function limitsView() {
  if (tutorialActive()) return null;
  let out = null;
  for (const type of Object.keys(CONFIG.buildings)) {
    const l = buildLimit(state, type);
    if (l) (out ??= {})[type] = l;
  }
  return out;
}

/** SL-030: where the ✓ button sits (screen px, next to the pinned preview), or null. */
function confirmSpot() {
  if (!tool || !ghost?.pinned || ui.isTitleOpen()) return null;
  const a = worldToScreen(cam, ghost.col * T, ghost.row * T);
  const b = worldToScreen(cam, (ghost.col + ghost.size) * T, (ghost.row + ghost.size) * T);
  // QA 2026-12-02: the button never lies on a tile where the chosen building may stand.
  const covers = (x, y, w, h) => coversBuildable(x, y, w, h, screenTile, canBuildTool, ghost);
  const bond = ghost.ok ? Math.round((bondPreview(state, tool, ghost.col, ghost.row)?.bonus ?? 0) * 100) : 0; // SL-053 Verbund
  return confirmPlace(a, b, cam.viewW, cam.viewH, ghost.ok, buildCost(state, tool), ghost.breaks, covers, T * cam.zoom, bond);
}

/** Tiles where the chosen building may stand (validGrid, else the placement check). */
function canBuildTool(c, r) {
  const { cols, rows } = state.world;
  return c >= 0 && r >= 0 && c < cols && r < rows && (validGrid ? validGrid[r * cols + c] === 1 : checkPlacement(state, tool, c, r).ok);
}
/** Screen px → tile coordinates (fractions). */
function screenTile(sx, sy) {
  const w = screenToWorld(cam, sx, sy);
  return { col: w.x / T, row: w.y / T };
}

/**
 * QA 2026-12-02 (Kohlental, Armbrust gewählt): the build hint never hides the tiles where the player wants to build.
 * The ui gets a test „does this screen rect lie over a free tile for the chosen building?“ – then the hint shrinks
 * to one line (ui.setToolFit). A pinned preview means the player has chosen: the hint is one line, too.
 */
function toolFit() {
  if (!tool || ui.isTitleOpen()) return;
  ui.setToolFit((x, y, w, h) => coversBuildable(x, y, w, h, screenTile, canBuildTool), !!ghost?.pinned);
}

// SL-023: depot suggestions while a depot is chosen; supply route of the selected tower (refreshed a few times per second).
let suggest = null;
let suggestKey = '';
function updateSuggestions() {
  const d = tool ? CONFIG.buildings[tool] : null;
  const key = d?.depot ? `${tool}|${state.netRev}|${state.buildings.length}|${Object.keys(state.learned ?? {}).length}` : '';
  if (key === suggestKey) return;
  suggestKey = key;
  suggest = key ? depotSuggestions(state, tool).map((sg) => ({ ...sg, text: suggestionText(sg) })) : null;
}

let supply = null;
let supplyAt = -1;
let supplyFor = null;
function updateSupply(now) {
  const b = selectedId === null || tool ? null : state.buildings.find((x) => x.id === selectedId);
  // Netz verständlich Teil 2: towers, factories, the lab and the hall show the way of the good they wait for.
  if (!b || !CONFIG.buildings[b.type].inCap) { supply = null; supplyFor = null; return; }
  if (supplyFor === b.id && now - supplyAt < 0.25) return;
  supplyFor = b.id;
  supplyAt = now;
  supply = feedCause(state, b)?.route ?? null;
}

function updateValidGrid() {
  const key = tool ? `${tool}|${state.netRev}|${state.buildings.length}` : '';
  if (key === validKey) return;
  validKey = key;
  if (!tool) { validGrid = null; return; }
  const { cols, rows } = state.world;
  validGrid = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) validGrid[r * cols + c] = checkPlacement(state, tool, c, r).ok ? 1 : 0;
  }
}

// Netz verständlich (Gesellschafter 03.12.): one word for every building without a route to the HQ.
const OFF_NET = t('Kein Weg zum HQ');
const STATUS_TEXT = {
  // QA 2026-12-02 (panel height): tower states fit in one line next to „Vorrang“, „Abriss“ and ✕ (113 px at 1180×820).
  // The ammo name stands one row below („Munition 3 / 20 Bolzen“), the step in the rows „Engpass“ and ⚠.
  tower: { ok: [t('Feuerbereit'), 'good'], lowAmmo: [t('Munition knapp'), 'warn'], noAmmo: [t('Keine Munition'), 'bad'], coming: [t('Munition kommt'), 'calm'], offline: [t('Kein Weg zum HQ'), 'bad'] },
  producer: { working: [t('Produziert'), 'good'], outputFull: [t('Lager voll – wartet auf Abholung'), 'warn'], offline: [OFF_NET, 'bad'],
    depleted: [t('Feld leer – reiß das Werk ab'), 'warn'] }, // SL-055 map 8: amber – no life is lost yet
  lab: { working: [t('Forscht'), 'good'], noInput: [t('Wartet auf Nachschub (Türme haben Vorrang)'), 'warn'], paused: [t('Pausiert: nimmt keine Güter'), 'warn'], offline: [OFF_NET, 'bad'] },
  hall: { working: [t('In Betrieb'), 'good'], noInput: [t('Wartet auf Eisen. Ohne Eisen wirkt die Wartung nicht.'), 'warn'], idle: [t('Kein Turm im Umkreis'), 'warn'], offline: [OFF_NET, 'bad'] },
  processor: { working: [t('Produziert'), 'good'], outputFull: [t('Lager voll – wartet auf Abholung'), 'warn'], noInput: [t('Wartet auf Nachschub'), 'warn'], offline: [OFF_NET, 'bad'] },
};

function goodName(g) { return CONFIG.goods[g].name; }

/** Decimal number in German format with up to 2 decimals (3,2). */
function fmtNum(n) {
  return (+n.toFixed(2)).toLocaleString(LOCALE);
}

/** Measured rate per minute; while the first seconds are measured, the nominal rate (≈). */
function rate(b, which, g, nominal) {
  const r = flow.perMinute(state, b, which, g);
  return r === null ? `≈ ${fmtNum(Math.round(nominal))}/min` : `${fmtNum(Math.round(r))}/min`;
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

/** FP per minute from all labs, measured (null while measuring or without a lab). */
function labRate() {
  let sum = 0;
  let any = false;
  for (const b of state.buildings) {
    if (b.type !== 'lab') continue;
    const r = flow.perMinute(state, b, 'made', 'fp');
    if (r === null) return null;
    sum += r;
    any = true;
  }
  return any ? Math.round(sum) : null;
}

function techModel() {
  const T = CONFIG.tech;
  const ids = Object.keys(T.nodes).filter((id) => techAllowed(state, id));
  const offered = new Set(ids);
  // SLC-018: repeatable nodes sit one row below the deepest node of the tree and never count as „erforscht“
  const once = ids.filter((id) => !T.nodes[id].repeat);
  const deepest = Math.max(0, ...once.map((id) => offeredDepth(id, T.nodes, offered)));
  return {
    fp: Math.floor(state.fp),
    labs: state.buildings.filter((b) => b.type === 'lab').length, // SL-031: no lab → the panel shows the next step
    freeSwitch: state.kits?.switch ?? 0, // QA 05.12.: Forschungsakte – the head says how many switches are free
    fpRate: labRate(), // „Forschung vertiefen“ (05.12.): FP per minute of all labs – a second lab shows its worth
    // QA-Spaß 05.12.: the price ladder with time – plan „deep or wide“ before the first switch
    ladder: ladderText(switchLadder(state), Math.floor(state.fp), labRate()),
    done: once.filter((id) => hasTech(state, id)).length,
    total: once.length,
    branches: T.branches.map((br) => ({
      id: br.id,
      name: br.name,
      nodes: ids.filter((id) => T.nodes[id].branch === br.id).map((id) => {
        const n = T.nodes[id];
        const cost = techCost(state, id); // Probe „Forschung mit Weiche“: each further switch costs more
        const c = checkResearch(state, id);
        let st = 'ok';
        const closed = closedBy(state, id); // Probe „Forschung mit Weiche“: the other side was chosen
        if (hasTech(state, id)) st = 'done';
        else if (n.soon) st = 'soon';
        else if (closed) st = 'closed';
        else if (!c.ok && missingReqs(state, id).length) st = 'locked'; // Weiche II: `anyOf` needs one side only
        else if (!c.ok) st = 'poor';
        let reason = '';
        if (st === 'locked') reason = t('Erforsche zuerst: {list}.', { list: missingText(state, id) });
        else if (st === 'poor') reason = state.fp < cost ? t('Dir fehlen {n} FP.', { n: Math.ceil(cost - state.fp) }) : c.reason;
        else if (st === 'soon') reason = t('Kommt mit {v}.', { v: n.soon });
        else if (st === 'closed') reason = `${c.reason}.`;
        return {
          id, name: n.name, desc: n.desc, cost, state: st, reason,
          // Clean-Pass 2026-12-03 (Art): depth from the offered prerequisites – a node never floats below a gap without a line.
          depth: n.repeat ? deepest + 1 : offeredDepth(id, T.nodes, offered), requires: n.requires.filter((r) => ids.includes(r)),
          repeat: !!n.repeat, level: n.repeat ? techLevel(state, id) : 0, // SLC-018 Wiederholbare Forschung
          // FP still missing (poor) – shown as "noch 40 FP" on the node
          missing: st === 'poor' ? Math.max(0, Math.ceil(cost - state.fp)) : 0,
          // Probe „Forschung mit Weiche“: the other side of the switch and the effect before → after (techdelta.js).
          pair: n.pair && ids.includes(n.pair) ? n.pair : null,
          anyOf: !!n.anyOf, // Weiche II: „Braucht: A oder B“
          delta: st === 'done' || st === 'closed' ? [] : techDelta(state, id),
        };
      }),
    })).filter((br) => br.nodes.length),
  };
}

function anyResearchable() {
  return Object.keys(CONFIG.tech.nodes).some((id) => checkResearch(state, id).ok);
}

/**
 * QA-Spaß 09.12. (Probe „HQ mit Weiche“): what each way of the selected depot/HQ brings (netplan.js wayGain), once per
 * network change. view = the map overlay while both ways stand open: new land green, Zeughaus towers in a gold ring.
 */
const wayCache = { key: '', ways: null, view: null };
function wayGains(b) {
  const key = `${b.id}|${b.level ?? 1}|${state.netRev}|${state.buildings.length}`;
  if (wayCache.key !== key) {
    const ways = def(b.type).branches.map((_, i) => wayGain(state, b, i));
    Object.assign(wayCache, { key, ways, view: { tiles: ways.flatMap((w) => w.tiles), online: ways.flatMap((w) => w.online), arms: ways.flatMap((w) => w.arms) } });
  }
  return wayCache.ways;
}
function wayView() {
  const b = selectedId === null || tool ? null : state.buildings.find((x) => x.id === selectedId);
  if (!b || b.branch != null || !depotBranching(state, b) || !nextDepotStage(b, state)) return null;
  wayGains(b);
  return wayCache.view;
}

/** Clean-Pass 2026-12-03 (Art): depot and HQ panel – load bar and one upgrade card like a tower path (depotview.js). */
function depotModel(b, online) {
  const pct = (share) => Math.round((share ?? 0) * 100); // Probe „HQ mit Weiche“: Zeughaus bonus in percent
  const ups = def(b.type).upgrades ?? [];
  // Balance 2026-12-02: stages that need research the map does not offer are not shown (campaign without „Depot III“).
  let stages = 1;
  while (stages <= ups.length && techAllowed(state, ups[stages - 1].tech)) stages++;
  if (state.endless && b.type === 'hq' && !b.outpost) stages = 5;
  // Probe „Depot/HQ mit Weiche“: two ways from stage II on the maps in CONFIG.depotBranches / hqBranches (one card each until chosen).
  const branching = depotBranching(state, b);
  const ways = branching ? def(b.type).branches : null;
  if (branching) stages = techAllowed(state, 'depot2') ? 1 + ways[b.branch ?? 0].tiers.length : 1;
  const next = nextDepotStage(b, state);
  const freeEndlessHq = state.endless && b.type === 'hq' && !b.outpost && next?.level === 3 && !techAllowed(state, next.tech);
  const offered = next && (next.afterWave != null || freeEndlessHq || techAllowed(state, next.tech));
  const endlessLocked = next?.afterWave != null && state.wave - waveCount(state) < next.afterWave;
  return depotView({
    kind: b.outpost ? 'outpost' : kindOf(b.type) === 'hq' ? 'hq' : 'depot', // SL-056: own tip for the Vorposten
    level: b.level ?? 1,
    stages,
    load: online ? b.load : null,
    loadLevel: depotLoadLevel(b),
    jam: b.jam ?? 0, // SL-052 Sappeur
    now: { radius: netRadius(state, b), throughput: depotStats(b).throughput * talentMul(state, 'throughput'), store: depotCap(b), arms: pct(depotStats(b).arms) },
    // Depot store: what the depot keeps for the towers at it, in numbers
    store: depotCap(b) ? { cap: depotCap(b), on: !!b.storeOn, goods: [...new Set([...depotGoods(state, b), ...Object.keys(b.store).filter((g) => b.store[g] >= 1)])].map((g) => [g, b.store[g] ?? 0]) } : null,
    next: offered ? stageModel(next) : null,
    // the way this depot took (its name heads the card) or, before the first upgrade, both ways side by side
    branch: b.branch != null ? ways[b.branch] : null,
    ways: branching && b.branch == null && offered ? ways.map((w, i) => ({ name: w.name, icon: w.icon, desc: w.desc, gain: wayGains(b)[i], next: stageModel(nextDepotStage(b, state, i)) })) : null,
    gold: state.gold,
  });
  function stageModel(st) {
    return {
      level: st.level, cost: st.cost, store: b.type === 'depot' ? st.store : 0, arms: pct(st.arms),
      radius: st.radius + talentAdd(state, 'radius'), throughput: st.throughput * (st.starts ?? 1) * talentMul(state, 'throughput'),
      tech: st.afterWave != null ? (endlessLocked ? t('Ab Endlos-Welle {n}', { n: st.afterWave }) : null) : freeEndlessHq || hasTech(state, st.tech) ? null : CONFIG.tech.nodes[st.tech].name,
      effect: st.level === 4 && st.afterWave != null ? t('Notreserve: leere Türme erhalten bis zu {n} Munition aus dem HQ.', { n: CONFIG.endlessHQ.reserveUnits }) : st.level === 5 && st.afterWave != null ? t('Zweiter Ausgang: doppelte Abfahrten am HQ.') : null,
    };
  }
}

/** Upgrade paths of a tower for the info panel (VISION §6). */
function pathModel(b) {
  const d = def(b.type);
  if (!d.paths) return null;
  const ups = tiersOf(b);
  const U = CONFIG.upgrades;
  return d.paths.map((p, i) => {
    const level = ups[i];
    const otherHigh = ups[1 - i] > U.otherMax;
    const top = topTier(state); // Balance 2026-12-01: the campaign stops at tier 2 – its tree shows 2 nodes
    const cap = otherHigh ? U.otherMax : top;
    // Tree nodes (Design-Grundsatz 9): done, next, or locked (by the other path or by research).
    const nodes = p.tiers.slice(0, top).map((t, k) => ({
      name: t.name, cost: t.cost,
      state: k < level ? 'done' : k >= cap ? 'locked' : k === level ? 'next' : 'later',
      tech: k === U.maxTier - 1 && tier3NeedsTech(state), master: !!t.master, // SLC-017: the Meisterstück node is a star
    }));
    const next = nextTier(b, i, state);
    if (!next || next.tier > top) return { name: p.name, level, cap, nodes, next: null, state: 'max', note: t('Höchste Stufe erreicht') };
    if (next.tier > cap) return { name: p.name, level, cap, nodes, next: null, state: 'other', note: t('Gesperrt: Nur eine Ausbaulinie darf auf Stufe 3.') };
    const check = checkTowerUpgrade(state, b, i);
    const st = check.ok ? 'ok' : check.rule;
    // QA 2026-11-30: the lock reason stands on the button itself (instead of the price), the tech name below it.
    const note = st === 'tech' ? t('Erforsche zuerst „{name}“.', { name: CONFIG.tech.nodes[U.tier3Tech].name }) : st === 'wave' ? check.reason : '';
    // Art 2026-12-02: the lock and the price, so the player can plan the upgrade („🔒 Welle 4 · 25 Gold“).
    const lock = st === 'learn' ? lockPrice(learnBlock(state, 'upgrade'), fmtNum(next.cost)) : st === 'tech' ? lockPrice(t('Forschung'), fmtNum(next.cost))
      : st === 'wave' ? lockPrice(t('Endlos-Welle {n}', { n: U.master.afterWave }), fmtNum(next.cost))
      : st === 'gold' ? t('fehlen {n} Gold', { n: fmtNum(next.cost - state.gold) }) : '';
    const delta = upgradeDelta(b.type, ups, i);
    const warn = wouldBreak(state, { type: 'upgradeTower', tier: next.tier }) ? t('⚠ Damit verfehlst du die Herausforderung „{name}“.', { name: challengeText(challengeOf(state)) }) : '';
    // QA 2026-12-02: the upgrade card shows the chain balance like the build hint (made vs. need with the upgrade).
    const chain = upgradeBalance(state, b, i, forecastNeeds());
    // QA 2026-12-03: the warning box follows the forecast of the next wave like the build hint (balanceLevel).
    const f = nextForecast();
    if (chain && f) chain.next = f.ok ? 'ok' : 'short';
    // SLC-017: the Meisterstück card always names its price in ammo (the trade-off), also in the short view.
    return { name: p.name, level, cap, nodes, next: { name: next.name, cost: next.cost, desc: next.desc, effect: next.effect }, lock, delta, chain, state: st,
      note: note || warn || (next.master ? next.desc : '') };
  });
}

// HQ store lines: [good, good, research needed].
const HQ_PAIRS = [['wood', 'bolts', null], ['ore', 'coal', 'chainB'], ['iron', 'grenades', 'chainB'], ['oil', 'fireoil', 'chainC'], ['copper', 'coils', 'chainD'], ['gas', 'flak', 'chainF']];


/** SL-053 probe Verbund: panel text in one row („+16 % Feuerrate“; without partner what one would give). The map shows the brackets. */
function bondLine(state, b) {
  const n = bondCount(state, b);
  if (!n) return t('je Nachbar +{p} % Feuerrate', { p: Math.round(bondBonus(1) * 100) });
  // QA-Spaß 04.12.: the shared magazine – one carrier brings `load` units to the whole bond.
  return t('+{n} % Feuerrate · {m} je Fahrt', { n: Math.round(bondBonus(n) * 100), m: bondLoad(state, b) });
}

/** SL-053: panel text of a veteran rank („II · +20 % Schaden · 34 / 60“). */
function rankLine(v) {
  if (!v.rank) return t('{k} / {n} Gegner bis Rang {next}', { k: fmt(v.kills), n: fmt(v.next), next: rankName(1) });
  const head = t('{r} · +{p} % Schaden', { r: rankName(v.rank), p: Math.round(v.bonus * 100) });
  return v.next === null ? t('{head} · höchster Rang', { head }) : `${head} · ${fmt(v.kills)} / ${fmt(v.next)}`;
}

function infoModel() {
  if (selectedId === null) return null;
  const b = state.buildings.find((x) => x.id === selectedId);
  if (!b) { selectedId = null; return null; }
  const d = def(b.type);
  const kind = kindOf(b.type);
  const online = getNetwork(state).online(b);
  // Netz verständlich Teil 2: one cause and one step for every building that takes goods (null for the others).
  const feed = feedCause(state, b);
  let status = ['', 'good'];
  const lines = [];
  let tower = null;
  let upgrade = null;
  let paths = null;
  let lab = null;
  let hall = null;
  let factory = null;
  let steer = null;
  if (kind === 'hq') {
    status = b.outpost ? [t('Zweites Lager, eigenes Netz'), 'good'] : [t('Lager und Mitte des Netzes'), 'good'];
    // Goods in pairs per chain (only chains the player has), so the panel stays short.
    lines.push([t('Lager je Gut'), t('max. {n}', { n: fmt(hqCap(state, b)) })]);
    for (const [a, z, tech] of HQ_PAIRS) {
      if (tech && !hasTech(state, tech)) continue;
      lines.push([`${goodName(a)} · ${goodName(z)}`, `${fmt(b.store[a] ?? 0)} · ${fmt(b.store[z] ?? 0)}`, [a, z]]);
    }
    upgrade = depotModel(b, true);
  } else if (d.service) {
    // SL-014: Wartungshalle – mode, served towers, iron stock and how long the loaded iron lasts.
    status = STATUS_TEXT.hall[b.status] ?? ['', 'good'];
    const m = modeOf(b);
    const S = d.service;
    lines.push([t('Wirkung'), m.rate ? t('+{n} % Feuerrate', { n: Math.round((m.rate - 1) * 100) }) : t('−{n} % Munition', { n: Math.round((1 - m.ammo) * 100) })]);
    lines.push([t('Gewartete Türme'), t('{n} · Umkreis {r} Felder', { n: servedCount(state, b), r: fmtNum(d.support.radius) })]);
    lines.push([goodName('iron'), t('{have} / {cap} · Vorrat {s} s', { have: b.input.iron, cap: capOf(state, b, 'iron'), s: Math.ceil(b.charge ?? 0) }), ['iron']]);
    lines.push([t('Verbrauch'), t('1 {good} pro {s} s Welle', { good: goodName('iron'), s: S.ironSeconds })]);
    if (feed?.row && !feed.step) lines.push(feed.row); // with a step the sentence under the head names the cause once
    hall = { mode: b.mode, modes: S.order.map((id) => ({ id, name: S.modes[id].name, desc: S.modes[id].desc })) };
  } else if (kind === 'support') {
    status = online ? [t('Sendet'), 'good'] : [OFF_NET, 'bad'];
    const n = state.buildings.filter((t) => def(t.type).tower && signalFactor(state, t) > 1).length;
    lines.push([t('Wirkung'), t('+{n} % Reichweite', { n: Math.round(d.support.rangeBonus * 100) })], [t('Umkreis'), t('{n} Felder', { n: fmtNum(d.support.radius) })], [t('Verstärkte Türme'), String(n)]);
  } else if (kind === 'depot') {
    // Clean-Pass 2026-12-03 (Art): the state says only „Verbunden“; the load bar below says how busy it is.
    status = online ? [t('Verbunden'), 'good'] : [OFF_NET, 'bad'];
    upgrade = depotModel(b, online);
  } else if (kind === 'lab') {
    status = STATUS_TEXT.lab[b.status] ?? ['', 'good'];
    // One line per good: stock in the input and research points per unit (best first).
    for (const g of Object.keys(d.lab.fp)) {
      lines.push([goodName(g), t('{have} / {cap} · {n} FP je Stück', { have: b.input[g] ?? 0, cap: capOf(state, b, g), n: d.lab.fp[g] }), [g]]);
    }
    const cycle = recipeTime(state, b);
    lines.push([t('Forschung'), rate(b, 'made', 'fp', 60 / cycle).replace('/min', ` ${t('FP')}/min`)]);
    lines.push([t('Takt'), t('1 Gut pro {s} s', { s: fmtNum(cycle) })]);
    if (feed?.row && feed.kind !== 'ok' && !feed.step) lines.push(feed.row);
    lab = { paused: !!b.paused };
  } else {
    status = STATUS_TEXT[kind]?.[b.status] ?? ['', 'good'];
    // QA 2026-12-06: in endless the field grows back after the wave – no advice to tear the work down.
    if (b.status === 'depleted' && state.endless) {
      const r = reserveInfo(state, b, recipeTime);
      if (r) status = [reserveText(r), 'warn'];
    }
    // QA 2026-12-01: ammo on the way in the build phase is no alarm („Munition kommt“, neutral).
    if (kind === 'tower' && ammoComing(state, b)) status = STATUS_TEXT.tower.coming;
    if (feed?.kind === 'radio') status = [t('Funkloch'), 'warn']; // QA 2026-12-04: the ammo does not come, a jammer holds it
    // Netz verständlich Teil 3: before the tower runs dry it says how long its ammo lasts.
    const left = kind === 'tower' ? soonOf(b.id) : null;
    if (left !== null && feed?.kind !== 'radio') status = [t('Reicht noch ~{n} s', { n: left }), 'warn']; // EN ≤ 14 characters (panel head)
    // Clean-Pass 2026-12-03 (Art, Fabrik-Panel): the red bar names the missing input – the state says it once in short
    // (STATUS_TEXT.processor.noInput „Wartet auf Nachschub“).
    if (kind === 'tower') {
      const ts = towerStats(b);
      const one = CONFIG.goods[ts.ammo].one;
      lines.push([t('Munition'), `${b.input[ts.ammo]} / ${capOf(state, b, ts.ammo)} ${goodName(ts.ammo)}`, [ts.ammo]]);
      // SL-053 probe: veteran rank with the progress to the next one (5th value: bar share, ui.js `.line.rank`).
      const vet = rankInfo(state, b);
      if (vet) lines.push([t('Rang'), rankLine(vet), null, 'rank', vet.progress]);
      // SL-053 probe Verbund (ART.md D5): partners and their fire-rate bonus, or the step to the first partner.
      if (bondOn(state)) lines.push([t('Verbund'), bondLine(state, b), ['rate']]);
      const arms = armsMul(state, b); // Probe „HQ mit Weiche“: the Zeughaus bonus (not in the values under „Details“)
      if (arms > 1) lines.push([t('Zeughaus'), t('+{n} % Schaden', { n: Math.round((arms - 1) * 100) }), ['damage']]);
      // SL-014: a Wartungshalle changes the fire rate (Schnellfeuer) or the ammo per shot (Sparbetrieb). SL-053: Verbund too.
      const fast = rateFactor(state, b) * bondMul(state, b);
      const thrift = ammoFactor(state, b);
      const perShot = ammoUse(state, ts.ammoPerShot) * thrift;
      // QA 2026-12-01: two numbers, two words – measured use („zuletzt“) and the use at full fire („höchstens“, as on the upgrade card).
      const most = t('höchstens {n}/min', { n: fmtNum(Math.round((60 * fast / ts.interval) * perShot)) });
      const used = flow.perMinute(state, b, 'used', ts.ammo);
      // QA 2026-12-02 (panel height): the use is a small line right under „Munition“ – both words in one row.
      lines.push([t('Verbrauch'), used === null ? most : t('zuletzt {n}/min · {most}', { n: fmtNum(Math.round(used)), most }), null, 'use']);
      // SL-023: where the ammo comes from (the map shows the route) and which depot slows it down.
      // Netz verständlich Teil 4: the row comes from the one model of all buildings that take goods (feedcause.js):
      // a cut link, a missing link of the chain, a busy node („HQ ausgelastet“, amber), else the source and the way.
      if (feed?.row) lines.push(feed.row);
      // QA 2026-11-30 (panel too tall at 1180×820): combat values are compact tiles ('stat'), three per row.
      if (ts.cone) { const effect = coneEffect(ts); lines.push([t('Schaden'), t('{n} je Stoß', { n: fmtNum(ts.damage) }), ['damage'], 'stat'], [effect.kind === 'acid' ? t('Ätzung') : t('Brand'), `${fmtNum(effect.damage)}/s · ${fmtNum(effect.duration)} s`, [effect.kind], 'stat']); }
      else if (ts.chain) lines.push([t('Schaden'), t('{n} je Blitz', { n: fmtNum(ts.damage) }), ['damage'], 'stat'], [t('Sprünge'), `${ts.chain}`, ['chain'], 'stat'], [t('Schild'), t('{n}× Schaden', { n: fmtNum(ts.shieldMul) }), null, 'stat']);
      else lines.push([t('Schaden'), t('{n} je {what}', { n: fmtNum(ts.damage), what: ts.ammoPerShot > 1 ? `${fmtNum(ts.ammoPerShot)} ${low(goodName(ts.ammo))}` : low(one) }), ['damage'], 'stat']);
      lines.push([t('Feuerrate'), `${Math.round((60 * fast) / ts.interval)}/min`, ['rate'], 'stat']);
      // Probe „Säure frisst Panzer“ (06.12.): the acid sprayer names what its etching opens for the other towers.
      if (ts.acidDps) lines.push([t('Frisst Panzer'), t('Geätzte: −{n} Panzerung', { n: CONFIG.combat.etchArmor })]);
      const h = hallOf(state, b);
      // The values above already include the hall; this line names it (or why it does not work).
      if (h) lines.push([t('Wartung'), h.charge > 0 ? modeOf(h).name : t('Halle ohne Eisen')]);
      if (ts.pierce || ts.multi > 1) lines.push([t('Extra'), [ts.pierce ? t('Durchschlag {n}', { n: ts.pierce }) : '', ts.multi > 1 ? t('{n} Ziele pro Schuss', { n: ts.multi }) : ''].filter(Boolean).join(' · '), [ts.pierce ? 'pierce' : 'damage']]);
      if (ts.splash) lines.push([t('Fläche'), t('{n} Felder', { n: fmtNum(ts.splash) }), ['splash'], 'stat']);
      if (ts.burst) lines.push([t('Sprengradius'), t('{n} Felder', { n: fmtNum(ts.burst) }), ['splash'], 'stat'], [t('Ziele'), t('nur Flieger'), null, 'stat']); // chain F flak
      const sig = signalFactor(state, b);
      const reach = towerRange(state, b, ts);
      lines.push([sig > 1 ? t('Reichweite (Signal)') : t('Reichweite'), t('{n} Felder', { n: `${ts.minRange ? `${fmtNum(ts.minRange)}–` : ''}${fmtNum(reach)}` }), ['range'], 'stat']);
      // 05.12.: target mode „Netz“ only where net enemies come (or the tower already uses it).
      const modes = CONFIG.targetModes.filter((m) => m !== 'net' || b.target === 'net' || planHasNetFoes(state));
      tower = { target: b.target, prio: b.prio, rank: vet?.rank ?? 0, modes, netHint: modes.includes('net') ? netHint() : null };
      paths = pathModel(b);
    } else {
      // Clean-Pass 2026-12-03 (Art, Fabrik-Panel): one recipe row as a picture, the rate once (factoryview.js).
      const r = d.recipe;
      const first = r && Object.keys(r.out)[0];
      if (r) factory = factoryView({ recipe: r, time: recipeTime(state, b), input: b.input, inCap: d.inCap, output: b.output, outCap: d.outCap,
        made: flow.perMinute(state, b, 'made', first), waiting: b.status === 'noInput' });
      // Probe Werk-Vorrang (Frostsee): the frost slows this factory; the ★ toggle says who takes the shared goods first.
      const slow = CONFIG.maps[state.mapId]?.slowRecipe?.[b.type];
      if (slow) lines.push([t('Frost'), t('braucht {n}-mal so lange', { n: fmtNum(slow) }), null, 'warn']);
      steer = steerModel(steerOf(state, b));
      if (steer && feed?.kind === 'steer') steer.note = null; // the step under the head already says it (one cause, one step)
      // SL-055 map 8: what the field still holds and how long it lasts at this pace.
      const res = d.terrain ? reserveInfo(state, b, recipeTime) : null;
      // An empty field is said once, by the state line („Feld leer – reiß das Werk ab“).
      if (res && res.left > 0) lines.push([t('Vorrat'), reserveText(res), [res.good], (res.waves ?? Infinity) < 1.5 ? 'warn' : undefined]);
      // Netz verständlich Teil 2: where the input comes from („unterwegs“ while it waits). The reason it does not
      // come stands once, as the step under the head (no second row with the same words).
      if (feed?.row && !feed.step) lines.push(feed.row);
    }
  }
  // Netz verständlich: without a route to the HQ the panel names the one cause and the one step (src/netgap.js).
  const gt = online ? null : gapText(gapFor(state, b), gapCostsStar(state));
  if (gt) status = [gt.status, gt.act ? 'bad' : 'warn'];
  // Netz verständlich Teil 2: a factory, the lab or the hall that waits names the one step under its head
  // (towers keep „Ursache zeigen ›“ and their warning). The button leads to the place of the step (fixCause).
  const fs = !gt && feed?.step && kind !== 'tower' ? { step: feed.step, act: feed.act } : null;
  return {
    id: b.id, type: b.type, name: b.outpost ? def('hq').outpost.name : d.name, status: status[0], statusClass: status[1], lines, tower, upgrade, paths, lab, hall, factory, steer, show: tower ? showsCause(b) || feed?.kind === 'radio' : false,
    gap: gt ? { step: gt.step, act: gt.act, give: gapFor(state, b)?.ashore ? abandonOffer(state) : null } : fs,
    refund: d.fixed ? null : refundFor(b),
    chains: chainsOf(state.mapId, b.type), // ART I2: chain strip under the panel icon (Säule 4)
  };
}

/**
 * QA-Spaß 06.12. (Frostsee): the preview line „Luft-Welle: ★ Flakwerk?“ with one tap, when the next wave wants the
 * other works first (sim/steer.js steerHint). CEO 06.12. („3 von 17 ♥ sagt nicht, wie viel ★ ändert“): the question
 * looks one wave further (a ground wave before an air wave) and shows only after both choices were played on copies
 * (sim/steertrial.js) and ★ saves lives; the note gives both numbers. { id, rivals, text, note } or null.
 */
function steerPreview(st) {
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
  return t('★ rettet bis Welle {n}: +{g} ♥', { n: r.until, g: r.gain });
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
function updateSteerTrial(budgetMs) {
  const h = forecastable(state) ? steerAhead(state) : null;
  const key = h ? steerKey(h) : '';
  if (sq.of !== state || key !== sq.key) Object.assign(sq, { of: state, key, job: h ? steerTrialStart(state, h) : null, shown: null });
  if (!sq.job) return;
  const t0 = performance.now();
  while (!steerTrialStep(sq.job, CONFIG.forecast.sliceTicks) && performance.now() - t0 < budgetMs);
  if (sq.job.done) { sq.shown = steerTrialResult(sq.job); sq.job = null; }
}

/** Probe Werk-Vorrang: panel text of the ★ toggle of a factory (sim/steer.js steerOf), or null. */
function steerModel(st) {
  if (!st) return null;
  const goods = st.goods.map((g) => low(goodName(g))).join(' + ');
  let note;
  if (st.prio) note = goods ? t('Bekommt {goods} vor allen anderen Werken.', { goods }) : t('Bekommt seine Güter vor allen anderen Werken.');
  else if (st.taker) note = t('{good} geht zuerst an: {name}. ★ Vorrang holt es hierher.', { good: goodName(st.taker.good), name: def(st.taker.type).name });
  else note = t('★ Vorrang: Dieses Werk bekommt seine Güter vor den anderen Werken.');
  return { prio: st.prio, note, warn: !st.prio && !!st.taker };
}

// --- Tutorial + context tips ---------------------------------------------------------

function setTutorial(progress) {
  const wasOn = tutorialActive();
  meta.tutorial = typeof progress === 'number' && progress >= stepCount() ? 'done' : progress;
  saver.saveMeta(meta);
  // QA: the challenge waits until the tutorial is over, then shows once (also after skipping).
  // U6 (03.12.): the first match has no challenge toast (the goal bar shows the star); it comes from the second match on.
  const intro = wasOn && meta.tutorial === 'done' && !isOver(state) && playedBefore() ? challengeIntro(state) : null;
  if (intro) ui.showToast(intro, 6000, false, true);
  if (meta.tutorial === 'done' && state.hold) dispatch({ type: 'hold', on: false });
}

function markTipSeen(id) {
  if (!id || meta.tipsSeen[id]) return;
  meta.tipsSeen[id] = true;
  saver.saveMeta(meta);
}

/** Screen rectangle of a tile block [col, row, w, h]. */
function tileRect([c, r, w, h]) {
  const a = worldToScreen(cam, c * T, r * T);
  return { x: a.x, y: a.y, w: w * T * cam.zoom, h: h * T * cam.zoom };
}

/** The tutorial runs only on its own map; on other maps it waits (and tips show). */
function tutorialActive() {
  return meta.tutorial !== 'done' && state.mapId === CONFIG.tutorialMap;
}

const autoStep = { index: null, at: 0, wave: 0 }; // when the current `auto` step came on screen
/** Advances finished steps, keeps the countdown hold in sync, feeds the coach card. */
function updateTutorial() {
  if (!tutorialActive()) {
    if (routeView !== null) leaveRouteView(); // „Überspringen“ in step 1
    ui.setCoach(null);
    // QA 2026-11-30: a new stage card is read in the build phase – the countdown stands until „Verstanden“.
    // Erstspieler-Pass 2026-12-03: in the guided first match the countdown always waits for the player.
    const hold = state.phase === 'build' && (ui.stagePending() || (CONFIG.tutorial.guided.hold && isGuided(meta.stars, state)));
    if (hold !== !!state.hold) dispatch({ type: 'hold', on: hold });
    return;
  }
  if (isOver(state)) { setTutorial('done'); ui.setCoach(null); return; }
  const i = settle(meta.tutorial, state);
  if (i !== meta.tutorial) {
    // Asked building placed: leave build mode, so the next spotlight is easy to follow.
    const prev = stepAt(meta.tutorial);
    if (prev?.build && tool === prev.build) tool = null;
    setTutorial(i);
  }
  const step = stepAt(meta.tutorial);
  if (routeView !== null && routeView !== meta.tutorial) leaveRouteView();
  if (!step) { ui.setCoach(null); return; }
  if (step.auto) {
    // QA 2026-12-01: the last card does not block the tips – it closes after a few seconds or with the next wave.
    const now = performance.now() / 1000;
    if (autoStep.index !== meta.tutorial) Object.assign(autoStep, { index: meta.tutorial, at: now, wave: state.wave });
    if (autoEnds(step, now - autoStep.at, state.wave - autoStep.wave)) { setTutorial(meta.tutorial + 1); ui.setCoach(null); return; }
  }
  const hold = wantsHold(step, state);
  if (hold !== !!state.hold) dispatch({ type: 'hold', on: hold });
  // ART O2: the first picture of the match belongs to the HQ lamp – the finder and its dim come after it.
  if (performance.now() - lightOnAt < CONFIG.tutorial.lightOnSeconds * 1000) { ui.setCoach(null); return; }
  const focus = focusOf(step, tool, state, speed, !!(ghost?.pinned && ghost.ok && ghost.type === step.build));
  let rect = null;
  if (focus?.tile) rect = tileRect(focus.tile);
  else if (focus?.ui) rect = ui.uiRect(focus.ui);
  const modal = ui.isModalOpen();
  ui.setCoach({
    step: `Tutorial ${meta.tutorial + 1}/${stepCount()}`,
    index: meta.tutorial,
    count: stepCount(),
    sign: stepSign(step),
    title: step.title ?? null,
    text: stepText(step, state, ui.openTab(), tool, speed),
    tap: !!rect && focusTaps(step),
    next: step.next ?? null,
    last: meta.tutorial === stepCount() - 1,
    rect: modal ? null : rect,
    gate: modal || !step.gate ? null : gateRect(),
  });
  if (step.view === 'route' && routeView === null && !modal) showRoute();
}

// --- Art 2026-12-01: tutorial step 1 shows the whole way of the enemies, entrance to gate ------------
/** Screen rect of the frame around the exit gate (route 0). */
function gateRect() {
  const g = gateSpot(getMap(state.mapId), 0);
  const s = CONFIG.tutorial.gateFrame;
  return tileRect([g.x - s / 2, g.y - s / 2, s, s]);
}
/** Camera fits the whole path into the free area above the coach card (the card never covers the path). */
function showRoute() {
  const card = rectOf('.coach');
  if (!card || document.querySelector('.coach.up')) return; // the card is not laid out yet: next frame
  routeView = meta.tutorial;
  const b = routeBox(getMap(state.mapId), CONFIG.tutorial.routePad);
  const free = freeArea();
  free.bottom = Math.min(free.bottom, card.top - CONFIG.camera.freeMargin);
  // Clean-Pass 2026-12-03 (CEO): a path near the map top takes the map top along – no row under the top bar.
  const box = { x0: b.x0 * T, y0: snapTop(b.y0 * T, CONFIG.camera.topSnap * T), x1: b.x1 * T, y1: b.y1 * T };
  glideTo(belowBar(fitBoxView(cam, box, free, CONFIG.camera.startZoom), cam.viewH, free.top));
}
/** The step is over: the camera glides back to the start view of the map. */
function leaveRouteView() {
  routeView = null;
  const keep = { x: cam.x, y: cam.y, zoom: cam.zoom };
  resetCamera();
  const home = view();
  Object.assign(cam, keep);
  glideTo(home);
}

/**
 * Banner: warnings always (one line at the bottom left, also while a boss lives), else one unseen tip
 * (not while the tutorial runs or a boss lives). Art 2026-11-30: a warning about the open tower
 * stands in its panel under „Munition“; a warning about another tower stays on the map.
 */
let quietUntil = 0; // QA 2026-12-03: no build tempo note before this time (the endless toast stays readable)
/**
 * QA-Spaß 04.12. (Probe Saboteur): during a cut the line says how long the link carries nothing; in the build phase
 * before a wave with saboteurs it says that they aim at a link. „Zeigen ›“ (focus `link:<key>`) glides there.
 */
/** QA-Spaß 04.12.: glide to a depot link and show the network view for CONFIG.settings.netPeek seconds. */
function showLink(key) {
  const l = getNetwork(state).links.find((x) => x.key === key);
  if (!l) return;
  tool = null;
  ghost = null;
  const m = linkMid(l);
  glideTo({ x: m.x * T, y: m.y * T, zoom: cam.zoom });
  netPeekUntil = performance.now() + CONFIG.settings.netPeek * 1000;
}

let threatMemo = { key: '', threat: null, sap: null, jam: null }; // the path scan runs again only when the network or the wave changed

/** Key of the link the next wave's saboteurs aim at, in the build phase (netfoes.js rings it), else null. */
function threatAim() {
  if (state.phase !== 'build' || threatMemo.key !== `${state.mapId}|${state.wave}|${state.netRev}`) return null;
  return threatMemo.threat?.link?.key ?? null;
}

/** QA-Spaß 04.12. (Probe Störsender): the radio-hole zone of the next wave in the build phase (netfoes.js), else null. */
function threatJam() {
  if (state.phase !== 'build' || threatMemo.key !== `${state.mapId}|${state.wave}|${state.netRev}`) return null;
  return threatMemo.jam;
}

/** „Zeigen ›“ of the jammer line: the first way in the radio hole (network view), else the entry of the jammers. */
function showJamZone() {
  const z = threatJam();
  if (!z) return;
  if (z.links.length) { showLink(z.links[0]); return; }
  glideToEntry(z.routes[0] ?? 0);
}

/** SL-052 Sappeur: id of the depot the next wave's sappers aim at, in the build phase (netfoes.js rings it), else null. */
function threatDepot() {
  if (state.phase !== 'build' || threatMemo.key !== `${state.mapId}|${state.wave}|${state.netRev}`) return null;
  return threatMemo.sap?.depot?.id ?? null;
}

function sabotageAlert() {
  const cut = worstCut(state);
  if (cut) {
    return { kind: 'warn', id: 'cut', focus: `link:${cut.link.key}`,
      text: t('Verbindung gekappt · noch {n} s', { n: Math.ceil(cut.left) }),
      act: t('Ein Turm an der Kreuzung stoppt Saboteure.') };
  }
  const jam = worstJam(state); // SL-052 Sappeur: a jammed depot, with the seconds until it works again
  if (jam) {
    return { kind: 'warn', id: 'jam', focus: jam.depot.id,
      text: t('Depot lahm · noch {n} s', { n: Math.ceil(jam.left) }),
      act: t('Ein Turm am Depot stoppt Sappeure.') };
  }
  if (state.phase !== 'build' || state.wave >= waveCount(state)) return null;
  const key = `${state.mapId}|${state.wave}|${state.netRev}`;
  if (threatMemo.key !== key) {
    const piers = getMap(state.mapId).piers;
    const preview = wavePreview(state.wave + 1, piers ? piers.length : 1, state);
    threatMemo = { key, threat: sabotageThreat(state, preview), sap: sapThreat(state, preview), jam: jamZone(state, preview) };
  }
  const threat = threatMemo.threat;
  if (threat?.link) {
    return { kind: 'warn', id: 'sabotage', focus: `link:${threat.link.key}`,
      text: t('Saboteure in Welle {w}', { w: state.wave + 1 }),
      act: t('Ein Turm an der Kreuzung mit Ziel „Netz“ stoppt sie.') }; // POLISH 1 (QA 05.12.): names the target mode
  }
  const sap = threatMemo.sap;
  if (sap?.depot) {
    return { kind: 'warn', id: 'sapper', focus: sap.depot.id,
      text: t('Sappeure in Welle {w}', { w: state.wave + 1 }),
      act: t('Ein Turm am Depot stoppt sie.') };
  }
  // QA-Spaß 04.12. (Probe Störsender): which ways lie in the radio hole – a visible choice before the wave.
  const zone = threatMemo.jam;
  if (!zone) return null;
  const n = zone.links.length;
  return { kind: 'warn', id: 'jammer', focus: 'jamzone:',
    // ≤ 30 characters: the line is cut at 1180 × 820 beyond that
    text: n > 1 ? t('Funkloch in Welle {w}: {n} Wege', { w: state.wave + 1, n })
      : n ? t('Funkloch in Welle {w}: 1 Weg', { w: state.wave + 1 }) : t('Störsender in Welle {w}', { w: state.wave + 1 }),
    act: n ? t('Wege abseits vom Pfad fahren weiter.') : t('Volle Magazine überbrücken das Funkloch.') };
}

/**
 * Map 12 „Eisgang“: from `CONFIG.thaw.warn` build phases before the thaw, the ways over the ice and the wave after
 * which they break. „Zeigen ›“ shows the first of them in the network view.
 */
function thawAlert() {
  const at = thawAhead(state);
  if (at == null || state.wave < at - CONFIG.thaw.warn) return null;
  const ice = iceLinks(state);
  if (!ice.length) return null;
  const n = ice.length;
  return { kind: 'warn', id: 'thaw', focus: `link:${ice[0].key}`,
    // ≤ 30 characters: the line is cut at 1180 × 820 beyond that
    text: n > 1 ? t('Eisgang nach Welle {w}: {n} Wege', { w: at, n }) : t('Eisgang nach Welle {w}: 1 Weg', { w: at }),
    act: t('Baue vorher einen Brücken-Weg.') };
}

/** Probe Tross: route of the first supply wagon of wave num, -1 without one. */
function convoyRoute(num) {
  const routes = getMap(state.mapId).routes.length;
  const groups = waveGroups(num, state);
  const gi = groups.findIndex((g) => isConvoy(g.type));
  return gi < 0 ? -1 : routeOf(gi, 0, routes, groups[gi].front);
}

/**
 * Probe „Feindlicher Tross“: one line about the enemy supply. In a wave with a wagon on the path: what it decides.
 * In the build phase: what the last wagon did to this wave, else a wagon in the next wave. „Zeigen ›“ glides to the
 * wagon (wave) or to the entry of its path (build phase).
 */
function convoyAlert() {
  const shift = Math.round(CONFIG.enemies.convoy.convoy.shift * 100);
  if (state.phase === 'wave') {
    if (!state.enemies.some((e) => e.hp > 0 && isConvoy(e.type))) return null;
    return { kind: 'warn', id: 'convoy', focus: 'convoy:',
      text: t('Tross unterwegs: fällt er, hat Welle {w} −{p} %', { w: state.wave + 1, p: shift }),
      act: t('Kommt er durch: +{p} % Lebenspunkte.', { p: shift }) };
  }
  if (state.phase !== 'build' || state.wave >= waveCount(state)) return null;
  const next = convoyOf(state).next;
  if (next > 0) { // a wagon that fell was told by its toast; only the stronger wave is a warning
    return { kind: 'warn', id: 'convoy', focus: null,
      text: t('Welle {w}: {pct} Lebenspunkte durch den Tross', { w: state.wave + 1, pct: convoyPct(next) }),
      act: t('Der Tross ist durchgekommen.') };
  }
  if (convoyRoute(state.wave + 1) < 0) return null;
  return { kind: 'warn', id: 'convoy', focus: 'convoy:',
    text: t('Tross in Welle {w}', { w: state.wave + 1 }),
    act: t('Fällt er: Welle {n} −{p} %. Kommt er durch: +{p} %.', { n: state.wave + 2, p: shift }) };
}

/** Probe Tross: glide to the living wagon, in the build phase to the entry of the next wagon's path. */
function showConvoy() {
  const e = state.enemies.find((x) => x.hp > 0 && isConvoy(x.type));
  if (e) { tool = null; ghost = null; glideTo({ x: e.x * T, y: e.y * T, zoom: cam.zoom }); return; }
  const r = convoyRoute(state.wave + 1);
  if (r >= 0) glideToEntry(r);
}

/** QA-Spaß 05.12.: what target mode „Netz“ does and costs, before the choice (one line under „Ziel“). */
function netHint() {
  const next = nextNetWave(state, state.phase === 'wave' ? state.wave : state.wave + 1);
  return next ? t('Netz: zuerst Netz-Gegner ({n} in Welle {w}) · Läufer laufen weiter', { n: next.n, w: next.wave })
    : t('Netz: keine Netz-Gegner mehr · schießt wie „Erster“');
}

/** Netz verständlich Teil 1: one map line for the gaps of the network; „Depot setzen ›“ pins the ghost depot. */
function gapLine() {
  const gaps = netGaps(state);
  const a = gapAlert(gaps, gaps.length > 0 && gapCostsStar(state));
  // Eisgang-Entscheidungskarte: a cut-off bank opens the card with both ways (Brücken-Weg or Ufer aufgeben).
  return a ? { kind: 'warn', id: 'gap', focus: a.ashore ? 'shore:' : 'gap:', text: a.text, act: a.act } : null;
}

/**
 * Netz verständlich Teil 1: carries out „Depot setzen ›“ – the depot tool with the preview pinned on the ghost of the
 * building's gap (or the first gap). The player still confirms with ✓ (SL-030).
 */
/**
 * The button under the panel head: a building without a route places the ghost depot (fixGap); a factory, the lab
 * or the hall that waits goes to the place of its step (feedcause.js): the build tool of the missing maker, the
 * busy node's panel, or the ghost depot of a maker outside the network.
 */
function fixCause(id) {
  const b = id != null ? state.buildings.find((x) => x.id === id) : null;
  const target = b && getNetwork(state).online(b) ? feedCause(state, b)?.target : null;
  if (!target) { fixGap(id); return; }
  if (target.gap != null) { fixGap(target.gap); return; }
  if (target.jammer) { showJammer(); return; }
  if (target.tool) {
    if (!isAvailable(state, target.tool)) return;
    // Not researched yet: research opens at its node (the step names the maker, the tree says what it costs).
    if (!isUnlocked(state, target.tool)) { ui.openResearch(def(target.tool).tech); return; }
    selectedId = null;
    ghost = null;
    tool = target.tool;
    return;
  }
  const node = state.buildings.find((x) => x.id === target.id);
  if (!node) return;
  selectedId = node.id;
  const c = centerOf(node);
  glideTo({ x: c.x * T, y: c.y * T, zoom: cam.zoom });
}

function fixGap(id) {
  const gaps = netGaps(state).filter((g) => g.spot);
  const b = id != null ? state.buildings.find((x) => x.id === id) : null;
  pinGap((b && gapFor(state, b)) || gaps[0], b?.id ?? null);
}

/** Depot tool on, preview pinned on the gap's next depot, the camera glides there. */
function pinGap(gap, id) {
  if (!gap?.spot) return;
  if (!isAvailable(state, 'depot') || !isUnlocked(state, 'depot')) return;
  selectedId = null;
  tool = 'depot';
  pinGhost(gap.spot.col, gap.spot.row);
  gapFix = { id, ashore: !!gap.ashore, col: gap.spot.col, row: gap.spot.row };
  glideTo({ x: (gap.spot.col + 0.5) * T, y: (gap.spot.row + 0.5) * T, zoom: cam.zoom });
}

/**
 * POLISH 4 (QA 06.12., Eisgang W7): a way back needs several depots, but only the first one stood as a preview. After
 * that depot the next mark of the same gap is pinned (while the depot tool is still on, i.e. the gold reaches).
 */
let gapFix = null; // { id, ashore, col, row } – the depot of a way back fixGap pinned
function nextGapDepot() {
  const was = gapFix;
  gapFix = null;
  if (tool !== 'depot') return;
  const b = was.id != null ? state.buildings.find((x) => x.id === was.id) : null;
  pinGap(b ? gapFor(state, b) : netGaps(state).find((g) => g.spot && g.ashore === was.ashore), b?.id ?? null);
}

/**
 * Netz verständlich Teil 3: towers whose ammo runs out soon in this wave – [{ id, secs }], fewest seconds first.
 * Measured from the falling stock (flow.drain), refreshed a few times per second.
 */
let soon = [];
let soonAt = -1;
let hole = null; // QA 2026-12-04: carriers to dry or soon-dry towers that stand in a radio hole (radioHole)
function updateSoon(now) {
  if (now - soonAt < 0.25) return;
  soonAt = now;
  hole = null;
  soon = soonWatch.update(state, flow);
  if (state.phase !== 'wave') return;
  const ids = soon.map((x) => x.id);
  for (const b of state.buildings) if (def(b.type).tower && (b.status === 'noAmmo' || b.status === 'lowAmmo')) ids.push(b.id);
  hole = ids.length ? radioHole(state, ids) : null;
}

/**
 * QA 2026-12-04 (Probe Störsender): a jammer holds the carriers of thirsty towers – that is the one cause on the map,
 * not „Baue ein Depot“. „Zeigen ›“ glides to the jammer that holds most of them.
 */
function radioLine() {
  if (!hole) return null;
  return { kind: 'warn', id: 'radio', focus: 'jammer:', text: t('Störsender hält {n} Träger an', { n: hole.count }),
    act: t('Wege abseits vom Pfad fahren weiter.') };
}

function showJammer() {
  const h = radioHole(state) ?? hole;
  if (!h) return;
  tool = null;
  ghost = null;
  glideTo({ x: h.x * T, y: h.y * T, zoom: cam.zoom });
}
function soonOf(id) {
  return soon.find((x) => x.id === id)?.secs ?? null;
}

/** Netz verständlich Teil 3: one map line before towers run dry, with the step of the empty warning (soonStep). */
function soonLine() {
  const first = soon[0];
  if (!first) return null;
  const b = state.buildings.find((x) => x.id === first.id);
  if (!b) return null;
  const ids = soon.filter((x) => state.buildings.find((y) => y.id === x.id)?.type === b.type).map((x) => x.id);
  const step = soonStep(state, b, ids);
  const text = soon.length === 1 ? t('Munition reicht noch ~{n} s', { n: first.secs }) : t('{k} Türme: Munition reicht noch ~{n} s', { k: soon.length, n: first.secs });
  return { kind: 'warn', id: `soon:${b.type}`, focus: b.id, text, act: step?.act ?? actDry(b.type, state) };
}

function updateBanner(bossAlive) {
  let model = bannerFor(state, {
    // QA 2026-11-30: no tip while a card (wave report, stage card) is open – one message after the other.
    tool, tipsOn: meta.tipsOn, seen: meta.tipsSeen, quiet: tutorialActive() || ui.cardOpen() || bossAlive, front: front.shown,
    loss: state.phase === 'build' && forecastLoss(state),
    // Erstspieler-Pass: the tip „Du hast … Gold übrig“ – towers, or the supply first when the forecast says it runs short
    guided: isGuided(meta.stars, state) ? (ammoLoss() ? 'supply' : 'towers') : false,
  });
  // UX-Pass U3 (one diagnosis, one place): no line for empty towers, a breaking front with its state only (mapAlert).
  // The tower panel shows the own state with „Ursache zeigen ›“, the wave preview names the cause.
  model = mapAlert(model);
  // QA-Spaß 04.12. (Probe Saboteur, Note 6): a cut link and the saboteurs' next target get the line with „Zeigen ›“.
  if (!model || model.kind === 'tip') model = sabotageAlert() ?? model;
  // Netz verständlich (Gesellschafter 03.12.): a building without a route to the HQ, then ammo that runs out soon.
  if (!model || model.kind === 'tip') model = gapLine() ?? radioLine() ?? soonLine() ?? model;
  if (!model || model.kind === 'tip') model = thawAlert() ?? model; // map 12: the ways over the ice before the thaw
  if (!model || model.kind === 'tip') model = convoyAlert() ?? model; // Probe Tross: after the own supply
  // Clean-Pass 2026-12-03 (CEO 4): one card at a time – while the tutorial card speaks, the warning waits
  // (an open tower panel still shows it under „Munition“).
  if (model && model.kind !== 'tip' && tutorialActive()) model = null;
  const id = model?.kind === 'tip' ? model.id : null;
  const now = performance.now();
  if (id !== tip.id) {
    // A tip whose moment has passed counts as seen once it was on screen long enough.
    if (tip.id && now - tip.since >= CONFIG.tips.minSeconds * 1000) markTipSeen(tip.id);
    tip = { id, since: now };
  }
  ui.setHint(model);
  dodgeTip(now);
}

/** Lesbarkeit (v0.45.4): the open tip moves to the slot with the least path under it (src/dodge.js). */
let tipCheck = 0;
let tipTool = null;
function dodgeTip(now) {
  // QA 2026-12-01: a new build hint opens at once – check the tip slots now, not after the next interval.
  if (tool !== tipTool) { tipTool = tool; tipCheck = 0; }
  if (now - tipCheck < CONFIG.tips.checkSeconds * 1000) return;
  tipCheck = now;
  const slots = ui.hintSlots();
  if (!slots) return;
  if (!slots.length) { ui.setHintSlot(null); return; }
  const map = getMap(state.mapId);
  for (const s of slots) {
    const a = screenToWorld(cam, s.x, s.y);
    s.cost = pathTilesUnder(map, { x: a.x, y: a.y, w: s.w / cam.zoom, h: s.h / cam.zoom }, T);
  }
  const id = pickSlot(slots, ui.currentHintSlot());
  ui.setHintSlot(slots.find((s) => s.id === id));
}

let unlockedCache = null;
let unlockedKey = '';
function unlockedSet() {
  const key = `${state.mapId}|${state.rules}|${Object.keys(state.tech).join()}|${Object.keys(state.learned ?? {}).join()}`;
  if (key !== unlockedKey || !unlockedCache) {
    unlockedKey = key;
    unlockedCache = new Set(Object.keys(CONFIG.buildings).filter((t) => !def(t).fixed && isUnlocked(state, t)));
    availableCache = new Set(Object.keys(CONFIG.buildings).filter((t) => !def(t).fixed && isAvailable(state, t) && !learnBlock(state, t)));
  }
  return unlockedCache;
}
let availableCache = null;

// SL-022: a learning stage that opens during play shows its card (not while the tutorial runs,
// it explains the same step). A new match or a loaded save starts silently.
let learnKey = null;
let slopeFlashAt = -Infinity;
function updateLearn() {
  const head = `${state.seed}|${state.mapId}`;
  const key = `${head}|${Object.keys(state.learned ?? {}).join()}`;
  if (key === learnKey) return;
  const silent = !learnKey || !learnKey.startsWith(`${head}|`);
  learnKey = key;
  ui.setLearn({ research: !!learnBlock(state, 'research') });
  if (silent || tutorialActive()) return;
  const stage = learnStages(state).filter((st) => state.learned[st.id]).pop();
  if (stage) {
    if (stage.slopeFlash || (state.mapId === 'bergpass' && stage.id === 'pass')) slopeFlashAt = performance.now() / 1000;
    ui.showUnlock(stage, researchFirst(stage));
  }
}

/** Research a learning stage still waits for (stage.needs, QA 07.12. Salzküste): ids not researched yet. */
function stageMissing(stage) {
  return (stage?.needs ?? []).filter((id) => !hasTech(state, id));
}
/** QA 07.12.: the card's first line „Zuerst ⚗ Forschung: Kette E (40 FP)“, or null when nothing is missing. */
function researchFirst(stage) {
  const miss = stageMissing(stage);
  if (!miss.length) return null;
  const list = miss.map((id) => CONFIG.tech.nodes[id].name.split(':')[0]).join(' + ');
  const n = miss.reduce((sum, id) => sum + techCost(state, id), 0);
  return t('Zuerst ⚗ Forschung: {list} ({n} FP)', { list, n });
}
/** QA 07.12.: the research button glows while an open learning stage waits for research. */
function researchUrged() {
  return !tutorialActive() && learnStages(state).some((st) => state.learned?.[st.id] && stageMissing(st).length > 0);
}

// Boss waves of the current map (wave numbers), cached per map and plan length.
// SL-025: boss announcement (build phase before the boss wave) and entrance (first frame the boss lives).
// Keyed on the state object, so a new or loaded match starts fresh.
let bossSeen = { st: null, ids: new Set() };
function bossEntrance(boss) {
  if (bossSeen.st !== state) bossSeen = { st: state, ids: new Set() };
  if (bossSeen.ids.has(boss.id)) return;
  bossSeen.ids.add(boss.id);
  if (bossSeen.vig !== state.wave) { bossSeen.vig = state.wave; ui.bossVignette(); } // ART E3.2: once per wave
  ui.showBossCard(boss.type, t('Boss'), t('{name} ist da!', { name: CONFIG.enemies[boss.type].name }), bossFacts(boss.type, boss.maxHp).map((f) => (typeof f === 'number' ? t('{n} LP', { n: fmt(f) }) : f)), CONFIG.anim.bossCardSeconds * 1000);
}
function announceBoss() {
  const next = nextBoss(state);
  if (!next) return;
  ui.showBossCard(next.type, t('Ankündigung'), t('Welle {n}: {name}', { n: next.wave, name: CONFIG.enemies[next.type].name }), next.facts, CONFIG.anim.bossCardSeconds * 1000 * 1.5);
}

// ART E3.1: boss bar rows (boss.js bossBar); the ids shown last frame, per state. Returns the first living boss or null.
const bossBarSeen = { st: null, ids: new Set() };
function updateBossBar() {
  if (bossBarSeen.st !== state) { bossBarSeen.st = state; bossBarSeen.ids.clear(); }
  const m = bossBar(state, bossBarSeen.ids);
  ui.setBoss(m.list, m.gone);
  return m.first;
}

let bossCache = { key: '', waves: [] };
function bossWaves(total) {
  const key = `${state.mapId}|${total}`;
  if (bossCache.key !== key) {
    const waves = [];
    for (let w = 1; w <= total; w++) if (waveGroups(w, state).some((g) => CONFIG.enemies[g.type].boss)) waves.push(w);
    bossCache = { key, waves };
  }
  return bossCache.waves;
}

function bossNameOf(w) {
  const g = waveGroups(w, state).find((x) => CONFIG.enemies[x.type].boss);
  return g ? CONFIG.enemies[g.type].name : '';
}

/** HUD goal (Design-Grundsatz 8): wave track with boss marks and the stars the lives left are worth. */
function hudGoal() {
  const total = waveCount(state);
  const running = state.phase === 'wave';
  return goalModel({
    done: running ? state.wave - 1 : state.wave, running, total, lives: state.lives,
    startLives: level(state.difficulty).lives, bossWaves: bossWaves(total), endless: state.endless,
    challenge: challengeStatus(state),
    // QA 2026-12-03: in endless mode the record replaces the campaign stars as the goal.
    record: state.endless ? endlessGoal(state.wave - (running ? 1 : 0), endlessBase()) : null,
    shift: shiftView(),
  });
}

/** ART J1.2: the shift for the wave bar and its card: { idx, label, line } or null outside endless. */
function shiftView() {
  const s = shiftOf(state);
  if (!s) return null;
  const label = shiftLabel(s);
  return { idx: s.idx, label, line: t('{shift} · Wechsel nach Welle {n}', { shift: label, n: s.until }) };
}

// ART J1.1: a new shift (after the milestone window) shows one chip under the wave bar; a loaded save shows none.
const shiftSeen = { of: null, step: -1 };
function watchShift() {
  const s = shiftOf(state);
  const step = s?.step ?? -1;
  if (shiftSeen.of !== state) { shiftSeen.of = state; shiftSeen.step = step; return; }
  if (step === shiftSeen.step) return;
  const up = step > shiftSeen.step;
  shiftSeen.step = step;
  if (s && up) ui.showShiftChip(s.idx, shiftLabel(s));
}

// QA 2026-12-03: best wave of this map and difficulty when endless mode started (meta.best grows with every wave).
let endlessFrom = null; // { of: state, wave }
function endlessBase() {
  if (endlessFrom?.of !== state) {
    const r = recordOf(meta.best, state.mapId, level(state.difficulty).id);
    endlessFrom = { of: state, wave: Math.max(waveCount(state), r?.wave ?? 0) };
  }
  return endlessFrom.wave;
}

// Spielgefühl (v0.49.0): the lives star in the goal bar glows orange when it is at risk; a toast tells
// when it comes into risk or is lost during a wave (not in the tutorial, not after the victory).
// QA 2026-12-02: the last enemies can reach the gate in the frame the wave ends – the phase is then
// already 'build'. The change still shows (the new toast replaces an old risk toast at once), and
// lostWave marks the wave for the wave report („★ Leben-Stern verloren“).
const starWatch = { of: null, last: null, lostWave: 0 };
function watchLivesStar(g) {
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

// --- Idle tail (QA-Spaß 07.12., Frostsee W8): no tower reaches the last enemies – offer „Rest 3×“ ------------
// rest.from: the tempo before the player took the offer (null: not taken); the end of the wave gives it back.
const rest = { since: 0, next: 0, from: null, of: null, idle: false };
function updateRest(now) {
  if (rest.of !== state) { rest.of = state; rest.since = 0; rest.from = null; rest.idle = false; }
  if (state.phase !== 'wave') {
    if (rest.from != null) {
      const max = Math.max(...CONFIG.sim.speeds);
      if (speed === max) { speed = rest.from; ui.setSpeed(speed); } // a card that paused the game gives back rest.from
      else if (speed === 0 && speedBeforeModal === max) speedBeforeModal = rest.from;
      rest.from = null;
    }
    rest.since = 0; rest.idle = false;
    ui.setRestOffer(false);
    return;
  }
  if (now >= rest.next) {
    rest.next = now + CONFIG.restTempo.checkSeconds * 1000;
    rest.idle = idleTail(state);
    if (!rest.idle) rest.since = 0;
    else rest.since ||= now;
  }
  ui.setRestOffer(restOffer({ idle: rest.idle, since: rest.since, now, speed, boosted: rest.from != null }));
}

// --- Front breaks (SL-025): enemies pass towers without ammo, no armed tower reaches them ----------
// frontBreak() is checked a few times per second; shown after holdSeconds, kept keepSeconds (no flicker).
const front = { shown: null, since: 0, last: 0, next: 0, of: null };
function updateFront(now) {
  if (front.of !== state || state.phase !== 'wave') { front.shown = null; front.since = 0; front.of = state; if (state.phase !== 'wave') return; }
  if (now < front.next) return;
  front.next = now + CONFIG.front.checkSeconds;
  const f = frontBreak(state);
  if (f) {
    front.since ||= now;
    front.last = now;
    if (now - front.since >= CONFIG.front.holdSeconds) front.shown = f;
  } else {
    front.since = 0;
    if (front.shown && now - front.last > CONFIG.front.keepSeconds) front.shown = null;
  }
}

// --- Path coverage in the build phase (QA 2026-12-01): red dashes where no tower reaches the path ----
const cover = { shown: null, next: 0, of: null, key: '' };
function updateCover(now) {
  const key = `${state.phase}|${state.buildings.length}|${state.buildings.reduce((n, b) => n + (b.ups ? b.ups[0] + b.ups[1] : 0), 0)}`;
  if (cover.of === state && cover.key === key && now < cover.next) return;
  cover.of = state; cover.key = key; cover.next = now + CONFIG.cover.refreshSeconds;
  cover.shown = coverageHint(state);
}

/**
 * QA 2026-12-02 (Kohlental W8): what a new crossbow needs that the chain does not make (fixFor), or null. The wave
 * preview checks it before it advises a tower, so its advice never makes the forecast worse.
 */
const xfix = { of: null, key: '', needs: null, fix: null }; // cache: buildings and forecast change seldom
function crossbowFix() {
  const needs = forecastNeeds();
  if (xfix.of !== state || xfix.key !== cover.key || xfix.needs !== needs) {
    Object.assign(xfix, { of: state, key: cover.key, needs, fix: ammoBalance(state, 'crossbow', needs)?.fix ?? null });
  }
  return xfix.fix;
}

/**
 * Cover hint for the wave preview, with ammoFix when the advice is a crossbow. CEO 2026-12-02: with a forecast a
 * tower advice carries `checked` – the step that a trial on a copy proved better (undefined while it runs, null when
 * no single build saves a life), so the preview never advises a build that makes the forecast worse.
 */
function coverView() {
  const c = cover.shown;
  if (!trialStep(c?.advice)) return c;
  const ammoFix = c.advice === 'crossbow' ? crossbowFix() : null;
  const out = ammoFix ? { ...c, ammoFix } : { ...c };
  if (nextForecast()) out.checked = checkedNow();
  return out;
}

/** UX-Pass U4: the preview names build steps only on Leicht (CONFIG.preview.adviceOn). */
function advise() {
  // Erstspieler-Pass 2026-12-03: the guided first match gets the build step too (CONFIG.tutorial.guided).
  return showsAdvice(level(state.difficulty).id) || (CONFIG.tutorial.guided.advice && isGuided(meta.stars, state));
}

/**
 * CEO 2026-12-02: the build step the preview wants to advise before the next wave, or null (green forecast, or the
 * supply comes first). The reach advice of „In Reichweite“ first, else the firepower step of a forecast with lost
 * lives; a crossbow the bolts cannot feed becomes 'chain' (factories first).
 */
function wantedStep() {
  const f = nextForecast();
  if (!f || !advise()) return null; // UX-Pass U4: Normal and Eisern get no build step (no trial needed)
  if (f.ok && !(f.lives > 0)) return null; // green: no tower advice
  if (!f.ok && (f.lives > 0 || f.level === 'low')) return null; // 'first': supply before towers
  let st = trialStep(cover.shown?.advice) ? cover.shown.advice : f.lives > 0 ? fireStep(state) : null;
  if (st === 'crossbow' && crossbowFix()) st = 'chain';
  return st;
}

// CEO 2026-12-02: trial of the build advice – the next wave on a copy with the advised build (sim/trial.js), stepped in
// slices after the forecast. steps: what is still to try; verdict: the first better step, null, or undefined (runs).
const tr = { key: '', base: null, steps: [], job: null, verdict: undefined };
function updateTrial(budgetMs) {
  const f = nextForecast();
  const want = f ? wantedStep() : null;
  const key = want ? `${fc.key}|${want}|${crossbowFix()?.cost ?? ''}` : '';
  if (key !== tr.key) Object.assign(tr, { key, base: null, steps: [], job: null, verdict: undefined });
  if (!want) return;
  if (tr.base !== f && !tr.job && !tr.steps.length) {
    // a new forecast (stocks refreshed): try again; the old verdict stays shown until the new one is there
    tr.base = f;
    tr.steps = trialSteps(want);
  }
  const t0 = performance.now();
  while (performance.now() - t0 < budgetMs) {
    if (!tr.job) {
      if (!tr.steps.length) return;
      const st = tr.steps.shift();
      tr.job = trialStart(state, st, st === 'chain' ? crossbowFix() : null);
      if (!tr.job) { if (!tr.steps.length) tr.verdict = null; continue; }
    }
    if (!trialStepJob(tr.job, CONFIG.forecast.sliceTicks)) continue;
    const ok = trialBetter(tr.base, trialResult(tr.job));
    const st = tr.job.step;
    tr.job = null;
    if (ok) { tr.verdict = st; tr.steps = []; return; }
    if (!tr.steps.length) tr.verdict = null;
  }
}

/** CEO 2026-12-02: the checked build step (see tr), undefined while the trial runs. */
function checkedNow() {
  return wantedStep() ? tr.verdict : null;
}

/**
 * QA 2026-12-02 (Kohlental W4): the build hint and the wave preview say the same about the supply. The per-minute
 * balance is a long-term estimate; with a forecast of the next wave that shows no empty tower the hint is amber
 * „knapp“ (stocks carry the next wave), red „zu wenig“ only when the forecast shows empty towers.
 */
function toolBalance(type) {
  const f = fc.shown && fc.shown.wave === state.wave + 1 ? fc.shown : null;
  const bal = ammoBalance(state, type, f?.needs);
  if (!bal) return null;
  bal.gold = Math.floor(state.gold); // the fix line says when its price is more than the gold
  if (f) { bal.next = f.ok ? 'ok' : 'short'; bal.nextWave = f.wave; }
  return bal;
}

/** SL-041: the forecast of the next wave, or null while it runs. */
function nextForecast() {
  return fc.shown && fc.shown.wave === state.wave + 1 ? fc.shown : null;
}

// QA 2026-12-02 (Kupferschlucht W3): the preview forecasts the next wave instead of only reporting the last one.
// The job plays the wave on a copy of the state in slices (at most forecast.frameMs per frame); a change of
// buildings, upgrades or research starts a new run, the stocks refresh every refreshSeconds.
const fc = { job: null, key: '', of: null, check: 0, next: 0, shown: null, last: null, base: null, ref: null };
function updateForecast(now) {
  const F = CONFIG.forecast;
  if (ui.isTitleOpen() || !forecastable(state)) { fc.job = null; fc.shown = null; fc.base = null; fc.of = state; fc.key = ''; return; }
  if (now >= fc.check) {
    fc.check = now + F.checkSeconds;
    const key = forecastKey(state);
    if (fc.of !== state || key !== fc.key || (!fc.job && now >= fc.next)) {
      if (fc.of !== state) fc.shown = null;
      // Ernte 07.12.: a change by the player is measured against the last forecast before it (chained builds: the first).
      // QA 07.12.: after a noisy drop the next change is measured from the better forecast before it (fc.ref).
      if (fc.of === state && key !== fc.key && fc.shown && !fc.base) fc.base = fc.ref?.wave === fc.shown.wave ? fc.ref : fc.shown;
      if (fc.of !== state) { fc.base = null; fc.ref = null; }
      fc.of = state; fc.key = key;
      fc.job = forecastStart(state);
      fc.next = now + F.refreshSeconds;
    }
  }
  const t0 = performance.now();
  if (fc.job) {
    while (!forecastStep(fc.job, F.sliceTicks) && performance.now() - t0 < F.frameMs);
    if (fc.job.done) {
      fc.shown = forecastResult(state, fc.job); fc.job = null;
      if (fc.base) {
        const at = jumpAt?.of === state ? jumpAt : null;
        // QA 07.12. (Salzküste vor W10): a build, upgrade or research never shows „−2 ♥“ from the noise of the simulation.
        const noise = !!at?.gain && jumpNoise(fc.base, fc.shown);
        fc.ref = noise ? fc.base : null;
        const pop = makeJumpPop(emptyJump(fc.base, fc.shown, at?.id, at?.type) ?? (noise ? quietJump(fc.base, fc.shown) : forecastJump(fc.base, fc.shown)), at?.spot ?? null, now);
        if (pop) jumpPop = Object.assign(pop, { of: state });
        fc.base = null;
      }
      // QA 2026-12-02 (Kohlental W13): the demand stays for the defeat in that wave (fc.shown is cleared in the wave).
      fc.last = { of: state, wave: fc.shown.wave, needs: fc.shown.needs ?? null };
    }
  }
  // CEO 2026-12-02: the trial of the build advice gets what is left of the frame budget.
  if (!fc.job) updateTrial(F.frameMs - (performance.now() - t0));
  if (!fc.job) updateDuel(F.frameMs - (performance.now() - t0)); // SL-042
  if (!fc.job) updateSteerTrial(F.frameMs - (performance.now() - t0)); // CEO 06.12.: ★ question (Frostsee)
  if (!fc.job) updateGoldPlan(F.frameMs - (performance.now() - t0)); // POLISH 1.1: idle gold as upgrades
}

// POLISH 1.1 (CEO 03.12., Kohlental W10): a forecast with lost lives and idle gold – the next wave on copies with the
// gold spent on upgrades (sim/trial.js, one copy per CONFIG.goldPlan.modes), stepped in slices after the other trials.
// best: the better { plan, res } so far; shown: the result of the last finished round (stays while a new one runs).
const gp = { key: '', base: null, modes: [], job: null, best: null, shown: null };
function updateGoldPlan(budgetMs) {
  const f = nextForecast();
  const key = f && f.lives > 0 ? fc.key : '';
  if (key !== gp.key) Object.assign(gp, { key, base: null, modes: [], job: null, best: null, shown: null });
  if (!key) return;
  if (gp.base !== f && !gp.job && !gp.modes.length) {
    gp.base = f;
    gp.best = null;
    gp.modes = [...CONFIG.goldPlan.modes];
  }
  const t0 = performance.now();
  while (performance.now() - t0 < budgetMs) {
    if (!gp.job) {
      if (!gp.modes.length) return;
      gp.job = goldPlanStart(state, gp.modes.shift());
      if (!gp.job) { if (!gp.modes.length) gp.shown = { base: f, g: gp.best }; continue; }
    }
    if (!trialStepJob(gp.job, CONFIG.forecast.sliceTicks)) continue;
    const g = { plan: gp.job.plan, res: trialResult(gp.job) };
    gp.job = null;
    if (goldPlanBetter(gp.best, g)) gp.best = g;
    if (!gp.modes.length) gp.shown = { base: f, g: gp.best };
  }
}

/** POLISH 1.1: the gold plan chip of the preview ({ id, text, note }) or null. */
function goldPreview(f, advice = advise()) {
  if (!gp.shown || gp.shown.base.wave !== f.wave) return null;
  return goldPlanView(f, gp.shown.g, advice);
}

/**
 * QA 2026-12-02 (Rostfluss W12): demand of the next wave with full supply ({ bolts: 281 }) from the forecast, or null
 * while it runs. Build hint, upgrade card and wave preview use this one number.
 */
function forecastNeeds() {
  return fc.shown && fc.shown.wave === state.wave + 1 ? fc.shown.needs ?? null : null;
}

/** Supply line of the wave preview: { ok, text } or null before the first wave. */
/** QA 2026-12-03: does the forecast of the next wave cost lives? (false while it runs) */
function forecastLoss(st) {
  return !!(fc.shown && fc.shown.wave === st.wave + 1 && fc.shown.lives > 0);
}
/** QA 07.12.: the guided tip „Deinen Türmen fehlt Munition“ only when the forecast loses lives for lack of ammo. */
function ammoLoss() {
  const f = nextForecast();
  return !!f && f.lives > 0 && forecastAmmoCause(state, f);
}

// SL-042 (QA 2026-12-03, Kupferschlucht W8–9): too little ammo and the wave costs lives. The trial runs the supply
// step ('supply', the factories of the fix) and then the fire steps (duelFireSteps). verdict: the fire step that saves
// more lives (undefined while it runs, null: the supply step stays the advice).
const duel = { key: '', base: null, steps: [], job: null, supply: null, verdict: undefined, price: null };
const duelMemo = { key: null, f: null, fix: null };
function duelFix() {
  const f = nextForecast();
  if (!f || f.ok || !(f.lives > 0) || !advise()) return null; // UX-Pass U4: no duel without a build step
  // supplyStep sizes the fix (fixFor); once per forecast and network, not every frame.
  const key = `${fc.key}|${state.netRev}|${state.buildings.length}`;
  if (duelMemo.key !== key || duelMemo.f !== f) {
    const sstep = supplyStep(state, f);
    Object.assign(duelMemo, { key, f, fix: sstep?.kind === 'chain' && sstep.fix ? sstep.fix : null });
  }
  return duelMemo.fix;
}
function updateDuel(budgetMs) {
  const f = nextForecast();
  const fix = duelFix();
  const key = fix ? `${fc.key}|${fix.types.join()}|${fix.counts.join()}` : '';
  if (key !== duel.key) Object.assign(duel, { key, base: null, steps: [], job: null, supply: null, verdict: undefined, price: null });
  if (!fix) return;
  if (duel.base !== f && !duel.job && !duel.steps.length) {
    duel.base = f;
    duel.supply = null;
    duel.steps = ['supply', ...duelFireSteps(state, f.wave)];
  }
  const t0 = performance.now();
  while (performance.now() - t0 < budgetMs) {
    if (!duel.job) {
      if (!duel.steps.length) return;
      const st = duel.steps.shift();
      duel.job = trialStart(state, st, st === 'supply' ? fix : null);
      if (!duel.job) { if (st !== 'supply' && !duel.steps.length) duel.verdict = null; continue; }
    }
    if (!trialStepJob(duel.job, CONFIG.forecast.sliceTicks)) continue;
    const res = trialResult(duel.job);
    const st = duel.job.step;
    const copy = duel.job.s;
    duel.job = null;
    if (st === 'supply') {
      duel.supply = res;
      const k = trialKey(fix);
      // ammo: with the factories the towers still run dry (the way is slow); else the towers are too weak.
      if (res) {
        Object.assign(supplyTrial, { key: k, useless: !trialBetter(duel.base, res), ammo: forecastAmmoCause(copy, res),
          step: supplyTrial.key === k ? supplyTrial.step : null });
      }
      continue;
    }
    if (duelBetter(duel.base, duel.supply, res)) { duel.verdict = st; duel.price = firePrice(state, st); duel.steps = []; return; }
    if (!duel.steps.length) duel.verdict = null;
  }
}
/** SL-042: the fire step to show before the supply step, with its price text, or null. */
/**
 * QA 07.12. (Kohlental W14 Boss: „+2 Sägewerke, +1 Werkstatt“, built, still „Niederlage“, no new advice): the trial of
 * the supply step ran and saves no life. Then the preview names the next step (supplyStep without the production).
 */
function slowStep(st, f) {
  const fix = duelFix();
  // The verdict holds while wave, network and fix stay the same – the forecast refreshes in the build phase, the
  // advice does not flip back to the factories while the next trial runs.
  if (!fix || supplyTrial.key !== trialKey(fix) || !supplyTrial.useless) return null;
  if (!supplyTrial.step) {
    const good = f.demand?.good ?? f.ammo;
    const name = good && CONFIG.goods[good] ? low(CONFIG.goods[good].name) : t('Munition');
    // With the factories the towers had their ammo and still lost lives: the towers are too weak (as the defeat says).
    const s = supplyTrial.ammo ? supplyStep(st, f, { chain: false }) : { kind: 'power', text: t('Türme zu schwach') };
    if (!s) return null;
    supplyTrial.step = { ...s, text: t('Mehr {good} allein rettet kein ♥ · {step}', { good: name, step: s.text }) };
  }
  return supplyTrial.step;
}
const supplyTrial = { key: null, useless: false, ammo: false, step: null }; // QA 07.12.: the last verdict of the supply trial
function trialKey(fix) {
  return `${state.wave}|${state.netRev}|${state.buildings.length}|${fix.types.join()}|${fix.counts.join()}`;
}
let slowNote = null; // QA 07.12.: { of: state, wave, step } – the slow step the preview named, for the defeat window
function duelAdvice() {
  if (!duelFix() || !duel.verdict) return null;
  return fireFirst(duel.verdict, duel.price);
}
// SL-042: the fire step the preview named in the build phase; the defeat window of that wave names the same step.
let fireNote = null; // { of: state, wave, text, type }
function noteFire() {
  const text = duelAdvice();
  fireNote = text ? { of: state, wave: state.wave + 1, text, type: duel.price?.type ?? null } : null;
  const nf = nextForecast();
  const slow = !text && nf && !nf.ok && nf.lives > 0 ? slowStep(state, nf) : null;
  slowNote = slow ? { of: state, wave: state.wave + 1, step: slow } : null;
  // POLISH 1.1: the gold plan the preview showed; the defeat window of that wave repeats it while the gold is idle.
  const f = nextForecast();
  const g = f && f.lives > 0 ? goldPreview(f, true) : null; // the defeat window names the plan on every difficulty
  goldNote = g ? { of: state, wave: state.wave + 1, note: g.note, cost: gp.shown.g.plan.cost } : null;
}
let goldNote = null; // POLISH 1.1: { of: state, wave, note, cost }
let callBonus = 0; // QA 07.12.: gold of the early call, shown in the wave banner

/** QA 04.12.: the cause text when the chain of `good` has a worked-out or unlinked maker, else null. */
const brokenMemo = { key: '', text: null };
function brokenChain(st, good) {
  let empty = 0;
  for (const b of st.buildings) if (b.status === 'depleted') empty++;
  const key = `${st.mapId}|${good}|${st.netRev}|${st.buildings.length}|${empty}`;
  if (brokenMemo.key !== key) {
    const link = missingLink(st, good);
    brokenMemo.key = key;
    brokenMemo.text = link && (link.depleted || link.offline) ? linkAdvice(link).text : null;
  }
  return brokenMemo.text;
}

/** POLISH 1: „Bolzen fehlen nur 10 % der Zeit“ – the dry share of a forecast whose cause is the firepower. */
function dryNote(f) {
  const good = f.demand?.good ?? f.ammo;
  const name = good && CONFIG.goods[good] ? CONFIG.goods[good].name : t('Munition');
  return t('{good}: nur {n} % der Zeit leer', { good: name, n: f.lost ?? 1 });
}

/** Ernte 07.12.: the supply line of the preview carries the last change of the forecast („+5 ♥“) for a few seconds. */
function withJump(sp) {
  if (!sp?.forecast || jumpPop?.of !== state || !jumpBadgeOn(jumpPop, performance.now() / 1000)) return sp;
  return { ...sp, jump: { text: jumpPop.badge ?? jumpPop.text, level: jumpPop.level } };
}

function supplyPreview(st) {
  // QA 2026-12-02: the forecast of the next wave comes first; the last wave is the fallback while it runs.
  const f = fc.shown && fc.shown.wave === st.wave + 1 ? fc.shown : null;
  // UX-Pass U4 (CEO 2026-12-03): on Normal and Eisern the preview names problem and place, no build step.
  const tell = advise();
  if (f) {
    let sstep = f.ok || !tell ? null : supplyStep(st, f);
    // QA 07.12. (Kohlental W14): a production step the trial proved useless gives way to the next step.
    if (sstep?.kind === 'chain' && sstep.fix) sstep = slowStep(st, f) ?? sstep;
    // SL-042: a fire step that saves more lives than more ammo comes first; the supply step moves behind „Details“.
    const fire = f.ok || !tell ? null : duelAdvice();
    // QA 04.12. (Ausgeschöpft W8): a broken chain (field worked out, maker outside the network) is named on every
    // difficulty – it is the cause, not a build advice („Holz fehlt: Das Feld ist leer. …“).
    const broken = f.ok || tell || !f.demand ? null : brokenChain(st, f.demand.good);
    const hint = f.ok ? FORECAST_OK_HINT : fire ?? sstep?.text ?? broken ?? null;
    // QA 2026-12-02 (Eisenkessel W10): demand against production as a bar, the build advice as a light part.
    // POLISH 1.1: idle gold that holds the wave as upgrades is the one advice (goldPreview).
    const gold = f.lives > 0 ? goldPreview(f) : null;
    const need = needBar(f.demand, sstep?.kind === 'chain' && !fire && !gold ? sstep.gain : 0);
    if (need) need.level = barLevel(f);
    // QA 2026-12-02 (Kohlental W6/W7): green only when the wave costs no life; else red with cause and step.
    if (f.lives > 0) {
      // CEO 2026-12-02: only a step the trial proved better (undefined while it runs, null: no single build helps).
      // POLISH 1.1 (CEO 03.12., Kohlental W10): with the gold plan the build step moves behind „Details“.
      const step = gold ? undefined : tell ? checkedNow() : undefined;
      // POLISH 1 „Was fehlt?“: the defeat window's rule (sim/breach.js ammoIsCause) – a little dry time with
      // strong enemies is „Türme zu schwach“ here as there, with the dry share as a note.
      const ammo = forecastAmmoCause(st, f);
      // QA 07.12. (Frostsee W8): towers that stand the whole wave empty are the cause in front, at their maker
      // („Flak leer – Flakwerk bekommt zu wenig Eisen“), whatever the share of the other towers.
      const empty = f.ok ? null : emptyLine(f.empty);
      const powerFirst = !f.ok && !ammo && !empty;
      // QA 08.12. (Vorposten W12): hits that bounce off name the armour, as the defeat window does (armorCause).
      const weak = f.armor && !cover.shown?.low ? armorWord(f.armor) : cover.shown?.low ? t('Reichweite fehlt') : t('Türme zu schwach');
      const cause = powerFirst ? `${weak} · ${dryNote(f)}`
        : livesCause(f, step, !!cover.shown?.low, step === 'chain' ? crossbowFix() : null);
      // Clean-Pass 2026-12-03 (Art, Kohlental W12): head, bar and one advice. With an ammo shortage the advice is the
      // supply step; the empty share („Türme 16 % der Zeit leer“) moves behind „Details“.
      const step2 = gold && !f.ok && hint ? ` · ${hint}` : '';
      const out = { ok: false, short: ammo, armor: powerFirst && !cover.shown?.low ? weak : null, lives: f.lives, level: 'low', text: forecastHead(f, st.lives),
        cause: f.ok || powerFirst || empty ? cause : null, detail: powerFirst || empty ? null : f.ok ? null : fire && !gold ? `${cause} · ${sstep.text}` : `${cause}${step2}`, hint: f.ok || gold ? null : hint,
        need, show: !f.ok && !!f.list?.length, forecast: true, fire: !!fire && !gold, go: goLabel(st, fire || gold ? null : sstep), gold };
      // QA 08.12. (Hafenfestung W18): a storm that costs the lives at its gate is the cause in front („Sturm am Nordtor: 36
      // Schildträger“); the supply cause moves behind „Details“.
      if (f.storm) Object.assign(out, { storm: f.storm, cause: stormLine(f.storm), detail: out.cause ?? out.detail });
      return out;
    }
    // QA 07.12. (Kohlental W10–W13, „Prognose: 4 % leer“ and a rat without effect): a wave that costs no life holds.
    // The head says so in ♥ terms; the dry share is the one small line, and no build step is offered.
    const holds = holdsView(f);
    if (holds) return { ok: true, short: false, level: null, text: holds.text, cause: holds.cause, hint: null, need: null, show: false, forecast: true, go: null };
    // Art 2026-12-03 (Rostfluss W12): „1 % leer“ is amber, red only from CONFIG.preview.forecastLowShare.
    return { ok: f.ok, short: !f.ok, level: forecastLevel(f), text: forecastLine(f), hint, need, show: !f.ok && !!f.list?.length, forecast: true, go: goLabel(st, fire ? null : sstep) };
  }
  // QA 08.12. (Eisenkessel W14): the forecast of the new build phase still runs – say so, not the last wave's line.
  if (forecastable(st)) return { pending: true, ok: false, short: false, level: 'wait', text: t('Prognose rechnet …'), hint: null, show: false };
  const c = supplyCheck(st);
  if (!c) return null;
  // QA 2026-12-01: severity (share of fire time, red/orange) and the one measured best step, not three options.
  const step = c.ok || !tell ? null : supplyStep(st, c);
  const hint = c.ok ? t('kein Turm stand leer') : step?.text ?? null;
  return { ok: c.ok, level: c.level ?? null, text: supplyLine(c), hint, show: !c.ok && !!c.list?.length, go: goLabel(st, step) };
}

// Spielgefühl (v0.65.0, QA 2026-12-01): a tap on the supply line of the preview shows where the ammo was missing –
// the towers that stood empty in the last wave get a ring with their empty time, the camera frames them.
let dryMark = null; // { list: [{ id, secs }], until } (real seconds)
/** Erstspieler-Pass (CEO 2026-12-03): the button word of the preview advice – where a tap leads (stepTarget). */
function goLabel(st, step) {
  return step ? stepTarget(st, step).label : null;
}

function showDryTowers() {
  // QA 2026-12-02: with a forecast the button shows the towers that would stand empty in the next wave.
  const forecast = fc.shown && fc.shown.wave === state.wave + 1 && !fc.shown.ok;
  const c = forecast ? fc.shown : supplyCheck(state);
  if (!c || c.ok) return;
  // Erstspieler-Pass (CEO 2026-12-03): a node step leads to its goal – the lab to build, the research, or the node.
  const step0 = advise() && !(forecast && (duelAdvice() || goldPreview(fc.shown))) ? supplyStep(state, c) : null;
  const step = forecast && step0?.kind === 'chain' && step0.fix ? slowStep(state, c) ?? step0 : step0; // QA 07.12.
  if (goToStep(stepTarget(state, step))) return;
  const list = c.list.filter(({ id }) => state.buildings.some((b) => b.id === id));
  if (!list.length) { ui.showToast(t('Diese Türme stehen nicht mehr')); return; }
  tool = null; ghost = null; selectedId = null;
  // QA 2026-12-02 (Rostfluss W5): with the depot step the button also marks the free tile for the new depot.
  const spot = supplyStep(state, c)?.kind === 'depot' ? depotSpotFor(state, list.map((x) => x.id)) : null;
  dryMark = { list, spot, until: performance.now() / 1000 + CONFIG.preview.dryMarkSeconds };
  frameTowers(list, spot);
}

/**
 * Erstspieler-Pass (CEO 2026-12-03): carries out a tap on a node advice. 'lab': the lab is picked for building,
 * 'tech': research opens at the node, 'node': the HQ/depot is selected and framed (its panel shows the upgrade).
 * Returns false for 'towers' (the caller marks the dry towers).
 */
function goToStep(target) {
  if (target.kind === 'lab') {
    if (!isAvailable(state, 'lab') || !isUnlocked(state, 'lab')) return false;
    selectedId = null;
    ghost = null;
    tool = 'lab';
    ui.showToast(t('Baue ein Labor – danach erforsche „{name}“', { name: CONFIG.tech.nodes[target.tech].name }), 3200);
    return true;
  }
  if (target.kind === 'tech') { ui.openResearch(target.tech); return true; }
  if (target.kind === 'node') {
    const b = state.buildings.find((x) => x.id === target.id);
    if (!b) return false;
    tool = null; ghost = null;
    selectedId = b.id;
    const c = centerOf(b);
    glideTo({ x: c.x * T, y: c.y * T, zoom: cam.zoom });
    return true;
  }
  return false;
}

/**
 * UX-Pass U3: „Zeigen ›“ in the tower panel – where the ammo is missing. Build phase: the wave preview opens (the one
 * place of the diagnosis) and the towers the forecast sees empty get their marks. Wave: the camera frames the towers
 * that stand empty now (their marks stand on the map).
 */
function showCause() {
  const sel = state.buildings.find((x) => x.id === selectedId);
  selectedId = null;
  // QA 2026-12-04: a tower in a radio hole shows the jammer, not the dry towers.
  if (state.phase === 'wave' && sel && feedCause(state, sel)?.kind === 'radio') { showJammer(); return; }
  if (state.phase === 'build') { ui.openPreview(); showDryTowers(); return; }
  const list = state.buildings.filter((b) => def(b.type).tower && b.status === 'noAmmo').map((b) => ({ id: b.id }));
  if (list.length) frameTowers(list, null);
}

/** UX-Pass U3: the panel offers „Zeigen ›“ for a tower without ammo or with little (not while ammo is on the way). */
function showsCause(b) {
  return (b.status === 'noAmmo' || b.status === 'lowAmmo') && !ammoComing(state, b);
}

/** The camera frames towers `list` ([{ id }]) and a free depot tile `spot` (or null) in the free area. */
function frameTowers(list, spot) {
  const pad = CONFIG.camera.netPad;
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  if (spot) {
    const s = def('depot').size;
    box.x0 = (spot.col - pad) * T; box.y0 = (spot.row - pad) * T;
    box.x1 = (spot.col + s + pad) * T; box.y1 = (spot.row + s + pad) * T;
  }
  for (const { id } of list) {
    const b = state.buildings.find((x) => x.id === id);
    const s = def(b.type).size;
    box.x0 = Math.min(box.x0, (b.col - pad) * T);
    box.y0 = Math.min(box.y0, (b.row - pad) * T);
    box.x1 = Math.max(box.x1, (b.col + s + pad) * T);
    box.y1 = Math.max(box.y1, (b.row + s + pad) * T);
  }
  glideTo(fitBoxView(cam, box, freeArea(), CONFIG.camera.startZoom));
}
/** Marks of the empty towers while they last (null otherwise); a new wave ends them. */
function dryMarkView(now) {
  if (!dryMark) return null;
  if (now >= dryMark.until || state.phase === 'wave') { dryMark = null; return null; }
  return { list: dryMark.list, spot: dryMark.spot, left: dryMark.until - now };
}

// --- Alarm (QA, SL-025): where do enemies break through, and what did it cost? ----------------
const alarm = { lives: null, lost: 0, until: 0, map: null, gate: 0, spot: null, showing: null }; // gate: exit route the alarm points to; spot: front break (tiles)

// POLISH 2 „Schilder“: live enemies on screen (screen px), filled once per UI update, reused (no allocation per frame).
const foesOnScreen = [];
const hqPt = [[0, 0]];
function screenFoes() {
  let n = 0;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const p = worldToScreen(cam, e.x * T, e.y * T);
    if (p.x < 0 || p.y < 0 || p.x > cam.viewW || p.y > cam.viewH) continue;
    if (n < foesOnScreen.length) { foesOnScreen[n][0] = p.x; foesOnScreen[n][1] = p.y; } else foesOnScreen.push([p.x, p.y]);
    n++;
  }
  foesOnScreen.length = n;
}

function updateAlarm(now) {
  alarm.showing = null; // exit route of the gate the alarm arrow points to (its gate sign hides)
  if (alarm.map !== state.mapId || alarm.lives === null || state.lives > alarm.lives) { alarm.lives = state.lives; alarm.lost = 0; alarm.map = state.mapId; alarm.gate = 0; }
  if (trackLoss(alarm, state.lives, state.phase, now)) ui.flashHurt();
  const map = getMap(state.mapId);
  const nearT = CONFIG.alarm.nearTiles;
  // SL-032 map 5: the alarm points to the gate the most advanced enemy near an exit heads for.
  let near = null;
  if (state.phase === 'wave') {
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const rest = routeLen(map, e.route) - e.pos;
      if (rest <= nearT && (!near || rest < near.rest)) near = { rest, route: e.route };
    }
  }
  if (near) alarm.gate = exitRoute(map, near.route);
  // SL-025: no enemy at the gate yet, but the front breaks – the alarm points to the gap.
  // QA 07.12.: a held front (second row, frontBreak held) costs no life – no red alarm at the edge.
  alarm.spot = !alarm.lost && !near && front.shown && !front.shown.held ? { x: front.shown.x, y: front.shown.y } : null;
  if ((!alarm.lost && !near && !alarm.spot) || ui.isTitleOpen()) { ui.setAlarm(null); return; }
  const g = alarm.spot ?? gateSpot(map, alarm.gate ?? 0);
  const s = worldToScreen(cam, g.x * T, g.y * T);
  const A = CONFIG.alarm.inset;
  const box = { l: A.side, r: cam.viewW - A.side, t: A.top, b: cam.viewH - A.bottom };
  const onScreen = s.x >= box.l && s.x <= box.r && s.y >= box.t && s.y <= box.b;
  // A visible front break shows itself on the map (red reach); the arrow only points to one off screen.
  if (alarm.spot && onScreen) { ui.setAlarm(null); return; }
  let { x, y } = s;
  if (!onScreen) {
    // Point on the inset box edge in the direction of the gate, seen from the box centre.
    const cx = (box.l + box.r) / 2;
    const cy = (box.t + box.b) / 2;
    const dx = s.x - cx;
    const dy = s.y - cy;
    const f = Math.min(dx ? (dx > 0 ? box.r - cx : box.l - cx) / dx : Infinity, dy ? (dy > 0 ? box.b - cy : box.t - cy) / dy : Infinity);
    x = cx + dx * f;
    y = cy + dy * f;
  }
  if (!alarm.spot) alarm.showing = alarm.gate ?? 0;
  // POLISH 2 „Schilder“ (QA 04.12. Hafenfestung, Art 05.12. Eisenkessel W15): over enemies or the HQ the marker is
  // see-through, so the fight under it stays readable.
  const lift = onScreen ? CONFIG.alarm.lift : 0;
  const ar = { left: x - CONFIG.alarm.halfW, right: x + CONFIG.alarm.halfW, top: y - lift - CONFIG.alarm.halfH, bottom: y - lift + CONFIG.alarm.halfH };
  const hq = map.hq ? worldToScreen(cam, (map.hq.col + 1) * T, (map.hq.row + 1) * T) : null;
  hqPt[0][0] = hq?.x ?? -1e4; hqPt[0][1] = hq?.y ?? -1e4;
  const thin = foesUnder(ar, foesOnScreen) > 0 || foesUnder(ar, hqPt, T * cam.zoom) > 0;
  ui.setAlarm({
    x, y, off: !onScreen, thin, angle: Math.atan2(s.y - y, s.x - x), fade: lossFading(alarm, now),
    text: alarm.lost ? `−${alarm.lost} ♥` : alarm.spot ? t('Front bricht') : t('Gegner am Tor'),
  });
}

/** Camera glides to the gate of exit route `route`; the view shows the last stretch of the path before it. */
function glideToGate(route) {
  const g = gateSpot(getMap(state.mapId), route);
  const k = CONFIG.alarm.gateView;
  glideTo({ x: g.x * T - g.dx * k * cam.viewW / cam.zoom, y: g.y * T - g.dy * k * cam.viewH / cam.zoom, zoom: cam.zoom });
}

/** QA 2026-12-01 (Kupferschlucht): camera glides to an entrance; the view shows the first stretch of the path. */
function glideToEntry(route) {
  const e = entrySpot(getMap(state.mapId), route);
  const k = CONFIG.alarm.gateView;
  glideTo({ x: e.x * T + e.dx * k * cam.viewW / cam.zoom, y: e.y * T + e.dy * k * cam.viewH / cam.zoom, zoom: cam.zoom });
}

let entrySigned = []; // routes whose entrance has an edge sign (updateGateSigns)
let labelAvoid = []; // screen rects of cards and HUD (updateGateSigns) – map labels stay off them
// Art 2026-12-03 (Rostfluss W12): text width of a gate sign (bold 14 px like .gate-sign), cached per name.
const signWidths = new Map();
let signCtx = null;
function signTextW(name) {
  let w = signWidths.get(name);
  if (w == null) {
    signCtx ??= document.createElement('canvas').getContext('2d');
    signCtx.font = `800 ${THEME.css['fs-body']} ${THEME.font}`; // = style.css .gate-sign b
    w = Math.ceil(signCtx.measureText(name).width);
    signWidths.set(name, w);
  }
  return w;
}
/** QA 2026-12-01 (Eisenkessel): a sign at the screen edge for every gate off screen (src/gatesign.js). */
function updateGateSigns() {
  // POLISH 2 „Schilder“: the cards and the HUD also keep the map labels of the renderer free (view.avoid).
  const cards = ui.isTitleOpen() ? [] : ui.cardRects();
  const hud = ui.isTitleOpen() ? [] : ui.hudRects();
  labelAvoid = cards.concat(hud);
  if (ui.isTitleOpen() || ui.isModalOpen() || isOver(state)) { ui.setGateSigns([]); ui.setBossPointers([]); entrySigned = []; return; }
  const map = getMap(state.mapId);
  const mapDef = CONFIG.maps[state.mapId];
  const gates = gatesOf(map)
    .map((g, i) => ({ route: g.route, name: gateName(mapDef, i), s: worldToScreen(cam, g.x * T, g.y * T) }))
    .filter((g) => g.route !== alarm.showing);
  // QA 2026-12-01 (Kupferschlucht): the entrance gets a sign, too, so the player sees where the enemies come from.
  // ART E3.2: the signs of a route with a boss this wave carry its dome icon and pulse 2× the first time they show.
  const routes = bossRoutes(state);
  // POLISH 2 „Schilder“ (QA 04.12. Hafenfestung: 6 signs at once): after the first waves the player knows where the
  // enemies come from – an entrance sign stays only on a route with a boss this wave.
  const early = state.wave <= CONFIG.gateSign.entryWaves;
  for (const e of entriesOf(map)) {
    if (early || routes.has(e.route)) gates.push({ route: e.route, name: entryName(map, e.route), kind: 'entry', s: worldToScreen(cam, e.x * T, e.y * T) });
  }
  if (bossPulse.st !== state || bossPulse.wave !== state.wave) { bossPulse.st = state; bossPulse.wave = state.wave; bossPulse.done.clear(); }
  for (const g of gates) {
    g.boss = routes.get(g.route) ?? null;
    g.halfW = signHalfW(signTextW(g.name), g.kind) + (g.boss ? CONFIG.gateSign.size.boss / 2 + CONFIG.gateSign.size.gap / 2 : 0);
  }
  const A = CONFIG.alarm.inset;
  const box = { l: A.side, r: cam.viewW - A.side, t: A.top, b: cam.viewH - A.bottom };
  const signs = gateSigns(gates, box, cards, { l: 0, r: cam.viewW, t: 0, b: cam.viewH }, hud);
  for (const sg of signs) {
    // POLISH 2 „Schilder“ (QA 06.12. Salzküste W12: „Anmarsch“ on the first enemies): over enemies a sign is see-through.
    sgRect.left = sg.x - sg.halfW; sgRect.right = sg.x + sg.halfW;
    sgRect.top = sg.y - CONFIG.gateSign.halfH; sgRect.bottom = sg.y + CONFIG.gateSign.halfH;
    sg.thin = foesUnder(sgRect, foesOnScreen) > 0;
    const key = `${sg.kind}|${sg.route}`;
    if (sg.boss && state.phase === 'wave' && !bossPulse.done.has(key)) { bossPulse.done.add(key); sg.pulse = true; }
  }
  entrySigned = signRoutes(signs); // QA 2026-12-02: a front with an edge sign shows no name on the map
  ui.setGateSigns(signs);
  // ART E3.2: a pointer at the edge for every boss off screen (tap: the camera glides to it)
  ui.setBossPointers(clearOfSigns(bossPointers(state, box, (x, y) => worldToScreen(cam, x * T, y * T)), signs));
}
const sgRect = { left: 0, top: 0, right: 0, bottom: 0 };
const bossPulse = { st: null, wave: -1, done: new Set() }; // gate signs that pulsed for the boss of this wave

/** ART R2: scenery groups lived in (one per 3 held waves without loss); the newest one moves in with the coins of R1. */
let homesMemo = { of: null, len: -1, n: 0 };
function homesNow(now) {
  const h = state.stats?.history ?? [];
  if (homesMemo.of !== state || homesMemo.len !== h.length) homesMemo = { of: state, len: h.length, n: homeCount(h, startLives(state), waveCount(state)) };
  if (held?.of === state && now - held.at < CONFIG.anim.held.coins.at) return Math.min(held.homesBefore, homesMemo.n);
  return homesMemo.n;
}

/** ART R1: the deferred report of the held wave (once). */
function heldReport() {
  if (!held?.report) return;
  const r = held.report;
  held.report = null;
  if (held.of === state) r();
}

/** ART R1.4: k coins from the main HQ into the gold counter (call: the patina-ringed coin of the early call). */
function flyFromHq(k, gold, call = false) {
  const hq = state.buildings.find((b) => b.type === 'hq' && !b.outpost);
  if (!hq || !k) return;
  const p = worldToScreen(cam, (hq.col + 1) * T, (hq.row + 1) * T);
  ui.flyCoins(p.x, p.y, k, gold, call);
}

/** ART R1 per frame: the coins leave the HQ at 0.8 s, the report comes at 1.6 s. Age of the moment or null. */
function updateHeld(now) {
  if (!held || held.of !== state) return null;
  const H = CONFIG.anim.held;
  const age = now - held.at;
  if (!held.coins && age >= H.coins.at) {
    held.coins = true;
    if (state.phase === 'build') flyFromHq(coinCount(held.gold), held.gold);
  }
  if (age >= H.total) heldReport();
  return age;
}

function updateUI() {
  flow.sample(state);
  const heldAge = updateHeld(performance.now() / 1000);
  updateFront(performance.now() / 1000);
  screenFoes();
  updateAlarm(performance.now() / 1000);
  updateGateSigns();
  updateLearn();
  ui.setNetOverlay(netOverlay);
  ui.setFp(Math.floor(state.fp), anyResearchable(), researchUrged());
  ui.setResources([
    // QA 2026-11-30: gold turns orange while lives are missing and it would buy 3 crossbows.
    [idleGold(state.gold, state.lives, startLives(state)) ? 'gold idle' : 'gold', '', state.phase !== 'build' ? state.gold : prevPhase === 'wave' ? state.gold - state.lastBonus : goldShown(state.gold, held?.gold, heldAge)], // R1: the wave gold comes with the coins
    ['lives', '', state.lives],
  ]); // UX-Pass U1: FP stand on the research button only
  ui.setModifiers(state.modifiers ?? []);
  watchLivesStar(ui.setGoal(hudGoal()));
  watchShift();
  if (challengeToast) { ui.showToast(challengeToast, 3200, true, true); challengeToast = null; } // U6: after the action's own reply
  // SL-055 map 8: one toast when a field runs dry (per state object, so a new match starts fresh).
  if (state.reserves) {
    if (!emptySeen.has(state)) emptySeen.set(state, new Set());
    for (const g of newlyEmpty(state, emptySeen.get(state))) {
      const good = CONFIG.goods[g].name;
      ui.showToast(state.endless
        ? t('Ein Feld ist leer: {good}. Es wächst nach jeder Welle um {n} % nach. Mehr {good} bringt ein zweites Feld.', { good, n: Math.round(CONFIG.reserves.endlessRegrow * 100) })
        : t('Ein Feld ist leer: {good}. Reiß die Werke dort ab und baue auf dem nächsten Feld.', { good }), 4200, false, true);
    }
    if (state.stats.regrow && !regrowSeen.has(state)) {
      regrowSeen.add(state);
      ui.showToast(t('Endlos: Die Felder wachsen nach. Nach jeder Welle +{n} % ihres Vorrats.', { n: Math.round(CONFIG.reserves.endlessRegrow * 100) }), 4200, false, true);
    }
  }
  // SL-052: one toast when a saboteur cuts a link (per state object).
  const cutsNow = state.stats.cuts ?? 0;
  if (cutsNow > (cutsSeen.get(state) ?? cutsNow)) {
    ui.showToast(t('Ein Saboteur hat eine Verbindung gekappt. Sie trägt {n} s lang nichts.', { n: CONFIG.enemies.saboteur.saboteur.cut }), 4200, false, true);
  }
  cutsSeen.set(state, cutsNow);
  // SL-052 Sappeur: one toast when a sapper jams a depot (per state object).
  const jamsNow = state.stats.jams ?? 0;
  if (jamsNow > (jamsSeen.get(state) ?? jamsNow)) {
    ui.showToast(t('Ein Sappeur hat ein Depot lahmgelegt. Es gibt {n} s lang nichts weiter.', { n: CONFIG.enemies.sapper.sapper.jam }), 4200, false, true);
  }
  jamsSeen.set(state, jamsNow);
  // SL-052 Störsender: one toast when a jammer slows the first carrier of a match.
  const slowNow = state.stats.jammed ?? 0;
  if (slowNow > 0 && (slowSeen.get(state) ?? slowNow) === 0) {
    ui.showToast(t('Ein Störsender hält deine Träger an. Im violetten Kreis stehen sie still, bis er weiterzieht oder fällt.'), 4200, false, true);
  }
  slowSeen.set(state, slowNow);
  // SL-053 probe: one toast at the first rank-up of a match (the map shows every later one with ring and word).
  const ranksNow = state.stats.rankUps ?? 0;
  if (ranksNow > 0 && (ranksSeen.get(state) ?? ranksNow) === 0) {
    ui.showToast(t('Rang I: Dieser Turm hat {n} Gegner besiegt und macht jetzt +{p} % Schaden. Reißt du ihn ab, ist der Rang verloren.',
      { n: CONFIG.veterans.ranks[0], p: Math.round(CONFIG.veterans.damage * 100) }), 4200, false, true);
  }
  ranksSeen.set(state, ranksNow);
  // Map 12 „Eisgang“: one toast when the ice breaks (the network view shows the gaps that it left).
  const thawNow = !!state.thawed;
  if (thawNow && thawSeen.get(state) === false && thawChoice(state) && !ui.isModalOpen()) {
    openThaw(); // a bank lost its way: the card with both ways tells the break itself
  } else if (thawNow && thawSeen.get(state) === false) {
    const n = state.stats.thawLinks ?? 0;
    ui.showToast(n > 1 ? t('Das Eis ist gebrochen: {n} Wege über den Fluss sind weg. Nur die Brücken führen hinüber.', { n })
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
    ui.showToast(caught
      ? t('Trosswagen gefallen: Beute ins HQ. Die nächste Welle hat −{p} % Lebenspunkte.', { p })
      : t('Ein Trosswagen ist durchgekommen. Die nächste Welle hat +{p} % Lebenspunkte.', { p }), 4200, false, true);
  }
  convoySeen.set(state, cv);
  ui.setTool(tool, state.gold, unlockedSet(), availableCache, tool ? toolBalance(tool) : null, limitsView(), pricesOf(state));
  ui.setChainPlan(chainPlanView());
  ui.setInfo(infoModel());
  revealSelection();
  const boss = updateBossBar();
  if (boss) bossEntrance(boss);
  updateBanner(!!boss);
  updateTutorial();

  ui.setWaveDim(tutorialActive() && waveDimmed(meta.tutorial));
  // QA 2026-12-02 (Kohlental W6): 2×/3× speeds up the waves, the build phase runs at 1× (simSpeed).
  const capped = simSpeed(speed, state.phase, CONFIG.sim.buildSpeedMax) !== speed;
  ui.setSpeedCap(capped ? CONFIG.sim.buildSpeedMax : null);
  // Clean-Pass 2026-12-03 (QA): the note shows once per player (meta), never again on top of other cards.
  // U6 (03.12.): not while a card is open (stage card, wave report, boss card) – the note waits for a free moment.
  updatePanHint();
  updateRest(performance.now());
  if (capped && !meta.tipsSeen.buildSpeed && !ui.isModalOpen() && !ui.cardOpen() && !tutorialActive() && performance.now() >= quietUntil) {
    meta.tipsSeen.buildSpeed = true;
    saver.saveMeta(meta);
    ui.showToast(CONFIG.sim.buildSpeedNote.replace('{n}', speed), 3600, false, true, 'build');
  }
  if (state.phase === 'build') {
    const bonus = earlyBonus(state);
    // CEO Erstspieler-Pass 03.12. (Fachwörter): „wartet auf dich“ instead of „Countdown steht“.
    const when = state.hold ? t('wartet auf dich') : t('sonst in {time}', { time: formatTime(state.countdown) });
    const call = t('Welle {n} rufen', { n: state.wave + 1 });
    const news = ui.waitingTitle(); // QA 2026-12-01: the first tap shows the waiting card
    if (tutorialActive() && waveLocked(meta.tutorial, state.phase)) ui.setWave(call, lockText(meta.tutorial).sub, true, false);
    else if (news) ui.setWave(news, t('Zuerst lesen ›'), true, true);
    else ui.setWave(call, t('+{gold} Gold · {when}', { gold: fmt(bonus), when }), true, !state.hold && state.countdown < 10, null, callCost(nextForecast()));
    const piers = getMap(state.mapId).piers;
    noteFire();
    ui.setPreview(t('Welle {n}', { n: state.wave + 1 }), freshMarked(wavePreview(state.wave + 1, piers ? piers.length : 1, state)), piers ? piers.map((p) => p.short) : null, strengthRatio(state.wave + 1, state), advise() ? coverView() : plainCover(coverView()), countChange(state.wave + 1, state), withJump(supplyPreview(state)), steerPreview(state));
  } else if (state.phase === 'wave') {
    // Spielgefühl (v0.46.0): the bar fills as the wave melts; a tap shows the enemy closest to the gate.
    const p = waveProgress(state);
    const front = p.left > state.spawnQueue.length;
    // Clean-Pass 2026-12-03 (CEO 3): the wave number stands once, in the top bar – the button shows what is left.
    ui.setWave(p.left === 1 ? t('1 Gegner übrig') : t('{n} Gegner übrig', { n: p.left }), front ? WAVE_RUN.show : WAVE_RUN.coming, front, false, p.share);
    ui.setPreview(null, null);
  } else {
    ui.setWave(t('Statistik zeigen'), '', true, false);
    ui.setPreview(null, null);
  }

  ui.setWaveRunning(state.phase === 'wave'); // QA 2026-11-30: stage cards only in the build phase
  if (state.phase !== prevPhase) {
    if (state.phase === 'wave') {
      const names = wavePreview(state.wave, 1, state).map((p) => CONFIG.enemies[p.type].name).join(' · ');
      ui.foldReport(); // QA: the path entrance is free when the wave starts
      waveStartAt = performance.now() / 1000;
      heldReport(); // R1: called before the moment was over – the report comes now (folded, as always)
      if (held) held.gold = 0; // the counter jumps to its value
      // QA 07.12.: a build-phase message (tempo note) no longer holds; the call bonus is the banner's second part.
      ui.dropToasts('build');
      const bonus = callBonus ? ` · ${t('+{n} Gold fürs frühe Rufen', { n: fmt(callBonus) })}` : '';
      callBonus = 0;
      ui.showBanner(t('Welle {n}', { n: state.wave }), `${names}${bonus}`, CONFIG.anim.bannerSeconds * 1000);
    }
    if (state.phase === 'build' && prevPhase === 'wave') {
      // SL-024: wave report instead of a short toast (not during the tutorial – it has its own cards).
      const rep = waveReport(state);
      const starLost = starWatch.lostWave === state.wave; // QA 2026-12-02: the report names the lost star
      const h = state.stats.history;
      const homesBefore = homeCount(h.slice(0, -1), startLives(state), waveCount(state)); // R2: the newest home comes with the coins
      const report = () => {
        if (rep && !tutorialActive()) {
          const home = homeProgress(h, startLives(state), waveCount(state)); // QA-Spaß 09.12.: way to the next home
          ui.showWaveReport({ ...rep, starLost, total: state.endless ? rep.series.length : waveCount(state), topName: rep.top ? def(rep.top.type).name : '', dryText: dryText(rep.dry), home: { ...home, fresh: home.n > homesBefore } });
        } else if (rep?.lost) ui.showToast(t('Welle {n} überstanden · −{lost} ♥', { n: state.wave, lost: rep.lost }) + (starLost ? t(' · ★ Leben-Stern verloren') : ''), 3200, true, true); // QA: losses never read like a success
        else ui.showToast(t('Welle {n} geschafft · +{gold} Gold', { n: state.wave, gold: state.lastBonus }) + (rep && rep.clean >= CONFIG.stats.cleanStreak ? t(' · ✓ {n} ohne Verlust', { n: rep.clean }) : ''), 2600, false, true);
      };
      // ART R1: the map shows the held wave first (light, flag, coins); report and chip come after it, never over it.
      held = { of: state, at: performance.now() / 1000, plan: heldPlan(state, getNetwork(state)), gold: state.lastBonus, coins: false, report, homesBefore };
      if (state.endless) updateRecord(); // endless: every survived wave counts for the record
      announceBoss();
      ui.releaseUnlock();
    }
    prevPhase = state.phase;
  }
  // Gesellschafter 07.12. „Meilensteine in den Hintergrund“: an open offer waits as a button, the match runs on.
  ui.setMilestoneChip(state.milestoneOffer && !isOver(state) ? fill(CONFIG.milestones.chip, { n: state.milestoneOffer.wave }) : null);
  // QA 2026-11-30: never over the main menu (a lost save opens with the menu, "Letzte Partie ansehen" shows it).
  if (isOver(state) && !endShown && !ui.isModalOpen() && !ui.isTitleOpen()) {
    endShown = true;
    saver.save(state);
    updateRecord();
    openEndScreen();
  }
}

/** SL-071: one row of milestoneDelta as text („Gold 685 → 1.085“). */
function milestoneLine(d) {
  const v = { a: fmt(d.from), b: fmt(d.to), n: d.n, w: d.wave };
  switch (d.kind) {
    case 'lives': return t('♥ {a} → {b} nach Welle {w}', v);
    case 'gold': return t('Gold {a} → {b}', v);
    case 'bossFp': return d.wave ? t('FP {a} → {b} ab Welle {w}', v) : t('FP {a} → {b} je Boss', v);
    case 'depotCost': return t('{n} Depots · nächstes {a} → {b} Gold', v);
    case 'buildTime': return t('Bauphase {a} → {b} s', v);
    case 'waveGold': return t('Gold je Welle {a} → {b}', v);
    case 'extraction': return t('{n} Werke: {a} → {b} Güter/min', { ...v, a: fmtNum(d.from), b: fmtNum(d.to) });
    case 'bossHp': return t('Boss-LP {a} → {b} (Welle {w})', v);
    case 'enemySpeed': return t('Zeit im Turmfeuer {a} → {b} s', { a: fmtNum(Math.round(d.from * 10) / 10), b: fmtNum(Math.round(d.to * 10) / 10) });
    default: return '';
  }
}

/** QA 2026-12-05 (map 12): give up the bank the thaw cut off (all stranded buildings, with refund). */
function abandonBank() {
  const r = dispatch({ type: 'abandon' });
  if (r.ok) { ui.showToast(t('Ufer aufgegeben: {n} Gebäude, +{g} Gold', { n: r.n, g: fmt(r.refund) })); selectedId = null; }
}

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
function thawDefence(c, give, goldAfter) {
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
 */
function openThaw() {
  const c = thawChoice(state);
  if (!c) return;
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
    defense: c.idle || !c.found ? [] : thawDefence(c, false, gold - c.cost),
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
    defense: thawDefence(c, true, gold + c.refund),
  };
  const first = state.buildings.find((b) => !depotStats(b) && gapFor(state, b)?.ashore) ?? null;
  ui.openThaw({
    title: t('Das Eis ist gebrochen'),
    now: t('♥ {lives} · {gold} Gold', { lives: state.lives, gold: fmt(gold) }),
    text: c.n === 1 ? t('1 Gebäude am anderen Ufer hat keinen Weg mehr zum HQ. Baue den Weg neu oder gib das Ufer auf.')
      : t('{n} Gebäude am anderen Ufer haben keinen Weg mehr zum HQ. Baue den Weg neu oder gib das Ufer auf.', { n: c.n }),
    later: t('Später entscheiden'),
    way, give,
  }, () => fixGap(first?.id ?? null), abandonBank);
}

/** SLC-019: the milestone window – 3 bonuses with their price, the ones taken so far below. */
function openMilestone() {
  const M = CONFIG.milestones;
  const o = state.milestoneOffer;
  const names = (state.milestones ?? []).map((id) => M.pool[id]?.name ?? id);
  ui.openMilestone({
    title: fill(M.title, { n: o.wave }), text: M.text, taken: names.length ? fill(M.taken, { list: names.join(', ') }) : '',
    // SL-071: the numbers of this match under the window title and on every card (before → after).
    now: t('♥ {lives} · {gold} Gold · {depots} Depots · {fp} FP', { lives: state.lives, gold: fmt(state.gold),
      depots: state.buildings.filter((b) => b.type === 'depot').length, fp: fmt(Math.floor(state.fp)) }),
    cards: o.ids.map((id) => {
      const rows = milestoneDelta(state, id).map((d) => [milestoneLine(d), d.good]);
      return { id, icon: M.pool[id].icon, art: M.pool[id].art, name: M.pool[id].name, plus: M.pool[id].plus, minus: M.pool[id].minus,
        plusNow: rows.filter((r) => r[1]).map((r) => r[0]), minusNow: rows.filter((r) => !r[1]).map((r) => r[0]) };
    }),
  }, (id) => {
    const r = dispatch({ type: 'milestone', id });
    if (r?.ok) ui.showToast(t('Meilenstein: {name} – {plus}', { name: M.pool[id].name, plus: M.pool[id].plus }), 3200);
  });
}

// Spielgefühl 2026-12-01: the preview marks enemy types the match has not met yet („neu“). Cached per wave.
let freshOf = null;
let freshWave = -1;
let freshList = [];
let surgeList = [];
function freshMarked(items) {
  if (freshOf !== state || freshWave !== state.wave) {
    freshOf = state; freshWave = state.wave; freshList = newEnemyTypes(state.wave + 1, state);
    surgeList = surgeTypes(state.wave + 1, state); // Ernte 08.12.: a known type in far greater numbers („mehr“)
  }
  // Clean-Pass 2026-12-03 (QA): the new type carries its one line (traits + counter) – no tip card any more.
  // QA 2026-12-03: the counter only with a forecast loss and never in the tutorial (one advice, not two).
  // SL-042: a proven fire step in the preview is the one advice – the line then names no own counter.
  const dry = !!(fc.shown && fc.shown.wave === state.wave + 1 && !fc.shown.ok);
  const advise = enemyAdvise(tutorialActive(), forecastLoss(state), duelAdvice(), !!learnBlock(state, 'upgrade'), dry);
  for (const it of items) {
    if (freshList.includes(it.type)) it.fresh = true;
    else if (surgeList.includes(it.type)) it.surge = true;
    else continue;
    it.line = threatLine(state, it.type, advise);
  }
  return items;
}

// SL-024 part 2: after a defeat the map shows where the front broke and why (src/sim/breach.js).
let breach = null; // { of: state, ...breachReport }
/** QA 2026-12-02 (Kohlental W13): measured demand of the lost wave (last forecast of this wave), or null. */
function lostWaveNeeds() {
  return fc.last?.of === state && fc.last.wave === state.wave ? fc.last.needs : null;
}

function breachView() {
  if (state.phase !== 'lost') return null;
  if (breach?.of !== state) {
    const fire = fireNote?.of === state && fireNote.wave === state.wave ? fireNote : null;
    // POLISH 1.1: the gold plan of the preview, when that gold was still idle at the defeat.
    const gold = goldNote?.of === state && goldNote.wave === state.wave && state.gold >= goldNote.cost * CONFIG.goldPlan.idleShare ? goldNote : null;
    // QA 07.12. (Kohlental W14): the slow step of the preview (more factories saved no life) comes back here.
    const slow = !fire && slowNote?.of === state && slowNote.wave === state.wave ? slowNote.step : null;
    const report = breachStep(state, breachReport(state, lostWaveNeeds()));
    breach = { of: state, ...breachGold(breachFire(slow ? breachSlow(state, report, slow) : report, fire), gold) };
  }
  return breach;
}

/** Camera to the gate where the front broke (end screen "Karte ansehen" after a defeat). */
function lookAtBreach() {
  const b = breachView();
  if (!b) return;
  const g = b.gate; // SL-032 map 5: the gate of the front that broke
  const k = CONFIG.alarm.gateView;
  glideTo({ x: b.gate.x * T - g.dx * k * cam.viewW / cam.zoom, y: b.gate.y * T - g.dy * k * cam.viewH / cam.zoom, zoom: cam.zoom });
}

// SLC-003.2: best points of this map and difficulty before the match (endless writes the record every wave).
let pointsFrom = null; // { of: state, points }
function pointsBefore() {
  if (pointsFrom?.of !== state) pointsFrom = { of: state, points: pointsOf(recordOf(meta.best, state.mapId, level(state.difficulty).id)) };
  return pointsFrom.points;
}

/** End-stage points: { points, factor, best (before the match, null = first match), isNew }. */
function scoreView() {
  const points = scoreOf(state);
  const best = pointsBefore();
  return { points, factor: scoreFactor(state.modifiers), best, isNew: best !== null && points > best };
}

/** Best result on this map so far (src/records.js); the end stage shows the points record (scoreView). */
function updateRecord() {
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
  const m = summarize(state);
  const b = breachView();
  if (m.idle && b?.offNet) m.idle = idleGold(state.gold, state.lives, m.startLives, crossbowRoom(state), true);
  // QA 2026-12-02 (Kohlental W13): too little ammo → the gold line names the factories of the reason, not crossbows.
  if (m.idle && b?.reason === 'ammo' && b.fix) m.idle = { ...m.idle, fix: b.fix };
  return m;
}

function openEndScreen() {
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
      closeTitle();
      tool = null;
      ghost = null;
      selectedId = null;
      netOverlay = false;
      ui.setEndMap(true);
      if (state.phase === 'lost') lookAtBreach();
    },
    onEndless: endlessOffered(state) ? startEndless : null,
    onRetry: state.phase === 'lost' && !state.endless ? retryMap : null,
    replay: replayView(),
    next: nextView(),
  });
}

/** ART H3.1: stars of the map after a defeat ({ challenge, need }), null for endless and victories. */
function lostSlots() {
  if (state.phase !== 'lost' || state.endless) return null;
  const c = challengeOf(state);
  return { challenge: c ? challengeText(c) : null, need: livesForStar(level(state.difficulty).lives) };
}

/** After a victory: the next campaign map as a button with preview, idea and challenge (null if none). */
function nextView() {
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
 * { label, start } or null (all stars, endless or no victory).
 */
function replayView() {
  if (state.phase !== 'won' || state.endless || !endStars) return null;
  const open = openStars(endStars.marks, !!endStars.challenge);
  if (!open.length) return null;
  const { need, challenge } = endStars; // copied: newGame() clears endStars
  const goals = open.map((k) => (k === 'lives' ? `Sieg mit mindestens ${need} Leben` : challenge));
  // Short on the button (the end screen has up to 5 buttons), the full goal in the toast of the new match.
  const label = goals.length > 1 ? `${goals.length} Sterne offen` : open[0] === 'lives' ? `★ mit ${need} Leben` : `★ ${challenge}`;
  const mapId = state.mapId;
  const difficulty = state.difficulty;
  return {
    label,
    start: () => {
      newGame(false, mapId, difficulty);
      ui.showToast(t('Ziel dieser Partie: {list}', { list: goals.map((g) => `★ ${g}`).join(' · ') }), CONFIG.stats.retryTipSeconds * 1000);
    },
  };
}

/** QA 2026-11-30: "Nochmal" after a defeat – same map, same difficulty, with the advice of the lost match. */
function retryMap() {
  const b = breachView();
  const advice = b ? t('Letzte Partie · {title}. {text}', { title: b.title, text: b.text }) : summarize(state).tip;
  newGame(false, state.mapId, state.difficulty);
  if (advice) ui.showToast(advice, CONFIG.stats.retryTipSeconds * 1000);
}

/** "Weiterspielen (Endlos)" after the victory (SL-013): the waves go on until the lives run out. */
function startEndless() {
  endlessFrom = null;
  const base = endlessBase(); // read before the first endless wave counts for the record
  const r = dispatch({ type: 'endless' });
  if (!r.ok) return;
  closeTitle();
  endShown = false;
  prevPhase = state.phase;
  saver.save(state);
  // QA 2026-12-03: the endless toast stays; the build tempo note waits until it is gone.
  quietUntil = performance.now() + CONFIG.anim.endlessToastSeconds * 1000;
  ui.showToast(CONFIG.campaign.endlessGoal.toast.replace('{n}', String(base)), CONFIG.anim.endlessToastSeconds * 1000, false, true);
}

const loop = createLoop({
  tickRate: CONFIG.sim.tickRate,
  getSpeed: () => simSpeed(speed, state.phase, CONFIG.sim.buildSpeedMax),
  update: (dt) => {
    const t0 = devOn ? performance.now() : 0;
    step(state, dt);
    if (devOn) perf.simMs += performance.now() - t0;
  },
  onError: (e) => handleCrash(e),
  render: () => {
    const t0 = performance.now();
    if (devOn) devFrame(t0);
    // ART H2.5: the chapter picture covers the menu – no match and no showcase behind it (less load in the menu).
    ui.tickToasts(); // U6: one toast at a time, the next one when its turn comes
    if (ui.titleStageReady()) { ui.tickTitle(t0 / 1000); return; }
    const show = showcaseFrame(t0 / 1000);
    if (ui.isTitleOpen()) { if (!show) driftCamera(t0 / 1000); ui.tickTitle(t0 / 1000); } else stepGlide(t0 / 1000);
    updateValidGrid();
    updateSuggestions();
    updateSupply(t0 / 1000);
    updateSoon(t0 / 1000);
    updateCover(t0 / 1000);
    updateForecast(t0 / 1000);
    updateUI();
    refreshGhost();
    ui.setConfirm(confirmSpot());
    toolFit();
    if (show) renderer.draw(show, cam, { showNet: false, fields: false, time: show.time, now: performance.now() / 1000 });
    else {
      const netShown = !!tool || netOverlay || performance.now() < netPeekUntil;
      // Probe views draw inside renderer.draw in their ART layer (A „Ebenen“): under the warnings.
      const now = performance.now() / 1000;
      frameNow = now;
      probeLayers.carts = waysDrawCarriers(state) ? drawCartsLayer : null;
      const sinceHeld = held?.of === state ? now - held.at : null;
      const flag = flagPose(state.phase, sinceHeld, now - waveStartAt);
      flagPhase += Math.min(0.1, Math.max(0, now - flagLast)) * flag.flutter * (speed ? 1 : 0); // stands still in a pause
      flagLast = now;
      renderer.draw(state, cam, { flag: flag.lift, flagPhase, arrows: arrowLoud(state.phase, sinceHeld, now - waveStartAt), homes: homesNow(now), valid: validGrid, showNet: netShown, selectedId, tool, ghost, plan: shownPlan()?.steps ?? null, suggest, supply, wayGain: wayView(), breach: breachView(), breachPlate: !ui.isModalOpen(), front: front.shown, cover: cover.shown, dry: dryMarkView(now), gaps: netGaps(state), gapStar: gapCostsStar(state), labelBox: gapLabelBox(), soon, signRoutes: entrySigned, avoid: labelAvoid, speed, time: state.time, now, layers: probeLayers });
    }
    if (devOn) perf.renderMs = perf.renderMs * 0.9 + (performance.now() - t0) * 0.1;
  },
});
// Probe views in the layers of render.js (one object, no allocation per frame; frameNow is set before each draw).
let frameNow = 0;
function drawCartsLayer(c) {
  drawWayCarts(c, state, T, cam.zoom, frameNow); // SL-054: carts and trains replace the plain carriers
}
const probeLayers = {
  towers: (c) => {
    drawBonds(c, state, T, cam.zoom, tool && ghost ? ghost : null); // SL-053: Verbund brackets (+ the ghost's, dashed)
    drawVeterans(c, state, T, cam.zoom); // SL-053: veteran chevrons and rank-up
    drawNetAims(c, state, T, cam.zoom); // QA-Spaß 05.12.: towers on target mode „Netz“ carry a violet antenna
  },
  carts: null,
  smoke: (c) => {
    drawFactories(c, state, T, cam.zoom, frameNow); // SL-054 slice 2: factory lights and smoke
    // ART R1: the Feierabend-Welle over the network (only in the build phase right after the hold)
    if (held?.plan && held.of === state && state.phase === 'build' && !drawHeld(c, held.plan, frameNow - held.at, T, cam.zoom, CONFIG.dayPlate.includes(state.mapId))) held.plan = null;
  },
  foes: (c) => drawNetFoes(c, state, T, cam.zoom, frameNow, threatAim(), threatDepot(), threatJam()), // SL-052
  marks: (c) => {
    drawSlopeFlash(c, getMap(state.mapId).slopes, T, slopeFlashStrength(frameNow - slopeFlashAt));
    if (jumpPop && state.phase === 'build') drawJumpPop(c, jumpPop, T, cam.zoom, frameNow); // Ernte 07.12.: „+5 ♥“
  },
};
// Spaß-Tor (CEO 04.12.): a probe link (?probe=<map id>) starts that map on the menu level, also before the campaign
// opens it – Mauritz tests a probe in 10 minutes without playing the maps before it. A running match asks first.
function startProbe(id) {
  if (!id || !CONFIG.maps[id]) return;
  const running = !isOver(state) && (state.wave > 0 || state.buildings.length > 1);
  const go = () => newGame(false, id, menuDifficulty(meta));
  if (running && state.mapId === id) closeTitle();
  else if (running) ui.openProbe(mapName(id), go);
  else go();
}
loop.start();

// QA 07.12. (Frostsee W15 nach Laden): a loaded match starts in its start view (free of the HUD), not at the bare
// map camera – „Weiterspielen“ restores this view.
resetCamera();
camFresh = true;
// SL-020: the game always starts in the main menu (a probe link closes it again).
openTitle();
{
  const url = new URL(location.href);
  const probe = url.searchParams.get(CONFIG.settings.probeParam);
  if (probe) {
    url.searchParams.delete(CONFIG.settings.probeParam); // a reload goes on with the match, it never starts it again
    history.replaceState(null, '', url);
    startProbe(probe);
  }
}

// Boot screen (index.html): fade out after the first frame is drawn, so the start never flickers.
requestAnimationFrame(() => requestAnimationFrame(() => {
  const boot = document.getElementById('boot');
  if (!boot) return;
  if (LANG !== 'de') document.documentElement.lang = LANG;
  boot.classList.add('done');
  setTimeout(() => boot.remove(), CONFIG.anim.bootFadeMs);
}));

/** Developer overlay: smoothed FPS / frame time, simulation and render cost, entity counts. */
function devFrame(now) {
  if (perf.lastFrame) {
    const ms = now - perf.lastFrame;
    perf.frameMs = perf.frameMs * 0.9 + ms * 0.1;
    perf.fps = 1000 / Math.max(1, perf.frameMs);
  }
  perf.lastFrame = now;
  const sim = perf.simMs;
  perf.simMs = 0;
  perf.simAvg = (perf.simAvg ?? 0) * 0.9 + sim * 0.1;
  if (now - perf.lastText < 500) return;
  perf.lastText = now;
  const f = (n) => n.toFixed(1).replace('.', ',');
  ui.setDev(`FPS ${Math.round(perf.fps)} · Frame ${f(perf.frameMs)} ms\nSimulation ${f(perf.simAvg)} ms · Zeichnen ${f(perf.renderMs)} ms\n`
    + `Gegner ${state.enemies.length} · Lieferungen ${state.carriers.length} · Effekte ${state.fx.length} · Teile ${fxAlive() + puffsAlive()}\n`
    + `Granaten ${state.shells.length} · Minen ${state.mines.length} · Pfützen ${state.puddles.length} · Gebäude ${state.buildings.length}`);
}

// Autosave (with backup slot) + save and pause when the app goes to the background (iPad).
function autosave() {
  if (!crashed) saver.save(state);
}
setInterval(autosave, CONFIG.save.autosaveSeconds * 1000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  autosave();
  if (speed !== 0 && !ui.isModalOpen()) { speed = 0; ui.setSpeed(speed); ui.showToast(CONFIG.sim.pausedNote, 3500); }
});

// --- Global error handling (STANDARDS §2) -----------------------------------------
function handleCrash(err) {
  console.warn('Unerwarteter Fehler', err);
  if (crashed || harmless(err)) return;
  crashed = true;
  speed = 0;
  ui.setSpeed(speed);
  ui.openError(
    () => { crashed = false; speed = 1; ui.setSpeed(speed); },
    () => {
      crashed = false;
      const saved = saver.load();
      if (saved) { state = saved; flow.reset(); ui.clearReport(); endShown = false; prevPhase = state.phase; selectedId = null; tool = null; ui.showToast(t('Letzter Stand geladen')); }
      else ui.showToast(t('Kein gespeicherter Stand gefunden'));
      speed = 1;
      ui.setSpeed(speed);
    },
    crashText(err, GAME.version),
  );
}
window.addEventListener('error', (e) => handleCrash(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => handleCrash(e.reason));

// Debug/smoke hook (used by scripts/smoke.mjs). Keep side-effect free for players.
window.__game = {
  get state() { return state; }, dispatch, cam,
  // QA scripts: start a map without the tutorial and pick a build tool as a player would.
  start: (mapId, difficulty) => newGame(false, mapId, difficulty),
  pick: (type) => { tool = type; ghost = null; selectedId = null; },
  // Art checks: open the panel of a building (panel height at 1180×820).
  select: (id) => { tool = null; ghost = null; selectedId = id; },
  // U9 „Karte frei“ (tests/hud-cover.mjs): path tiles of the map in the current view under a HUD element.
  hudCover: () => hudCover(),
  // POLISH 2 (tests/tap-cover.mjs): the screen point of a tile centre (CSS px) and a toast as the game shows it.
  tileAt: (c, r) => { const p = worldToScreen(cam, (c + 0.5) * T, (r + 0.5) * T); return [p.x, p.y]; },
  toast: (text, soft = false) => ui.showToast(text, 2500, false, soft),
  // POLISH 2 „Schilder“ (tests/sign-cover.mjs): canvas labels of the last frame (screen rects), live enemies on screen,
  // and whether a screen rect covers the centre of a path tile.
  labels: () => renderer.labels,
  foes: () => state.enemies.filter((e) => e.hp > 0).map((e) => { const p = worldToScreen(cam, e.x * T, e.y * T); return [p.x, p.y]; }),
  pathUnder: (r) => {
    const map = getMap(state.mapId);
    const a = screenToWorld(cam, r.left, r.top);
    const b = screenToWorld(cam, r.right, r.bottom);
    for (let row = Math.max(0, Math.floor(a.y / T)); row <= Math.min(map.rows - 1, Math.floor(b.y / T)); row++) {
      for (let c = Math.max(0, Math.floor(a.x / T)); c <= Math.min(map.cols - 1, Math.floor(b.x / T)); c++) {
        const x = (c + 0.5) * T;
        const y = (row + 0.5) * T;
        if (x > a.x && x < b.x && y > a.y && y < b.y && map.terrain[row * map.cols + c] === TERRAIN.path) return true;
      }
    }
    return false;
  },
};
// Scripted smoke run: a small working defence, then fast-forward into wave 1.
window.__smoke = () => {
  closeTitle(); // the scripted run plays the match behind the main menu
  if (state.buildings.length === 1 && state.wave === 0) {
    for (const [building, col, row] of [['sawmill', 11, 7], ['boltshop', 10, 9], ['crossbow', 9, 5], ['crossbow', 8, 10], ['crossbow', 7, 6]]) {
      dispatch({ type: 'build', building, col, row });
    }
    dispatch({ type: 'startWave' });
    const dt = 1 / CONFIG.sim.tickRate;
    for (let i = 0; i < 22 * CONFIG.sim.tickRate; i++) step(state, dt);
    selectedId = state.buildings.find((b) => b.type === 'crossbow')?.id ?? null;
  }
};

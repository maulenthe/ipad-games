// Wiring: state <-> loop <-> input <-> render <-> UI <-> save.
import { offscreenAttacks } from './attack-view.js';
import { CONFIG, GAME } from './config.js';
import { enemyInfo } from './sim/enemy-info.js';
import { newLosses } from './sim/night-events.js';
import { createState, easeLapse, step, timeLapse } from './sim/state.js';
import { rememberPositions } from './motion.js';
import { applyAction, planWallPath } from './sim/actions.js';
import { buildCostOf } from './sim/rules.js';
import { runForecast, startForecast } from './sim/night-forecast.js';
import { morningChoice, sideName } from './sim/morning-choice.js';
import { keepAt, keepStage } from './sim/keep.js';
import { morningIncome } from './sim/day.js';
import { councilAfter } from './sim/council.js';
import { nightTap } from './sim/night-tap.js';
import { nightViewBounds, pointOnPath } from './sim/map.js';
import { createLoop } from './engine/loop.js';
import { attachInput, LONG_PRESS_MS } from './engine/input.js';
import { beginDraft, draftPoints, holdDraft, moveDraft } from './wall-draft.js';
import { distToSegment } from './sim/detour.js';
import { createCamera, setViewport, fitBounds, screenToWorld, worldToScreen, dragBy, settleCamera, zoomAt, clampCamera, panToShow } from './engine/camera.js';
import { fogBounds } from './fog.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { createUI } from './ui.js';
import { applyCssTheme } from './theme.js';

import { inspectSite, slotAtPoint, villageSite } from './sim/placement.js';
import { siteBonus, terrainOf } from './sim/terrain.js';
import { buildingEffect, closeLeak, openEnd, planWallLine, secureWallLine, suggestWallLine, wallEffect } from './sim/wall-line.js';
import { detourCorner } from './sim/detour.js';
import { fortress } from './sim/fortress.js';
import { closesRing, leadLine, planRing, ringChoices } from './sim/ring-plan.js';
import { pairDots, pairSpots, placementLinks } from './sim/synergies.js';
import { exposedTo } from './sim/exposure.js';
import { lastNight, registerResult } from './sim/campaign.js';
import { STEPS, TALK, guideStep, guideAllows, guideMark, guideWall, stepBuilding, wallCrossesAttack, campaignUnlocked, findSite, firstTip, dueTip, roadFront } from './guide.js';
import { TEXT, buildingName } from './texts.js';
import { onRuinColumn } from './village-props.js';

applyCssTheme();

const canvas = document.getElementById('game');
document.querySelector('.rotate-hint').append(TEXT.rotate);
const saver = createSaver(GAME.slug);
const loaded = saver.load();
let state = loaded ?? createState(undefined, 'normal', 'short');
let started = Boolean(loaded);
// What outlives a game: is the introduction done, which talk steps and tips are read, stars per map, crashes in a row.
const meta = saver.loadMeta({ guided: false, runs: 0, seen: [], talk: {}, records: {}, crash: 0 });
if ('step' in meta) { // from before v0.156: whoever has played knows the game
  meta.guided ||= meta.step >= 5 || started; meta.runs ||= 1;
  delete meta.step; delete meta.tips;
}
if (![1, 2, 3].includes(meta.pace)) meta.pace = 1; // the pace of the night the player chose last
// A save that broke the game twice in a row without one finished phase is dropped: a new village instead of the same error again.
let notice = saver.broken ? TEXT.error.fresh : '';
if (loaded && meta.crash >= 2) { saver.clear(); state = createState(undefined, 'normal', 'short'); started = false; meta.crash = 0; notice = TEXT.error.fresh; }
if (loaded && registerResult(meta, loaded)) saver.saveMeta(meta);

// --- The introduction (guide.js): its step is read from the game every frame -------------------------------------
const now = () => performance.now() / 1000;
let guideAt = null; // the step shown last
let guideSince = now(); // since when (the player has done nothing right since)
let nudged = false; // shown again, larger
let helped = false; // the game has laid the building or the wall itself
function currentStep() {
  if (meta.guided || !started) return null;
  return guideStep(state, meta.talk, { placing: placement?.slotId === null ? placement.type : null, preview: Boolean(placement?.preview) && !placement.draft });
}
/** The wrong move: the step shows again, larger, with one short sentence. */
function nudge(text) {
  nudged = true;
  guideSince = Math.min(guideSince, now() - CONFIG.guide.nudgeSeconds);
  if (text) ui.showToast(text);
}
function finishGuide() {
  if (meta.guided) return;
  meta.guided = true;
  saver.saveMeta(meta);
}

let speed = 1; // 0 = paused, else `fast`
let fast = 1; // the pace the player chose for the night: 1, 2 or 3
let speedBeforeModal = 1;
let selectedSlot = null;
let placement = null;
let lastPhase = state.phase;

// The view ends in the fog (fog.js): the camera stops before it begins; the map has no bare edge.
const cam = createCamera({
  x: 0, y: 0,
  minZoom: CONFIG.camera.minZoom,
  maxZoom: CONFIG.camera.maxZoom,
  bounds: fogBounds(state.paths),
});
let panning = false; // fingers on the map: the view may be pulled past its bounds and settles after they lift
let frameAt = 0;

/** The village with every side the enemy comes from tonight. */
function fitCamera() {
  const { fitMargin, hudTop, hudBottom } = CONFIG.camera;
  fitBounds(cam, nightViewBounds(state, terrainOf(state)), fitMargin, hudTop, hudBottom);
}

const renderer = createRenderer(canvas);
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.resize(w, h);
  setViewport(cam, w, h);
}
window.addEventListener('resize', () => { resize(); fitCamera(); });
resize();
fitCamera();

function dispatch(action) {
  const step = currentStep();
  if (step && action.type !== 'skipNight') {
    const what = action.type === 'place' ? 'pick:' + action.building : action.type.startsWith('buildWall') ? 'pick:palisade' : action.type;
    // While the introduction only speaks, the one thing to do is „Weiter“.
    if (!guideAllows(step, what)) { nudge(TALK.includes(step) ? TEXT.guide.wrong.talk : what === 'startNight' ? TEXT.guide.wrong.night : TEXT.guide.wrong.build); return { ok: false }; }
  }
  const result = applyAction(state, action);
  if (!result.ok && result.reason) ui.showToast(result.reason);
  return result;
}

function selectSlot(id) {
  selectedSlot = id;
  if (id == null) ui.closeSlot(); else ui.openSlot(state, state.slots[id]);
}

// The map never jumps by itself: when the game moves the view (to a wall it suggests, to the side of tonight's attack), the view
// glides there, so the player sees where it goes. The finger moves it at once.
const knownLost = new Set(); // ruins the night has already spoken of
let shownX = 0, shownY = 0, glide = null;
function followCamera() { shownX = cam.x; shownY = cam.y; glide = null; }
function glideTo(x, y) { cam.x = x; cam.y = y; clampCamera(cam); }
function glideCamera(dt) {
  if (panning || calm) { followCamera(); return; }
  if (Math.hypot(cam.x - shownX, cam.y - shownY) > CONFIG.camera.glideFrom / cam.zoom) { glide = { x: cam.x, y: cam.y }; cam.x = shownX; cam.y = shownY; }
  if (glide) {
    const k = 1 - Math.exp(-dt * CONFIG.camera.glide);
    cam.x += (glide.x - cam.x) * k; cam.y += (glide.y - cam.y) * k;
    if (Math.hypot(glide.x - cam.x, glide.y - cam.y) < 1) { cam.x = glide.x; cam.y = glide.y; glide = null; }
  }
  shownX = cam.x; shownY = cam.y;
}

function setState(next) {
  placement = null;
  state = next;
  cam.bounds = fogBounds(state.paths);
  lastPhase = state.phase;
  selectSlot(null);
  renderer.reset();
  fitCamera();
  followCamera(); // a new game starts where it is shown
  knownLost.clear(); newLosses(state, knownLost, true);
}

function newGame(difficulty, campaign = 'short', intro = false) {
  if (!campaignUnlocked(meta, campaign)) return;
  started = true;
  notice = '';
  meta.runs += 1;
  saver.saveMeta(meta);
  ui.clearToast();
  // The introduction is the same village every time: its side and its marks are tested.
  setState(createState(intro ? CONFIG.guide.seed : undefined, difficulty, campaign, intro));
  speed = fast = intro ? 1 : meta.pace ?? 1; // the introduction runs at its own pace; otherwise the pace the player chose stays
  ui.setSpeed(speed, fast);
  save();
}
function startIntro() {
  meta.guided = false; meta.talk = {};
  newGame(CONFIG.guide.difficulty, CONFIG.guide.map, true);
}

// --- Stability (STANDARDS §2): pause + friendly screen, no saving of a broken state ---
let errorOpen = false;
function save() { if (started && !errorOpen) saver.save(state); }
function onFatal(err) {
  console.error(err);
  if (errorOpen) return;
  errorOpen = true;
  meta.crash = (meta.crash ?? 0) + 1;
  saver.saveMeta(meta);
  speed = 0;
  ui.setSpeed(speed, fast);
  ui.showError();
}
window.addEventListener('error', (e) => onFatal(e.error || e.message));
window.addEventListener('unhandledrejection', (e) => onFatal(e.reason));
/** The game has come through a whole phase: whatever went wrong before is over. */
function sound() { if (meta.crash) { meta.crash = 0; saver.saveMeta(meta); } }

// A double tap must not buy twice: after a purchase the same spot often shows the next thing to buy (the next level, the next decree,
// "Nacht überspringen" where "Nacht starten" stood). Such a button rests for a moment after it was used.
const rested = {};
let nightAt = -1e9; // when "Nacht starten" was tapped
let nightFrames = 1e9; // pictures drawn since then
function rest(key) {
  const t = performance.now();
  if (t - (rested[key] ?? -1e9) < CONFIG.guide.restMs) return false;
  rested[key] = t;
  return true;
}

const handlers = {
  onPause() { speed = speed ? 0 : fast; ui.setSpeed(speed, fast); },
  onSpeedNext() { fast = fast % 3 + 1; speed = fast; ui.setSpeed(speed, fast); meta.pace = fast; saver.saveMeta(meta); },
  onModal(open) {
    if (open) { speedBeforeModal = speed; speed = 0; } else { speed = speedBeforeModal; guideSince = now(); }
    ui.setSpeed(speed, fast);
  },
  onMenu() { placement = null; selectSlot(null); ui.openPause(); },
  onNewGame: newGame,
  onRestart() { newGame(state.difficulty, state.campaign, state.intro && !meta.guided); },
  onIntro: startIntro,
  sessionInfo: () => {
    const playing = started && (state.phase === 'day' || state.phase === 'night');
    return { started, canResume: playing, playing, lost: state.campaign === 'endless' ? null : state.stats.lost, fresh: !started && !meta.runs, campaign: state.campaign, difficulty: state.difficulty,
      progress: started ? TEXT.pauseSub(TEXT.maps[state.campaign].name, TEXT.hud.nightOf(state.night, lastNight(state))) + (state.intro ? '' : ' · ' + TEXT.difficulty[state.difficulty].name) : '',
      records: meta.records, unlocked: (id) => campaignUnlocked(meta, id), notice };
  },
  onGuideNext() {
    const step = currentStep();
    if (!TALK.includes(step)) return;
    meta.talk[step] = true;
    saver.saveMeta(meta);
  },
  onGuideSkip() { finishGuide(); placement = null; selectSlot(null); fitCamera(); },
  onShowSlot(id) {
    const slot = state.slots[id];
    if (!slot?.building) return;
    cam.x = slot.x; cam.y = slot.y;
    clampCamera(cam);
    selectSlot(id);
  },
  onSecure: secureSide,
  // „Ausbauen“ with a house: the tool opens with a place on a quiet road inside the village; ✓ builds it.
  onGrow(house) {
    if (currentStep()) return;
    // A market: the house to raise opens with its options.
    if (house.kind === 'market') { const slot = state.slots[house.slot]; placement = null; glideTo(slot.x, slot.y); selectSlot(slot.id); return; }
    pickBuilding('house');
    cam.x = house.site.x; cam.y = house.site.y; clampCamera(cam);
    previewAt(house.site);
  },
  // QA 12.12.: the morning report's trail line – the camera goes to the way around the wall, the trail shows stronger.
  onShowTrail(at) {
    cam.x = at.x; cam.y = at.y;
    clampCamera(cam);
    roadFocus = { x: at.x, y: at.y, label: '↷ ' + TEXT.signs.trail, trail: true,
      until: performance.now() / 1000 + CONFIG.trails.showSeconds };
  },
  onPickBuilding(type, slotId = null) {
    const step = currentStep();
    if (step && (slotId !== null || !guideAllows(step, 'pick:' + type))) { nudge(TEXT.guide.wrong.build); return; }
    pickBuilding(type, slotId);
  },
  canCloseRing: () => state.slots.some(s => s.kind === 'wall' && s.building) && !fortress(state).closed,
  onConfirmPlacement() {
    if (!placement?.preview) return;
    const { slotId, type, preview } = placement;
    const drawn = placement.wallLines && !currentStep();
    const action = placement.wallLines ? { type: 'buildWallPath', points: placement.wallPoints }
      : placement.wallLine ? { type: 'buildWallLine', start: placement.wallLine.start, end: placement.wallLine.end }
      : slotId === null
      ? { type: 'place', building: type, x: preview.x, y: preview.y }
      : { type: 'relocate', slot: slotId, x: preview.x, y: preview.y };
    const wasClosed = placement.wallLine && fortress(state).closed;
    // „Ring zeigen“ goes on piece by piece: after ✓ the next piece of the same ring stands ready, until the ring is closed.
    const ringPick = placement.fortress?.lines ? placement.fortress.pick ?? 0 : null;
    const result = dispatch(action);
    if (result.ok) {
      const ring = fortress(state);
      // QA 15.12.: a new wall moves or closes the gap; the old mark goes.
      if (placement.wallLine && roadFocus?.gap) roadFocus = null;
      if (placement.wallLine && !wasClosed && ring.closed) ui.showToast(TEXT.toast.ringClosed(ring.walls.length));
      placement = null;
      // A wall drawn with the finger: stay in the wall tool, the next wall starts right away.
      if (drawn) { pickBuilding('palisade'); ui.showToast(TEXT.toast.wallBuilt(result.cost)); }
      else selectSlot(null); // back to the map and the build bar: the next building or the night
      save();
      if (ringPick !== null && !fortress(state).closed) handlers.onShowFortress(ringPick);
    }
  },
  // ✕ beside a drawn wall: the wall goes, the wall tool stays.
  onCancelWall() {
    if (placement?.type === 'palisade' && placement.slotId === null) pickBuilding('palisade');
    else { placement = null; selectSlot(null); }
  },
  onDemolish(slot) {
    const result = dispatch({ type: 'demolish', slot });
    if (result.ok) { selectSlot(null); ui.showToast(TEXT.toast.demolished(result.refund)); save(); }
  },
  onMainAction() {
    if (state.phase === 'day') {
      if (dispatch({ type: 'startNight' }).ok) {
        nightAt = performance.now(); nightFrames = 0;
        knownLost.clear(); newLosses(state, knownLost, true); // what lies in ruins already is no news tonight
        ui.clearToast(); // a hint of the day does not stay over the night
        placement = null;
        selectSlot(null);
        fitCamera();
        save();
      }
    } else if (state.phase === 'night') {
      // The second tap of a double tap on "Nacht starten" must not skip the night: the night has to have been on screen for a
      // moment and for a few pictures (the first picture of a night can take long; a tap that waited behind it does not count).
      if (performance.now() - nightAt < CONFIG.guide.restMs || nightFrames < CONFIG.guide.restFrames) return;
      if (dispatch({ type: 'skipNight' }).ok) {
        ui.clearToast(); // the morning report opens at once on the phase change
        save();
      }
    } else if (state.phase === 'won' || state.phase === 'lost') {
      ui.showEnd(state);
    }
  },
  onNightReport() { if (state.report && state.phase === 'day') ui.showNightReport(state.report, { state }); },
  onSendSquad: sendSquad,
  onCouncil() {
    selectSlot(null);
    ui.showCouncil(state);
  },
  onBuyDecree(id) {
    if (rest('decree') && dispatch({ type: 'buyDecree', id }).ok) {
      ui.showCouncil(state, councilAfter(state, id));
      ui.showToast(TEXT.council.decided(TEXT.council.nodes[id].name));
      save();
    }
  },
  onErrorContinue() { errorOpen = false; },
  // The last save once more; has it broken the game before, a new village (the title says why).
  onErrorReload() {
    errorOpen = false;
    const again = meta.crash < 2 ? saver.load() : null;
    if (!again) { saver.clear(); started = false; meta.crash = 0; saver.saveMeta(meta); notice = TEXT.error.fresh; }
    setState(again ?? createState(undefined, 'normal', 'short'));
    if (!again) ui.openTitle();
  },
  onUpgrade(slot, path) {
    if (!rest('upgrade')) return;
    const result = dispatch({ type: 'upgrade', slot, path });
    if (result.ok) {
      ui.openSlot(state, state.slots[slot]);
      ui.showToast(TEXT.toast.level(state.slots[slot].building.level));
      save();
    }
  },
  // NK 3.0 point 4: „Ring zeigen“ lays the next wall of the ring as a ghost and marks the gap.
  // NK-157: two rings to choose (cheap and close, or wide round the farms); `pick` switches between them in the sheet.
  onShowFortress(pick = 0) {
    const known = placement?.fortress?.choices;
    placement = null;
    const { closed, walls, gap } = fortress(state);
    if (closed) { ui.showToast(TEXT.toast.ringClosed(walls.length)); return; }
    const choices = known ?? ringChoices(state);
    const plan = choices[pick] ?? planRing(state);
    // QA 15.12.: goal box, sign and ghost wall all point at the same gap.
    // Tonight's side first: where the attackers walk around a wall, the ring starts (not at a gap on a quiet side).
    const tonight = state.wave.attacks.map(({ pathId }) => {
      const road = state.paths[pathId];
      return openEnd(state, pathId)?.corner ?? (road.walls.length ? null : pointOnPath(road, road.length - CONFIG.placement.frontDistance));
    }).find(Boolean);
    const lead = leadLine(plan.lines, tonight ?? gap);
    const first = lead?.line;
    if (plan.gap || first) {
      const at = lead?.at ?? plan.gap;
      if (plan.lines.length) frameRing(plan.lines); else { cam.x = at.x; cam.y = at.y; clampCamera(cam); }
      roadFocus = { x: at.x, y: at.y, label: TEXT.signs.gap, gap: true, until: performance.now() / 1000 + CONFIG.placement.wallLine.markSeconds };
    }
    pickBuilding('palisade');
    if (!first) { ui.showToast(TEXT.toast.overGap); return; }
    // The ghost stands even without the gold (both rings stay to compare); Bestätigen then names the price.
    const line = planWallLine({ ...state, gold: Infinity }, first.start, first.end);
    if (line.reason) { ui.showToast(line.reason); return; }
    Object.assign(placement, { wallLine: line, preview: line.sites[0], detours: line.detours ?? null, closes: line.closes ?? [], links: [],
      fortress: { gates: closesRing(state, line), left: plan.closed ? plan.lines.length : null, cost: plan.cost,
        lines: plan.lines, choices, pick } });
    ui.openPlacement(state, placement);
  },
  onShowKeep() {
    if (currentStep()) return;
    ui.clearToast(); // the sheet stands where a hint may lie
    placement = null;
    selectSlot(null);
    ui.openKeep(state);
  },
  // The keep grows: the view goes to it, the sheet closes, so the player sees the new castle rise.
  onKeepUpgrade() {
    if (!rest('keep') || !dispatch({ type: 'upgradeKeep' }).ok) return;
    selectSlot(null);
    cam.x = 0; cam.y = 0;
    clampCamera(cam);
    const stage = keepStage(state);
    ui.showToast(TEXT.toast.keepGrown(TEXT.stages[stage], TEXT.unlocks[CONFIG.castle.stages[stage].unlock].name), 2600);
    save();
  },
  onRebuild(slot) {
    if (dispatch({ type: 'rebuild', slot }).ok) { ui.openSlot(state, state.slots[slot]); save(); }
  },
  onCloseSlot() { placement = null; selectSlot(null); },
};
const ui = createUI(document.getElementById('ui'), handlers);
if (!state.intro) speed = fast = meta.pace ?? 1; // the chosen pace outlives a reload
ui.setSpeed(speed, fast);

function slotAt(wx, wy) {
  // NK-156: the smoke column over a ruin is a big tap target that opens the ruin (Wiederaufbauen).
  return slotAtPoint(state, wx, wy) ?? state.slots.find(s => onRuinColumn(s, wx, wy)) ?? null;
}

function pickBuilding(type, slotId = null) {
  const spots = pairSpots(state, type, slotId);
  placement = { type, slotId, preview: null, spots, dots: pairDots(state, type, spots, slotId) };
  ui.clearToast(); // the low bar speaks now
  selectSlot(null);
  ui.openPlacement(state, placement);
}

/** The next step on the side the enemy comes from, the same one the card names: a ghost wall across its road, a wall that closes the
 * open end, a tower to upgrade, or a new tower at the wall. */
function secureSide(side) {
  const { pathId } = side;
  const road = state.paths[pathId];
  const { frontDistance, wallLine } = CONFIG.placement;
  const front = pointOnPath(road, road.length - frontDistance);
  const out = pointOnPath(road, road.length - frontDistance - wallLine.markOut);
  const mark = (x, y, label) => { roadFocus = { x, y, label, until: performance.now() / 1000 + wallLine.markSeconds }; };
  const ghost = (plan) => {
    pickBuilding('palisade');
    if (plan.reason) { ui.showToast(plan.reason); return; }
    Object.assign(placement, { wallLine: plan, preview: plan.sites[0], detours: plan.detours ?? null, closes: plan.closes ?? [], links: [] });
    ui.openPlacement(state, placement);
  };
  if (side.step === 'barracks' || side.step === 'tower') {
    // The place the card counted with: a barracks inside the village, a tower behind the wall where it reaches most of the road.
    pickBuilding(side.step === 'tower' ? 'archer' : 'barracks');
    cam.x = side.site.x; cam.y = side.site.y; clampCamera(cam);
    previewAt(side.site);
    return;
  }
  if (side.step === 'upgrade' || side.step === 'rebuild') {
    const slot = state.slots[side.slot];
    cam.x = slot.x; cam.y = slot.y; clampCamera(cam);
    placement = null;
    selectSlot(slot.id);
    return;
  }
  if (side.step === 'close') {
    const open = openEnd(state, pathId);
    const plan = closeLeak(state, pathId);
    if (open && plan) {
      cam.x = (open.end.x + plan.end.x) / 2; cam.y = (open.end.y + plan.end.y) / 2; clampCamera(cam);
      mark(open.corner.x, open.corner.y, TEXT.signs.openEnd);
      ghost(plan);
      return;
    }
  }
  cam.x = (front.x + out.x) / 2; cam.y = (front.y + out.y) / 2;
  clampCamera(cam);
  mark(out.x, out.y, ''); // the ring only: the red sign beside it names the side (a second label pushed that sign onto the wall)
  // The ghost stands even without the gold: ✓ then names what is missing.
  ghost(secureWallLine({ ...state, gold: Infinity }, pathId));
}

/** A tap on a wall: the nearest free squad runs there (at night the most direct order the player gives). */
function sendSquad(slotId) {
  const result = dispatch({ type: 'sendSquad', slot: slotId });
  if (result.ok) {
    ui.showToast(TEXT.toast.squadSent, 1100);
    if (state.phase === 'day') selectSlot(null);
    save();
  }
  return result.ok;
}


/** NK-157: the whole planned ring in the middle of the free part left of the build panel (zoom stays). */
function frameRing(lines) {
  const xs = lines.flatMap(l => [l.start.x, l.end.x]), ys = lines.flatMap(l => [l.start.y, l.end.y]);
  const free = cam.viewW - CONFIG.camera.sheetRight;
  cam.x = (Math.min(...xs) + Math.max(...xs)) / 2 + (cam.viewW - free) / 2 / cam.zoom;
  cam.y = (Math.min(...ys) + Math.max(...ys)) / 2;
  clampCamera(cam);
}

/** Pan the open gaps of a ring wall out from under the build panel (QA 09.12.). */
function showGaps(closes) {
  const { side, top, bottom } = CONFIG.camera.gapView;
  const rect = { left: side, top: Math.max(CONFIG.camera.hudTop, ui.hudBottom()) + top,
    right: cam.viewW - CONFIG.camera.sheetRight - side, bottom: cam.viewH - bottom };
  for (const { slot, detour } of closes) {
    if (!detour) continue;
    const corner = detourCorner(state.slots[slot], detour);
    panToShow(cam, corner.x, corner.y, rect);
  }
}

function previewPlacement(x, y) {
  previewAt(screenToWorld(cam, x, y));
}

function previewAt(w) {
  const check = inspectSite(state, placement.type, w.x, w.y, placement.slotId);
  placement.preview = check.site ?? null;
  // A red footprint shows where and why the ground is blocked.
  placement.blocked = check.reason ? { x: w.x, y: w.y, reason: check.reason } : null;
  placement.ground = siteBonus(terrainOf(state), placement.type, check.site?.x ?? w.x, check.site?.y ?? w.y);
  placement.links = check.site ? placementLinks(state, placement.type, check.site, placement.slotId) : [];
  placement.exposed = check.site && CONFIG.buildings[placement.type].slot !== 'wall' ? exposedTo(state, check.site) : null;
  // A road defence shows before building whether enemies can walk around it.
  const blocksRoad = check.site?.kind === 'wall';
  placement.detours = blocksRoad && placement.slotId === null ? wallEffect(state, [check.site]) : null;
  // A building in a gap beside a wall: does it close the way around?
  placement.closes = check.site && placement.slotId === null ? buildingEffect(state, placement.type, check.site) : [];
  ui.openPlacement(state, placement);
}

/** The wall piece under a long press: a drawn wall near its line, or a single palisade or gate near its middle. */
function wallPieceAt(w, r = CONFIG.placement.wallLine.pieceReach) {
  const reach = r / Math.min(1, cam.zoom);
  let best = null; let bestD = reach;
  for (const s of state.slots) {
    if (!s.building || s.kind !== 'wall') continue;
    const l = s.wallLine;
    const d = l ? distToSegment(l.start.x, l.start.y, l.end.x, l.end.y, w.x, w.y) : Math.hypot(s.x - w.x, s.y - w.y) - CONFIG.walls.postHalf / 2;
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}
let press = null; // { x, y, t } world point and time while a finger rests on a wall piece (the ring before the piece comes down)

attachInput(canvas, {
  onPress(x, y) {
    const w = screenToWorld(cam, x, y);
    press = state.phase === 'day' && !ui.isModalOpen() && wallPieceAt(w) ? { x: w.x, y: w.y, t: performance.now() / 1000 } : null;
  },
  onPressEnd() { press = null; },
  // Long press on a wall piece tears it down (every part of the drawn wall).
  onLongPress(x, y) {
    if (state.phase !== 'day' || ui.isModalOpen() || currentStep()) return;
    const piece = wallPieceAt(screenToWorld(cam, x, y));
    if (!piece) return;
    let refund = 0;
    for (const id of piece.wallLine?.parts ?? [piece.id]) {
      const result = dispatch({ type: 'demolish', slot: id });
      if (result.ok) refund += result.refund;
    }
    if (placement?.type === 'palisade') pickBuilding('palisade'); else selectSlot(null);
    ui.showToast(TEXT.toast.demolished(refund));
    save();
  },
  onDragStart(x, y) {
    if (state.phase !== 'day' || !placement || placement.type !== 'palisade' || placement.slotId !== null) return false;
    Object.assign(placement, { draft: beginDraft(state, cam, x, y), wallLine: null, wallLines: null, preview: null, detours: null, closes: [], links: [], fortress: null, blocked: null });
    ui.setDrawing(true);
    return true;
  },
  onDragMove(x, y) {
    if (placement?.draft) moveDraft(state, cam, placement.draft, x, y, performance.now() / 1000);
  },
  onDragHold() {
    if (placement?.draft) holdDraft(state, placement.draft, performance.now() / 1000);
  },
  onDragEnd() {
    if (!placement?.draft) return;
    const points = draftPoints(placement.draft);
    const why = placement.draft.why;
    delete placement.draft;
    ui.setDrawing(false);
    const plan = points ? planWallPath(state, points) : { reason: why ?? TEXT.no.walls.further };
    if (plan.reason) { ui.showToast(plan.reason); ui.openPlacement(state, placement); return; }
    // The introduction asks for a wall across the red road; any such wall is right.
    if (currentStep() === 'drawWall' && !wallCrossesAttack(state, plan.lines)) { nudge(TEXT.guide.steps.drawWall); ui.openPlacement(state, placement); return; }
    if (why) ui.showToast(why); // the last piece was red: the wall ends at the corner before it
    const after = structuredClone(state);
    applyAction(after, { type: 'buildWallPath', points });
    const ring = fortress(after);
    Object.assign(placement, { wallLines: plan.lines, wallPoints: points, wallCost: plan.cost, wallLine: plan.lines[0], preview: plan.lines[0].sites[0],
      detours: plan.lines.flatMap(line => line.detours ?? []), 
      // Ways around walls that stand today (a later piece also sees the pieces before it, which do not stand yet).
      closes: (plan.lines.findLast(line => line.closes?.length)?.closes ?? []).filter(c => state.slots[c.slot]?.building),
      fortress: { gates: !fortress(state).closed && ring.closed ? ring.walls.length : 0 } });
    ui.openPlacement(state, placement);
    // The whole drawn wall stays in sight above the low bar (its end and ✓/✕ never hide under it).
    const free = { left: CONFIG.camera.gapView.side / 2, top: ui.hudBottom() + CONFIG.placement.wallLine.confirm.below,
      right: cam.viewW - CONFIG.camera.gapView.side / 2, bottom: ui.toolBarTop() - CONFIG.placement.wallLine.confirm.below * 2 };
    for (const p of [points[0], points.at(-1)]) panToShow(cam, p.x, p.y, free);
    if (plan.lines.some(line => line.ring)) showGaps(placement.closes);
  },
  onTap(x, y) {
    const w = screenToWorld(cam, x, y);
    if (state.phase === 'night') {
      // What the finger is nearest to (sim/night-tap.js): a wall or its sign sends a squad, an enemy says what he is.
      const signs = renderer.squadSigns;
      let sign = null;
      for (let k = 0; k < signs.length; k += 5) if (w.x >= signs[k + 1] && w.y >= signs[k + 2] && w.x <= signs[k + 3] && w.y <= signs[k + 4]) sign = signs[k];
      const reach = CONFIG.map.tapRadius / Math.min(1, cam.zoom);
      const hit = nightTap(state, w.x, w.y, reach, sign);
      if (hit?.kind === 'enemy') ui.showToast(enemyInfo(state, hit.enemy).join('\n'), CONFIG.map.enemyCardSeconds * 1000);
      else if (hit?.kind === 'keep') {
        const result = dispatch({ type: 'defendKeep' });
        if (result.ok) { ui.showToast(TEXT.toast.keepGuard(result.squads), 1400); save(); }
      } else if (hit?.kind === 'wall') sendSquad(hit.id);
      return;
    }
    if (state.phase !== 'day') return;
    const step = currentStep();
    if (placement) {
      placement.wallLine = null; placement.wallLines = null; delete placement.wallCost;
      if (step) {
        // The introduction marks the place: a tap near the mark sets the building there, a tap elsewhere shows the mark again.
        const mark = guideMark(state, step);
        const at = mark?.at && worldToScreen(cam, mark.at.x, mark.at.y);
        if (at && Math.hypot(at.x - x, at.y - y) <= CONFIG.guide.tapReach) previewAt(mark.at);
        else nudge(step === 'drawWall' ? TEXT.guide.steps.drawWall : TEXT.guide.wrong.spot);
        return;
      }
      previewPlacement(x, y);
      return;
    }
    if (step) { if (!TALK.includes(step) && step !== 'watch') nudge(); return; }
    const s = slotAt(w.x, w.y);
    if (s) { selectSlot(s.id !== selectedSlot ? s.id : null); return; }
    selectSlot(null);
    if (keepAt(state, w.x, w.y)) ui.openKeep(state);
  },
  onPanStart() { panning = true; },
  onPanEnd() { panning = false; },
  onPan: (dx, dy) => { dragBy(cam, dx, dy, CONFIG.camera.rubber, CONFIG.camera.give); followCamera(); },
  onZoom: (x, y, f) => { zoomAt(cam, x, y, f); followCamera(); },
});

/** What the game does when the player still has not moved: it lays the building or the wall itself, only ✓ is left. */
function helpGuide(step) {
  const type = stepBuilding(step);
  if (!type) return;
  if (step.startsWith('pick')) { pickBuilding(type); return; }
  if (step === 'drawWall') {
    const wall = guideWall(state);
    if (!wall) return;
    Object.assign(placement, { wallLine: wall, preview: wall.sites[0], detours: wall.detours, links: [] });
    ui.openPlacement(state, placement);
  } else if (step.startsWith('place')) {
    const mark = guideMark(state, step);
    if (mark?.at) previewAt(mark.at);
  }
}

let markKey = '';
let markOf = null;
function updateGuide(t) {
  const step = currentStep();
  if (step !== guideAt) {
    // Over: the second night has begun (or the player skipped).
    if (!step && guideAt && !meta.guided && state.phase === 'night') { finishGuide(); ui.showTip(TEXT.guide.done); }
    guideAt = step; guideSince = t; nudged = false; helped = false;
  }
  if (!step || ui.isModalOpen()) { if (ui.isModalOpen()) guideSince = t; ui.guide(null); return; }
  const key = step + '|' + state.slots.length + '|' + state.night;
  if (key !== markKey) {
    markKey = key; markOf = guideMark(state, step);
    // The marked place lies in the free part of the screen.
    const free = { left: 120, top: ui.hudBottom() + 90, right: cam.viewW - 120, bottom: cam.viewH - 190 };
    for (const p of [markOf?.at, markOf?.from, markOf?.to]) if (p) panToShow(cam, p.x, p.y, free);
  }
  const idle = t - guideSince;
  const moving = step !== 'watch';
  if (moving && !nudged && idle > CONFIG.guide.nudgeSeconds) nudged = true;
  if (moving && nudged && !helped && idle > CONFIG.guide.nudgeSeconds + CONFIG.guide.helpSeconds) { helped = true; helpGuide(step); }
  const m = markOf;
  const mark = !m ? null : m.ui ? m : m.at ? { at: worldToScreen(cam, m.at.x, m.at.y), ring: m.ring }
    : { from: worldToScreen(cam, m.from.x, m.from.y), to: worldToScreen(cam, m.to.x, m.to.y) };
  ui.guide({ step, index: STEPS.indexOf(step), total: STEPS.length, text: TEXT.guide.steps[step], talk: TALK.includes(step), nudge: nudged, mark });
}

// One line the first time something appears, one at a time, never over a window or while the player places something.
let tipQuiet = 0;
let tipGame = null; let tipNight = 0;
function updateTips(t) {
  if (t < tipQuiet || (tipGame === state && tipNight === state.night) || state.phase !== 'day' || !started || placement || ui.isModalOpen() || ui.isSheetOpen() || currentStep()) return;
  const id = dueTip(state, meta.seen);
  if (!id || !firstTip(meta, id)) return;
  saver.saveMeta(meta);
  ui.showTip(TEXT.tips[id]);
  tipGame = state; tipNight = state.night;
  tipQuiet = t + CONFIG.guide.tipSeconds + 1.5;
}

function onPhaseChange(prev) {
  sound();
  if (prev === 'night' && state.phase === 'day' && state.report) {
    fitCamera(); // a new side tonight: the morning shows it
    tipQuiet = now() + 1;
    ui.showNightReport(state.report, { state });
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    finishGuide();
    if (registerResult(meta, state)) saver.saveMeta(meta);
    ui.showEnd(state);
  }
  save();
}

// The morning's question changes only with the planned night, the buildings, the squads and the keep.
let roadFocus = null;
let intelWave = null;
let intelKey = '';
let intel = null; // { choice, bare, income, job: the forecast still running, forecast: what tonight will probably cost, safe }
function dayIntel() {
  // Every decree counts: gold per house, cheaper upgrades, stronger soldiers all change what the card says.
  let key = state.troops.length + ':' + keepStage(state) + ':' + Object.keys(state.council.decrees).filter(id => state.council.decrees[id]).join() + ':';
  for (const s of state.slots) {
    const b = s.building;
    if (b && !b.ruined) key += s.id + b.type[0] + b.level + (b.path ?? '') + Math.round(s.x) + (s.post ?? '') + ';';
  }
  if (intelWave !== state.wave || intelKey !== key) {
    intelWave = state.wave; intelKey = key;
    // One voice: the start button warns of the side the card wants secured, with the card's number.
    const choice = morningChoice(state);
    intel = { choice, bare: choice.weak.safe ? '' : TEXT.hud.weak(choice.weak.name, choice.weak.protection), income: morningIncome(state), job: null, forecast: null, safe: choice.sides.filter(s => s.safe).map(s => s.pathId) };
  }
  return intel;
}

/** Counts tonight's losses in short slices while the card shows (a late night takes some tenths of a second in all). */
function countForecast(day) {
  if (day.forecast || day.job === false) return;
  day.job ??= startForecast(state) ?? false;
  const until = performance.now() + CONFIG.nights.forecastMs;
  while (day.job && !day.forecast && performance.now() < until) day.forecast = runForecast(day.job, 4);
  if (!day.forecast) return;
  day.job = false;
  // On the map too: a side where something will probably fall is not called safe.
  day.safe = day.safe.filter(id => !day.forecast.lost.some(l => l.pathId === id));
}

let attackEdges = [];
let attackViewKey = '';
let attackViewWave;
function updateAttackEdges(guiding) {
  const sheetOpen = ui.isSheetOpen();
  const top = Math.max(CONFIG.camera.hudTop, ui.hudBottom());
  const key = `${cam.x}|${cam.y}|${cam.zoom}|${cam.viewW}|${cam.viewH}|${top}|${sheetOpen}|${state.phase}|${guiding}`;
  if (key === attackViewKey && state.wave === attackViewWave) return;
  attackViewKey = key;
  attackViewWave = state.wave;
  const active = !guiding && !sheetOpen && (state.phase === 'day' || state.phase === 'night');
  attackEdges = active ? offscreenAttacks(state, cam, top) : [];
  ui.setAttackEdges(attackEdges);
}

let lapse = 1; // current time-lapse factor of the clock (eased towards timeLapse(state))
let lapseAt = 0;

/** What ✓ costs: the drawn walls, one wall line, a new building or a move. */
function priceOf({ type, slotId, wallCost, wallLine }) {
  const base = buildCostOf(state, type);
  return wallCost ?? wallLine?.cost ?? (slotId === null ? base : Math.ceil(base * CONFIG.placement.moveFactor));
}

const loop = createLoop({
  tickRate: CONFIG.sim.tickRate,
  // The clock eases into and out of the time lapse (quiet marches): no jump between speeds.
  getSpeed: () => {
    const now = performance.now() / 1000;
    const dt = Math.min(0.1, now - lapseAt);
    lapseAt = now;
    lapse = easeLapse(lapse, speed > 0 ? timeLapse(state) : 1, dt);
    return speed * lapse;
  },
  update: (dt) => {
    rememberPositions(state);
    step(state, dt);
  },
  render: (alpha) => {
    if (errorOpen) return;
    if (state.phase !== lastPhase) { const prev = lastPhase; lastPhase = state.phase; onPhaseChange(prev); }
    const t0 = performance.now();
    const day = state.phase === 'day';
    nightFrames++;
    updateGuide(t0 / 1000);
    const guide = currentStep();
    updateTips(t0 / 1000);
    const today = day ? dayIntel() : { choice: null, bare: '', income: 0, safe: null, forecast: null };
    const showCard = day && !guide && !placement && !ui.isSheetOpen() && started;
    if (showCard) countForecast(today);
    const { choice, bare, income, safe: safeSides } = today;
    ui.setChoice(state, showCard ? choice : null, today.forecast);
    ui.update(state, { approach: lapse > 1.5, bare: guide ? '' : bare, income: guide ? 0 : income, placing: placement, guided: Boolean(guide),
      picked: placement?.type ?? null, only: guide ? stepBuilding(guide) ?? 'none' : null, mayStart: !guide || guideAllows(guide, 'startNight') });
    updateAttackEdges(Boolean(guide));
    if (!panning) settleCamera(cam, Math.min(0.1, (t0 - frameAt) / 1000), CONFIG.camera.settle);
    glideCamera(Math.min(0.1, (t0 - frameAt) / 1000));
    // The night says what falls: a tower, a house, a wall (the squad line below then says what to do).
    if (state.phase === 'night') {
      const lost = newLosses(state, knownLost);
      if (lost.length) ui.showToast(TEXT.toast.lost(buildingName(lost[0].type, lost[0].level, lost[0].path), lost[0].side, lost[0].wall, lost.length - 1), 2600);
    }
    frameAt = t0;
    const sheetEdge = (placement || ui.isSheetOpen()) && !ui.isToolBar() ? cam.x + (cam.viewW / 2 - CONFIG.camera.sheetRight) / cam.zoom : Infinity; // world x where the build panel starts
    if (roadFocus && (roadFocus.until < t0 / 1000 || state.phase !== 'day')) roadFocus = null;
    // ✓ and ✕ stand at the end of a drawn wall or below the footprint of a building.
    const at = !placement?.preview || placement.draft ? null : (placement.wallLines?.at(-1) ?? placement.wallLine)?.end ?? placement.preview;
    ui.setWallConfirm(at && worldToScreen(cam, at.x, at.y), at && priceOf(placement), cam);
    renderer.draw(state, cam, { selectedSlot, now: t0 / 1000, alpha: speed > 0 ? alpha : 1, placement, press, pressSeconds: LONG_PRESS_MS / 1000, attackEdges, hudBottom: ui.hudBottom(), covers: ui.coverRects(), hides: ui.hideRects(), roadFocus, sheetEdge, modal: ui.isModalOpen(), calm, guided: Boolean(guide), safeSides });
    ui.placeToast(renderer.signBoxes);
  },
});
ui.openTitle();
loop.start();

// "Bewegung reduzieren": the map stays calm (no pulse, no sway); the game itself runs on.
const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let calm = calmQuery.matches;
calmQuery.addEventListener('change', () => { calm = calmQuery.matches; });

// Autosave, and whenever the app leaves the screen (a call, the control centre, the lock, another app): save and pause.
// A running night waits behind the pause menu, and the clock starts fresh on return: no jump in time.
setInterval(() => save(), CONFIG.save.autosaveSeconds * 1000);
function away() {
  save();
  if (started && state.phase === 'night' && !ui.isModalOpen() && !errorOpen) ui.openPause();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else loop.resume(); });
window.addEventListener('pagehide', away);
window.addEventListener('blur', away);
window.addEventListener('focus', () => loop.resume());
window.matchMedia('(orientation: portrait)').addEventListener('change', (e) => { if (e.matches) away(); });

// Developer hook for tests and scenes (scripts/shots.mjs, scripts/smoke.mjs). No button, key or address leads here.
window.__game = { get state() { return state; }, get roadFocus() { return roadFocus; }, get step() { return currentStep(); }, get speed() { return speed; },
  meta, ui, dispatch, cam, tick: step, selectSlot, finishGuide, fit: fitCamera, act: (action) => applyAction(state, action), away, fatal: onFatal,
  findSite, signBoxes: () => renderer.signBoxes, guideWall: () => guideWall(state), guideWallOn: (pathId) => { const plan = suggestWallLine(state, pathId); return plan.reason ? null : plan; },
  load(next) { started = true; ui.closeModal(); setState(next); if (next.phase === 'won' || next.phase === 'lost') ui.showEnd(next); },
  /** A new player: nothing played, nothing seen, the title. */
  reset() { started = false; Object.assign(meta, { guided: false, runs: 0, seen: [], talk: {}, records: {}, crash: 0 }); notice = ''; placement = null; ui.clearToast(); setState(createState(1, 'normal', 'short')); speed = fast = 1; ui.setSpeed(speed, fast); ui.openTitle(); },
  intro() { ui.closeModal(); startIntro(); },
  start(campaign, seed = 1, difficulty = 'normal') { started = true; meta.guided = true; ui.closeModal(); setState(createState(seed, difficulty, campaign)); } };
window.__smoke = async () => (await import('./smoke.js')).run(window.__game);

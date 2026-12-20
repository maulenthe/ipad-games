// Wiring: state <-> loop <-> input <-> render <-> UI <-> save.
import { offscreenAttacks } from './attack-view.js';
import { CONFIG, GAME } from './config.js';
import { enemyAt, enemyInfo } from './sim/enemy-info.js';
import { createState, easeLapse, step, timeLapse } from './sim/state.js';
import { rememberPositions } from './motion.js';
import { applyAction, planWallPath, rallyReason } from './sim/actions.js';
import { hasDecree } from './sim/council.js';
import { nightViewBounds, pointOnPath, villageBounds } from './sim/map.js';
import { createLoop } from './engine/loop.js';
import { attachInput, LONG_PRESS_MS } from './engine/input.js';
import { beginDraft, draftPoints, holdDraft, moveDraft } from './wall-draft.js';
import { distToSegment } from './sim/detour.js';
import { createCamera, setViewport, fitBounds, screenToWorld, worldToScreen, dragBy, settleCamera, zoomAt, clampCamera, panToShow } from './engine/camera.js';
import { fogBounds } from './fog.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { createUI, fmt } from './ui.js';
import { applyCssTheme, THEME } from './theme.js';

import { inspectSite } from './sim/placement.js';
import { buildRadius, siteBonus, terrainOf } from './sim/terrain.js';
import { buildingEffect, planWallLine, suggestWallLine, wallEffect } from './sim/wall-line.js';
import { detourCorner } from './sim/detour.js';
import { fortress } from './sim/fortress.js';
import { closesRing, leadLine, planRing, ringChoices } from './sim/ring-plan.js';
import { pairDots, pairSpots, placementLinks } from './sim/synergies.js';
import { buildingNight, castleProjectLevel, lessonFor, lessonSpots, nightLabel, registerResult } from './sim/campaign.js';
import { scoutNight, waveDef } from './sim/waves.js';
import { unguardedRoads, weakPoint } from './sim/weak-point.js';
import { guideStep, advance, buildTarget, campaignUnlocked, findSite, firstTip, restartGuide, roadFront } from './tutorial.js';
import { onRuinColumn } from './village-props.js';

applyCssTheme();

const canvas = document.getElementById('game');
const saver = createSaver(GAME.slug);
const loaded = saver.load();
let state = loaded ?? createState(undefined, 'normal', 'short');
let started = Boolean(loaded);
const meta = saver.loadMeta({ step: loaded ? CONFIG.guide.length : 0, tips: true, seen: [], records: {} });
if (loaded && registerResult(meta, loaded)) saver.saveMeta(meta);
const currentGuide = () => state.campaign === 'short' ? guideStep(meta) : undefined;
function progress(event) {
  if (currentGuide() && advance(meta, event)) { save(); saver.saveMeta(meta); }
}
function finishGuide() {
  meta.step = CONFIG.guide.length;
  saver.saveMeta(meta);
}
// The guide marks a suggested site; it is recomputed when the step or the village changes.
let cachedSite = null;
let cachedFor = '';
function target() {
  const step = currentGuide();
  if (!step?.building || state.phase !== 'day') return null;
  const key = step.building + '|' + state.slots.length;
  if (key !== cachedFor) { cachedFor = key; cachedSite = buildTarget(state, step.building); }
  return cachedSite;
}

let speed = 1;
let speedBeforeModal = 1;
let selectedSlot = null;
let placement = null;
let rally = null; // { slot, preview, blocked } while the player marks a rally point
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

function fitCamera(showAttacks = state.phase === 'night') {
  const { fitMargin, hudTop, hudBottom } = CONFIG.camera;
  const terrain = terrainOf(state);
  fitBounds(cam, showAttacks ? nightViewBounds(state, terrain) : villageBounds(terrain), fitMargin, hudTop, hudBottom);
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
  const guide = currentGuide();
  const optionalDuringNight = state.phase === 'night' && action.type === 'skipNight';
  const wanted = action.type === 'place' ? action.building : action.type;
  if (guide && !optionalDuringNight && wanted !== guide.event) {
    ui.showToast(guide.text);
    return { ok: false };
  }
  const radius = buildRadius(state);
  const stageBefore = castleProjectLevel(state);
  const result = applyAction(state, action);
  if (!result.ok && result.reason) ui.showToast(result.reason);
  if (result.ok) {
    progress(wanted);
    // NK-091: a new keep stage widens the village ground; say so where the player looks.
    const gain = Math.round(buildRadius(state) - radius);
    const stage = castleProjectLevel(state);
    if (gain > 0) ui.showToast(`Der Bergfried wächst: ${THEME.keep.names[stage]} · +${CONFIG.castle.stageIncome[stage] - CONFIG.castle.stageIncome[stageBefore]} Gold am Morgen · Baugebiet +${gain}`);
    result.grown = gain > 0;
  }
  return result;
}

function selectSlot(id) {
  const building = id == null ? null : state.slots[id].building;
  if (!currentGuide() && building?.level === 1 && CONFIG.upgrades[building.type] && firstTip(meta, 'upgrade')) {
    ui.showToast('Wähle beim ersten Upgrade einen Pfad für Stufe 2 und 3.'); saver.saveMeta(meta);
  }
  selectedSlot = id;
  if (id == null) ui.closeSlot(); else ui.openSlot(state, state.slots[id]);
}

function openConstruction() {
  placement = null;
  rally = null;
  selectSlot(null);
  ui.openConstruction(state);
}

function setState(next) {
  placement = null;
  rally = null;
  state = next;
  cam.bounds = fogBounds(state.paths);
  lastPhase = state.phase;
  selectSlot(null);
  renderer.reset();
  fitCamera();
}

function newGame(difficulty, campaign = 'short') {
  if (!campaignUnlocked(meta, campaign)) return;
  started = true;
  saver.outdated = false;
  ui.clearToast();
  if (campaign === 'short' && guideStep(meta)) { meta.step = 0; saver.saveMeta(meta); }
  setState(createState(undefined, difficulty, campaign));
  speed = 1;
  ui.setSpeed(speed);
  save();
}

// --- Stability (STANDARDS §2): pause + friendly screen, no saving of a broken state ---
let errorOpen = false;
function save() { if (started && !errorOpen) saver.save(state); }
function onFatal(err) {
  console.error(err);
  if (errorOpen) return;
  errorOpen = true;
  speed = 0;
  ui.setSpeed(speed);
  ui.showError();
}
window.addEventListener('error', (e) => onFatal(e.error || e.message));
window.addEventListener('unhandledrejection', (e) => onFatal(e.reason));

const ui = createUI(document.getElementById('ui'), {
  onSpeed(s) { speed = s; ui.setSpeed(speed); },
  onModal(open) {
    if (open) { speedBeforeModal = speed; speed = 0; } else { speed = speedBeforeModal; }
    ui.setSpeed(speed);
  },
  onNewGame: newGame,
  sessionInfo: () => ({ started, canResume: started && (state.phase === 'day' || state.phase === 'night'),
    difficulty: state.difficulty, progress: nightLabel(state) + ' · ' + CONFIG.difficulty[state.difficulty].name,
    records: meta.records, unlocked: (id) => campaignUnlocked(meta, id),
    notice: saver.outdated ? 'Nightfall Keep ist neu gebaut: freier Bau, neue Karten. Dein alter Spielstand passt nicht mehr. Du beginnst ein neues Dorf.' : '' }),
  debugEnabled: () => debugOn,
  onGuideRestart(difficulty) {
    restartGuide(meta);
    saver.saveMeta(meta);
    newGame(difficulty);
  },
  onGuideSkip() { finishGuide(); fitCamera(); },
  tipsEnabled: () => meta.tips,
  onTips() { meta.tips = !meta.tips; saver.saveMeta(meta); },
  getExportCode: () => saver.exportCode(state),
  onImport(code) {
    try { setState(saver.importCode(code)); started = true; finishGuide(); save(); return null; }
    catch (e) { return e.message || 'Code ungültig'; }
  },
  guiding: () => Boolean(currentGuide()),
  onConstruction: openConstruction,
  onPickRally(slot) {
    selectSlot(null);
    selectedSlot = slot; // keep the barracks marked while its point is chosen
    rally = { slot, preview: null, blocked: null };
    ui.openRally(rally);
  },
  onConfirmRally() {
    if (!rally?.preview) return;
    const { slot, preview } = rally;
    if (dispatch({ type: 'setRally', slot, x: preview.x, y: preview.y }).ok) { rally = null; selectSlot(slot); save(); }
  },
  onClearRally(slot) {
    if (dispatch({ type: 'setRally', slot }).ok) { selectSlot(slot); save(); }
  },
  onCloseScout() { scoutClosed = state.campaign + state.night; },
  onShowSlot(id) {
    const slot = state.slots[id];
    if (!slot?.building) return;
    cam.x = slot.x; cam.y = slot.y;
    clampCamera(cam);
    selectSlot(id);
  },
  // Each tap on the warning shows the next unguarded road with a ready defence and its price.
  onShowRoad() {
    const { bare } = dayIntel();
    if (!bare.length) return;
    const road = bare[roadShown++ % bare.length];
    offerDefence(road.pathId, '⚠ ' + road.name + (road.walled ? ' · Mauer, aber kein Turm' : ' · kein Turm, keine Truppen, keine Mauer'), road.walled);
  },
  // The morning after the vanguard: the new road, with a wall or (wall standing) a tower beside it.
  onSecureRoad(pathId) {
    const road = state.paths[pathId];
    offerDefence(pathId, '⚔ ' + road.name + ' · morgen volle Stärke', road.walls.length > 0);
  },
  // QA 12.12.: the morning report's trail line – the camera goes to the way around the wall, the trail shows stronger.
  onShowTrail(at) {
    cam.x = at.x; cam.y = at.y;
    clampCamera(cam);
    roadFocus = { x: at.x, y: at.y, label: '↷ Hier liefen sie um deine Mauer', trail: true,
      until: performance.now() / 1000 + CONFIG.trails.showSeconds };
  },
  // The new road's card, once its wall stands: a tower beside that wall (pair bonus: more range).
  onSuggestTower(pathId) {
    offerDefence(pathId, '⚔ ' + state.paths[pathId].name + ' · Turm an die Mauer', true);
  },
  onPickBuilding: pickBuilding,
  // The lesson's ghost wall: a ready wall line across tonight's road, waiting for "Bestätigen".
  onSuggestWall(pathId = state.wave.attacks[0].pathId) {
    offerDefence(pathId, '⚔ Angriff heute Nacht: ' + state.paths[pathId].name);
  },
  onConfirmPlacement() {
    if (!placement?.preview) return;
    const { slotId, type, preview } = placement;
    const drawn = placement.wallLines && !currentGuide();
    const action = placement.wallLines ? { type: 'buildWallPath', points: placement.wallPoints }
      : placement.wallLine ? { type: 'buildWallLine', start: placement.wallLine.start, end: placement.wallLine.end }
      : slotId === null
      ? { type: 'place', building: type, x: preview.x, y: preview.y }
      : { type: 'relocate', slot: slotId, x: preview.x, y: preview.y };
    const wasClosed = placement.wallLine && fortress(state).closed;
    const result = dispatch(action);
    if (result.ok) {
      const ring = fortress(state);
      // QA 15.12.: a new wall moves or closes the gap; the old mark goes.
      if (placement.wallLine && roadFocus?.gap) roadFocus = null;
      if (placement.wallLine && !wasClosed && ring.closed) ui.showToast(`🏰 Die Festung ist geschlossen! Wachen schießen von ${ring.walls.length} Toren.`);
      placement = null;
      // A wall drawn with the finger: stay in the wall tool, the next wall starts right away.
      if (drawn) { pickBuilding('palisade'); ui.showToast('Mauer gebaut · −' + result.cost + ' Gold'); }
      else selectSlot(currentGuide() ? null : result.slot);
      save();
    } else ui.showToast(result.reason);
  },
  // ✕ beside a drawn wall: the wall goes, the wall tool stays.
  onCancelWall() { pickBuilding('palisade'); },
  onDemolish(slot) {
    const result = dispatch({ type: 'demolish', slot });
    if (result.ok) { selectSlot(null); ui.showToast('Abriss · +' + result.refund + ' Gold'); save(); }
  },
  onRefit(slot, path) {
    if (dispatch({ type: 'refit', slot, path }).ok) { selectSlot(slot); ui.showToast('Gebäude umgerüstet.'); save(); }
  },
  onMainAction() {
    placement = null;
    rally = null;
    if (state.phase === 'day') {
      if (dispatch({ type: 'startNight' }).ok) {
        selectSlot(null);
        fitCamera();
        save();
      }
    } else if (state.phase === 'night') {
      if (dispatch({ type: 'skipNight' }).ok) {
        ui.clearToast(); // the morning report opens at once on the phase change
        save();
      }
    } else if (state.phase === 'won' || state.phase === 'lost') {
      ui.showEnd(state);
    }
  },
  onNightReport() { ui.showNightReport(state.report, { state }); },
  onCouncil() {
    selectSlot(null);
    ui.showCouncil(state);
  },
  onBuyDecree(id) {
    if (dispatch({ type: 'buyDecree', id }).ok) {
      ui.showCouncil(state);
      ui.showToast(CONFIG.council.nodes[id].name + ' beschlossen');
      save();
    }
  },
  onToggleDebug() { debugOn = !debugOn; if (!debugOn) ui.setDebug(null); },
  onErrorContinue() { errorOpen = false; },
  onErrorReload() { errorOpen = false; setState(saver.load() ?? createState(undefined, 'normal', 'short')); },
  onUpgrade(slot, path) {
    const result = dispatch({ type: 'upgrade', slot, path });
    if (result.ok) {
      ui.openSlot(state, state.slots[slot]);
      if (!result.grown) ui.showToast(`Stufe ${state.slots[slot].building.level} erreicht`);
      save();
    }
  },
  // NK 3.0 point 4: the fortress row lays the next wall of the ring as a ghost and marks the gap.
  // NK-157: two rings to choose (cheap and close, or wide round the farms); `pick` switches between them in the sheet.
  onShowFortress(pick = 0) {
    const known = placement?.fortress?.choices;
    placement = null;
    const { closed, walls, gap } = fortress(state);
    if (closed) { ui.showToast(`Die Festung ist geschlossen. Wachen schießen von ${walls.length} Toren.`); return; }
    const choices = known ?? ringChoices(state);
    const plan = choices[pick] ?? planRing(state);
    // QA 15.12.: goal box, sign and ghost wall all point at the same gap.
    const lead = leadLine(plan.lines, gap);
    const first = lead?.line;
    if (plan.gap || first) {
      const at = lead?.at ?? plan.gap;
      if (plan.lines.length) frameRing(plan.lines); else { cam.x = at.x; cam.y = at.y; clampCamera(cam); }
      roadFocus = { x: at.x, y: at.y, label: '🧱 Lücke in der Festung', gap: true, until: performance.now() / 1000 + CONFIG.placement.wallLine.markSeconds };
    }
    pickBuilding('palisade');
    if (!first) { ui.showToast('Ziehe eine Mauer über die Lücke.'); return; }
    // The ghost stands even without the gold (both rings stay to compare); Bestätigen then names the price.
    const line = planWallLine({ ...state, gold: Infinity }, first.start, first.end);
    if (line.reason) { ui.showToast(line.reason); return; }
    Object.assign(placement, { wallLine: line, preview: line.sites[0], detours: line.detours ?? null, closes: line.closes ?? [], links: [],
      fortress: { gates: closesRing(state, line), left: plan.closed ? plan.lines.length : null, cost: plan.cost,
        lines: plan.lines, choices, pick } });
    ui.openPlacement(state, placement);
  },
  // NK-151: the keep row in the goal box opens the keep window with the next step.
  onShowKeep() {
    selectSlot(null);
    ui.openKeep(state);
  },
  // NK-126: Burgbau straight from the keep window (the mason holds the stage).
  onKeepUpgrade(slot) {
    if (!dispatch({ type: 'upgrade', slot, path: 'keep' }).ok) return;
    ui.openKeep(state);
    save();
  },
  onRebuild(slot) {
    if (dispatch({ type: 'rebuild', slot }).ok) { ui.openSlot(state, state.slots[slot]); save(); }
  },
  onCloseSlot() { placement = null; rally = null; selectSlot(null); },
});
ui.setSpeed(speed);

function slotAt(wx, wy) {
  const r = CONFIG.map.tapRadius;
  let best = null; let bestD = r * r;
  for (const s of state.slots) {
    if (!s.building) continue;
    const d = (s.x - wx) ** 2 + (s.y - wy) ** 2;
    if (d <= bestD) { best = s; bestD = d; }
  }
  // NK-156: the smoke column over a ruin is a big tap target that opens the ruin (Wiederaufbauen).
  return best ?? state.slots.find(s => onRuinColumn(s, wx, wy)) ?? null;
}

function pickBuilding(type, slotId = null) {
  const spots = pairSpots(state, type, slotId);
  placement = { type, slotId, preview: null, spots, dots: pairDots(state, type, spots, slotId) };
  selectSlot(null);
  ui.openPlacement(state, placement);
}

/** Shows a road with its cheapest ready defence: a ghost wall line across it, or a tower beside it when the
 * wall already stands or is not open yet (Kronland night 1). The mark sits further out on the road the enemies take. */
function offerDefence(pathId, label, tower = false) {
  const road = state.paths[pathId];
  const { frontDistance, wallLine } = CONFIG.placement;
  const front = pointOnPath(road, road.length - frontDistance);
  const out = pointOnPath(road, road.length - frontDistance - wallLine.markOut);
  cam.x = (front.x + out.x) / 2; cam.y = (front.y + out.y) / 2;
  clampCamera(cam);
  roadFocus = { x: out.x, y: out.y, label, until: performance.now() / 1000 + wallLine.markSeconds };
  if (tower || buildingNight(state, 'palisade') > state.night) {
    pickBuilding('archer');
    const site = findSite(state, 'archer', { x: front.x - front.uy * wallLine.towerSide, y: front.y + front.ux * wallLine.towerSide });
    if (site) previewAt(site);
    return;
  }
  const plan = suggestWallLine(state, pathId);
  pickBuilding('palisade');
  if (plan.reason) { ui.showToast(plan.reason); return; }
  Object.assign(placement, { wallLine: plan, preview: plan.sites[0], detours: plan.detours, links: [] });
  ui.openPlacement(state, placement);
}

const mid = ({ start, end }) => ({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 });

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

/** QA 14.12.: the card of a new road must not cover that road – pan its entrance (and ice crossing) right of the card, once a night. */
let lessonFramed = '';
function frameLesson(lesson) {
  const key = state.campaign + state.night;
  const card = lessonFramed !== key && ui.lessonRect();
  if (!card) return;
  lessonFramed = key;
  const { side, top, bottom } = CONFIG.camera.lessonView;
  const rect = { left: card.right + side, top: Math.max(CONFIG.camera.hudTop, ui.hudBottom()) + top,
    right: cam.viewW - side, bottom: cam.viewH - bottom };
  for (const p of lessonSpots(state, lesson)) panToShow(cam, p.x, p.y, rect);
}

function previewPlacement(x, y) {
  previewAt(screenToWorld(cam, x, y));
}

function previewAt(w) {
  const check = inspectSite(state, placement.type, w.x, w.y, placement.slotId);
  placement.preview = check.site ?? null;
  // A red footprint shows where and why the ground is blocked.
  placement.blocked = check.reason ? { x: w.x, y: w.y, reason: check.reason } : null;
  placement.ground = siteBonus(terrainOf(state), placement.type, w.x, w.y);
  placement.links = check.site ? placementLinks(state, placement.type, check.site, placement.slotId) : [];
  // A road defence shows before building whether enemies can walk around it.
  const blocksRoad = check.site?.kind === 'wall' && CONFIG.buildings[placement.type].blocksRoad !== false;
  placement.detours = blocksRoad && placement.slotId === null ? wallEffect(state, [check.site]) : null;
  // A building in a gap beside a wall: does it close the way around?
  placement.closes = check.site && placement.slotId === null ? buildingEffect(state, placement.type, check.site) : [];
  ui.openPlacement(state, placement);
}

/** The wall piece under a long press: a drawn wall near its line, or a single palisade or gate near its middle. */
function wallPieceAt(w) {
  const reach = CONFIG.placement.wallLine.pieceReach / Math.min(1, cam.zoom);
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
    press = state.phase === 'day' && !rally && !ui.isModalOpen() && wallPieceAt(w) ? { x: w.x, y: w.y, t: performance.now() / 1000 } : null;
  },
  onPressEnd() { press = null; },
  // Long press on a wall piece tears it down (every part of the drawn wall).
  onLongPress(x, y) {
    if (state.phase !== 'day' || rally || ui.isModalOpen()) return;
    const piece = wallPieceAt(screenToWorld(cam, x, y));
    if (!piece) return;
    let refund = 0;
    for (const id of piece.wallLine?.parts ?? [piece.id]) {
      const result = dispatch({ type: 'demolish', slot: id });
      if (result.ok) refund += result.refund;
    }
    if (placement?.type === 'palisade') pickBuilding('palisade'); else selectSlot(null);
    ui.showToast('Mauer abgerissen · +' + refund + ' Gold');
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
    const plan = points ? planWallPath(state, points) : { reason: why ?? 'Ziehe die Mauer ein Stück weiter.' };
    if (plan.reason) { ui.showToast(plan.reason); ui.openPlacement(state, placement); return; }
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
      // A tap on an enemy says what it is, what it does and which building answers it.
      const e = enemyAt(state, w.x, w.y, CONFIG.map.tapRadius / Math.min(1, cam.zoom));
      if (e) ui.showToast(enemyInfo(state, e).join('\n'), CONFIG.map.enemyCardSeconds * 1000);
      return;
    }
    if (state.phase !== 'day') return;
    if (rally) {
      rally.blocked = rallyReason(state, state.slots[rally.slot], w.x, w.y);
      rally.preview = rally.blocked ? null : { x: w.x, y: w.y };
      ui.openRally(rally);
      return;
    }
    if (placement) {
      placement.wallLine = null; placement.wallLines = null; delete placement.wallCost;
      previewPlacement(x, y);
      return;
    }
    const s = slotAt(w.x, w.y);
    if (s) { selectSlot(s.id !== selectedSlot ? s.id : null); return; }
    // A tap on free village ground opens the build menu.
    const guide = currentGuide();
    const reach = Math.hypot(w.x, w.y);
    if (reach <= CONFIG.map.castle.radius && !guide) {
      selectSlot(null);
      ui.openKeep(state);
    } else if (reach <= buildRadius(state) && !ui.isSheetOpen() && (!guide || guide.building)) {
      openConstruction();
    } else {
      selectSlot(null);
    }
  },
  onPanStart() { panning = true; },
  onPanEnd() { panning = false; },
  onPan: (dx, dy) => dragBy(cam, dx, dy, CONFIG.camera.rubber, CONFIG.camera.give),
  onZoom: (x, y, f) => zoomAt(cam, x, y, f),
});

function updateGuide() {
  if (state.phase === 'day' && state.night > 1 && currentGuide()?.event === 'watchNight') progress('watchNight');
  const step = currentGuide();
  const waiting = step?.event === 'buyDecree' && state.phase === 'night';
  // Highlight the next control: the build button, then the building card, then the marked site.
  let selector = step?.selector;
  if (step?.building) selector = placement ? null : ui.isSheetOpen() ? '[data-build="' + step.building + '"]' : step.selector;
  const point = step?.building && placement ? target() : null;
  ui.guide(step, meta.step, waiting, selector, point && worldToScreen(cam, point.x, point.y));
}

function onPhaseChange(prev) {
  if (prev === 'night' && state.phase === 'day' && state.report) {
    const wasGuided = Boolean(currentGuide());
    progress('watchNight');
    let advice = '';
    if (!wasGuided && firstTip(meta, 'council')) {
      advice = 'Du hast einen Kronpunkt. Öffne unten rechts den Kronrat und wähle einen Beschluss.';
      saver.saveMeta(meta);
    } else if (!wasGuided) {
      const wave = waveDef(state.night, state.campaign);
      const types = wave.boss ? [wave.boss, ...wave.groups.map(({ type }) => type)] : wave.groups.map(({ type }) => type);
      // Kinds with an answer building get the scout card during the day; bosses are introduced here.
      const introduced = types.find((type) => !CONFIG.enemies[type].answer && type !== 'raider' && firstTip(meta, 'enemy-' + type));
      if (introduced) {
        const { name, desc } = CONFIG.enemies[introduced];
        advice = name + ' · ' + desc;
        saver.saveMeta(meta);
      }
    }
    ui.showNightReport(state.report, { advice, state });
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (state.campaign === 'short') finishGuide();
    if (registerResult(meta, state)) saver.saveMeta(meta);
    ui.showEnd(state);
  }
  save();
}

// Day intel (scout list and weak point) changes only with the planned night, the buildings and the troops.
let scoutClosed = '';
let roadShown = 0;
let roadFocus = null;
let intelWave = null;
let intelKey = '';
const NO_INTEL = { scout: [], weak: null, bare: [] };
let intel = NO_INTEL;
function dayIntel() {
  let key = state.troops.length + ':';
  for (const s of state.slots) {
    const b = s.building;
    if (b && !b.ruined) key += s.id + b.level + (b.path ?? '') + (s.rally ? 'r' + s.rally.x + ',' + s.rally.y : '') + ';';
  }
  if (intelWave !== state.wave || intelKey !== key) {
    intelWave = state.wave; intelKey = key;
    intel = { scout: scoutNight(state), weak: weakPoint(state), bare: unguardedRoads(state) };
  }
  return intel;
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
  const active = !guiding && (state.phase === 'day' || state.phase === 'night');
  attackEdges = active ? offscreenAttacks(state, cam, top, sheetOpen ? ui.sheetWidth() : 0) : [];
  ui.setAttackEdges(attackEdges);
}

let lapse = 1; // current time-lapse factor of the clock (eased towards timeLapse(state))
let lapseAt = 0;
let debugOn = false;
let fpsFrames = 0;
let fpsT0 = performance.now();
let simMs = 0;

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
    const t0 = debugOn ? performance.now() : 0;
    rememberPositions(state);
    step(state, dt);
    if (debugOn) simMs += performance.now() - t0;
  },
  render: (alpha) => {
    if (errorOpen) return;
    if (state.phase !== lastPhase) { const prev = lastPhase; lastPhase = state.phase; onPhaseChange(prev); }
    const items = [['🪙', fmt(state.gold)], ['🌙', nightLabel(state)]];
    if (state.troops.length || state.slots.some((s) => s.building?.type === 'barracks')) items.push(['🛡', state.troops.length]);
    if (state.council.points > 0) items.push(['👑', fmt(state.council.points)]);
    if (hasDecree(state, 'blessing') && state.phase === 'night') items.push(['Mana', Math.floor(state.council.mana)]);
    const castleHp = Math.ceil(state.castle.hp);
    items.push(['🏰', `${fmt(castleHp)}/${fmt(state.castle.maxHp)}`, [castleHp, state.castle.maxHp]]);
    ui.setResources(items);
    const { scout, weak, bare } = state.phase === 'day' ? dayIntel() : NO_INTEL;
    const open = scout.find(({ answer, ready }) => answer && !ready);
    const guided = Boolean(currentGuide());
    const hidden = guided || state.phase !== 'day' || scoutClosed === state.campaign + state.night;
    const lesson = hidden ? null : lessonFor(state);
    if (lesson) { ui.setLesson(state, lesson, bare); frameLesson(lesson); }
    else ui.setScout(state, hidden ? null : scout.find(({ fresh, answer }) => fresh && answer) ?? null);
    ui.update(state, { hint: open ? `${open.count} ${open.count === 1 ? CONFIG.enemies[open.type].name : CONFIG.enemies[open.type].plural} · Baue ${CONFIG.buildings[open.answer.building].name}` : '',
      approach: lapse > 1.5,
      bare: guided ? [] : bare,
      guiding: Boolean(currentGuide()), guideEvent: currentGuide()?.event, guideBuilding: Boolean(currentGuide()?.building) });
    updateGuide();
    const guiding = Boolean(currentGuide());
    updateAttackEdges(guiding);
    const t0 = performance.now();
    if (!panning) settleCamera(cam, Math.min(0.1, (t0 - frameAt) / 1000), CONFIG.camera.settle);
    frameAt = t0;
    const sheetEdge = (placement || ui.isSheetOpen()) && !ui.isToolBar() ? cam.x + (cam.viewW / 2 - CONFIG.camera.sheetRight) / cam.zoom : Infinity; // world x where the build panel starts
    if (roadFocus && (roadFocus.until < t0 / 1000 || state.phase !== 'day')) roadFocus = null;
    const drawnEnd = placement?.wallLines && !placement.draft ? placement.wallLines.at(-1).end : null;
    ui.setWallConfirm(drawnEnd && worldToScreen(cam, drawnEnd.x, drawnEnd.y), placement?.wallCost, cam);
    renderer.draw(state, cam, { selectedSlot, now: t0 / 1000, alpha: speed > 0 ? alpha : 1, placement, rally, press, pressSeconds: LONG_PRESS_MS / 1000, attackEdges, hudBottom: ui.hudBottom(), covers: ui.coverRects(), weak, roadFocus, sheetEdge, modal: ui.isModalOpen() });
    if (debugOn) {
      fpsFrames++;
      const t1 = performance.now();
      if (t1 - fpsT0 >= 500) {
        const fps = (fpsFrames * 1000) / (t1 - fpsT0);
        ui.setDebug(`${fps.toFixed(0)} FPS · Render ${(t1 - t0).toFixed(1)} ms · Sim ${(simMs / fpsFrames).toFixed(1)} ms · `
          + `Gegner ${state.enemies.length} · Pfeile ${state.projectiles.length}`);
        fpsFrames = 0; simMs = 0; fpsT0 = t1;
      }
    }
  },
});
ui.openMenu();
loop.start();

// Autosave + save when the app goes to the background (important on iPad).
setInterval(() => save(), CONFIG.save.autosaveSeconds * 1000);
// Pause automatically when the app goes to the background (STANDARDS §4).
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  save();
  if (speed !== 0 && !ui.isModalOpen()) { speed = 0; ui.setSpeed(speed); }
});

// Debug/smoke hook (used by scripts/smoke.mjs). Keep side-effect free for players.
window.__game = { get state() { return state; }, get roadFocus() { return roadFocus; }, dispatch, cam, step, selectSlot,
  start(campaign, seed = 1) { started = true; ui.closeModal(); setState(createState(seed, 'normal', campaign)); } };

// Smoke run on Graupass: a small village survives night one; then the council (compact iPad) or a night with troops (large iPad).
window.__smoke = () => {
  started = true;
  ui.closeModal();
  if (state.phase !== 'day' || state.night !== 1 || state.stats.built) return;
  finishGuide();
  // Graupass has every building open (Kronland opens them night by night).
  setState(createState(1, 'normal', 'graupass'));
  selectSlot(null);
  fitCamera();
  const put = (building, near) => {
    const site = findSite(state, building, near, 300);
    if (!site || !dispatch({ type: 'place', building, x: site.x, y: site.y }).ok) throw new Error('The smoke run found no site for ' + building);
  };
  const front = roadFront(state);
  put('archer', { x: front.x - front.uy * 70, y: front.y + front.ux * 70 });
  put('house', { x: -front.x * 0.6, y: -front.y * 0.6 });
  put('palisade', front);
  dispatch({ type: 'startNight' });
  if (!dispatch({ type: 'skipNight' }).ok || state.phase !== 'day' || state.council.points === 0) {
    throw new Error('The Nightfall Keep smoke setup did not reach dawn');
  }
  if (cam.viewW === 1180) {
    ui.showCouncil(state);
    const cards = document.querySelectorAll('.council-node');
    const count = CONFIG.council.branches.reduce((total, branch) => total + branch.nodes.length, 0);
    const panel = document.querySelector('.council-panel');
    if (cards.length !== count || !document.querySelector('.council-node.open.selected')
      || !document.querySelector('.council-card .council-effects dd')?.textContent.includes('→')) {
      throw new Error('The council tree does not show a decree to choose with its before-and-after value');
    }
    if (panel.scrollHeight > panel.clientHeight + 1) throw new Error('The council tree needs scrolling at 1180 × 820');
    return;
  }
  state.gold = Math.max(state.gold, CONFIG.buildings.barracks.cost);
  put('barracks', { x: front.x * 0.5, y: front.y * 0.5 });
  // A mason raises the keep to the stone castle, so the screenshot shows a grown keep.
  state.gold += CONFIG.buildings.mason.cost + CONFIG.upgrades.mason.keep[0].cost;
  const [rx, ry] = terrainOf(state).rocks[0];
  put('mason', { x: rx * 0.8, y: ry * 0.8 });
  dispatch({ type: 'upgrade', slot: state.slots.findLast(s => s.building?.type === 'mason').id, path: 'keep' });
  ui.openKeep(state);
  if (!document.querySelector('.keep-stages .now')?.textContent.includes('Steinburg')) throw new Error('The keep did not reach the stone castle');
  const home = state.slots.findLast(s => s.building?.type === 'barracks');
  const post = roadFront(state);
  ui.openRally({ slot: home.id, preview: post, blocked: null });
  if (!document.querySelector('.sheet .accent') || !dispatch({ type: 'setRally', slot: home.id, x: post.x, y: post.y }).ok) {
    throw new Error('The rally point smoke run failed');
  }
  ui.closeSlot();
  dispatch({ type: 'startNight' });
  fitCamera();
  if (state.phase !== 'night' || !state.troops.length || offscreenAttacks(state, cam, CONFIG.camera.hudTop, 0).length) {
    throw new Error('The night smoke run did not frame every attack entrance');
  }
  const dt = 1 / CONFIG.sim.tickRate;
  for (let i = 0; i < 14 * CONFIG.sim.tickRate; i++) step(state, dt);
};

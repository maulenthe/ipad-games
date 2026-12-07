// Wiring: state <-> loop <-> input <-> render <-> UI <-> save.
import { offscreenAttacks } from './attack-view.js';
import { canAdvanceApproach } from './sim/combat.js';
import { CONFIG, GAME } from './config.js';
import { createState, step } from './sim/state.js';
import { applyAction, conquestInfo } from './sim/actions.js';
import { hasDecree } from './sim/council.js';
import { isFrontier } from './sim/rules.js';
import { mapBounds, nightViewBounds, ownedBounds, regionAt } from './sim/map.js';
import { createLoop } from './engine/loop.js';
import { attachInput } from './engine/input.js';
import { createCamera, setViewport, fitBounds, screenToWorld, worldToScreen, panBy, zoomAt } from './engine/camera.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { createUI, fmt } from './ui.js';
import { applyCssTheme } from './theme.js';

import { inspectSite } from './sim/placement.js';
import { siteBonus, terrainOf } from './sim/terrain.js';
import { planWallLine } from './sim/wall-line.js';
import { placementLinks } from './sim/synergies.js';
import { nightLabel, registerResult } from './sim/campaign.js';
import { waveDef } from './sim/waves.js';
import { guideStep, advance, buildTarget, campaignUnlocked, firstTip, restartGuide } from './tutorial.js';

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
let cachedSlot;
let cachedFor;
function target() {
  const step = currentGuide();
  if (step?.building) {
    if (cachedFor !== step.building || !cachedSlot || state.slots[cachedSlot.id] !== cachedSlot || cachedSlot.building) {
      cachedSlot = buildTarget(state, step.building);
      cachedFor = step.building;
    }
    return cachedSlot;
  }
  if (step?.event === 'inspect') return state.regions.find(r => r.ring === 1 && !r.owned);
  return null;
}

let speed = 1;
let speedBeforeModal = 1;
let selectedSlot = null;
let placement = null;
let selectedRegion = null;
let guidePreviewOpen = false;
let lastPhase = state.phase;
let summaryStarted = null;

const mb = mapBounds(state.regions);
const cam = createCamera({
  x: 0, y: 0,
  minZoom: CONFIG.camera.minZoom,
  maxZoom: CONFIG.camera.maxZoom,
  bounds: mb,
});

let focusedGuideRegion = null;

function fitCamera(showAttacks = state.phase === 'night') {
  focusedGuideRegion = null;
  const expanded = state.regions.some(({ id, owned }) => id !== 0 && owned);
  const { fitMargin, startFitMargin, hudTop, hudBottom } = CONFIG.camera;
  const objective = state.campaign === 'citadel' ? CONFIG.campaigns.citadel.targetRegion : undefined;
  const bounds = showAttacks
    ? nightViewBounds(state, objective)
    : ownedBounds(state.regions, objective);
  fitBounds(cam, bounds, expanded ? fitMargin : startFitMargin, hudTop, hudBottom);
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
  if (guide && !optionalDuringNight && (action.type === 'build' ? action.building !== guide.event || action.slot !== target()?.id
    : action.type !== guide.event)) {
    ui.showToast(guide.text);
    return { ok: false };
  }
  const result = applyAction(state, action);
  if (!result.ok && result.reason) ui.showToast(result.reason);
  if (result.ok) {
    if (['build', 'place', 'buildWallLine', 'relocate', 'demolish'].includes(action.type)) renderer.invalidateTrees();
    progress(action.type === 'build' ? action.building : action.type);
  }
  return result;
}

function finishGuidePreview() {
  if (!guidePreviewOpen) return;
  guidePreviewOpen = false;
  fitCamera();
}

function selectSlot(id) {
  finishGuidePreview();
  const building = id == null ? null : state.slots[id].building;
  if (!currentGuide() && building?.level === 1 && CONFIG.upgrades[building.type] && firstTip(meta, 'upgrade')) {
    ui.showToast('Wähle beim ersten Upgrade einen Pfad für Stufe 2 und 3.'); saver.saveMeta(meta);
  }
  selectedSlot = id;
  selectedRegion = null;
  if (id == null) ui.closeSlot(); else ui.openSlot(state, state.slots[id]);
}

function selectRegion(id, guideHandoff = false) {
  finishGuidePreview();
  selectedSlot = null;
  selectedRegion = id;
  guidePreviewOpen = guideHandoff;
  ui.openRegion(state, state.regions[id], guideHandoff);
}

function openConstruction() {
  placement = null;
  selectSlot(null);
  ui.openConstruction(state);
}

function setState(next) {
  placement = null;
  summaryStarted = null;
  ui.closeNightSummary();
  state = next;
  guidePreviewOpen = false;
  lastPhase = state.phase;
  selectSlot(null);
  renderer.reset();
  fitCamera();
}

function newGame(difficulty, campaign = 'short') {
  if (!campaignUnlocked(meta, campaign)) return;
  started = true;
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
  summaryStarted = null;
  ui.closeNightSummary();
  speed = 0;
  ui.setSpeed(speed);
  ui.showError();
}
window.addEventListener('error', (e) => onFatal(e.error || e.message));
window.addEventListener('unhandledrejection', (e) => onFatal(e.reason));

// Cheapest building per slot kind (for the "affordable" pulse).
const minCost = { build: Infinity, wall: Infinity };
for (const def of Object.values(CONFIG.buildings)) {
  const k = def.slot === 'feature' ? def.feature : def.slot;
  minCost[k] = Math.min(minCost[k] ?? Infinity, def.cost);
}

const ui = createUI(document.getElementById('ui'), {
  onSpeed(s) { speed = s; ui.setSpeed(speed); },
  onModal(open) {
    if (open) { speedBeforeModal = speed; speed = 0; } else { speed = speedBeforeModal; }
    ui.setSpeed(speed);
  },
  onNewGame: newGame,
  sessionInfo: () => ({ started, canResume: started && (state.phase === 'day' || state.phase === 'night'),
    difficulty: state.difficulty, progress: nightLabel(state) + ' · ' + CONFIG.difficulty[state.difficulty].name,
    records: meta.records, citadelUnlocked: campaignUnlocked(meta, 'citadel') }),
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
  onPickBuilding(type, slotId = null) {
    placement = { type, slotId, preview: null };
    selectSlot(null);
    ui.openPlacement(state, placement);
  },
  onConfirmPlacement() {
    if (!placement?.preview) return;
    const { slotId, type, preview } = placement;
    const action = placement.wallLine
      ? { type: 'buildWallLine', start: placement.wallLine.start, end: placement.wallLine.end }
      : slotId === null
      ? { type: 'place', building: type, x: preview.x, y: preview.y }
      : { type: 'relocate', slot: slotId, x: preview.x, y: preview.y };
    const result = dispatch(action);
    if (result.ok) {
      placement = null;
      selectSlot(result.slot);
      save();
    }
  },
  onDemolish(slot) {
    const result = dispatch({ type: 'demolish', slot });
    if (result.ok) { selectSlot(null); ui.showToast('Abriss · +' + result.refund + ' Gold'); save(); }
  },
  onRefit(slot, path) {
    if (dispatch({ type: 'refit', slot, path }).ok) { selectSlot(slot); ui.showToast('Gebäude umgerüstet.'); save(); }
  },
  onMainAction() {
    placement = null;
    if (state.phase === 'day') {
      if (dispatch({ type: 'startNight' }).ok) {
        selectSlot(null);
        fitCamera();
        save();
      }
    } else if (state.phase === 'night') {
      if (dispatch({ type: 'skipNight' }).ok) {
        lastPhase = 'night';
        summaryStarted = performance.now();
        ui.clearToast();
        ui.showNightSummary(state.report, state.phase);
        save();
      }
    } else if (state.phase === 'won' || state.phase === 'lost') {
      ui.showEnd(state);
    }
  },
  onNightReport() { ui.showNightReport(state.report, { regions: morningRegions(), state }); },
  onPreviewRegion(id) { selectRegion(id); },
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
  onBuild(slot, building) {
    if (dispatch({ type: 'build', slot, building }).ok) {
      if (currentGuide()) selectSlot(null); else ui.openSlot(state, state.slots[slot]);
      save();
    }
  },
  onUpgrade(slot, path) {
    if (dispatch({ type: 'upgrade', slot, path }).ok) {
      ui.openSlot(state, state.slots[slot]);
      ui.showToast(`Stufe ${state.slots[slot].building.level} erreicht`);
      save();
    }
  },
  onRebuild(slot) {
    if (dispatch({ type: 'rebuild', slot }).ok) { ui.openSlot(state, state.slots[slot]); save(); }
  },
  onCloseSlot() { placement = null; selectSlot(null); },
  onConquer(region) {
    if (dispatch({ type: 'conquer', region }).ok) {
      const g = state.regions[region];
      selectSlot(null);
      fitCamera(true);
      ui.showToast(`⚑ ${g.name} gehört jetzt zu deinem Reich`);
      save();
    }
  },
});
ui.setSpeed(speed);

function slotAt(wx, wy) {
  const r = CONFIG.map.tapRadius;
  let best = null; let bestD = r * r;
  for (const s of state.slots) {
    if (!state.regions[s.regionId].owned || (!currentGuide() && !s.building && s.kind !== 'feature')) continue;
    const d = (s.x - wx) ** 2 + (s.y - wy) ** 2;
    if (d <= bestD) { best = s; bestD = d; }
  }
  return best;
}

function previewPlacement(x, y, notify = false) {
  const w = screenToWorld(cam, x, y);
  const check = inspectSite(state, placement.type, w.x, w.y, placement.slotId);
  placement.preview = check.site ?? null;
  // Terrain maps: a red footprint shows where and why the ground is blocked.
  const terrain = terrainOf(state);
  placement.blocked = terrain && check.reason ? { x: w.x, y: w.y, reason: check.reason } : null;
  placement.ground = terrain ? siteBonus(terrain, placement.type, w.x, w.y) : null;
  placement.links = check.site ? placementLinks(state, placement.type, check.site, placement.slotId) : [];
  if (notify && check.reason && !terrain) ui.showToast(check.reason);
  ui.openPlacement(state, placement);
}

attachInput(canvas, {
  onDragStart(x, y) {
    if (state.phase !== 'day' || !placement || placement.type !== 'palisade' || placement.slotId !== null) return false;
    placement.lineStart = screenToWorld(cam, x, y);
    return true;
  },
  onDragMove(x, y) {
    if (!placement?.lineStart) return;
    const line = planWallLine(state, placement.lineStart, screenToWorld(cam, x, y));
    placement.wallLine = line.reason ? null : line;
    placement.preview = line.sites?.[0] ?? null;
    placement.links = [];
    ui.openPlacement(state, placement);
  },
  onDragEnd(x, y) {
    if (!placement?.lineStart) return;
    const line = planWallLine(state, placement.lineStart, screenToWorld(cam, x, y));
    placement.wallLine = line.reason ? null : line;
    placement.preview = line.sites?.[0] ?? null;
    placement.links = [];
    delete placement.lineStart;
    if (line.reason) ui.showToast(line.reason);
    ui.openPlacement(state, placement);
  },
  onTap(x, y) {
    const w = screenToWorld(cam, x, y);
    if (state.phase !== 'day') return;
    if (placement) {
      placement.wallLine = null;
      previewPlacement(x, y, true);
      return;
    }
    const s = slotAt(w.x, w.y);
    if (s && currentGuide()?.building && target()?.id !== s.id) { ui.showToast(currentGuide().text); return; }
    if (s && target()?.id === s.id && currentGuide()?.building) {
      selectSlot(s.id);
      progress(currentGuide().building === 'house' ? 'selectHouse' : 'selectArcher');
      return;
    }
    if (s) { selectSlot(s.id !== selectedSlot ? s.id : null); return; }
    const terrain = terrainOf(state);
    const g = terrain ? (Math.hypot(w.x, w.y) <= terrain.buildRadius ? state.regions[0] : null) : regionAt(state.regions, w.x, w.y);
    if (g && !g.owned && g.id !== selectedRegion) {
      const guideHandoff = currentGuide()?.event === 'inspect' && target()?.id === g.id;
      if (guideHandoff) progress('inspect');
      selectRegion(g.id, guideHandoff);
    } else if (g?.owned && !currentGuide() && !ui.isSheetOpen() && Math.hypot(w.x, w.y) > CONFIG.map.castle.radius) {
      openConstruction();
    } else {
      selectSlot(null);
    }
  },
  onPan: (dx, dy) => panBy(cam, dx, dy),
  onZoom: (x, y, f) => zoomAt(cam, x, y, f),
});

function morningRegions() {
  if (currentGuide() || state.phase !== 'day') return [];
  return ['forest', 'quarry'].flatMap(feature => {
    const region = state.regions.find(r => r.feature === feature && !r.owned && isFrontier(state, r));
    return region ? [region] : [];
  });
}

function updateGuide() {
  if (state.phase === 'day' && state.night > 1 && currentGuide()?.event === 'watchNight') progress('watchNight');
  const step = currentGuide();
  const waiting = step?.event === 'inspect' && state.phase === 'night';
  const point = !waiting && target();
  if (step?.event !== 'inspect') focusedGuideRegion = null;
  else if (point && focusedGuideRegion !== point) {
    focusedGuideRegion = point;
    const location = worldToScreen(cam, point.x, point.y);
    const left = cam.viewW * 0.2;
    const right = cam.viewW * 0.7;
    panBy(cam, Math.max(left, Math.min(right, location.x)) - location.x, 0);
  }
  let selector = step?.selector;
  if (step?.building && step.event === step.building && selectedSlot === point?.id) selector = '[data-build="' + step.building + '"]';
  ui.guide(step, meta.step, waiting, selector, point && worldToScreen(cam, point.x, point.y));
}

function onPhaseChange(prev) {
  if (prev === 'night' && state.phase === 'day' && state.report) {
    const wasGuided = Boolean(currentGuide());
    progress('watchNight');
    let advice = '';
    if (!wasGuided && firstTip(meta, 'council')) {
      advice = 'Öffne den Kronrat. Wähle einen Beschluss für dein Reich.';
      saver.saveMeta(meta);
    } else if (!wasGuided && firstTip(meta, 'expansion')) {
      advice = 'Baue eine Kaserne. Mit Truppen eroberst du Regionen im Nebel.';
      saver.saveMeta(meta);
    } else if (!wasGuided) {
      const wave = waveDef(state.night, state.campaign);
      const types = wave.boss ? [wave.boss, ...wave.groups.map(({ type }) => type)] : wave.groups.map(({ type }) => type);
      const introduced = types.find((type) => type !== 'raider' && firstTip(meta, 'enemy-' + type));
      if (introduced) {
        const { name, desc } = CONFIG.enemies[introduced];
        advice = name + ' · ' + desc;
        saver.saveMeta(meta);
      }
    }
    ui.showNightReport(state.report, { advice, regions: morningRegions(), state });
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (state.campaign === 'short') finishGuide();
    if (registerResult(meta, state)) saver.saveMeta(meta);
    ui.showEnd(state);
  }
  save();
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

let debugOn = false;
let fpsFrames = 0;
let fpsT0 = performance.now();
let simMs = 0;

const loop = createLoop({
  tickRate: CONFIG.sim.tickRate,
  getSpeed: () => summaryStarted === null ? speed : 0,
  update: (dt) => {
    const t0 = debugOn ? performance.now() : 0;
    step(state, dt);
    if (debugOn) simMs += performance.now() - t0;
  },
  render: () => {
    if (errorOpen) return;
    if (summaryStarted !== null) {
      const elapsed = (performance.now() - summaryStarted) / 1000;
      ui.setNightSummaryProgress(elapsed);
      if (elapsed < CONFIG.nights.summarySeconds) return;
      summaryStarted = null;
      ui.closeNightSummary();
    }
    if (state.phase !== lastPhase) { const prev = lastPhase; lastPhase = state.phase; onPhaseChange(prev); }
    const items = [['🪙', fmt(state.gold)], ['🌙', nightLabel(state)]];
    if (state.troops.length || state.slots.some((s) => s.building?.type === 'barracks')) items.push(['🛡', state.troops.length]);
    if (state.council.points > 0) items.push(['👑', fmt(state.council.points)]);
    if (hasDecree(state, 'blessing') && state.phase === 'night') items.push(['Mana', Math.floor(state.council.mana)]);
    const castleHp = Math.ceil(state.castle.hp);
    items.push(['🏰', `${fmt(castleHp)}/${fmt(state.castle.maxHp)}`, [castleHp, state.castle.maxHp]]);
    ui.setResources(items);
    const shields = state.phase === 'day'
      ? state.wave.attacks.reduce((total, { counts }) => total + (counts.shieldbearer ?? 0), 0) : 0;
    ui.update(state, { hint: shields ? `🛡 ${shields} Schildträger · Baue Magiertürme` : '',
      approach: speed > 0 && canAdvanceApproach(state),
      guiding: Boolean(currentGuide()), inspectFirst: currentGuide()?.event === 'inspect' });
    updateGuide();
    const guiding = Boolean(currentGuide());
    updateAttackEdges(guiding);
    const t0 = performance.now();
    renderer.draw(state, cam, { selectedSlot, selectedRegion, now: t0 / 1000,
      minCost, guiding, placement, attackEdges, hudBottom: ui.hudBottom() });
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
window.__game = { get state() { return state; }, dispatch, cam, step, selectSlot };

// Smoke run: show the expanded night front on the large iPad and the council on the compact iPad.
window.__smoke = () => {
  started = true;
  ui.closeModal();
  if (state.phase !== 'day' || state.night !== 1 || state.slots.some((s) => s.building)) return;
  finishGuide();
  selectSlot(null);
  fitCamera();
  const road = state.paths[state.wave.attacks[0].pathId];
  const a = Math.atan2(road.pts[0].y, road.pts[0].x);
  const builds = state.slots.filter((s) => s.kind === 'build' && s.regionId === 0)
    .sort((p, q) => Math.abs(Math.atan2(Math.sin(Math.atan2(p.y, p.x) - a), Math.cos(Math.atan2(p.y, p.x) - a)))
      - Math.abs(Math.atan2(Math.sin(Math.atan2(q.y, q.x) - a), Math.cos(Math.atan2(q.y, q.x) - a))));
  dispatch({ type: 'build', slot: builds[0].id, building: 'archer' });
  dispatch({ type: 'build', slot: builds[builds.length - 1].id, building: 'house' });
  const wall = state.slots[road.walls[0].slot];
  dispatch({ type: 'build', slot: wall.id, building: 'palisade' });
  dispatch({ type: 'startNight' });
  if (!dispatch({ type: 'skipNight' }).ok || state.phase !== 'day' || state.council.points === 0) {
    throw new Error('The Nightfall Keep smoke setup did not reach dawn');
  }
  if (cam.viewW === 1180) {
    ui.showCouncil(state);
    const cards = document.querySelectorAll('.council-node');
    const count = CONFIG.council.branches.reduce((total, branch) => total + branch.nodes.length, 0);
    if (cards.length !== count || [...cards].some(card => !card.querySelector('.council-effects dd')?.textContent.includes('→'))) {
      throw new Error('The council smoke run is missing a before-and-after value');
    }
    return;
  }
  const east = state.regions.find(region => region.key === 'e1');
  const barracks = builds.find(slot => !slot.building);
  state.gold = Math.max(state.gold, CONFIG.buildings.barracks.cost + conquestInfo(state, east).cost.gold);
  dispatch({ type: 'build', slot: barracks.id, building: 'barracks' });
  selectRegion(east.id);
  const conquest = document.querySelector('.conquest-action');
  if (!conquest?.querySelector('.conquest-threat')?.textContent.includes('Gegner')) {
    throw new Error('The conquest smoke run is missing the attack forecast');
  }
  conquest.click();
  dispatch({ type: 'startNight' });
  fitCamera();
  if (!east.owned || state.phase !== 'night' || offscreenAttacks(state, cam, CONFIG.camera.hudTop, 0).length) {
    throw new Error('The expanded night smoke run did not frame every attack entrance');
  }
  const dt = 1 / CONFIG.sim.tickRate;
  for (let i = 0; i < 14 * CONFIG.sim.tickRate; i++) step(state, dt);
};

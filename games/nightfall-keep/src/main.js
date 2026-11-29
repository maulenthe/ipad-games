// Wiring: state <-> loop <-> input <-> render <-> UI <-> save.
import { CONFIG, GAME } from './config.js';
import { createState, step } from './sim/state.js';
import { applyAction } from './sim/actions.js';
import { hasDecree } from './sim/council.js';
import { mapBounds, ownedBounds, regionAt } from './sim/map.js';
import { createLoop } from './engine/loop.js';
import { attachInput } from './engine/input.js';
import { createCamera, setViewport, screenToWorld, worldToScreen, panBy, zoomAt } from './engine/camera.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { createUI, fmt } from './ui.js';
import { applyCssTheme } from './theme.js';

import { inspectSite } from './sim/placement.js';
import { placementLinks } from './sim/synergies.js';
import { lastNight } from './sim/campaign.js';
import { guideStep, advance, buildTarget, firstTip } from './tutorial.js';

applyCssTheme();

const canvas = document.getElementById('game');
const saver = createSaver(GAME.slug);
const loaded = saver.load();
let state = loaded ?? createState(undefined, 'normal', 'short');
let started = Boolean(loaded);
const meta = saver.loadMeta({ step: loaded ? CONFIG.guide.length : 0, tips: true, seen: [] });
function progress(event) {
  if (advance(meta, event)) { save(); saver.saveMeta(meta); }
}
function finishGuide() {
  meta.step = CONFIG.guide.length;
  saver.saveMeta(meta);
}
let cachedSlot;
let cachedFor;
function target() {
  const step = guideStep(meta);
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
let armed = null; // ability waiting for a target tap
let lastPhase = state.phase;
let summaryStarted = null;

const mb = mapBounds(state.regions);
const cam = createCamera({
  x: 0, y: 0,
  minZoom: CONFIG.camera.minZoom,
  maxZoom: CONFIG.camera.maxZoom,
  bounds: mb,
});

// HUD (top) and the action bar (bottom) cover part of the screen.
const HUD_TOP = 70;
const HUD_BOTTOM = 100;

function fitCamera() {
  const b = ownedBounds(state.regions);
  const w = (b.maxX - b.minX) * CONFIG.camera.fitMargin;
  const h = (b.maxY - b.minY) * CONFIG.camera.fitMargin;
  cam.zoom = Math.max(cam.minZoom, Math.min(cam.maxZoom,
    Math.min(cam.viewW / w, (cam.viewH - HUD_TOP - HUD_BOTTOM) / h)));
  cam.x = (b.minX + b.maxX) / 2;
  cam.y = (b.minY + b.maxY) / 2 - (HUD_TOP - HUD_BOTTOM) / 2 / cam.zoom;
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
  const guide = guideStep(meta);
  const optionalDuringNight = state.phase === 'night' && ['skipNight', 'fireRain', 'castleBlessing'].includes(action.type);
  if (guide && !optionalDuringNight && (action.type === 'build' ? action.building !== guide.event || action.slot !== target()?.id
    : action.type !== guide.event)) {
    ui.showToast(guide.text);
    return { ok: false };
  }
  const result = applyAction(state, action);
  if (!result.ok && result.reason) ui.showToast(result.reason);
  if (result.ok) progress(action.type === 'build' ? action.building : action.type);
  return result;
}

function selectSlot(id) {
  const building = id == null ? null : state.slots[id].building;
  if (!guideStep(meta) && building?.level === 1 && CONFIG.upgrades[building.type] && firstTip(meta, 'upgrade')) {
    ui.showToast('Wähle beim ersten Upgrade einen Pfad für Stufe 2 und 3.'); saver.saveMeta(meta);
  }
  selectedSlot = id;
  selectedRegion = null;
  if (id == null) ui.closeSlot(); else ui.openSlot(state, state.slots[id]);
}

function selectRegion(id) {
  selectedSlot = null;
  selectedRegion = id;
  if (id == null) ui.closeSlot(); else ui.openRegion(state, state.regions[id]);
}

function setState(next) {
  placement = null;
  summaryStarted = null;
  ui.closeNightSummary();
  state = next;
  lastPhase = state.phase;
  selectSlot(null);
  armed = null;
  renderer.reset();
  fitCamera();
}

function newGame(difficulty) {
  started = true;
  ui.clearToast();
  if (guideStep(meta)) { meta.step = 0; saver.saveMeta(meta); }
  setState(createState(undefined, difficulty, 'short'));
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
    difficulty: state.difficulty, progress: 'Nacht ' + state.night + ' / ' + lastNight(state)
      + ' · ' + CONFIG.difficulty[state.difficulty].name }),
  debugEnabled: () => debugOn,
  onGuideRestart(difficulty) { meta.step = 0; newGame(difficulty); },
  onGuideSkip: finishGuide,
  tipsEnabled: () => meta.tips,
  onTips() { meta.tips = !meta.tips; saver.saveMeta(meta); },
  getExportCode: () => saver.exportCode(state),
  onImport(code) {
    try { setState(saver.importCode(code)); started = true; finishGuide(); save(); return null; }
    catch (e) { return e.message || 'Code ungültig'; }
  },
  guiding: () => Boolean(guideStep(meta)),
  onConstruction() {
    placement = null;
    selectSlot(null);
    ui.openConstruction(state);
  },
  onPickBuilding(type, slotId = null) {
    placement = { type, slotId, preview: null };
    selectSlot(null);
    ui.openPlacement(state, placement);
  },
  onConfirmPlacement() {
    if (!placement?.preview) return;
    const { slotId, type, preview } = placement;
    const action = slotId === null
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
      if (dispatch({ type: 'startNight' }).ok) { selectSlot(null); save(); }
    } else if (state.phase === 'night') {
      if (dispatch({ type: 'skipNight' }).ok) {
        lastPhase = 'night';
        armed = null;
        summaryStarted = performance.now();
        ui.clearToast();
        ui.showNightSummary(state.report, state.phase);
        save();
      }
    } else if (state.phase === 'won' || state.phase === 'lost') {
      ui.showEnd(state);
    }
  },
  onArmAbility(id) { armed = armed === id ? null : id; },
  onCastleBlessing() {
    if (dispatch({ type: 'castleBlessing' }).ok) {
      ui.showToast('Der Burgsegen heilt die Burg.');
      save();
    }
  },
  onNightReport() { ui.showNightReport(state.report); },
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
      if (guideStep(meta)) selectSlot(null); else ui.openSlot(state, state.slots[slot]);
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
    if (!state.regions[s.regionId].owned || (!guideStep(meta) && !s.building && s.kind !== 'feature')) continue;
    const d = (s.x - wx) ** 2 + (s.y - wy) ** 2;
    if (d <= bestD) { best = s; bestD = d; }
  }
  return best;
}

attachInput(canvas, {
  onTap(x, y) {
    const w = screenToWorld(cam, x, y);
    if (state.phase === 'night') {
      if (armed === 'fireRain') {
        if (dispatch({ type: 'fireRain', x: w.x, y: w.y }).ok) armed = null;
      }
      return;
    }
    if (state.phase !== 'day') return;
    if (placement) {
      const check = inspectSite(state, placement.type, w.x, w.y, placement.slotId);
      placement.preview = check.site ?? null;
      placement.links = check.site ? placementLinks(state, placement.type, check.site, placement.slotId) : [];
      if (check.reason) ui.showToast(check.reason);
      ui.openPlacement(state, placement);
      return;
    }
    const s = slotAt(w.x, w.y);
    if (s && guideStep(meta)?.building && target()?.id !== s.id) { ui.showToast(guideStep(meta).text); return; }
    if (s && target()?.id === s.id && guideStep(meta)?.building) {
      selectSlot(s.id);
      progress(guideStep(meta).building === 'house' ? 'selectHouse' : 'selectArcher');
      return;
    }
    if (s) { selectSlot(s.id !== selectedSlot ? s.id : null); return; }
    const g = regionAt(state.regions, w.x, w.y);
    if (g && !g.owned && g.id !== selectedRegion) {
      if (guideStep(meta)?.event === 'inspect' && target()?.id === g.id) progress('inspect');
      selectRegion(g.id);
    }
    else selectSlot(null);
  },
  onPan: (dx, dy) => panBy(cam, dx, dy),
  onZoom: (x, y, f) => zoomAt(cam, x, y, f),
});

function updateGuide() {
  if (state.phase === 'day' && state.night > 1 && guideStep(meta)?.event === 'watchNight') progress('watchNight');
  const step = guideStep(meta);
  const waiting = step?.event === 'inspect' && state.phase === 'night';
  const point = !waiting && target();
  let selector = step?.selector;
  if (step?.building && step.event === step.building && selectedSlot === point?.id) selector = '[data-build="' + step.building + '"]';
  ui.guide(step, meta.step, waiting, selector, point && worldToScreen(cam, point.x, point.y));
}

function onPhaseChange(prev) {
  if (prev === 'night' && state.phase === 'day' && state.report) {
    const wasGuided = Boolean(guideStep(meta));
    progress('watchNight');
    armed = null;
    let advice = '';
    if (!wasGuided && firstTip(meta, 'council')) {
      advice = 'Öffne den Kronrat. Wähle einen Beschluss für dein Reich.';
      saver.saveMeta(meta);
    } else if (!wasGuided && firstTip(meta, 'expansion')) {
      advice = 'Baue eine Kaserne. Mit Truppen eroberst du Regionen im Nebel.';
      saver.saveMeta(meta);
    } else if (!wasGuided) {
      const wave = CONFIG.nights.waves[state.night - 1];
      const types = wave.boss ? [wave.boss, ...wave.groups.map(({ type }) => type)] : wave.groups.map(({ type }) => type);
      const introduced = types.find((type) => type !== 'raider' && firstTip(meta, 'enemy-' + type));
      if (introduced) {
        const { name, desc } = CONFIG.enemies[introduced];
        advice = name + ' · ' + desc;
        saver.saveMeta(meta);
      }
    }
    ui.showNightReport(state.report, advice);
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    armed = null;
    finishGuide();
    ui.showEnd(state);
  }
  save();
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
    const items = [['🪙', fmt(state.gold)], ['🌙', `Nacht ${state.night}/${lastNight(state)}`]];
    if (state.troops.length || state.slots.some((s) => s.building?.type === 'barracks')) items.push(['🛡', state.troops.length]);
    if (state.council.points > 0) items.push(['👑', fmt(state.council.points)]);
    if (hasDecree(state, 'blessing') && state.phase === 'night') items.push(['Mana', Math.floor(state.council.mana)]);
    const castleHp = Math.ceil(state.castle.hp);
    items.push(['🏰', `${fmt(castleHp)}/${fmt(state.castle.maxHp)}`, [castleHp, state.castle.maxHp]]);
    ui.setResources(items);
    ui.update(state, { armed, hint: '', guiding: Boolean(guideStep(meta)), inspectFirst: guideStep(meta)?.event === 'inspect' });
    updateGuide();
    const t0 = performance.now();
    renderer.draw(state, cam, { selectedSlot, selectedRegion, now: t0 / 1000, minCost, guiding: Boolean(guideStep(meta)), placement });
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

// Smoke run: on a fresh game build a small defence, start night 1 and fast-forward into the fight.
window.__smoke = () => {
  started = true;
  ui.closeModal();
  if (state.phase !== 'day' || state.night !== 1 || state.slots.some((s) => s.building)) return;
  finishGuide();
  selectSlot(null);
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
  const dt = 1 / CONFIG.sim.tickRate;
  for (let i = 0; i < 14 * CONFIG.sim.tickRate; i++) step(state, dt);
  const e = state.enemies[0];
  if (e) dispatch({ type: 'fireRain', x: e.x, y: e.y });
};

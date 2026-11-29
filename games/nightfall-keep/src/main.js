// Wiring: state <-> loop <-> input <-> render <-> UI <-> save.
import { CONFIG, GAME } from './config.js';
import { createState, step } from './sim/state.js';
import { applyAction } from './sim/actions.js';
import { mapBounds, ownedBounds, regionAt } from './sim/map.js';
import { createLoop } from './engine/loop.js';
import { attachInput } from './engine/input.js';
import { createCamera, setViewport, screenToWorld, panBy, zoomAt } from './engine/camera.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { createUI, fmt } from './ui.js';
import { applyCssTheme } from './theme.js';

applyCssTheme();

const canvas = document.getElementById('game');
const saver = createSaver(GAME.slug);
let state = saver.load() ?? createState();
let speed = 1;
let speedBeforeModal = 1;
let selectedSlot = null;
let selectedRegion = null;
let armed = null; // ability waiting for a target tap
let lastPhase = state.phase;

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
  const result = applyAction(state, action);
  if (!result.ok && result.reason) ui.showToast(result.reason);
  return result;
}

function selectSlot(id) {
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
  state = next;
  lastPhase = state.phase;
  selectSlot(null);
  armed = null;
  renderer.reset();
  fitCamera();
}

function newGame() {
  setState(createState());
  save();
}

// --- Stability (STANDARDS §2): pause + friendly screen, no saving of a broken state ---
let errorOpen = false;
function save() { if (!errorOpen) saver.save(state); }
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
  getExportCode: () => saver.exportCode(state),
  onImport(code) {
    try { setState(saver.importCode(code)); save(); return null; }
    catch (e) { return e.message || 'Code ungültig'; }
  },
  onMainAction() {
    if (state.phase === 'day') {
      if (dispatch({ type: 'startNight' }).ok) { selectSlot(null); save(); }
    } else if (state.phase === 'won' || state.phase === 'lost') {
      ui.showEnd(state);
    }
  },
  onArmAbility(id) { armed = armed === id ? null : id; },
  onToggleDebug() { debugOn = !debugOn; if (!debugOn) ui.setDebug(null); },
  onErrorContinue() { errorOpen = false; },
  onErrorReload() { errorOpen = false; setState(saver.load() ?? createState()); },
  onBuild(slot, building) {
    if (dispatch({ type: 'build', slot, building }).ok) { ui.openSlot(state, state.slots[slot]); save(); }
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
  onCloseSlot: () => selectSlot(null),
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
    if (!state.regions[s.regionId].owned) continue;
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
    const s = slotAt(w.x, w.y);
    if (s) { selectSlot(s.id !== selectedSlot ? s.id : null); return; }
    const g = regionAt(state.regions, w.x, w.y);
    if (g && !g.owned && g.id !== selectedRegion) selectRegion(g.id);
    else selectSlot(null);
  },
  onPan: (dx, dy) => panBy(cam, dx, dy),
  onZoom: (x, y, f) => zoomAt(cam, x, y, f),
});

function currentHint() {
  if (selectedSlot != null || selectedRegion != null) return '';
  if (state.phase === 'day' && state.night === 1 && !state.slots.some((s) => s.building)) {
    return 'Tippe auf einen Bauplatz (+), um zu bauen. Rote Pfeile zeigen, woher heute Nacht Plünderer kommen.';
  }
  if (state.phase === 'day' && state.night >= 2 && state.stats.conquered === 0
    && !state.slots.some((s) => s.building?.type === 'barracks')) {
    return 'Baue eine Kaserne. Mit Truppen eroberst du Regionen im Nebel.';
  }
  if (state.phase === 'day' && state.night >= 2 && state.stats.conquered === 0 && state.troops.length >= 2) {
    return 'Tippe auf eine Region im Nebel, um sie zu erobern.';
  }
  if (state.phase === 'day' && state.night === 2 && !state.slots.some((s) => s.building?.level > 1)) {
    return 'Tippe auf ein Gebäude. Wähle beim ersten Upgrade einen Pfad für Stufe 2 und 3.';
  }
  if (state.phase === 'night' && armed) return 'Tippe auf die Karte: Dort fällt der Feuerregen.';
  if (state.phase === 'night' && state.night === 1 && state.abilities.fireRain.cd === 0 && state.enemies.length > 0) {
    return 'Tippe unten auf Feuerregen. Tippe dann auf eine Gruppe Gegner.';
  }
  return '';
}

function onPhaseChange(prev) {
  if (prev === 'night' && state.phase === 'day' && state.report) {
    const r = state.report;
    ui.showToast(`☀ Nacht ${r.night} überstanden: +${r.income} Gold${r.ruins ? ` · ${r.ruins} Ruine${r.ruins > 1 ? 'n' : ''}` : ''}`);
    armed = null;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    armed = null;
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
  getSpeed: () => speed,
  update: (dt) => {
    const t0 = debugOn ? performance.now() : 0;
    step(state, dt);
    if (debugOn) simMs += performance.now() - t0;
  },
  render: () => {
    if (errorOpen) return;
    if (state.phase !== lastPhase) { const prev = lastPhase; lastPhase = state.phase; onPhaseChange(prev); }
    const items = [['🪙', fmt(state.gold)], ['🌙', `Nacht ${state.night}/${CONFIG.nights.victoryNight}`]];
    if (state.troops.length || state.slots.some((s) => s.building?.type === 'barracks')) items.push(['🛡', state.troops.length]);
    if (state.phase === 'night') items.push(['🏰', `${fmt(Math.ceil(state.castle.hp))}/${fmt(state.castle.maxHp)}`]);
    ui.setResources(items);
    ui.update(state, { armed, hint: currentHint() });
    const t0 = performance.now();
    renderer.draw(state, cam, { selectedSlot, selectedRegion, now: t0 / 1000, minCost });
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
  if (state.phase !== 'day' || state.night !== 1 || state.slots.some((s) => s.building)) return;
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

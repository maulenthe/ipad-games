// Debug and smoke hooks (moved out of main.js, Code-Atlas Scheibe 26): window.__game for the QA, art and smoke scripts
// (scripts/smoke.mjs, tests/*.mjs), window.__smoke for the scripted smoke run. Side-effect free for players.
// devFrameText(perf, state, now) – the developer overlay (menu), moved out of main.js with Code-Atlas Scheibe 38.
// installDevHooks(host) – host: { now: () => state, dispatch, cam, renderer, ui, start(mapId, difficulty),
//   pick(type), select(id), hudCover(), closeTitle(), selectFirst(type) }
import { CONFIG } from './config.js';
import { step } from './sim/state.js';
import { TERRAIN, getMap } from './sim/map.js';
import { screenToWorld, worldToScreen } from './engine/camera.js';
import { puffsAlive } from './factoryglow.js';
import { fxAlive } from './fxview.js';

/** Developer overlay: smoothed FPS / frame time, simulation and render cost, entity counts (text twice a second, else null). */
export function devFrameText(perf, state, now) {
  if (perf.lastFrame) {
    const ms = now - perf.lastFrame;
    perf.frameMs = perf.frameMs * 0.9 + ms * 0.1;
    perf.fps = 1000 / Math.max(1, perf.frameMs);
  }
  perf.lastFrame = now;
  const sim = perf.simMs;
  perf.simMs = 0;
  perf.simAvg = (perf.simAvg ?? 0) * 0.9 + sim * 0.1;
  if (now - perf.lastText < 500) return null;
  perf.lastText = now;
  const f = (n) => n.toFixed(1).replace('.', ',');
  return `FPS ${Math.round(perf.fps)} · Frame ${f(perf.frameMs)} ms\nSimulation ${f(perf.simAvg)} ms · Zeichnen ${f(perf.renderMs)} ms\n`
    + `Gegner ${state.enemies.length} · Lieferungen ${state.carriers.length} · Effekte ${state.fx.length} · Teile ${fxAlive() + puffsAlive()}\n`
    + `Granaten ${state.shells.length} · Minen ${state.mines.length} · Pfützen ${state.puddles.length} · Gebäude ${state.buildings.length}`;
}

export function installDevHooks(host) {
  const T = CONFIG.world.tile;
  const { cam, dispatch, ui, renderer } = host;
  window.__game = {
    get state() { return host.now(); }, dispatch, cam,
    // QA scripts: start a map without the tutorial and pick a build tool as a player would.
    start: host.start,
    pick: host.pick,
    // Art checks: open the panel of a building (panel height at 1180×820).
    select: host.select,
    // U9 „Karte frei“ (tests/hud-cover.mjs): path tiles of the map in the current view under a HUD element.
    hudCover: () => host.hudCover(),
    // POLISH 2 (tests/tap-cover.mjs): the screen point of a tile centre (CSS px) and a toast as the game shows it.
    tileAt: (c, r) => { const p = worldToScreen(cam, (c + 0.5) * T, (r + 0.5) * T); return [p.x, p.y]; },
    toast: (text, soft = false) => ui.showToast(text, 2500, false, soft),
    // POLISH 2 „Schilder“ (tests/sign-cover.mjs): canvas labels of the last frame (screen rects), live enemies on screen,
    // and whether a screen rect covers the centre of a path tile.
    labels: () => renderer.labels,
    // ART M2 (tests/shot-front.mjs): front-light spots drawn in the last frame.
    frontLit: () => renderer.frontLit(),
    foes: () => host.now().enemies.filter((e) => e.hp > 0).map((e) => { const p = worldToScreen(cam, e.x * T, e.y * T); return [p.x, p.y]; }),
    pathUnder: (r) => {
      const map = getMap(host.now().mapId);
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
  // QA 14.12.: opens the panel of a work, a workshop and the HQ (two frames each) before the crossbow – a panel crash
  // on non-tower buildings went unnoticed while the smoke only selected a tower.
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  window.__smoke = async () => {
    host.closeTitle(); // the scripted run plays the match behind the main menu
    const state = host.now();
    if (state.buildings.length === 1 && state.wave === 0) {
      for (const [building, col, row] of [['sawmill', 11, 7], ['boltshop', 10, 9], ['crossbow', 9, 5], ['crossbow', 8, 10], ['crossbow', 7, 6]]) {
        dispatch({ type: 'build', building, col, row });
      }
      dispatch({ type: 'startWave' });
      const dt = 1 / CONFIG.sim.tickRate;
      for (let i = 0; i < 22 * CONFIG.sim.tickRate; i++) step(state, dt);
      for (const type of ['sawmill', 'boltshop', 'hq']) {
        host.select(state.buildings.find((b) => b.type === type)?.id ?? null);
        await frame();
      }
      host.select(state.buildings.find((b) => b.type === 'crossbow')?.id ?? null);
    }
  };
}

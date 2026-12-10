// The airport picture in the airport panel: the whole airport at a glance, every upgrade visible.
import { CONFIG } from './config.js';
import { AIRPORT_SCENE, drawAirportScene, placeAt } from './drawing.js';
import { loadSprite, spriteReady, terminalSpriteName } from './sprites.js';
import { CITY } from './sim/geo.js';
import { upgradePrice } from './sim/airport.js';
import { featureRestriction, featureThreshold } from './sim/progress.js';
import { int, money } from './sim/format.js';

const PARTS = ['terminal', 'runway', 'marketing', 'hub'];
const shown = new Map(); // city -> scene last drawn, to fade in only what was just built
let tapped = null; // { id, place, at }: the free place tapped last, so its highlight survives a panel rebuild

/** Highlight the card (or hub section) that builds `place`, `elapsed` ms into the highlight; returns it or null. */
function highlightPlace(canvas, place, elapsed) {
  const target = canvas.parentElement?.querySelector(`[data-upgrade~="${place}"]`);
  if (!target) return null;
  target.style.animation = 'none';
  void target.offsetWidth; // restart the highlight on a second tap
  target.style.animation = `place-flash ${CONFIG.ui.placeFlashMs}ms ease-out -${Math.round(elapsed)}ms`;
  return target;
}

/**
 * What stands between the player and one free place: a short note for the picture and a rank
 * (0 = buy now, 1 = open but short of money or routes, 2+ = passengers still missing, Infinity = later chapter).
 */
function gap(state, feature, price, missing) {
  if (featureRestriction(state, feature) && featureThreshold(state, feature) === null) return { note: 'später', rank: Infinity };
  const threshold = featureThreshold(state, feature);
  if (threshold !== null) return { note: 'ab ' + int(threshold), rank: 2 + threshold / 1e9 };
  if (missing) return { note: missing, rank: 1 };
  return { note: money(price), rank: state.cash >= price ? 0 : 1 };
}

/**
 * What the picture shows for one city: built levels, free places, what each free place still needs
 * (`notes`) and the place that comes next (`next`), so the picture reads like a progress bar.
 */
export function airportScene(state, id) {
  const upgrades = state.airports[id].upgrades;
  const { terminal, runway, marketing } = upgrades;
  const option = CONFIG.airports.upgrades.runway;
  const scene = { terminal, runway, marketing, runwayMax: option.maxLevel ?? CITY[id].size, hub: state.hubs.includes(id) };
  const free = {};
  if (runway < scene.runwayMax) free.runway = gap(state, 'airports', upgradePrice(id, upgrades, 'runway'));
  if (!marketing) free.marketing = gap(state, 'airports', upgradePrice(id, upgrades, 'marketing'));
  if (!scene.hub) {
    const N = CONFIG.network;
    const routes = state.routes.filter(r => r.a === id || r.b === id).length;
    const missing = routes < N.hubMinRoutes ? `noch ${N.hubMinRoutes - routes} ${N.hubMinRoutes - routes === 1 ? 'Route' : 'Routen'}`
      : terminal < CONFIG.airports.hubTerminalLevel ? `Terminal ${CONFIG.airports.hubTerminalLevel}` : null;
    free.hub = gap(state, 'hubs', N.hubCost, missing);
  }
  scene.notes = Object.fromEntries(Object.entries(free).map(([part, g]) => [part, g.note]));
  const best = Math.min(...Object.values(free).map(g => g.rank));
  scene.next = Object.keys(free).find(part => free[part].rank === best && best < Infinity) ?? null;
  return scene;
}

/** The part whose level rose since the last picture, or null. */
export function newPart(before, after) {
  return before ? PARTS.find((part) => Number(after[part]) > Number(before[part])) ?? null : null;
}

function describe(name, scene) {
  return `Flughafen ${name}: Terminal Stufe ${scene.terminal}, ${scene.runway} von ${scene.runwayMax} Startbahnen, ` +
    (scene.marketing ? 'mit Stadtwerbung, ' : 'ohne Stadtwerbung, ') + (scene.hub ? 'Hub.' : 'kein Hub.');
}

export function airportPicture(state, id) {
  const scene = airportScene(state, id);
  const part = newPart(shown.get(id), scene);
  shown.set(id, scene);
  const { width, height } = AIRPORT_SCENE;
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  const canvas = document.createElement('canvas');
  canvas.className = 'airport-picture';
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', describe(CITY[id].name, scene));
  const ctx = canvas.getContext('2d');
  const name = terminalSpriteName(Math.min(3, scene.terminal));
  const art = { terminal: name ? loadSprite(name) : null };
  const draw = (alpha = 1) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    drawAirportScene(ctx, scene, art, { part, alpha });
  };
  draw(part ? 0 : 1);
  // A tap on a free place leads to what builds it: its upgrade card or the hub section, briefly highlighted.
  canvas.addEventListener('click', (event) => {
    const box = canvas.getBoundingClientRect();
    const place = placeAt(scene, (event.clientX - box.left) * width / box.width, (event.clientY - box.top) * height / box.height);
    const target = place && highlightPlace(canvas, place, 0);
    if (!target) return;
    tapped = { id, place, at: performance.now() };
    target.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  // The panel is rebuilt while the game runs: the highlight carries on in the new panel.
  const since = tapped?.id === id ? performance.now() - tapped.at : Infinity;
  if (since < CONFIG.ui.placeFlashMs) queueMicrotask(() => highlightPlace(canvas, tapped.place, since));
  if (name) spriteReady(name).then(() => { if (canvas.isConnected) draw(); });
  if (part) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    const tick = (now) => {
      const alpha = still ? 1 : Math.min(1, (now - start) / CONFIG.ui.airportBuildFadeMs);
      draw(alpha);
      if (alpha < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  return canvas;
}

// The airport picture in the airport panel: the whole airport at a glance, every upgrade visible.
import { CONFIG } from './config.js';
import { AIRPORT_SCENE, drawAirportScene } from './drawing.js';
import { loadSprite, spriteReady, terminalSpriteName } from './sprites.js';
import { CITY } from './sim/geo.js';

const PARTS = ['terminal', 'runway', 'marketing', 'hub'];
const shown = new Map(); // city -> scene last drawn, to fade in only what was just built

/** What the picture shows for one city: built levels, free runway places and the hub. */
export function airportScene(state, id) {
  const { terminal, runway, marketing } = state.airports[id].upgrades;
  const option = CONFIG.airports.upgrades.runway;
  return { terminal, runway, marketing, runwayMax: option.maxLevel ?? CITY[id].size, hub: state.hubs.includes(id) };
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

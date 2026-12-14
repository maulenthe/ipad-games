// Probe views in the ART layers of render.js (moved out of main.js, Code-Atlas Scheibe 38): Verbund brackets, veteran
// chevrons, net antennas, carts, factory smoke, the held-wave light, net foes, the slope flash and the forecast pop.
// One object, no allocation per frame; at(now) sets the frame time before each draw.
// createProbeLayers(host) → { at(now) → layers }
//   host: { state: () => state, cam, ghost: () => placement ghost | null, held, slopeFlashAt: () => s, jumpPop: () => pop }
import { CONFIG } from './config.js';
import { getMap } from './sim/map.js';
import { drawSlopeFlash, slopeFlashStrength } from './slopeview.js';
import { threatAim, threatJam, threatDepot } from './threatalerts.js';
import { drawJumpPop } from './forecastjump.js';
import { drawNetFoes } from './netfoes.js';
import { drawVeterans } from './veteranview.js';
import { drawBonds } from './bondview.js';
import { drawWayCarts, waysDrawCarriers } from './wayview.js';
import { drawFactories } from './factoryglow.js';
import { drawNetAims } from './netaimview.js';

export function createProbeLayers(host) {
  const T = CONFIG.world.tile;
  const { cam, held } = host;
  let now = 0;
  const carts = (c) => drawWayCarts(c, host.state(), T, cam.zoom, now); // SL-054: carts and trains replace the plain carriers
  const layers = {
    towers: (c) => {
      const state = host.state();
      drawBonds(c, state, T, cam.zoom, host.ghost()); // SL-053: Verbund brackets (+ the ghost's, dashed)
      drawVeterans(c, state, T, cam.zoom); // SL-053: veteran chevrons and rank-up
      drawNetAims(c, state, T, cam.zoom); // QA-Spaß 05.12.: towers on target mode „Netz“ carry a violet antenna
    },
    carts: null,
    smoke: (c) => {
      drawFactories(c, host.state(), T, cam.zoom, now); // SL-054 slice 2: factory lights and smoke
      held.drawNet(c, now); // ART R1: the Feierabend-Welle over the network (build phase right after the hold)
    },
    foes: (c) => {
      const state = host.state();
      drawNetFoes(c, state, T, cam.zoom, now, threatAim(state), threatDepot(state), threatJam(state)); // SL-052
    },
    marks: (c) => {
      const state = host.state();
      drawSlopeFlash(c, getMap(state.mapId), T, slopeFlashStrength(now - host.slopeFlashAt()));
      const pop = host.jumpPop();
      if (pop && state.phase === 'build') drawJumpPop(c, pop, T, cam.zoom, now); // Ernte 07.12.: „+5 ♥“
    },
  };
  return {
    at(t) {
      now = t;
      layers.carts = waysDrawCarriers(host.state()) ? carts : null;
      return layers;
    },
  };
}

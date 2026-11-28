// All tunable numbers live here. Game logic must not contain magic numbers.

export const GAME = {
  slug: 'nightfall-keep',
  title: 'Nightfall Keep',
  version: '0.0.1',
};

export const CONFIG = {
  sim: {
    tickRate: 20, // simulation steps per second
    speeds: [0, 1, 2, 3],
  },
  world: {
    cols: 32,
    rows: 22,
    tile: 48,
  },
  camera: {
    minZoom: 0.5,
    maxZoom: 2.5,
    startZoom: 1,
  },
  save: {
    autosaveSeconds: 15,
  },
};

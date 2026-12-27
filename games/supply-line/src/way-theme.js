// SL-054 (probe): colours of the living ways and carts, ART.md C1/C2. Kept apart from theme.js while that file is in
// Codex' work list (CODEX.md); moves into THEME with src/wayview.js.
export const WAY_COLORS = {
  path: 'rgba(58, 40, 26, 0.35)',
  roadEdge: 'rgba(0, 0, 0, 0.35)',
  road: 'rgba(200, 116, 60, 0.75)',
  bed: 'rgba(0, 0, 0, 0.25)',
  sleeper: '#3a2d20',
  rail: '#7a4a1c',
  spark: '#c2561c',
  cart: '#fbf4e0', // look „Die Feldkarte“: paper with an ink line
  brass: '#3a281a',
  wheel: '#3a281a',
  loco: '#cf6a3e',
  steam: 'rgba(165, 154, 138, 1)',
};

// SL-054 slice 2: factory lights and smoke (ART.md C3). light = working, off = waiting or paused, lab = flask.
export const FACTORY_COLORS = {
  light: '#f08a3c',
  off: '#3a2d20',
  lab: '#2c8f84',
  smoke: '#a59a8a',
};

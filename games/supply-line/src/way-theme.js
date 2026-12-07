// SL-054 (probe): colours of the living ways and carts, ART.md C1/C2. Kept apart from theme.js while that file is in
// Codex' work list (CODEX.md); moves into THEME with src/wayview.js.
export const WAY_COLORS = {
  path: 'rgba(241, 237, 228, 0.20)',
  roadEdge: 'rgba(0, 0, 0, 0.35)',
  road: 'rgba(200, 116, 60, 0.75)',
  bed: 'rgba(0, 0, 0, 0.25)',
  sleeper: '#3a2d20',
  rail: '#d4a24c',
  spark: '#ffd36b',
  cart: '#3e434b',
  brass: '#d4a24c',
  wheel: '#1a1a1a',
  loco: '#c8743c',
  steam: 'rgba(241, 237, 228, 1)',
  // POLISH 5 cable links (cableway): steel cable, dark steel masts, shadow on the ground
  cable: '#c9cdd2',
  mast: '#d4a24c',
  cableShadow: '#000000',
};

// SL-054 slice 2: factory lights and smoke (ART.md C3). light = working, off = waiting or paused, lab = flask.
export const FACTORY_COLORS = {
  light: '#f08a3c',
  off: '#3a2d20',
  lab: '#7fd1c4',
  smoke: '#f1ede4',
};

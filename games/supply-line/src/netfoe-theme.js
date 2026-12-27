// SL-052 (probe): colours of the net enemies, ART.md E1 („Violett greift das Netz an“). Kept apart from theme.js
// while that file is in Codex' work list (CODEX.md); moves into THEME with the view layer (src/netfoes.js).
export const NET_FOE = { body: '#8458a8', core: '#e2d1f2', outline: '#3a281a', aim: '#a27bc9', spark: '#5a2d1c',
  // QA-Spaß 04.12. (Probe Störsender): strip = alpha of the radio-hole strip along the path before the wave; way, wayWidth
  // (screen px), dash, dashSpeed (px/s) = ways inside it; holeFill, edge = the hole around a living jammer;
  // beacon = screen radius (px) of the dot above every jammer.
  zone: { strip: 0.15, way: 0.9, wayWidth: 4, dash: 7, dashSpeed: 14, holeFill: 0.07, edge: 0.4, beacon: 4 } };

// drawEnemyShape (render.js, also the wave preview icons) reads THEME.enemies[type] (saboteur, sapper in theme.js).

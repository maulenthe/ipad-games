// SL-052 (probe): colours of the net enemies, ART.md E1 („Violett greift das Netz an“). Kept apart from theme.js
// while that file is in Codex' work list (CODEX.md); moves into THEME with the view layer (src/netfoes.js).
export const NET_FOE = { body: '#8e6bb8', core: '#e2d1f2', outline: '#2a1f38', aim: '#a27bc9', spark: '#ffd36b' };

// drawEnemyShape (render.js, also the wave preview icons) reads THEME.enemies[type] (saboteur, sapper in theme.js).

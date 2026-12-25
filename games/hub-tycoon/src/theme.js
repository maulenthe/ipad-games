// The one place for colours, fonts and line widths (ART.md: "Klares Reiseplakat").
// CSS reads the colours as --c-<name>, set by applyCssTheme().

export const THEME = {
  color: {
    paper: '#fff4dc',
    paperDeep: '#f3e0b8',
    ink: '#22304a',
    inkSoft: '#5b6275',
    line: 'rgba(34,48,74,0.16)',
    seat: 'rgba(34,48,74,0.16)',
    shadow: 'rgba(34,48,74,0.22)',
    alarm: '#d5202f', // only for airports that overflow
    alarmPale: '#f8cfc4',
    good: '#23713f',
    action: '#22304a',
    sun: '#f5b335',
  },
  // One strong colour per route. No red: red is the alarm.
  routes: ['#2563c9', '#1f8a4c', '#8a3ea8', '#d97a00', '#0c8f94', '#c43a86', '#6b4423', '#5a6b12'],
  // Every level is a poster with its own light.
  looks: {
    morning: { sea: '#f2ab7e', seaBand: '#eb9a69', land: '#fbe3b4', field: '#f6d596', edge: '#cf7046', hill: '#eebd7e', snow: '#fff4dc', sun: '#fff0cc', sunAt: [0.09, 0.62, 0.15] },
    north: { sea: '#8fbdb8', seaBand: '#7eb0ac', land: '#f6e2b6', field: '#ecd39b', edge: '#4b8583', hill: '#dfbf83', snow: '#fff4dc', sun: '#f8d271', sunAt: [0.3, 0.2, 0.1] },
    alps: { sea: '#93b9c4', seaBand: '#82abb8', land: '#f3d79d', field: '#ebc781', edge: '#c08a4c', hill: '#dc9f5c', snow: '#fff8e8', sun: '#fbe9b8', sunAt: [0.9, 0.9, 0.14] },
    south: { sea: '#4fa3ab', seaBand: '#4195a0', land: '#fbcf82', field: '#f5c068', edge: '#c9793a', hill: '#eba955', snow: '#fff4dc', sun: '#f9dc8c', sunAt: [0.5, 0.95, 0.17] },
  },
  font: 'Futura, "Avenir Next", "Century Gothic", "Trebuchet MS", system-ui, sans-serif',
  size: { city: 21, ring: 31, ringWidth: 11, route: 7, casing: 13, symbol: 6, slot: 16, plane: { prop: 19, jet: 22, jumbo: 28 } },
};

export function applyCssTheme(root = document.documentElement) {
  for (const [k, v] of Object.entries(THEME.color)) root.style.setProperty(`--c-${k}`, v);
  root.style.setProperty('--font', THEME.font);
}

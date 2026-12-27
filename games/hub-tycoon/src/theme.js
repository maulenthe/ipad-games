// The one place for colours, fonts and line widths (ART.md: "Gemalter Atlas").
// CSS reads the colours as --c-<name>, set by applyCssTheme().

export const THEME = {
  color: {
    paper: '#f8f1df',
    paperDeep: '#eadfc4',
    ink: '#28384a',
    inkSoft: '#586470',
    line: 'rgba(40,56,74,0.2)',
    shadow: 'rgba(23,56,68,0.13)',
    alarm: '#d23f31', // only for airports that overflow
    alarmInk: '#b02a1f', // alarm as small type on paper
    alarmPale: '#f3d3c4',
    good: '#2f6a3c',
    sun: '#d9822b',
    plane: '#fffaf0',
  },
  // One strong colour per route. No red: red is the alarm. The cream route has an ink rim; on paper it is ochre.
  routes: ['#e08a1e', '#8c3f6b', '#1f4f7d', '#0f7f78', '#f6eeda', '#6b4526', '#5d4fa0', '#4a7a2c'],
  routesOnPaper: ['#c56f0c', '#8c3f6b', '#1f4f7d', '#0f7f78', '#987527', '#6b4526', '#5d4fa0', '#4a7a2c'],
  cream: 4,
  // The home airport of the career: the same paper and ink, with a few painted grounds and the lamps of the evening.
  airfield: { asphalt: '#7d8990', apron: '#cfd2c2', grass: '#a8c67e', mown: '#c9dc9e', field: 'rgba(248,241,223,0.22)', tree: '#6f9c6c', leaf: '#9cbf7e',
  roof: '#b9c9c6', wood: '#dcbc82', tile: '#b17b4f', glass: '#5fa9a1', dusk: 'rgba(36,46,96,0.36)', lamp: '#ffe7a0', door: '#586470', woodShade: '#c9a66b', glassLit: '#8fc4bb', lampShade: '#f2cf7a', shade: 'rgba(23,56,68,0.18)', rim: 'rgba(248,241,223,0.55)' },
  font: '"Iowan Old Style", "Palatino Linotype", Palatino, Lora, Georgia, serif', // Iowan Old Style ships with iPadOS
  size: { city: 21, band: 36, bandWidth: 30, ringWidth: 7, route: 5.5, casing: 9.5, symbol: 8, plane: { prop: 20, jet: 22, jumbo: 28 } },
};

export const routeColor = (route) => THEME.routes[route.color % THEME.routes.length];
export const routeInk = (route) => THEME.routesOnPaper[route.color % THEME.routes.length];

export function applyCssTheme(root = document.documentElement) {
  for (const [k, v] of Object.entries(THEME.color)) root.style.setProperty(`--c-${k}`, v);
  root.style.setProperty('--font', THEME.font);
}

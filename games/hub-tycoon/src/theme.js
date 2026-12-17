// The one place for colours, fonts and line widths (see ART.md: "Streckennetz auf Kartenpapier").
// No colour literals anywhere else – CSS reads these via custom properties set by applyCssTheme().

export const THEME = {
  color: {
    paper: '#f4efe6', // sea / background
    seaLight: '#eef5f0',
    seaDeep: '#cadde3',
    chartLabel: '#596f78',
    aircraftShadow: 'rgba(43,45,49,0.30)',
    seaRule: 'rgba(68,109,121,0.12)',
    landLight: '#f1e7cb',
    landShade: '#d8dfc4',
    cityArea: '#d8d1b8', // soft town area under a city (Art 17.12.: contrast to land ≤ 1.15 : 1)
    cityBlock: '#c8c0a4', // house blocks inside the town area
    cityRing: '#a3987a', // growth rings around a town area (QA 17.12.: visible at start zoom, still calm)
    coast: '#a7b6a2',
    coastShelf: '#b9ced0',
    runway: '#6d7d88',
    runwayMark: '#fbf6e6',
    concrete: '#d9dcdf', // airport plate in the airport panel
    grass: '#cfdcb4',
    taxiway: '#f2b632',
    airportShadow: 'rgba(66,85,86,0.23)',
    gate: '#3d627a',
    lounge: '#9b631d',
    ink: '#2b2d31', // text, airport outlines, passenger symbols
    inkSoft: '#6b6d72', // secondary text (contrast ≥ 4.5 : 1 on white and paper)
    inkFaint: 'rgba(43,45,49,0.12)',
    white: '#ffffff',
    danger: '#e2483d',
    warn: '#f07a2b',
    gold: '#966217',
    queuePaper: 'rgba(255,255,255,0.88)',
    queueAlert: '#a32820',
    good: '#3aa05a',
    goodInk: '#247044',
    accent: '#2f6fdb',
    panel: '#ffffff',
    panelLine: 'rgba(43,45,49,0.10)',
    shadow: 'rgba(43,45,49,0.16)',
    backdrop: 'rgba(43,45,49,0.28)',
    labelHalo: 'rgba(244,239,230,0.92)',
    preview: 'rgba(43,45,49,0.55)',
    hintBg: 'rgba(47,111,219,0.10)',
    hintLine: 'rgba(47,111,219,0.45)',
    rival: '#552e65',
    rivalPaper: '#f3edf6',
    rivalPreview: '#9c80aa',
  },
  // Route colours in the order new routes receive them.
  routes: ['#8c5a32', '#2f6fdb', '#f2b632', '#3aa05a', '#8a4fd0', '#1aa6a6', '#f07a2b', '#e05a9c'],
  font: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
  line: {
    route: 6,
    routeSelectedHalo: 14,
    rival: 3,
    rivalDash: [6, 5],
    rivalArcBend: -0.16,
    coast: 1.5,
    coastShelf: 6,
    runwayDash: [3, 3],
    plannedDash: [5, 4], // airport parts not built yet
    airportOutline: 2.5,
  },
  // Town areas on the map (Art 17.12.): screen px at any zoom, like the city symbols.
  cityArea: { alpha: 0.6, diameter: { 1: 56, 2: 80, 3: 110 }, blockMin: 6, blockMax: 10, blockGrid: 12, blockInner: 0.35, fadeMs: 300, ringGap: 8, ringWidth: 3 },
  radius: { panel: 18, button: 12, terminalStep: 1.8, wishBadge: 14 },
};

/** Expose the palette to CSS as --c-<name> custom properties. */
export function applyCssTheme(root = document.documentElement) {
  for (const [k, v] of Object.entries(THEME.color)) root.style.setProperty(`--c-${k}`, v);
  root.style.setProperty('--font', THEME.font);
  root.style.setProperty('--r-panel', `${THEME.radius.panel}px`);
  root.style.setProperty('--r-button', `${THEME.radius.button}px`);
}

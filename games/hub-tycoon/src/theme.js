// The one place for colours, fonts and line widths (see ART.md: "Streckennetz auf Kartenpapier").
// No colour literals anywhere else – CSS reads these via custom properties set by applyCssTheme().

export const THEME = {
  color: {
    paper: '#f4efe6', // sea / background
    land: '#e6dfd2',
    coast: '#d3cabb',
    ink: '#2b2d31', // text, airport outlines, passenger symbols
    inkSoft: '#6b6d72', // secondary text (contrast ≥ 4.5 : 1 on white and paper)
    inkFaint: 'rgba(43,45,49,0.12)',
    white: '#ffffff',
    danger: '#e2483d',
    warn: '#f07a2b',
    good: '#3aa05a',
    accent: '#2f6fdb',
    panel: '#ffffff',
    panelLine: 'rgba(43,45,49,0.10)',
    shadow: 'rgba(43,45,49,0.16)',
    backdrop: 'rgba(43,45,49,0.28)',
    labelHalo: 'rgba(244,239,230,0.92)',
    preview: 'rgba(43,45,49,0.55)',
    hintBg: 'rgba(47,111,219,0.10)',
    hintLine: 'rgba(47,111,219,0.45)',
  },
  // Route colours in the order new routes receive them.
  routes: ['#e2483d', '#2f6fdb', '#f2b632', '#3aa05a', '#8a4fd0', '#1aa6a6', '#f07a2b', '#e05a9c'],
  font: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
  line: {
    route: 6,
    routeSelectedHalo: 14,
    coast: 1.5,
    airportOutline: 2.5,
    ring: 4,
  },
  radius: { panel: 18, button: 12 },
};

/** Expose the palette to CSS as --c-<name> custom properties. */
export function applyCssTheme(root = document.documentElement) {
  for (const [k, v] of Object.entries(THEME.color)) root.style.setProperty(`--c-${k}`, v);
  root.style.setProperty('--font', THEME.font);
  root.style.setProperty('--r-panel', `${THEME.radius.panel}px`);
  root.style.setProperty('--r-button', `${THEME.radius.button}px`);
}

// The one place for colours and fonts (ART.md "Licht auf Glas"). style.css mirrors these as CSS variables.
export const THEME = {
  void: '#04060b',
  void2: '#0a101a',
  grid: '#0f1d2e',
  gridHi: '#1a3552',
  ion: '#5cf2ff',
  ionHot: '#eaffff',
  ionDim: '#1f6f80',
  ember: '#ff7a1a',
  emberHot: '#ffd9a8',
  rose: '#ff2e7e',
  volt: '#ffd75e',
  ink: '#cfe9f2',
  inkDim: '#6f8a99',
  // One neon colour per unit type (field, trail, card). Never orange, red or gold: those are enemies and light.
  unit: { runner: '#35e2ff', orbiter: '#4dff88', gunner: '#5b8cff', shuttle: '#9dff2e', tracer: '#a865ff', pulsar: '#f58bff', weaver: '#f1f6ff', anchor: '#16cfa6' },
  fontLabel: '"Avenir Next", "Futura", "Helvetica Neue", system-ui, sans-serif',
  fontNum: '"DIN Alternate", "Avenir Next", system-ui, sans-serif',
};

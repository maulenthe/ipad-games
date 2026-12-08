// One symbol per council decree in the picture-book style: gold shapes with a soft dark outline on a round light field.
// `line` is drawn twice (dark outline, gold core), `fill` as gold shapes, `detail` as thin dark strokes on top.
const ICONS = {
  tax: { fill: '<circle cx="12" cy="12" r="8"/>', detail: '<circle cx="12" cy="12" r="4.6"/><path d="M12 9.5v5"/>' },
  trade: { line: 'M4 8.5h14M15 5.5l3 3-3 3M20 15.5H6M9 12.5l-3 3 3 3' },
  builders: { line: 'M5 19.5l8-8', fill: '<path d="M10.5 7l3.5-3.5 6.5 6.5-3.5 3.5z"/>' },
  charter: { fill: '<rect x="6" y="3.5" width="12" height="16" rx="2"/><circle cx="16.5" cy="18.5" r="2.6"/>', detail: '<path d="M9 8.5h6M9 11.5h6M9 14.5h3.5"/>' },
  armory: { line: 'M5 5l12 12M19 5L7 17M14 19l5-5M5 14l5 5' },
  guard: { fill: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>', detail: '<path d="M12 7.5v9M8.5 11h7"/>' },
  volleys: { line: 'M4 14L13.5 4.5M8 20l9.5-9.5', fill: '<path d="M17 1.5l-1.2 6.2-5-5z"/><path d="M21 7.5l-1.2 6.2-5-5z"/>' },
  drill: { line: 'M6.5 21V3.5', fill: '<path d="M6.5 4.5H19l-3 4 3 4H6.5z"/>' },
  blessing: { fill: '<path d="M10 3.5h4v6.5h6.5v4H14v6.5h-4V14H3.5v-4H10z"/>' },
  spring: { fill: '<path d="M12 3c4 5 6.5 8 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 11 8 8 12 3z"/>', detail: '<path d="M9 15a3 3 0 0 0 3 3"/>' },
  embers: { fill: '<path d="M12 2.5c1 4 6.5 6 6.5 11.5a6.5 6.5 0 0 1-13 0c0-3 1.5-4.5 3-6.5 1 2 2.5 2.5 2.5 2.5 0-3 0-5.5 1-7.5z"/>', detail: '<path d="M12 20a2.5 2.5 0 0 1-2.5-2.5c0-1.5 1.5-2.5 2.5-4 1 1.5 2.5 2.5 2.5 4A2.5 2.5 0 0 1 12 20z"/>' },
  reservoir: { fill: '<path d="M12 2.5l3 6.5 6.5 3-6.5 3-3 6.5-3-6.5L2.5 12 9 9z"/>' },
};

/** Inline SVG for a decree; the span is the round field (style.css `.council-icon`). */
export function councilIcon(id) {
  const { line, fill = '', detail = '' } = ICONS[id];
  const span = document.createElement('span');
  span.className = 'council-icon';
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = '<svg viewBox="0 0 24 24">'
    + (line ? `<path class="ci-out" d="${line}"/><path class="ci-in" d="${line}"/>` : '')
    + `<g class="ci-fill">${fill}</g><g class="ci-detail">${detail}</g></svg>`;
  return span;
}

export const COUNCIL_ICON_IDS = Object.keys(ICONS);

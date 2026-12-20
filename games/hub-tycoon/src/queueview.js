// Map display of an airport's queue: dots in the colour of the route, one dot = a fixed number of travellers,
// in rows of five like the pips of a die. The exact numbers are in the airport panel.
import { CONFIG } from './config.js';
import { queueDots } from './sim/queue-symbols.js';

/**
 * blocks: [{ colorIndex (null = no route), full, part, columns, rows }] – one block per route, the largest first.
 * Lines beyond `queueDestinations` share the last block (colorIndex -1). width and rows are in dot steps.
 */
export function queueView(lines, status, capacity) {
  const { queuePassengersPerSymbol: perDot, queueDestinations: limit, queueDotsPerRow: perRow, queueMaxRows: maxRows } = CONFIG.ui;
  const shown = lines.length > limit
    ? [...lines.slice(0, limit - 1), { colorIndex: -1, n: lines.slice(limit - 1).reduce((sum, line) => sum + line.n, 0) }]
    : lines;
  const blocks = shown.filter(line => line.n > 0).map(({ colorIndex, n }) => {
    const { full, part } = queueDots(Math.min(n, maxRows * perRow * perDot), perDot);
    const dots = full + (part ? 1 : 0);
    return { colorIndex, full, part, columns: Math.min(perRow, dots), rows: Math.ceil(dots / perRow) };
  });
  const waiting = Math.max(0, status.waiting || 0);
  return { blocks, columns: blocks.reduce((sum, block) => sum + block.columns, 0), rows: Math.max(0, ...blocks.map(block => block.rows)),
    fill: capacity > 0 ? Math.min(1, waiting / capacity) : 0, full: !!status.full };
}

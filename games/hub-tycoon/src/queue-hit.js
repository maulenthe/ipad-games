// Pick the closest visible queue row in world coordinates.
export function pickQueueRow(rows, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const row of rows) {
    if (x < row.left || x > row.right || Math.abs(y - row.y) > row.halfHeight) continue;
    const distance = Math.abs(y - row.y);
    if (distance < bestDistance) { best = row.city; bestDistance = distance; }
  }
  return best;
}

// Map strip left free by the open side panel; labels and queue rows stay inside it.
export function freeSpan(left, right, panelSide, cover) {
  return { left: panelSide === 'left' ? left + cover : left, right: panelSide === 'right' ? right - cover : right };
}

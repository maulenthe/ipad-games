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

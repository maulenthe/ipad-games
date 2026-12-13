// Include the opening and the final waiting period when measuring a touch run.
export function decisionGaps(actions, durationSeconds) {
  const times = actions.map((action) => action.time).filter((time) => Number.isFinite(time) && time >= 0 && time <= durationSeconds).sort((a, b) => a - b);
  const boundaries = [0, ...times, durationSeconds];
  return boundaries.slice(1).map((time, index) => time - boundaries[index]);
}

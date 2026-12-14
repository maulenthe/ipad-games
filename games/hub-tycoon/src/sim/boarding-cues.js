// Rendering cues only: compare observed aircraft modes without modifying the save.
export function boardingCues(previous, planes) {
  const next = new Map();
  const cues = [];
  for (const plane of planes) {
    next.set(plane.id, plane.mode);
    if (previous?.get(plane.id) !== 'ground' || plane.mode !== 'air' || plane.route === null) continue;
    const passenger = plane.load.find(group => group.n > 0);
    if (passenger) cues.push({ planeId: plane.id, from: plane.from, dest: passenger.dest });
  }
  return { next, cues };
}

// Every player intent goes through applyAction – UI never mutates state directly.
// Returns { ok: true } or { ok: false, reason: '<deutscher Text für den Spieler>' }.

export function applyAction(state, action) {
  switch (action.type) {
    case 'toggleMarker': {
      const { col, row } = action;
      if (col < 0 || row < 0 || col >= state.world.cols || row >= state.world.rows) {
        return { ok: false, reason: 'Außerhalb der Karte' };
      }
      const i = state.markers.findIndex((m) => m.col === col && m.row === row);
      if (i >= 0) state.markers.splice(i, 1);
      else state.markers.push({ col, row });
      return { ok: true };
    }
    default:
      return { ok: false, reason: `Unbekannte Aktion: ${action.type}` };
  }
}

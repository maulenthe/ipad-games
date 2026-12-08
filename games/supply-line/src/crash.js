// Crash dialog (Gesellschafter 08.12., Eisgang W7: „Etwas ist schiefgelaufen“ without a cause, not reproducible here).
// The dialog names the error in one short line, so a screenshot from the iPad shows what broke.

/** Browser notices that are no error of the game (Safari reports a busy ResizeObserver as a window error). */
export function harmless(err) {
  return /ResizeObserver loop/.test(String(err?.message ?? err ?? ''));
}

/** One line for the dialog: „TypeError: x is undefined · render.js:120“ (at most `max` characters). */
export function crashText(err, version, max = 160) {
  const msg = err?.message ? `${err.name ?? 'Error'}: ${err.message}` : String(err ?? 'unbekannt');
  const at = /([\w-]+\.js):(\d+)/.exec(String(err?.stack ?? ''));
  return [msg, at && `${at[1]}:${at[2]}`, `v${version}`].filter(Boolean).join(' · ').slice(0, max);
}

// Number formatting for player-facing German texts. Pure.

/** 1250000 -> "1,25 Mio €", 450000 -> "450 Tsd. €", 900 -> "900 €". */
export function money(n) {
  const sign = n < 0 ? '−' : '';
  const a = Math.abs(n);
  if (a >= 1e6) return `${sign}${(a / 1e6).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Mio €`;
  if (a >= 1e4) return `${sign}${Math.round(a / 1000).toLocaleString('de-DE')} Tsd. €`;
  return `${sign}${Math.round(a).toLocaleString('de-DE')} €`;
}

export function int(n) {
  return Math.round(n).toLocaleString('de-DE');
}

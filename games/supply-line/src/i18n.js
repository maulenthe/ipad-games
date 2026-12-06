// Texts in German or English (CEO 2026-12-03, App Store). German is the source: CONFIG and the code hold German,
// English comes from lang/en.js. CONFIG texts are switched once at start (config.js); texts in the code go through t().
import { LANG } from './config.js';
import { EN } from './lang/en.js';

export { LANG };

/** Number format of this page view: 1.234,5 (de) or 1,234.5 (en). */
export const LOCALE = LANG === 'en' ? 'en-US' : 'de-DE';

const INT = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** A whole number with the thousands mark of this page view: 1.650 (de) or 1,650 (en). QA 06.12. */
export function int(n) {
  return INT.format(Math.floor(n));
}

/** Fills {name} marks with vals. */
export function fill(text, vals) {
  return vals ? text.replace(/\{(\w+)\}/g, (m, k) => (k in vals ? String(vals[k]) : m)) : text;
}

/** Text in the language of this page view. de: the German source text (also the key), vals: {name} values. */
export function tr(lang, de, vals) {
  return fill(lang === 'en' ? (EN.text[de] ?? de) : de, vals);
}

/** A building or good name inside an English sentence in lower case („2 crossbows without bolts“); German keeps it. */
export function low(word) {
  return LANG === 'en' ? String(word).toLowerCase() : word;
}

/** Name with its indefinite article: en „a sawmill“ / „an ore mine“, de „<de> Sägewerk“ (de = ein, eine). */
export function indef(name, de) {
  return LANG === 'en' ? `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}` : `${de} ${name}`;
}

/** Text in the language of this page view (see tr). */
export function t(de, vals) {
  return tr(LANG, de, vals);
}

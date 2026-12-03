// Puts the texts of a language over CONFIG (deep, strings only). A path the target does not have is reported,
// so a renamed CONFIG text never leaves a dead translation behind (test lang.test.js).

/** Writes every string of src into target at the same path. Returns the paths that do not exist in target. */
export function overlay(target, src, path = '', missing = []) {
  for (const [k, v] of Object.entries(src)) {
    const p = path ? `${path}.${k}` : k;
    if (typeof v === 'string') {
      if (typeof target?.[k] === 'string') target[k] = v;
      else missing.push(p);
    } else if (v && typeof v === 'object') {
      if (target?.[k] && typeof target[k] === 'object') overlay(target[k], v, p, missing);
      else missing.push(p);
    }
  }
  return missing;
}

import { CONFIG } from './config.js';

/** Construct a bounded issue URL without network access or side effects. */
export function feedbackUrl({ kind, text, context }, config = CONFIG.feedback) {
  const url = new URL(config.url);
  url.searchParams.set('labels', config.label);
  url.searchParams.set('title', `[Feedback] ${String(kind).slice(0, config.fieldLimit)}`);
  let limit = config.fieldLimit;
  let suffix;
  do {
    const fields = Object.entries(config.fields).map(([key, label]) =>
      `${label}: ${Array.from(String(context?.[key] ?? '')).slice(0, limit).join('')}`);
    suffix = `\n\n---\n${fields.join('\n')}`;
    url.searchParams.set('body', suffix);
    if (url.toString().length <= config.maxUrlLength) break;
    limit = Math.floor(limit / 2);
  } while (limit > 0);
  const chars = Array.from(String(text).trim());
  let low = 0;
  let high = Math.min(chars.length, config.textLimit);
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    url.searchParams.set('body', chars.slice(0, mid).join('') + suffix);
    if (url.toString().length <= config.maxUrlLength) low = mid;
    else high = mid - 1;
  }
  url.searchParams.set('body', chars.slice(0, low).join('') + suffix);
  return url.toString();
}

// Capture the unobscured viewport when the form opens; the keyboard may resize it later.
export function feedbackSession(getContext) {
  const screen = getContext().screen;
  return () => ({ ...getContext(), screen });
}

// A denied popup must not become an uncaught error that pauses the game as a crash.
export function openFeedbackLink(url, open) {
  try { open(url, '_blank', 'noopener,noreferrer'); return true; }
  catch { return false; }
}

// Lightweight, dependency-free spam/profanity heuristics for an MVP with no
// user accounts. Not a substitute for human moderation — every submission
// still lands in the admin queue as PENDING.

const BLOCKED_TERMS = [
  "viagra",
  "porn",
  "xxx",
  "casino",
  "crypto giveaway",
  "click here to win",
  "nudes",
  "fuck",
  "cunt",
  "nigger",
  "faggot",
];

const URL_PATTERN = /https?:\/\/|www\./gi;

export function containsBlockedContent(text: string): boolean {
  const lower = text.toLowerCase();
  return BLOCKED_TERMS.some((term) => lower.includes(term));
}

export function looksLikeSpam(text: string): boolean {
  const urlMatches = text.match(URL_PATTERN);
  if (urlMatches && urlMatches.length >= 3) return true;
  // Excessive repeated characters, e.g. "!!!!!!!!!!" or "aaaaaaaaaa"
  if (/(.)\1{9,}/.test(text)) return true;
  return false;
}

/** In-memory sliding-window rate limiter. Fine for a single MVP instance;
 * swap for a shared store (Redis) before scaling to multiple instances. */
const requestLog = new Map<string, number[]>();

export function isRateLimited(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (requestLog.get(key) ?? []).filter((t) => now - t < windowMs);
  timestamps.push(now);
  requestLog.set(key, timestamps);
  return timestamps.length > maxRequests;
}

export function getClientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  );
}

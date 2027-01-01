/**
 * In-memory rate limit for the password-reset gate, keyed by client IP.
 *
 * Limits of this approach: each server instance counts separately and a restart clears the
 * counts, and the IP comes from a proxy header that is only trustworthy behind a platform that
 * overwrites it (Vercel does). Supabase Auth's own email rate limits are the real backstop.
 */

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_WINDOW = 5;
/** Caps memory if someone rotates addresses. */
const MAX_TRACKED_CLIENTS = 10_000;
const attempts = new Map<string, number[]>();

export function isPasswordResetRateLimited(clientKey: string, now = Date.now()): boolean {
  const recent = (attempts.get(clientKey) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return true;

  // Re-inserting keeps the map ordered by last use, so the first key is the stalest.
  attempts.delete(clientKey);
  attempts.set(clientKey, [...recent, now]);
  for (const [key, times] of attempts) {
    const expired = now - times[times.length - 1] >= WINDOW_MS;
    if (!expired && attempts.size <= MAX_TRACKED_CLIENTS) break;
    attempts.delete(key);
  }
  return false;
}

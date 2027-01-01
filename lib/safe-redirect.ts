/**
 * Returns `target` only if it stays on this site. A plain `startsWith("/")` check is not enough:
 * browsers read `//evil.example` and `/\evil.example` as links to another host.
 */
export function safeRedirectPath(target: string | null | undefined, fallback: string): string {
  if (!target?.startsWith("/")) return fallback;
  const base = "http://internal.invalid";
  try {
    const url = new URL(target, base);
    if (url.origin !== base) return fallback;
    const path = url.pathname + url.search + url.hash;
    return path.startsWith("//") ? fallback : path;
  } catch {
    return fallback;
  }
}

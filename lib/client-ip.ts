import { headers } from "next/headers";

/** Client IP as reported by the hosting proxy. Good enough for rate limiting, not for identity. */
export async function getClientIp(): Promise<string | undefined> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim();
  }
  return h.get("x-real-ip") ?? undefined;
}

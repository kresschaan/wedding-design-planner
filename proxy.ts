import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/** Next.js 16+ network boundary (replaces `middleware.ts`). */
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // The demo and static assets, including the 3D models, never need a session.
    "/((?!_next/static|_next/image|favicon.ico|demo$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|glb)$).*)",
  ],
};

import { z } from "zod";
import { canvasObjectSchema } from "@/lib/layout-json";
import type { CanvasObject } from "@/types/layout";

const WDP_CLIPBOARD_VERSION = 1;

const clipboardSchema = z.object({
  wdpClipboard: z.literal(WDP_CLIPBOARD_VERSION),
  objects: z.array(canvasObjectSchema).min(1).max(1000),
});

export function serializeLayoutClipboard(objects: CanvasObject[]): string {
  return JSON.stringify({ wdpClipboard: WDP_CLIPBOARD_VERSION, objects });
}

/** Clipboard text can come from any app, so anything that is not a valid payload is ignored. */
export function parseLayoutClipboard(text: string): CanvasObject[] | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = clipboardSchema.safeParse(raw);
  return parsed.success ? parsed.data.objects : null;
}

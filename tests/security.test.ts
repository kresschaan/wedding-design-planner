import { describe, expect, it } from "vitest";
import { isPasswordResetRateLimited } from "@/lib/password-reset-rate-limit";
import { safeRedirectPath } from "@/lib/safe-redirect";

describe("safeRedirectPath", () => {
  it.each(["/dashboard", "/layouts/1?tab=a#b"])("allows %s", (path) => {
    expect(safeRedirectPath(path, "/fallback")).toBe(path);
  });

  it.each([
    null,
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/.//evil.example",
    "javascript:alert(1)",
  ])("rejects %j", (path) => {
    expect(safeRedirectPath(path, "/fallback")).toBe("/fallback");
  });
});

describe("isPasswordResetRateLimited", () => {
  it("blocks the sixth attempt and recovers after the window", () => {
    const attempts = Array.from({ length: 6 }, (_, i) => isPasswordResetRateLimited("ip", i));
    expect(attempts).toEqual([false, false, false, false, false, true]);
    expect(isPasswordResetRateLimited("other", 10)).toBe(false);
    expect(isPasswordResetRateLimited("ip", 16 * 60 * 1000)).toBe(false);
  });
});

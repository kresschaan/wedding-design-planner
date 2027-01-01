"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-xl flex-col items-start justify-center gap-4 px-4">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="text-muted-foreground">
        The page could not be loaded. Unsaved layout changes are kept in this browser.
      </p>
      <Button type="button" onClick={unstable_retry}>
        Try again
      </Button>
    </main>
  );
}

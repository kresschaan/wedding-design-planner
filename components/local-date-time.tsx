"use client";

import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/** Formats in the visitor's locale and time zone, which the server cannot know. */
export function LocalDateTime({ iso }: { iso: string }) {
  const text = useSyncExternalStore(
    noSubscription,
    () =>
      new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(
        new Date(iso),
      ),
    () => "",
  );
  return <time dateTime={iso}>{text}</time>;
}

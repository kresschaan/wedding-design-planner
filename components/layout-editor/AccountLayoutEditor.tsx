"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { createSupabasePersistence } from "@/lib/persistence/supabase-persistence";
import type { LayoutRow } from "@/types/layout";
import { LayoutEditor } from "./LayoutEditor";

const EXIT = { href: "/dashboard", label: "Dashboard" };

/** The editor for signed-in users, saving to their Supabase row. */
export function AccountLayoutEditor({
  initialRow,
  droppedCount,
  savesVenueSetting,
}: {
  initialRow: LayoutRow;
  droppedCount: number;
  savesVenueSetting: boolean;
}) {
  const router = useRouter();
  const [persistence] = useState(() => createSupabasePersistence({ savesVenueSetting }));
  // Without this, browser Back could reopen the editor from a cached page with the old row.
  const onSaved = useCallback(() => router.refresh(), [router]);

  return (
    <LayoutEditor
      initialRow={initialRow}
      droppedCount={droppedCount}
      persistence={persistence}
      onSaved={onSaved}
      exit={EXIT}
    />
  );
}

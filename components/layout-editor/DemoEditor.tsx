"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { clearDraft } from "@/lib/layout-draft";
import {
  clearDemoLayout,
  DEMO_LAYOUT_ID,
  demoPersistence,
  loadDemoLayout,
} from "@/lib/persistence/demo-persistence";
import { LayoutEditor } from "./LayoutEditor";

const EXIT = { href: "/", label: "Home" };
const noSubscription = () => () => {};

/** The same editor as for accounts, with fictional data and browser-only storage. */
export function DemoEditor() {
  // The saved demo lives in localStorage, so the editor can only render in the browser.
  const inBrowser = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  return inBrowser ? <DemoSession /> : null;
}

function DemoSession() {
  const [session, setSession] = useState(() => ({ key: 0, row: loadDemoLayout() }));

  const reset = () => {
    if (!window.confirm("Discard your demo changes and load the sample again?")) return;
    clearDemoLayout();
    clearDraft(DEMO_LAYOUT_ID);
    setSession((s) => ({ key: s.key + 1, row: loadDemoLayout() }));
  };

  return (
    <LayoutEditor
      key={session.key}
      initialRow={session.row}
      persistence={demoPersistence}
      exit={EXIT}
      banner={
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-accent px-4 py-2 text-sm text-accent-foreground">
          <p>Demo with fictional guests. Changes are saved in this browser only.</p>
          <Button type="button" size="sm" variant="outline" onClick={reset}>
            Reset demo
          </Button>
        </div>
      }
    />
  );
}

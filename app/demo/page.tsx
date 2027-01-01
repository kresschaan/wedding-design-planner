import type { Metadata } from "next";
import { DemoEditor } from "@/components/layout-editor/DemoEditor";

export const metadata: Metadata = {
  title: "Demo | Wedding Design Planner",
  description: "Try the floor plan editor and 3D view with sample data. No account needed.",
};

export default function DemoPage() {
  return (
    <main className="flex h-[100dvh] min-h-0 flex-col bg-[#f6f2ea]">
      <DemoEditor />
    </main>
  );
}

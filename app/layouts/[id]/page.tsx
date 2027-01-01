import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { AccountLayoutEditor } from "@/components/layout-editor/AccountLayoutEditor";
import { buttonVariants } from "@/components/ui/button";
import { parseLayoutJson } from "@/lib/layout-json";
import { layoutsTableHasVenueSettingColumn } from "@/lib/layouts-venue-column";
import { createClient } from "@/lib/supabase/server";
import { parseVenueSetting } from "@/lib/venue-settings";
import type { LayoutRow } from "@/types/layout";

interface LayoutPageProps {
  params: Promise<{ id: string }>;
}

export default async function LayoutPage({ params }: LayoutPageProps) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase.from("layouts").select("*").eq("id", id).maybeSingle();
  // An outage is not a missing layout: let error.tsx offer a retry.
  if (error) throw new Error(`Could not load layout: ${error.message}`);
  if (!data) notFound();

  const parsed = parseLayoutJson(data.layout_json);
  if (!parsed.ok) return <UnreadableLayout name={String(data.name)} />;

  const savesVenueSetting = await layoutsTableHasVenueSettingColumn(supabase);

  const row: LayoutRow = {
    id: data.id,
    user_id: data.user_id,
    name: data.name,
    venue_name: data.venue_name,
    location: data.location,
    venue_setting: parseVenueSetting(data.venue_setting),
    canvas_width: data.canvas_width,
    canvas_height: data.canvas_height,
    layout_json: parsed.document,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };

  return (
    <main className="flex h-[100dvh] min-h-0 flex-col bg-[#f6f2ea]">
      <AccountLayoutEditor
        key={row.id}
        initialRow={row}
        droppedCount={parsed.droppedCount}
        savesVenueSetting={savesVenueSetting}
      />
    </main>
  );
}

/** Opening this as an empty canvas would let the next save erase the stored data. */
function UnreadableLayout({ name }: { name: string }) {
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-xl flex-col justify-center gap-4 px-4">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{name}</h1>
      <p className="text-muted-foreground">
        The data stored for this layout is not in a format this version of the editor can read. It
        has not been changed.
      </p>
      <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
        Back to dashboard
      </Link>
    </main>
  );
}

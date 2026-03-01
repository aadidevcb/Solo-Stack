import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await params;
  const body = await req.json();
  const { status } = body as { status: unknown };

  if (!status || typeof status !== "string") {
    return NextResponse.json({ error: "status is required" }, { status: 400 });
  }

  const supabase = createClient();

  // 1. Fetch current row to capture old status
  const { data: existing } = await supabase
    .from("applications")
    .select("id, status")
    .eq("id", id)
    .single();

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const oldStatus = (existing as Record<string, unknown>).status as string;

  // 2. Update status
  const { error: updateError } = await supabase
    .from("applications")
    .update({ status })
    .eq("id", id);

  if (updateError) {
    console.error("applications status update error:", updateError);
    return NextResponse.json({ error: "Failed to update status" }, { status: 500 });
  }

  // 3. Log to history
  const { error: historyError } = await supabase
    .from("application_status_history")
    .insert({ application_id: id, old_status: oldStatus, new_status: status });

  if (historyError) {
    console.error("application_status_history insert error:", historyError);
    // Non-fatal — status was already updated
  }

  return NextResponse.json({ updated: true });
}

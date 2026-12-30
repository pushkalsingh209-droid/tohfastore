// app/api/keepalive/route.ts
// Keeps Supabase awake: the free tier auto-pauses a project after 7 days with
// zero API activity.
//
// If CRON_SECRET is set in the Vercel project, only requests carrying it as
// a bearer token are accepted; otherwise the check is skipped since this
// endpoint does nothing sensitive either way.
import { NextResponse } from "next/server";
import { supabaseAdmin as supabase } from "@/app/utils/supabaseAdmin";

async function pingSupabase(): Promise<{ status: string; message?: string }> {
  try {
    const { error } = await supabase.from("products").select("id", { count: "exact", head: true }).limit(1);
    if (error) throw error;
    return { status: "ok" };
  } catch (err: unknown) {
    console.error("Keepalive: Supabase ping failed:", err);
    return { status: "error", message: err instanceof Error ? err.message : String(err) };
  }
}

export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const supabaseResult = await pingSupabase();
  const ok = supabaseResult.status !== "error";

  // Record a heartbeat whether or not the ping was healthy -- the point is
  // "the scheduler is alive and hitting this route". The admin Overview reads
  // it back (see app/admin/tabs/OverviewTab.tsx). Best-effort: a failure here
  // must not change the ping result. Deliberately no
  // revalidateTag("site-settings") -- this key isn't part of any cached
  // storefront query (see getSiteSettings / PUBLIC_SETTING_KEYS).
  try {
    await supabase
      .from("site_settings")
      .upsert([{ key: "last_keepalive_at", value: new Date().toISOString() }], { onConflict: "key" });
  } catch (err) {
    console.error("Keepalive: heartbeat write failed:", err);
  }

  return NextResponse.json(
    { status: ok ? "ok" : "error", pingedAt: new Date().toISOString(), supabase: supabaseResult },
    { status: ok ? 200 : 500 }
  );
}

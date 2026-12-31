import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Diagnostic: can this server reach Supabase's Data API, and what does it
// answer? Returns status + a short body snippet, never the key itself.
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return NextResponse.json({ ok: false, stage: "env", urlSet: Boolean(url), keySet: Boolean(key) });
  }
  try {
    const res = await fetch(`${url}/rest/v1/events?select=id,title,capacity,is_published&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    const body = (await res.text()).slice(0, 300);
    return NextResponse.json({ ok: res.ok, stage: "rest", status: res.status, body });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      stage: "fetch",
      error: String(err),
      cause: err?.cause ? String(err.cause.code || err.cause.message || err.cause) : null,
    });
  }
}

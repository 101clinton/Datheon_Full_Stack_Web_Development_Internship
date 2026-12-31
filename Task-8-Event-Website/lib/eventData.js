import { createClient, supabaseConfigured } from "./supabase/server";
import { isMockMode, mockEvent, mockAvailability } from "./mock";

async function queryEvent(supabase) {
  return supabase
    .from("events")
    .select("id, slug, title, description, venue, starts_at, capacity")
    .eq("is_published", true)
    .order("starts_at", { ascending: true })
    .limit(1);
}

export async function getEventAndAvailability() {
  if (isMockMode()) return { event: mockEvent, availability: mockAvailability, mock: true };
  if (!supabaseConfigured()) return { event: null, availability: null, setup: true };
  const supabase = await createClient();
  // One retry: a cold serverless function + a just-provisioned Supabase
  // project can drop the first connection; the second usually lands.
  let { data: events, error } = await queryEvent(supabase);
  if (error) {
    console.error("events query failed, retrying:", error.message);
    await new Promise((r) => setTimeout(r, 800));
    ({ data: events, error } = await queryEvent(supabase));
  }
  const event = events?.[0] ?? null;
  if (error || !event) {
    if (error) console.error("events query failed after retry:", error);
    return { event: null, availability: null, error: error?.message };
  }
  const { data } = await supabase.rpc("event_availability", { p_event_id: event.id });
  return { event, availability: data?.[0] ?? null };
}

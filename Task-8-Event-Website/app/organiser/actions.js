"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "../../lib/supabase/server";
import { isMockMode } from "../../lib/mock";

// Organiser-only mutations. RLS + is_organiser() in Postgres are the real
// guard; these actions simply call through with the organiser's session.
export async function cancelRegistration(formData) {
  if (isMockMode()) return;
  const supabase = await createClient();
  const id = formData.get("id"), eventId = formData.get("eventId");
  await supabase.from("registrations").update({ status: "cancelled" }).eq("id", id);
  // Freed seat goes to the earliest waitlisted person, under the event lock.
  await supabase.rpc("promote_waitlist", { p_event_id: eventId });
  revalidatePath("/organiser"); revalidatePath("/");
}
export async function promoteWaitlist(formData) {
  if (isMockMode()) return;
  const supabase = await createClient();
  await supabase.rpc("promote_waitlist", { p_event_id: formData.get("eventId") });
  revalidatePath("/organiser"); revalidatePath("/");
}
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/organiser");
}

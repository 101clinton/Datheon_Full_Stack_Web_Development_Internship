"use server";
import { checkRegistration } from "../lib/checkRegistration";
import { createClient } from "../lib/supabase/server";
import { isMockMode } from "../lib/mock";

// Registration flow: server validates EVERY value with checkRegistration(),
// then register_for_event() decides confirmed vs waitlist atomically in
// Postgres (event-row lock). JavaScript never counts seats.
export async function registerAction(_prev, formData) {
  const input = {
    name: formData.get("name"), email: formData.get("email"),
    phone: formData.get("phone"), eventId: formData.get("eventId"),
  };
  const { ok, errors, value } = checkRegistration(input);
  if (!ok) return { status: "invalid", errors, values: input };

  if (isMockMode()) {
    // Screenshot mode only: deterministic outcomes by email keyword.
    if (value.email.includes("waitlist"))
      return { status: "waitlist", waitlistPosition: 4, name: value.name };
    if (value.email.includes("already"))
      return { status: "already_registered", name: value.name };
    return { status: "confirmed", name: value.name };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("register_for_event", {
    p_event_id: value.eventId, p_name: value.name,
    p_email: value.email, p_phone: value.phone,
  });
  if (error) return { status: "error", message: "Registration failed. Please try again.", values: input };
  const row = data?.[0];
  if (!row) return { status: "error", message: "Registration failed. Please try again.", values: input };
  return { status: row.status, waitlistPosition: row.waitlist_position, name: value.name };
}

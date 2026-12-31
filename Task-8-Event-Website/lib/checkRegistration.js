// Pure validation for one registration (one registration = one seat).
//
// This runs on the SERVER (Server Action / route handler) before anything
// touches the database — the browser's own checks are only a convenience,
// anyone can bypass them. The SQL function register_for_event() repeats
// the important checks again (defence in depth), and the seat limit itself
// is enforced inside that function under a row lock, never here: counting
// seats in application code would race under concurrent registrations.
//
// Returns { ok, errors, value } where value is the normalised input
// (trimmed name, lower-cased email) safe to pass to the database.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+()\-.\s\d]{7,20}$/;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function checkRegistration(input = {}) {
  const errors = {};

  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (name.length < 2) errors.name = "Please enter your full name.";
  else if (name.length > 80) errors.name = "Name is too long (80 characters max).";

  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email)) errors.email = "Please enter a valid email address.";
  else if (email.length > 254) errors.email = "Email address is too long.";

  // Phone is optional, but if given it must look like a phone number.
  let phone = null;
  if (typeof input.phone === "string" && input.phone.trim() !== "") {
    phone = input.phone.trim();
    if (!PHONE_RE.test(phone)) errors.phone = "Please enter a valid phone number.";
  }

  // eventId is optional here (the page knows which event it is showing),
  // but when present it must be a real UUID — never trust a form field.
  let eventId = null;
  if (input.eventId !== undefined && input.eventId !== null && input.eventId !== "") {
    if (typeof input.eventId !== "string" || !UUID_RE.test(input.eventId)) {
      errors.eventId = "Invalid event.";
    } else {
      eventId = input.eventId;
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    value: { name, email, phone, eventId },
  };
}

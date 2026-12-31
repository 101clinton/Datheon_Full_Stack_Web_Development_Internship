"use client";
import { useActionState } from "react";
import { registerAction } from "../actions";

export default function RegisterForm({ eventId, seatsLeft }) {
  const [state, action, pending] = useActionState(registerAction, null);
  if (state?.status === "confirmed")
    return <div className="notice confirmed" role="status"><h3>You're in, {state.name}</h3>
      <p>Your seat is confirmed. See you at the meetup — arrive a little early, seats are first-come on the day.</p></div>;
  if (state?.status === "waitlist")
    return <div className="notice waitlist" role="status"><h3>You're on the waiting list</h3>
      <p>All seats are taken, {state.name}. You are <strong>#{state.waitlistPosition}</strong> in line — if a seat frees up, the organiser promotes the list in order.</p></div>;
  if (state?.status === "already_registered")
    return <div className="notice info" role="status"><h3>Already registered</h3>
      <p>That email already holds a place for this event. One registration per email — you're covered.</p></div>;
  if (state?.status === "closed" || state?.status === "not_found")
    return <div className="notice info" role="status"><h3>Registration closed</h3>
      <p>This event is no longer accepting registrations.</p></div>;

  const errors = state?.errors ?? {};
  const values = state?.values ?? {};
  return (
    <form action={action} noValidate>
      <input type="hidden" name="eventId" value={eventId} />
      {state?.status === "error" && <div className="notice waitlist" role="alert">{state.message}</div>}
      <label htmlFor="name">Full name</label>
      <input id="name" name="name" autoComplete="name" defaultValue={values.name ?? ""} aria-invalid={!!errors.name} />
      {errors.name && <div className="field-error">{errors.name}</div>}
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" defaultValue={values.email ?? ""} aria-invalid={!!errors.email} />
      {errors.email && <div className="field-error">{errors.email}</div>}
      <label htmlFor="phone">Phone <span className="small">(optional)</span></label>
      <input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={values.phone ?? ""} aria-invalid={!!errors.phone} />
      {errors.phone && <div className="field-error">{errors.phone}</div>}
      <button className="btn" disabled={pending}>
        {pending ? "Registering…" : seatsLeft > 0 ? "Register — claim my seat" : "Join the waiting list"}
      </button>
      <p className="small">One seat per registration. Your details are only visible to the organiser.</p>
    </form>
  );
}

import { redirect } from "next/navigation";
import { createClient, supabaseConfigured } from "../../lib/supabase/server";
import { getEventAndAvailability } from "../../lib/eventData";
import { isMockMode, mockRegistrations } from "../../lib/mock";
import { cancelRegistration, promoteWaitlist, signOut } from "./actions";
export const dynamic = "force-dynamic";

// Server-protected: session AND organisers-allowlist checked on the server
// before anything renders. RLS enforces the same rule in Postgres, so even
// a direct API call from a non-organiser login reads zero registrations.
export default async function OrganiserPage() {
  const { event, availability } = await getEventAndAvailability();
  let registrations = mockRegistrations, organiserEmail = "preview@mock";
  if (!isMockMode()) {
    if (!supabaseConfigured()) redirect("/login");
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/login");
    const { data: allow } = await supabase
      .from("organisers").select("email").eq("email", user.email.toLowerCase());
    if (!allow?.length) return (
      <main className="wrap"><div className="card center-card">
        <h2>Not an organiser</h2>
        <p>{user.email} is signed in but is not on the organisers allowlist,
           so registrations stay private.</p>
        <form action={signOut}><button className="btn secondary">Sign out</button></form>
      </div></main>
    );
    organiserEmail = user.email;
    const { data } = await supabase.from("registrations")
      .select("id, name, email, phone, status, created_at")
      .eq("event_id", event?.id).neq("status", "cancelled")
      .order("created_at", { ascending: true });
    registrations = data ?? [];
  }
  const confirmed = registrations.filter(r => r.status === "confirmed");
  const waitlist = registrations.filter(r => r.status === "waitlist");
  const Row = ({ r, pos }) => (
    <tr><td>{pos ?? "—"}</td><td><strong>{r.name}</strong><br /><span className="small">{r.email}{r.phone ? ` · ${r.phone}` : ""}</span></td>
      <td><span className={`tag ${r.status}`}>{r.status}</span></td>
      <td>{new Date(r.created_at).toLocaleString("en-GB", { timeZone: "Africa/Douala" })}</td>
      <td><form action={cancelRegistration}>
        <input type="hidden" name="id" value={r.id} /><input type="hidden" name="eventId" value={event?.id} />
        <button className="btn secondary" type="submit">Cancel</button></form></td></tr>
  );
  return (
    <main className="wrap">
      <div className="page-head">
        <div className="eyebrow" style={{ color: "var(--sky-800)" }}>Organiser · {organiserEmail}</div>
        <h1>{event?.title ?? "Event"} — registrations</h1>
        <div className="row-actions">
          <form action={promoteWaitlist}><input type="hidden" name="eventId" value={event?.id} />
            <button className="btn secondary" type="submit">Promote waiting list</button></form>
          {!isMockMode() && <form action={signOut}><button className="btn secondary" type="submit">Sign out</button></form>}
        </div>
      </div>
      <div className="stats">
        <div className="stat"><strong>{availability?.capacity ?? event?.capacity ?? "—"}</strong>Capacity</div>
        <div className="stat"><strong>{confirmed.length}</strong>Confirmed</div>
        <div className="stat"><strong>{availability?.seats_left ?? "—"}</strong>Seats left</div>
        <div className="stat"><strong>{waitlist.length}</strong>Waiting list</div>
      </div>
      <section className="card" style={{ marginBottom: 48 }}>
        <h2>Confirmed ({confirmed.length})</h2>
        <div className="table-scroll"><table><thead><tr><th>#</th><th>Person</th><th>Status</th><th>Registered</th><th></th></tr></thead>
        <tbody>{confirmed.map((r, i) => <Row key={r.id} r={r} pos={i + 1} />)}</tbody></table></div>
        <h2 style={{ marginTop: 32 }}>Waiting list ({waitlist.length})</h2>
        <div className="table-scroll"><table><thead><tr><th>#</th><th>Person</th><th>Status</th><th>Registered</th><th></th></tr></thead>
        <tbody>{waitlist.map((r, i) => <Row key={r.id} r={r} pos={i + 1} />)}</tbody></table></div>
        <p className="small">Cancelling a confirmed seat automatically promotes the earliest person on the waiting list (promote_waitlist(), under the same event lock as registration).</p>
      </section>
    </main>
  );
}

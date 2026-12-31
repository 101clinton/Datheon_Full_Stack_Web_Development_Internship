import { getEventAndAvailability } from "../lib/eventData";
import RegisterForm from "./components/RegisterForm";
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { event, availability, setup, error } = await getEventAndAvailability();
  if (!event) return (
    <main className="wrap"><div className="card center-card">
      <h2>{setup ? "Almost there" : "No published event found"}</h2>
      <p>{setup
        ? "Supabase is not connected yet. Copy .env.example to .env.local, add the project URL and anon key, run supabase/schema.sql, then reload."
        : error ? `Database said: ${error}` : "Run supabase/schema.sql — it seeds one published event."}</p>
    </div></main>
  );
  const when = new Date(event.starts_at);
  const dateStr = when.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Douala" });
  const timeStr = when.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Douala" });
  const seatsLeft = availability?.seats_left ?? event.capacity;
  const taken = availability?.confirmed_count ?? 0;
  const pct = Math.min(100, Math.round((taken / event.capacity) * 100));
  return (
    <main>
      <section className="hero"><div className="wrap">
        <div className="eyebrow">Limited seats · Buea, Cameroon</div>
        <h1>{event.title}</h1>
        <p className="lede">{event.description}</p>
        <div className="meta-chips">
          <span className="chip"><b>Date</b> {dateStr}</span>
          <span className="chip"><b>Time</b> {timeStr} WAT</span>
          <span className="chip"><b>Venue</b> {event.venue}</span>
          <span className="chip"><b>Capacity</b> {event.capacity} seats only</span>
        </div>
      </div></section>
      <div className="wrap"><div className="grid">
        <section className="card">
          <h2>About the meetup</h2>
          <p>Builders, students and founders from around Buea sharing what they are
             making — live demos, honest lessons, and time to meet the people
             behind the projects. Bring a laptop if you want to demo; bring
             questions either way.</p>
          <ul className="facts">
            <li><b>When</b><span>{dateStr}, {timeStr} WAT</span></li>
            <li><b>Where</b><span>{event.venue}</span></li>
            <li><b>Capacity</b><span>{event.capacity} seats — when they are gone, the waiting list opens</span></li>
            <li><b>Cost</b><span>Free. One registration = one seat.</span></li>
          </ul>
          <h2 style={{ marginTop: 28 }}>Seats</h2>
          <div className="seats"><strong>{seatsLeft}</strong><span>of {event.capacity} seats left</span></div>
          <div className="bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
          <p className="small">{taken} confirmed{availability?.waitlist_count ? ` · ${availability.waitlist_count} on the waiting list` : ""}</p>
        </section>
        <section className="card">
          <h2>{seatsLeft > 0 ? "Register" : "Join the waiting list"}</h2>
          <p className="small">{seatsLeft > 0
            ? "Seats are allocated in registration order, decided atomically by the database — no double-booked last seat."
            : "Every seat is taken. Join the list and you will be promoted in order if a seat frees up."}</p>
          <RegisterForm eventId={event.id} seatsLeft={seatsLeft} />
        </section>
      </div></div>
    </main>
  );
}

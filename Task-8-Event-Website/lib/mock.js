// Screenshot/preview mode ONLY. Enabled explicitly with TASK8_MOCK_DATA=1
// (server-only env var, never NEXT_PUBLIC_, never set in production).
// The sandbox cannot reach *.supabase.co, so design screenshots use this
// clearly-labelled sample data. Real runs always hit Clinton's Supabase.
export function isMockMode() {
  return process.env.TASK8_MOCK_DATA === "1";
}
export const mockEvent = {
  id: "00000000-0000-4000-8000-000000000001",
  slug: "buea-builders-meetup",
  title: "Buea Builders Meetup",
  description:
    "A Saturday morning of live demos and honest talk about building software from Buea. Limited seats — register early, or join the waiting list.",
  venue: "Molyko, Buea, Cameroon",
  starts_at: "2027-01-30T10:00:00+01:00",
  capacity: 30,
};
export const mockAvailability = {
  capacity: 30, confirmed_count: 24, waitlist_count: 3, seats_left: 6,
};
const confirmedNames = ["Amina Nkeng","Brian Tabe","Clara Mbua","David Ebot","Emmanuel Cho","Faith Larbi","George Tambe","Hilda Nfor","Ivan Mbella","Joyce Ekema","Kevin Ndip","Linda Asong","Martin Fru","Nancy Bih","Oscar Talla","Prisca Nji","Quincy Abong","Ruth Manka","Samuel Etchu","Tina Besong","Ulrich Kamga","Vera Neba","Walter Sone","Yvonne Mbarga"];
export const mockRegistrations = [
  ...confirmedNames.map((n,i)=>[n, n.toLowerCase().replace(" ",".")+"@example.com", i%2?`+237 670 000 0${String(i+1).padStart(2,"0")}`:"", "confirmed"]),
  ["Esther Fon", "esther@example.com", "", "waitlist"],
  ["Frank Njoh", "frank@example.com", "+237 670 000 006", "waitlist"],
  ["Grace Acha", "grace@example.com", "", "waitlist"],
].map(([name, email, phone, status], i) => ({
  id: `mock-${i + 1}`, name, email, phone, status,
  created_at: new Date(Date.now() - (27 - i) * 36e5).toISOString(),
}));

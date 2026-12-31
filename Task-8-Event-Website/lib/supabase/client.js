import { createBrowserClient } from "@supabase/ssr";

// Browser Supabase client (login form, organiser actions).
// Anon key only — RLS decides what it may do.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

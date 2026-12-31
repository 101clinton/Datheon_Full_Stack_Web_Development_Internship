"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function onSubmit(e) {
    e.preventDefault(); setPending(true); setError("");
    const form = new FormData(e.currentTarget);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: form.get("email"), password: form.get("password"),
    });
    setPending(false);
    if (error) { setError("Login failed — check your email and password."); return; }
    router.push("/organiser"); router.refresh();
  }
  return (
    <main className="wrap"><div className="card center-card">
      <div className="eyebrow" style={{ color: "var(--sky-800)" }}>Private</div>
      <h2>Organiser login</h2>
      <p className="small">Only allowlisted organiser emails can see registrations — a login alone is not enough.</p>
      <form onSubmit={onSubmit}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
        {error && <div className="field-error" role="alert">{error}</div>}
        <button className="btn" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      </form>
    </div></main>
  );
}

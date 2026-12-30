"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function Reset() {
  const [signedIn, setSignedIn] = useState(false);
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setSignedIn(!!session),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setMsg("Please wait...");
    const { error } = signedIn
      ? await supabase.auth.updateUser({ password: value })
      : await supabase.auth.resetPasswordForEmail(value, {
          redirectTo: window.location.origin + "/reset",
        });
    setMsg(
      error
        ? error.message
        : signedIn
          ? "Password changed."
          : "Check your email for the reset link.",
    );
    if (!error) setValue("");
  }

  const box =
    "w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900";
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-6 shadow-lg"
      >
        <h1 className="text-xl font-bold text-slate-900">
          {signedIn ? "Set a new password" : "Forgot password?"}
        </h1>
        <input
          key={String(signedIn)}
          required
          className={box}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          type={signedIn ? "password" : "email"}
          minLength={signedIn ? 8 : undefined}
          placeholder={signedIn ? "New password (8+ characters)" : "Your email"}
        />
        <button className="w-full rounded-full bg-gradient-to-r from-violet-600 to-sky-500 py-3 font-semibold text-white">
          {signedIn ? "Save password" : "Send reset link"}
        </button>
        {msg && <p className="text-sm text-slate-600">{msg}</p>}
        <Link href="/" className="block text-center text-sm text-blue-600">
          Back to login
        </Link>
      </form>
    </main>
  );
}

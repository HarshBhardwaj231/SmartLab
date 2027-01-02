"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";

export default function UserStats() {
  const [s, setS] = useState(null);

  useEffect(() => {
    supabase.rpc("user_stats").then(({ data }) => setS(data?.[0] || null));
  }, []);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {[
        ["Total users", s?.total],
        ["Monthly active users", s?.monthly],
      ].map(([label, value]) => (
        <div
          key={label}
          className="rounded-3xl bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500 p-6 text-white shadow-lg"
        >
          <div className="text-sm">{label}</div>
          <div className="text-4xl font-extrabold">{value ?? "..."}</div>
        </div>
      ))}
    </div>
  );
}

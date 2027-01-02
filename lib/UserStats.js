"use client";
import { useEffect, useState } from "react";
import { ShieldCheck, Users, Activity } from "lucide-react";
import { supabase } from "./supabase";

export default function UserStats() {
  const [s, setS] = useState({});

  useEffect(() => {
    async function load() {
      const [stats, admins] = await Promise.all([
        supabase.rpc("user_stats"),
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "admin"),
      ]);
      setS({ ...stats.data?.[0], admins: admins.count });
    }
    load();
  }, []);

  const cards = [
    [ShieldCheck, "Admins", s.admins, "bg-violet-100 text-violet-600"],
    [Users, "Total users", s.total, "bg-sky-100 text-sky-600"],
    [
      Activity,
      "Monthly active users",
      s.monthly,
      "bg-emerald-100 text-emerald-600",
    ],
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {cards.map(([Icon, label, value, tone]) => (
        <div
          key={label}
          className="flex items-center gap-4 rounded-3xl border border-white/80 bg-white/75 p-4 shadow-[0_10px_40px_-20px_rgba(99,102,241,0.35)] backdrop-blur"
        >
          <div
            className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tone}`}
          >
            <Icon size={24} />
          </div>
          <div>
            <div className="text-sm text-slate-500">{label}</div>
            <div className="text-2xl font-extrabold tracking-tight text-slate-900">
              {value ?? "..."}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

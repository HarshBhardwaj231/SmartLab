"use client";
import { useEffect, useState, useCallback } from "react";
import {
  Search,
  Users as UsersIcon,
  ShieldCheck,
  Wrench,
  GraduationCap,
} from "lucide-react";
import { supabase } from "../../../lib/supabase";
import { useProfile } from "../../../lib/profile";
import Select from "../../../lib/Select";

const GRAD = "bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500";
const CARD =
  "rounded-3xl border border-white/80 bg-white/75 p-5 shadow-[0_10px_40px_-20px_rgba(99,102,241,0.35)] backdrop-blur";
const ROLES = [
  { value: "student", label: "Student", dot: "bg-slate-400" },
  { value: "technician", label: "Technician", dot: "bg-sky-500" },
  { value: "admin", label: "Admin", dot: "bg-violet-500" },
];
const PILL = {
  student: "bg-slate-100 text-slate-600",
  technician: "bg-sky-100 text-sky-700",
  admin: "bg-violet-100 text-violet-700",
};
const INPUT =
  "h-11 rounded-2xl border border-slate-200 bg-white/80 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/15";

function Stat({ Icon, label, value, tone }) {
  return (
    <div className={CARD + " flex items-center gap-4 !p-4"}>
      <div
        className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tone}`}
      >
        <Icon size={24} />
      </div>
      <div>
        <div className="text-sm text-slate-500">{label}</div>
        <div className="text-2xl font-extrabold tracking-tight text-slate-900">
          {value}
        </div>
      </div>
    </div>
  );
}

export default function Users() {
  const p = useProfile();
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id,email,full_name,role")
      .order("email");
    if (error) setMsg({ type: "error", text: error.message });
    setRows(data || []);
  }, []);

  useEffect(() => {
    if (p.role === "admin") load();
  }, [load, p.role]);

  async function setRole(u, role) {
    setMsg(null);
    const who = u.full_name || u.email;
    if (
      role === "admin" &&
      !confirm(
        `Make ${who} an admin? Admins can create and delete labs and PCs and change roles.`,
      )
    )
      return;
    const { data, error } = await supabase
      .from("profiles")
      .update({ role })
      .eq("id", u.id)
      .select();
    if (error) setMsg({ type: "error", text: error.message });
    else if (!data || data.length === 0)
      setMsg({
        type: "error",
        text: "The change was not saved. Check that the SQL step was run.",
      });
    else
      setMsg({
        type: "ok",
        text: `${who} is now ${role}. They see the change after they log in again.`,
      });
    load();
  }

  if (p.role !== "admin") {
    return (
      <div className={CARD + " py-12 text-center"}>
        <p className="text-slate-600">Only admins can open this page.</p>
      </div>
    );
  }

  if (rows === null) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-3xl bg-white/70"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-3xl bg-white/70" />
      </div>
    );
  }

  const n = (r) => rows.filter((x) => x.role === r).length;
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = rows.filter((x) => {
    const text = `${x.full_name || ""} ${x.email} ${x.role}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat
          Icon={ShieldCheck}
          label="Admins"
          value={n("admin")}
          tone="bg-violet-100 text-violet-600"
        />
        <Stat
          Icon={Wrench}
          label="Technicians"
          value={n("technician")}
          tone="bg-sky-100 text-sky-600"
        />
        <Stat
          Icon={GraduationCap}
          label="Students"
          value={n("student")}
          tone="bg-slate-100 text-slate-500"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email or role"
            className={INPUT + " w-72"}
          />
        </div>
        <p className="text-sm text-slate-500">
          People appear here after they sign up. Everyone starts as a student.
        </p>
      </div>

      {msg && (
        <p
          className={
            "rounded-xl px-4 py-2.5 text-sm " +
            (msg.type === "ok"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-rose-50 text-rose-600")
          }
        >
          {msg.text}
        </p>
      )}

      <div className={CARD}>
        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <UsersIcon size={22} />
            </div>
            <p className="text-sm text-slate-500">
              No one matches your search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="pb-3 pr-4 font-semibold">Person</th>
                  <th className="pb-3 font-semibold">Role</th>
                </tr>
              </thead>
              <tbody>
                {list.map((u) => {
                  const me = u.id === p.id;
                  return (
                    <tr
                      key={u.id}
                      className="border-t border-slate-100 text-slate-700"
                    >
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-bold text-white ${GRAD}`}
                          >
                            {(u.full_name || u.email || "?")
                              .charAt(0)
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-900">
                              {u.full_name || "No name"}
                              {me && (
                                <span className="ml-2 text-xs font-medium text-slate-400">
                                  (you)
                                </span>
                              )}
                            </div>
                            <div className="truncate text-xs text-slate-500">
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3">
                        {me ? (
                          <span
                            className={
                              "inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize " +
                              PILL[u.role]
                            }
                          >
                            {u.role}
                          </span>
                        ) : (
                          <Select
                            value={u.role}
                            options={ROLES}
                            onChange={(v) => setRole(u, v)}
                            ariaLabel={
                              "Change role for " + (u.full_name || u.email)
                            }
                            className={
                              "rounded-full py-1 pl-3.5 pr-3 text-xs font-semibold capitalize " +
                              PILL[u.role]
                            }
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

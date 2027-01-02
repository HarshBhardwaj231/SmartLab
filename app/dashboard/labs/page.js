"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Building2, Plus, Trash2 } from "lucide-react";
import { supabase } from "../../../lib/supabase";
import { useProfile } from "../../../lib/profile";
import LabEdit from "../../../lib/LabEdit";

const GRAD = "bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500";
const CARD =
  "rounded-3xl border border-white/80 bg-white/75 p-5 shadow-[0_10px_40px_-20px_rgba(99,102,241,0.35)] backdrop-blur";
const BOX = {
  working: "bg-emerald-50 border-emerald-200 text-emerald-700",
  degraded: "bg-amber-50 border-amber-200 text-amber-700",
  broken: "bg-rose-50 border-rose-200 text-rose-700",
  offline: "bg-slate-100 border-slate-200 text-slate-500",
};
const INPUT =
  "h-11 rounded-2xl border border-slate-200 bg-white/80 px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/15";
const LABEL =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400";
const barCls = (h) =>
  h < 60 ? "bg-rose-400" : h < 85 ? "bg-amber-400" : "bg-emerald-400";

export default function Labs() {
  const p = useProfile();
  const admin = p.role === "admin";
  const [labs, setLabs] = useState(null);
  const [pcs, setPcs] = useState([]);
  const [name, setName] = useState("");
  const [num, setNum] = useState("30");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const a = await supabase
      .from("labs")
      .select("id,name,total_pcs,prefix")
      .order("id");
    const b = await supabase
      .from("pcs")
      .select("id,lab_id,pc_no,status")
      .order("lab_id")
      .order("pc_no");
    setLabs(a.data || []);
    setPcs(b.data || []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function addLab(e) {
    e.preventDefault();
    setMsg("");
    const n = Number(num);
    if (!name.trim()) {
      setMsg("Enter a lab name.");
      return;
    }
    if (!Number.isInteger(n) || n < 1 || n > 200) {
      setMsg("Number of PCs must be between 1 and 200.");
      return;
    }
    setBusy(true);
    const { data: lab, error } = await supabase
      .from("labs")
      .insert({ name: name.trim(), total_pcs: n })
      .select()
      .single();
    if (error) {
      setBusy(false);
      setMsg(error.message);
      return;
    }
    const rows = Array.from({ length: n }, (_, i) => ({
      lab_id: lab.id,
      pc_no: i + 1,
      status: "working",
      cpu: "Intel i5-8400",
      ram: "8 GB",
      storage: "256 GB SSD",
      os: "Windows 10 Pro",
    }));
    const { error: e2 } = await supabase.from("pcs").insert(rows);
    if (e2) {
      await supabase.from("labs").delete().eq("id", lab.id);
      setMsg(e2.message);
    } else {
      setName("");
    }
    setBusy(false);
    load();
  }

  async function remove(l) {
    if (confirm(`Delete ${l.name} with all its PCs and issues?`)) {
      const { error } = await supabase.from("labs").delete().eq("id", l.id);
      if (error) setMsg(error.message);
      load();
    }
  }

  if (labs === null) {
    return (
      <div className="space-y-5">
        <div className="h-32 animate-pulse rounded-3xl bg-white/70" />
        <div className="h-56 animate-pulse rounded-3xl bg-white/70" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {admin && (
        <form onSubmit={addLab} className={CARD}>
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-violet-100 text-violet-600">
              <Building2 size={20} />
            </span>
            <div>
              <h3 className="font-bold text-slate-900">Add a lab</h3>
              <p className="text-sm text-slate-500">
                Name it and set how many PCs it has. PC1 to the last PC are
                created for you.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className={LABEL}>Lab name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="CSE Lab 1"
                className={INPUT + " w-64"}
              />
            </label>
            <label className="block">
              <span className={LABEL}>Number of PCs</span>
              <input
                type="number"
                min="1"
                max="200"
                value={num}
                onChange={(e) => setNum(e.target.value)}
                className={INPUT + " w-32"}
              />
            </label>
            <button
              disabled={busy}
              className={`flex h-11 items-center gap-2 rounded-full px-6 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-70 ${GRAD}`}
            >
              {busy ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />{" "}
                  Adding lab
                </>
              ) : (
                <>
                  <Plus size={16} /> Add lab
                </>
              )}
            </button>
          </div>
          {msg && (
            <p className="mt-3 rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-600">
              {msg}
            </p>
          )}
        </form>
      )}

      {labs.length === 0 ? (
        <div className={CARD}>
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <Building2 size={22} />
            </div>
            <p className="text-sm text-slate-500">
              No labs yet.{admin && " Add your first lab above."}
            </p>
          </div>
        </div>
      ) : (
        labs.map((l) => {
          const lp = pcs.filter((x) => x.lab_id === l.id);
          const w = lp.filter((x) => x.status === "working").length;
          const h = lp.length ? Math.round((w / lp.length) * 100) : 0;
          return (
            <div key={l.id} className={CARD}>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-2xl bg-violet-100 text-violet-600">
                  <Building2 size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-bold text-slate-900">
                    {l.name}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {lp.length} PCs, {w} working ({h}%)
                  </p>
                </div>
                <div className="hidden h-2 w-32 overflow-hidden rounded-full bg-slate-100 sm:block">
                  <div
                    className={`h-full rounded-full ${barCls(h)}`}
                    style={{ width: h + "%" }}
                  />
                </div>
                {admin && <LabEdit lab={l} count={lp.length} onSaved={load} />}
                {admin && (
                  <button
                    onClick={() => remove(l)}
                    className="flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-10">
                {lp.map((x) => (
                  <Link
                    key={x.id}
                    href={"/dashboard/pcs/" + x.id}
                    className={`rounded-xl border px-2 py-2.5 text-center text-xs font-semibold transition hover:-translate-y-0.5 hover:shadow-md ${BOX[x.status]}`}
                  >
                    {l.prefix}{x.pc_no}
                  </Link>
                ))}
              </div>
            </div>
          );
        })
      )}

      <div className="flex flex-wrap gap-4 px-1 text-xs text-slate-500">
        {[
          ["bg-emerald-500", "Working"],
          ["bg-amber-400", "Degraded"],
          ["bg-rose-500", "Broken"],
          ["bg-slate-400", "Offline"],
        ].map(([c, t]) => (
          <span key={t} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-full ${c}`} />
            {t}
          </span>
        ))}
        <span>Click a PC for details.</span>
      </div>
    </div>
  );
}

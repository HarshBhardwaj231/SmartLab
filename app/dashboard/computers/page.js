"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Search, Plus, X, Trash2, Monitor } from "lucide-react";
import { supabase } from "../../../lib/supabase";
import { useProfile } from "../../../lib/profile";
import Select from "../../../lib/Select";

const PER = 12;
const STATUS = ["working", "degraded", "broken", "offline"];
const GRAD = "bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500";
const CARD =
  "rounded-3xl border border-white/80 bg-white/75 p-5 shadow-[0_10px_40px_-20px_rgba(99,102,241,0.35)] backdrop-blur";
const PILL = {
  working: "bg-emerald-100 text-emerald-700",
  degraded: "bg-amber-100 text-amber-700",
  broken: "bg-rose-100 text-rose-600",
  offline: "bg-slate-100 text-slate-600",
};
const DOT = {
  working: "bg-emerald-500",
  degraded: "bg-amber-400",
  broken: "bg-rose-500",
  offline: "bg-slate-400",
};
const STATUS_OPTS = STATUS.map((s) => ({ value: s, label: s, dot: DOT[s] }));
const FILTER_OPTS = [{ value: "all", label: "All status" }, ...STATUS_OPTS];
const INPUT =
  "h-11 rounded-2xl border border-slate-200 bg-white/80 px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/15";
const DROP =
  "h-11 rounded-2xl border border-slate-200 bg-white/80 pl-4 pr-3.5 text-sm text-slate-800 hover:border-violet-300";

export default function Computers() {
  const p = useProfile();
  const admin = p.role === "admin";
  const [labs, setLabs] = useState([]);
  const [pcs, setPcs] = useState(null);
  const [lab, setLab] = useState("all");
  const [st, setSt] = useState("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState("");
  const [f, setF] = useState({
    lab_id: "",
    pc_no: "",
    cpu: "Intel i5-8400",
    ram: "8 GB",
    storage: "256 GB SSD",
    os: "Windows 10 Pro",
  });

  const load = useCallback(async () => {
    const a = await supabase.from("labs").select("id,name").order("id");
    const b = await supabase
      .from("pcs")
      .select("*")
      .order("lab_id")
      .order("pc_no");
    setLabs(a.data || []);
    setPcs(b.data || []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function add(e) {
    e.preventDefault();
    setMsg("");
    if (!f.lab_id) {
      setMsg("Choose a lab first.");
      return;
    }
    const { error } = await supabase
      .from("pcs")
      .insert({ ...f, lab_id: Number(f.lab_id), pc_no: Number(f.pc_no) });
    if (error) setMsg(error.message);
    else setF({ ...f, pc_no: "" });
    load();
  }
  async function setStatus(id, status) {
    const { error } = await supabase
      .from("pcs")
      .update({ status })
      .eq("id", id);
    if (error) setMsg(error.message);
    load();
  }
  async function remove(id) {
    if (confirm("Remove this PC and its issues?")) {
      await supabase.from("pcs").delete().eq("id", id);
      load();
    }
  }

  if (pcs === null) {
    return (
      <div className="space-y-4">
        <div className="h-11 w-2/3 animate-pulse rounded-2xl bg-white/70" />
        <div className="h-96 animate-pulse rounded-3xl bg-white/70" />
      </div>
    );
  }

  const labName = (id) => labs.find((l) => l.id === id)?.name;

  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = pcs.filter((x) => {
    if (lab !== "all" && x.lab_id !== Number(lab)) return false;
    if (st !== "all" && x.status !== st) return false;
    const text =
      `pc-${x.pc_no} pc${x.pc_no} ${x.pc_no} ${labName(x.lab_id) || ""} ${x.status}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });

  const pages = Math.max(1, Math.ceil(list.length / PER));
  const cur = Math.min(page, pages);
  const rows = list.slice((cur - 1) * PER, cur * PER);
  const tab = (active) =>
    "rounded-full border px-4 py-2 text-sm font-medium transition " +
    (active
      ? `${GRAD} border-transparent text-white shadow`
      : "border-slate-200 bg-white/80 text-slate-600 hover:border-violet-300");
  const labOpts = [
    { value: "", label: "Choose lab" },
    ...labs.map((l) => ({ value: String(l.id), label: l.name })),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => {
            setLab("all");
            setPage(1);
          }}
          className={tab(lab === "all")}
        >
          All ({pcs.length})
        </button>
        {labs.map((l) => (
          <button
            key={l.id}
            onClick={() => {
              setLab(String(l.id));
              setPage(1);
            }}
            className={tab(lab === String(l.id))}
          >
            {l.name} ({pcs.filter((x) => x.lab_id === l.id).length})
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search PC number"
            className={INPUT + " w-48 pl-10"}
          />
        </div>
        <Select
          value={st}
          options={FILTER_OPTS}
          onChange={(v) => {
            setSt(v);
            setPage(1);
          }}
          capitalize
          ariaLabel="Filter by status"
          className={DROP + " min-w-[9.5rem]"}
        />
        <div className="flex-1" />
        {admin && (
          <button
            onClick={() => setShow(!show)}
            className={`flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 active:scale-[0.98] ${GRAD}`}
          >
            {show ? (
              <>
                <X size={16} /> Close
              </>
            ) : (
              <>
                <Plus size={16} /> Add PC
              </>
            )}
          </button>
        )}
      </div>

      {msg && (
        <p className="rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-600">
          {msg}
        </p>
      )}

      {admin && show && (
        <form
          onSubmit={add}
          className={CARD + " flex flex-wrap items-end gap-3"}
        >
          <Select
            value={f.lab_id}
            options={labOpts}
            onChange={(v) => setF({ ...f, lab_id: v })}
            ariaLabel="Choose lab"
            className={DROP + " min-w-[11rem]"}
          />
          <input
            required
            type="number"
            min="1"
            placeholder="PC no."
            value={f.pc_no}
            onChange={(e) => setF({ ...f, pc_no: e.target.value })}
            className={INPUT + " w-24"}
          />
          <input
            placeholder="CPU"
            value={f.cpu}
            onChange={(e) => setF({ ...f, cpu: e.target.value })}
            className={INPUT + " w-40"}
          />
          <input
            placeholder="RAM"
            value={f.ram}
            onChange={(e) => setF({ ...f, ram: e.target.value })}
            className={INPUT + " w-24"}
          />
          <input
            placeholder="Storage"
            value={f.storage}
            onChange={(e) => setF({ ...f, storage: e.target.value })}
            className={INPUT + " w-36"}
          />
          <input
            placeholder="OS"
            value={f.os}
            onChange={(e) => setF({ ...f, os: e.target.value })}
            className={INPUT + " w-40"}
          />
          <button
            className={`h-11 rounded-full px-6 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 active:scale-[0.98] ${GRAD}`}
          >
            Save PC
          </button>
        </form>
      )}

      {pcs.length === 0 ? (
        <div className={CARD}>
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <Monitor size={22} />
            </div>
            <p className="text-sm text-slate-500">
              No computers yet.{admin && " Add a lab first on the Labs page."}
            </p>
            {admin && (
              <Link
                href="/dashboard/labs"
                className={`mt-1 rounded-full px-5 py-2 text-sm font-semibold text-white ${GRAD}`}
              >
                Go to Labs
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className={CARD}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="pb-2 pr-3 font-semibold">PC</th>
                  <th className="pb-2 pr-3 font-semibold">Lab</th>
                  <th className="hidden pb-2 pr-3 font-semibold md:table-cell">
                    Specs
                  </th>
                  <th className="pb-2 pr-3 font-semibold">Status</th>
                  {admin && <th className="pb-2" />}
                </tr>
              </thead>
              <tbody>
                {rows.map((x) => (
                  <tr
                    key={x.id}
                    className="border-t border-slate-100 text-slate-700"
                  >
                    <td className="py-3 pr-3">
                      <Link
                        href={"/dashboard/pcs/" + x.id}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        PC-{x.pc_no}
                      </Link>
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      {labName(x.lab_id)}
                    </td>
                    <td className="hidden py-3 pr-3 text-slate-500 md:table-cell">
                      {x.cpu} · {x.ram} · {x.storage}
                    </td>
                    <td className="py-3 pr-3">
                      <Select
                        value={x.status}
                        options={STATUS_OPTS}
                        onChange={(v) => setStatus(x.id, v)}
                        capitalize
                        ariaLabel="Change status"
                        className={
                          "rounded-full py-1 pl-3.5 pr-3 text-xs font-semibold " +
                          PILL[x.status]
                        }
                      />
                    </td>
                    {admin && (
                      <td className="py-3 text-right">
                        <button
                          onClick={() => remove(x.id)}
                          aria-label="Remove PC"
                          title="Remove PC"
                          className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-slate-500">
                      No PCs match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
            <span>
              Showing {list.length ? (cur - 1) * PER + 1 : 0} to{" "}
              {Math.min(cur * PER, list.length)} of {list.length}
            </span>
            <div className="flex gap-2">
              <button
                disabled={cur <= 1}
                onClick={() => setPage(cur - 1)}
                className="rounded-full border border-slate-200 bg-white px-4 py-1.5 font-medium text-slate-700 transition hover:border-violet-300 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={cur >= pages}
                onClick={() => setPage(cur + 1)}
                className="rounded-full border border-slate-200 bg-white px-4 py-1.5 font-medium text-slate-700 transition hover:border-violet-300 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

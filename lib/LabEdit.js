"use client";
import { useState } from "react";
import { Pencil } from "lucide-react";
import { supabase } from "./supabase";

const INPUT =
  "h-11 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900";

export default function LabEdit({ lab, count, onSaved }) {
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState("");

  function toggle() {
    setMsg("");
    setF(
      f ? null : { name: lab.name, prefix: lab.prefix, count: String(count) },
    );
  }

  async function save(e) {
    e.preventDefault();
    const n = Number(f.count);
    if (
      n < count &&
      !confirm(
        "Remove PCs above number " +
          n +
          "? Their QR stickers will stop working.",
      )
    )
      return;
    const { error } = await supabase.rpc("edit_lab", {
      p_lab: lab.id,
      p_name: f.name,
      p_prefix: f.prefix,
      p_count: n,
    });
    if (error) return setMsg(error.message);
    setF(null);
    onSaved();
  }

  const field = (key, label, extra) => (
    <label className="text-xs font-semibold text-slate-400">
      {label}
      <input
        required
        value={f[key]}
        onChange={(e) => setF({ ...f, [key]: e.target.value })}
        className={"mt-1 block " + INPUT}
        {...extra}
      />
    </label>
  );

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        className="flex items-center gap-1.5 rounded-full border border-violet-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-violet-600"
      >
        <Pencil size={14} /> {f ? "Close" : "Edit"}
      </button>
      {f && (
        <form
          onSubmit={save}
          className="order-last flex w-full flex-wrap items-end gap-3"
        >
          {field("name", "Lab name")}
          {field("prefix", "PC prefix (e.g. WD_)", { maxLength: 6 })}
          {field("count", "Number of PCs", {
            type: "number",
            min: 1,
            max: 200,
          })}
          <button className="h-11 rounded-full bg-gradient-to-r from-violet-600 to-sky-500 px-6 text-sm font-semibold text-white">
            Save
          </button>
          {msg && <p className="w-full text-sm text-rose-600">{msg}</p>}
        </form>
      )}
    </>
  );
}

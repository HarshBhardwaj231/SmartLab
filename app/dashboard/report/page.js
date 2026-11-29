"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { useProfile } from "../../../lib/profile";

function triage(t) {
  let category = "Hardware";
  if (/internet|wifi|network|lan|ethernet/i.test(t)) category = "Network";
  else if (/power|electric|ups/i.test(t)) category = "Power";
  else if (
    /blue ?screen|crash|freez|hang|slow|virus|software|install|windows|chrome|app/i.test(
      t,
    )
  )
    category = "Software";
  let priority = "Medium";
  if (/smoke|burn|fire|shock|not starting|won.?t (start|turn)/i.test(t))
    priority = "Critical";
  else if (/blue ?screen|no display|crash|freez|overheat/i.test(t))
    priority = "High";
  else if (/keyboard|mouse|cable|dust/i.test(t)) priority = "Low";
  return { category, priority };
}

export default function Report() {
  const router = useRouter();
  const p = useProfile();
  const [pcs, setPcs] = useState(null);
  const [pcId, setPcId] = useState("");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("pcs")
        .select("id,pc_no,labs(name)")
        .order("lab_id")
        .order("pc_no");
      setPcs(data || []);
    }
    load();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const t = triage(title + " " + desc);
    const { error } = await supabase.from("issues").insert({
      pc_id: Number(pcId),
      title,
      description: desc,
      category: t.category,
      priority: t.priority,
      status: "Open",
      reported_by: p.id,
    });
    if (error) {
      setMsg(error.message);
      setBusy(false);
      return;
    }
    router.push("/dashboard/my-issues");
  }

  if (pcs === null) return <p className="text-slate-500">Loading...</p>;
  if (pcs.length === 0)
    return (
      <div className="bg-white rounded-xl p-6 text-slate-600 shadow-sm">
        No PCs have been added yet. Ask your admin to add the labs and PCs
        first.
      </div>
    );

  const box = "w-full border rounded-lg px-3 py-2 mb-3 text-slate-900";
  return (
    <form
      onSubmit={submit}
      className="bg-white rounded-xl p-6 shadow-sm max-w-xl"
    >
      <h2 className="font-semibold text-slate-900 mb-4">Report an issue</h2>
      <label className="text-sm text-slate-500">Select PC</label>
      <select
        required
        value={pcId}
        onChange={(e) => setPcId(e.target.value)}
        className={box}
      >
        <option value="">Choose a PC</option>
        {pcs.map((x) => (
          <option key={x.id} value={x.id}>
            PC-{x.pc_no} ({x.labs?.name})
          </option>
        ))}
      </select>
      <label className="text-sm text-slate-500">What is wrong? (short)</label>
      <input
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="e.g. Blue screen when opening Chrome"
        className={box}
      />
      <label className="text-sm text-slate-500">More details</label>
      <textarea
        rows="4"
        value={desc}
        onChange={(e) => setDesc(e.target.value)}
        className={box}
      />
      {msg && <p className="text-red-600 text-sm mb-2">{msg}</p>}
      <button
        disabled={busy}
        className="w-full bg-blue-600 text-white rounded-lg py-2.5 font-semibold"
      >
        {busy ? "Submitting..." : "Submit issue"}
      </button>
    </form>
  );
}

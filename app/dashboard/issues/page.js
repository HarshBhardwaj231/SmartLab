"use client";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import IssueList from "../../../lib/IssueList";
import Select from "../../../lib/Select";
import { supabase } from "../../../lib/supabase";
import { useProfile } from "../../../lib/profile";

const GRAD = "bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500";
const CARD =
  "rounded-3xl border border-white/80 bg-white/75 p-5 shadow-[0_10px_40px_-20px_rgba(99,102,241,0.35)] backdrop-blur";
const FIELD =
  "w-full rounded-2xl border border-slate-200 bg-white/80 px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/15";
const DROP =
  "h-11 w-full rounded-2xl border border-slate-200 bg-white/80 pl-4 pr-3.5 text-sm text-slate-800";
const LABEL = "mb-1.5 block text-sm font-medium text-slate-600";
const CATEGORIES = ["Hardware", "Software", "Network", "Power"];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const EMPTY = {
  lab: "",
  pc: "",
  title: "",
  description: "",
  category: "",
  priority: "",
};

// Suggests a category and priority from the words in a complaint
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

export default function IssuesPage() {
  const p = useProfile();
  const pc = useSearchParams().get('pc')
  const [open, setOpen] = useState(false);
  const [pcs, setPcs] = useState([]);
  const [f, setF] = useState(EMPTY);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  const suggested = triage(f.title + " " + f.description);
  const category = f.category || suggested.category;
  const priority = f.priority || suggested.priority;

  async function toggle() {
    setMsg(null);
    if (open) return setOpen(false);
    setOpen(true);
    const { data, error } = await supabase
      .from("pcs")
      .select("id,pc_no,lab_id,labs(name)")
      .order("lab_id")
      .order("pc_no");
    if (error) setMsg({ ok: false, text: error.message });
    setPcs(data || []);
  }

  async function submit(e) {
    e.preventDefault();
    if (!f.pc)
      return setMsg({ ok: false, text: "Choose a lab and a PC first." });
    if (!f.title.trim())
      return setMsg({ ok: false, text: "Write what is wrong." });
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.from("issues").insert({
      pc_id: Number(f.pc),
      title: f.title.trim(),
      description: f.description.trim(),
      category,
      priority,
      status: "Open",
      reported_by: p.id,
    });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.message });
    setF(EMPTY);
    setOpen(false);
    setMsg({ ok: true, text: "Issue added." });
    setVersion((v) => v + 1);
  }

  const labs = [...new Map(pcs.map((x) => [x.lab_id, x.labs?.name])).entries()];
  const pick = (on) =>
    "rounded-xl border py-2 text-sm font-medium " +
    (on
      ? `${GRAD} border-transparent text-white`
      : "border-slate-200 bg-white text-slate-600");

  return (
    <div className="space-y-4">
      {p.role === "admin" && (
        <div className="flex justify-end">
          <button
            onClick={toggle}
            className={`flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 ${GRAD}`}
          >
            {open ? (
              <>
                <X size={16} /> Close
              </>
            ) : (
              <>
                <Plus size={16} /> Add issue
              </>
            )}
          </button>
        </div>
      )}

      {msg && (
        <p
          role="status"
          className={
            "rounded-xl px-4 py-2.5 text-sm " +
            (msg.ok
              ? "bg-emerald-50 text-emerald-700"
              : "bg-rose-50 text-rose-600")
          }
        >
          {msg.text}
        </p>
      )}

      {open && (
        <form onSubmit={submit} className={CARD + " grid gap-4 md:grid-cols-2"}>
          <div className="md:col-span-2">
            <span className={LABEL}>Lab</span>
            <div className="flex flex-wrap gap-2">
              {labs.map(([id, name]) => (
                <button
                  type="button"
                  key={id}
                  onClick={() => setF({ ...f, lab: String(id), pc: "" })}
                  className={pick(f.lab === String(id)) + " px-4"}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          {f.lab && (
            <div className="md:col-span-2">
              <span className={LABEL}>PC</span>
              <div className="grid max-h-48 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-8">
                {pcs
                  .filter((x) => String(x.lab_id) === f.lab)
                  .map((x) => (
                    <button
                      type="button"
                      key={x.id}
                      onClick={() => setF({ ...f, pc: String(x.id) })}
                      className={pick(f.pc === String(x.id))}
                    >
                      PC-{x.pc_no}
                    </button>
                  ))}
              </div>
            </div>
          )}
          <label className="block md:col-span-2">
            <span className={LABEL}>What is wrong?</span>
            <input
              value={f.title}
              onChange={(e) => setF({ ...f, title: e.target.value })}
              placeholder="Blue screen when opening Chrome"
              className={FIELD + " h-11"}
            />
          </label>
          <label className="block md:col-span-2">
            <span className={LABEL}>More details (optional)</span>
            <textarea
              rows="3"
              value={f.description}
              onChange={(e) => setF({ ...f, description: e.target.value })}
              className={FIELD + " py-3"}
            />
          </label>
          <div>
            <span className={LABEL}>Category</span>
            <Select
              value={category}
              options={CATEGORIES}
              onChange={(v) => setF({ ...f, category: v })}
              ariaLabel="Category"
              className={DROP}
            />
          </div>
          <div>
            <span className={LABEL}>Priority</span>
            <Select
              value={priority}
              options={PRIORITIES}
              onChange={(v) => setF({ ...f, priority: v })}
              ariaLabel="Priority"
              className={DROP}
            />
          </div>
          <div className="md:col-span-2">
            <button
              disabled={busy}
              className={`h-11 rounded-full px-6 text-sm font-semibold text-white disabled:opacity-60 ${GRAD}`}
            >
              {busy ? "Adding issue" : "Add issue"}
            </button>
          </div>
        </form>
      )}

      {pc && (
        <p className="text-sm text-slate-600">
          Showing unresolved issues for one PC.{' '}
          <Link href="/dashboard/issues" className="font-semibold text-blue-600 underline">Show all issues</Link>
        </p>
      )}
      <IssueList key={version} mode="all" />
    </div>
  );
}

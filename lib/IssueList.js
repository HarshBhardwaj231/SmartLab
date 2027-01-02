"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Ticket, FileImage, ExternalLink } from "lucide-react";
import { supabase } from "./supabase";
import { useProfile } from "./profile";
import Select from "./Select";
import { createPortal } from "react-dom";
import { Trash2 } from "lucide-react";

const CARD =
  "rounded-3xl border border-white/80 bg-white/75 p-5 shadow-[0_10px_40px_-20px_rgba(99,102,241,0.35)] backdrop-blur";
const PRI = {
  Critical: "bg-rose-100 text-rose-600",
  High: "bg-orange-100 text-orange-600",
  Medium: "bg-amber-100 text-amber-700",
  Low: "bg-emerald-100 text-emerald-600",
};
const STATUS_CLS = {
  Open: "bg-emerald-100 text-emerald-700",
  Assigned: "bg-violet-100 text-violet-700",
  "In Progress": "bg-sky-100 text-sky-700",
  Resolved: "bg-slate-100 text-slate-600",
};
const OPTIONS = [
  { value: "Open", label: "Not started", dot: "bg-emerald-500" },
  { value: "In Progress", label: "Being fixed", dot: "bg-sky-500" },
  { value: "Resolved", label: "Fixed", dot: "bg-slate-400" },
];
// Only for old issues that still have this status
const OLD = { value: "Assigned", label: "Assigned", dot: "bg-violet-500" };

function ago(d) {
  const m = Math.max(
    0,
    Math.round((Date.now() - new Date(d).getTime()) / 60000),
  );
  if (m < 1) return "just now";
  if (m < 60) return m + " mins";
  const h = Math.round(m / 60);
  if (h < 24) return h + (h === 1 ? " hour" : " hours");
  const days = Math.round(h / 24);
  return days + (days === 1 ? " day" : " days");
}

const isCheck = (i) => i.title === "PC is working";
const TABS = {
  "Not started": (i) => !isCheck(i) && (i.status === "Open" || i.status === "Assigned"),
  "Being fixed": (i) => !isCheck(i) && i.status === "In Progress",
  Fixed: (i) => !isCheck(i) && i.status === "Resolved",
  "Working checks": isCheck,
  All: () => true,
};

export default function IssueList({ mode, limit, pcId }) {
  const p = useProfile();
  const admin = p.role === "admin";
  const pc = useSearchParams().get("pc");
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("Not started");
  const [doomed, setDoomed] = useState(null);
  const [flt, setFlt] = useState({ status: "All statuses", category: "All categories", priority: "All priorities", lab: "All labs" });

  const load = useCallback(async () => {
    setErr("");
    let q = supabase
      .from("issues")
      .select(
        "id,title,category,priority,status,created_at,pcs(id,pc_no,labs(name)),issue_reports(full_name,enrollment_no,class_name,year,media_path)",
      )
      .order("created_at", { ascending: false });
    if (!admin || mode === "mine") q = q.eq("reported_by", p.id);
    if (pc) q = q.eq("pc_id", pc).neq("status", "Resolved");
    if (pcId) q = q.eq("pc_id", pcId);
    if (limit) q = q.limit(limit);

    const { data: issues, error } = await q;
    if (error) {
      setErr(error.message);
      setRows([]);
      return;
    }
    if (!issues?.length) {
      setRows([]);
      return;
    }

    const list = issues.map((i) => ({ ...i, report: [i.issue_reports].flat()[0] }));
    setRows(list); // show the table first

    const split = (r) => (r?.media_path || "").split(",").filter(Boolean);
    const paths = list.flatMap((i) => split(i.report));
    if (!paths.length) return;
    const { data } = await supabase.storage.from("reports").createSignedUrls(paths, 3600);
    const urls = {};
    for (const x of data || []) urls[x.path] = x.signedUrl;
    setRows(list.map((i) => ({
      ...i,
      report: i.report && {
        ...i.report,
        links: split(i.report).filter((path) => urls[path]).map((path) => ({
          url: urls[path],
          label: /-video[.]|[.](mp4|mov|webm|3gp)$/i.test(path) ? "View video" : "View photo",
        })),
      },
    })));
  }, [mode, limit, p.id, admin, pc, pcId]);

  useEffect(() => {
    load();
  }, [load]);

  async function changeCategory(id, category) {
    const { error } = await supabase.from("issues").update({ category }).eq("id", id);
    await load();
    if (error) setErr(error.message);
  }

  async function removeIssue(i) {
    setDoomed(null);
    const { data, error } = await supabase.from("issues").delete().eq("id", i.id).select("id");
    if (error || !data?.length) return setErr(error?.message || "The issue was not deleted.");
    const files = (i.report?.media_path || "").split(",").filter(Boolean);
    if (files.length) await supabase.storage.from("reports").remove(files);
    load();
  }

  async function changeStatus(id, status) {
    setErr("");
    const { error } = await supabase
      .from("issues")
      .update({ status })
      .eq("id", id);
    await load();
    if (error) setErr(error.message);
  }

  if (rows === null) {
    return (
      <div className={CARD + " space-y-3"}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-10 animate-pulse rounded-xl bg-slate-100" />
        ))}
      </div>
    );
  }

  const errorBox = err && (
    <p className="mb-3 rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-600">
      {err}
    </p>
  );

  if (rows.length === 0) {
    return (
      <div className={CARD}>
        {errorBox}
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
            <Ticket size={22} />
          </div>
          <p className="text-sm text-slate-500">No issues here yet.</p>
        </div>
      </div>
    );
  }

  const filters = [
    
    ["category", ["All categories", "Hardware", "Software", "Network", "Power"]],
    ["priority", ["All priorities", "Low", "Medium", "High", "Critical"]],
    ["lab", ["All labs", ...new Set(rows.map((i) => i.pcs?.labs?.name).filter(Boolean))]],
  ];
  const useTabs = admin && !pc && !pcId && !limit;
  const shown = rows.filter((i) => {
    if (useTabs && !TABS[tab](i)) return false;
    const values = { status: i.status, category: i.category, priority: i.priority, lab: i.pcs?.labs?.name };
    const words = [i.title, i.report?.full_name, i.report?.enrollment_no, "PC-" + i.pcs?.pc_no].join(" ").toLowerCase();
    return words.includes(search.toLowerCase()) && filters.every(([k, o]) => flt[k] === o[0] || flt[k] === values[k]);
  });
  const heads = [
    "#",
    "PC",
    ...(admin ? ["Student"] : []),
    "Issue",
    "Category",
    "Priority",
    "Status",
    "Evidence",
    "Open for", ...(admin ? [""] : [])
  ];

  return (
    <div className={CARD}>
      {errorBox}
      {useTabs && (
        <div className="mb-4 flex flex-wrap gap-2">
          {Object.keys(TABS).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)}
              className={"rounded-full px-4 py-2 text-sm font-semibold " + (tab === t ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600")}>
              {t} ({rows.filter(TABS[t]).length})
            </button>
          ))}
        </div>
      )}
      {admin && !pcId && !limit && (
        <div className="mb-4 grid gap-2 sm:grid-cols-4">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, PC, issue"
            className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-900" />
          {filters.map(([k, o]) => (
            <Select key={k} value={flt[k]} options={o} ariaLabel={k} onChange={(v) => setFlt({ ...flt, [k]: v })}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700" />
          ))}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
              {heads.map((h) => (
                <th key={h} className="pb-2 pr-3 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((i) => (
              <tr
                key={i.id}
                className="border-t border-slate-100 text-slate-700"
              >
                <td className="py-3 pr-3 text-slate-400">#{i.id}</td>
                <td className="whitespace-nowrap py-3 pr-3">
                  {i.pcs && admin ? (
                    <Link
                      href={"/dashboard/pcs/" + i.pcs.id}
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      PC-{i.pcs.pc_no}
                    </Link>
                  ) : (
                    <span className="font-semibold">
                      {i.pcs ? "PC-" + i.pcs.pc_no : "-"}
                    </span>
                  )}
                  <div className="text-xs text-slate-400">
                    {i.pcs?.labs?.name}
                  </div>
                </td>
                {admin && (
                  <td className="min-w-[180px] py-3 pr-3">
                    <div className="font-semibold text-slate-800">
                      {i.report?.full_name || "-"}
                    </div>
                    <div className="text-xs text-slate-500">
                      {i.report?.enrollment_no}
                    </div>
                    <div className="text-xs text-slate-400">
                      {i.report?.class_name}
                      {i.report?.year ? " · Year " + i.report.year : ""}
                    </div>
                  </td>
                )}
                <td className="max-w-[220px] truncate py-3 pr-3">{i.title}</td>
                <td className="py-3 pr-3">
                  {admin ? (
                    <Select value={i.category} options={["Hardware", "Software", "Network", "Power"]} ariaLabel="Change category"
                      onChange={(v) => changeCategory(i.id, v)} className="rounded-full bg-slate-100 py-1 pl-3 pr-2 text-xs font-semibold text-slate-700" />
                  ) : i.category}
                </td>
                <td className="py-3 pr-3">
                  <span
                    className={
                      "inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold " +
                      (PRI[i.priority] || "bg-slate-100 text-slate-600")
                    }
                  >
                    {i.priority}
                  </span>
                </td>
                <td className="py-3 pr-3">
                  {admin ? (
                    <Select
                      value={i.status}
                      options={
                        i.status === "Assigned" ? [...OPTIONS, OLD] : OPTIONS
                      }
                      onChange={(v) => changeStatus(i.id, v)}
                      ariaLabel="Change status"
                      className={
                        "rounded-full py-1 pl-3.5 pr-3 text-xs font-semibold " +
                        (STATUS_CLS[i.status] || "bg-slate-100 text-slate-600")
                      }
                    />
                  ) : (
                    <span
                      className={
                        "inline-block rounded-full px-3 py-1 text-xs font-semibold " +
                        (STATUS_CLS[i.status] || "bg-slate-100 text-slate-600")
                      }
                    >
                      {{ Open: "Not started", "In Progress": "Being fixed", Resolved: "Fixed" }[i.status] || i.status}
                    </span>
                  )}
                </td>
                <td className="min-w-[120px] py-3 pr-3">
                  {i.report?.links?.length ? (
                    <div className="flex flex-col items-start gap-1">
                      {i.report.links.map((l) => (
                        <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600">
                          <FileImage size={14} /> {l.label} <ExternalLink size={12} />
                        </a>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">No evidence</span>
                  )}
                </td>
                <td className="whitespace-nowrap py-3 pr-3 text-slate-400">
                  {ago(i.created_at)}
                </td>
                {admin && (
                  <td className="py-3">
                    <button onClick={() => setDoomed(i)} aria-label={"Delete issue " + i.id} title="Delete"
                      className="rounded-xl p-2 text-rose-500 hover:bg-rose-50">
                      <Trash2 size={16} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="py-8 text-center text-sm text-slate-500">Nothing here.</p>}
        {doomed && createPortal(
          <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-900/40 p-4">
            <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
              <h3 className="text-lg font-bold text-slate-900">Delete issue #{doomed.id}?</h3>
              <p className="mt-1 text-sm text-slate-500">{doomed.title}. This cannot be undone.</p>
              <div className="mt-5 flex justify-end gap-2">
                <button onClick={() => setDoomed(null)} className="rounded-full bg-slate-100 px-5 py-2 text-sm font-semibold text-slate-700">Cancel</button>
                <button onClick={() => removeIssue(doomed)} className="rounded-full bg-rose-600 px-5 py-2 text-sm font-semibold text-white">Delete</button>
              </div>
            </div>
          </div>, document.body)}
      </div>
    </div>
  );
}

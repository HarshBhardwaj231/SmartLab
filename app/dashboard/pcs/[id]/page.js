"use client";
import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Cpu,
  Gauge,
  HardDrive,
  Monitor,
  Lightbulb,
  AlertTriangle,
  CheckCircle2,
  Ticket,
  Clock,
} from "lucide-react";
import { supabase } from "../../../../lib/supabase";
import { useProfile } from "../../../../lib/profile";

const GRAD = "bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500";
const CARD =
  "rounded-3xl border border-white/80 bg-white/75 p-6 shadow-[0_10px_40px_-20px_rgba(99,102,241,0.35)] backdrop-blur";
const STATUSES = ["working", "degraded", "broken", "offline"];
const PILL = {
  working: "bg-emerald-100 text-emerald-700",
  degraded: "bg-amber-100 text-amber-700",
  broken: "bg-rose-100 text-rose-600",
  offline: "bg-slate-100 text-slate-600",
};
const PRI = {
  Critical: "bg-rose-100 text-rose-600",
  High: "bg-orange-100 text-orange-600",
  Medium: "bg-amber-100 text-amber-700",
  Low: "bg-emerald-100 text-emerald-600",
};
const ISSUE_CLS = {
  Open: "bg-emerald-100 text-emerald-700",
  Assigned: "bg-violet-100 text-violet-700",
  "In Progress": "bg-sky-100 text-sky-700",
  Resolved: "bg-slate-100 text-slate-600",
};
const TONE = {
  red: "border-rose-200 bg-rose-50/80",
  amber: "border-amber-200 bg-amber-50/80",
  violet: "border-violet-200 bg-violet-50/80",
  green: "border-emerald-200 bg-emerald-50/80",
};
const TONE_ICON = {
  red: "bg-rose-100 text-rose-600",
  amber: "bg-amber-100 text-amber-600",
  violet: "bg-violet-100 text-violet-600",
  green: "bg-emerald-100 text-emerald-600",
};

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

export default function PCDetails() {
  const { id } = useParams();
  const p = useProfile();
  const staff = p.role !== "student";
  const [pc, setPc] = useState(undefined);
  const [issues, setIssues] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const a = await supabase
      .from("pcs")
      .select("*,labs(name)")
      .eq("id", id)
      .single();
    const b = await supabase
      .from("issues")
      .select("id,title,category,priority,status,created_at,assigned_to")
      .eq("pc_id", id)
      .order("created_at", { ascending: false });
    setPc(a.data || false);
    setIssues(b.data || []);
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(status) {
    setMsg("");
    const { error } = await supabase
      .from("pcs")
      .update({ status })
      .eq("id", id);
    if (error) setMsg(error.message);
    load();
  }

  async function createTicket() {
    setBusy(true);
    setMsg("");
    const { error } = await supabase.from("issues").insert({
      pc_id: pc.id,
      title: "PC is " + pc.status,
      description: "Ticket created from the PC page.",
      category: "Hardware",
      priority: pc.status === "degraded" ? "Medium" : "High",
      status: "Open",
      reported_by: p.id,
    });
    if (error) setMsg(error.message);
    setBusy(false);
    load();
  }

  if (pc === undefined) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 animate-pulse rounded-2xl bg-white/70" />
        <div className="h-64 animate-pulse rounded-3xl bg-white/70" />
        <div className="h-40 animate-pulse rounded-3xl bg-white/70" />
      </div>
    );
  }

  if (pc === false) {
    return (
      <div className={CARD + " py-12 text-center"}>
        <p className="mb-4 text-slate-600">
          This PC could not be found. It may have been removed.
        </p>
        <Link
          href="/dashboard/computers"
          className={`rounded-full px-5 py-2.5 text-sm font-semibold text-white ${GRAD}`}
        >
          Back to Computers
        </Link>
      </div>
    );
  }

  const open = issues.filter((i) => i.status !== "Resolved");
  const penalty = { broken: 40, degraded: 20, offline: 30 }[pc.status] || 0;
  const score = Math.max(
    5,
    100 - penalty - issues.length * 7 - open.length * 5,
  );
  const ring = score >= 75 ? "#10b981" : score >= 50 ? "#f59e0b" : "#f43f5e";
  const risk = score >= 75 ? "Low" : score >= 50 ? "Medium" : "High";
  const riskCls =
    score >= 75
      ? "bg-emerald-100 text-emerald-700"
      : score >= 50
        ? "bg-amber-100 text-amber-700"
        : "bg-rose-100 text-rose-600";

  const unassigned = open.filter((i) => !i.assigned_to);
  const stuck = open.filter(
    (i) => Date.now() - new Date(i.created_at).getTime() > 3 * 86400000,
  );
  const tips = [];
  if (staff) {
    if (
      (pc.status === "broken" || pc.status === "offline") &&
      open.length === 0
    ) {
      tips.push({
        tone: "red",
        Icon: AlertTriangle,
        title: "No problem reported for this PC",
        text: `This PC is ${pc.status}, but nobody has reported it. Report it so a technician can pick it up.`,
        action: "ticket",
      });
    }
    if (pc.status === "degraded" && open.length === 0) {
      tips.push({
        tone: "amber",
        Icon: Lightbulb,
        title: "Marked degraded, no ticket",
        text: "Run a quick check. If it looks fine, mark it Working. If not, create a ticket.",
        action: "ticket",
      });
    }
    if (unassigned.length) {
      tips.push({
        tone: "amber",
        Icon: Ticket,
        title: `${unassigned.length} ${unassigned.length === 1 ? "issue is" : "issues are"} waiting for a technician`,
        text: "Open All Issues and press Take, so someone owns the repair.",
        href: "/dashboard/issues",
        cta: "Open issues",
      });
    }
    if (stuck.length) {
      tips.push({
        tone: "red",
        Icon: Clock,
        title: "An issue has been open for over 3 days",
        text: "Check with the technician, or reassign it if they are busy.",
        href: "/dashboard/issues",
        cta: "Review",
      });
    }
    if (issues.length >= 3) {
      tips.push({
        tone: "violet",
        Icon: Lightbulb,
        title: "This PC keeps failing",
        text: `${issues.length} issues so far. Inspect the storage and memory, and consider replacing parts.`,
      });
    }
  } else {
    tips.push({
      tone: "violet",
      Icon: Lightbulb,
      title: "Something wrong with this PC?",
      text: "Tell us what happened and a technician will take a look.",
      href: "/dashboard/report",
      cta: "Report an issue",
    });
  }
  if (!tips.length) {
    tips.push({
      tone: "green",
      Icon: CheckCircle2,
      title: "Nothing to do here",
      text: "This PC looks healthy and has no open issues.",
    });
  }

  const specs = [
    [Cpu, "Processor", pc.cpu],
    [Gauge, "Memory", pc.ram],
    [HardDrive, "Storage", pc.storage],
    [Monitor, "System", pc.os],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Link
          href={staff ? "/dashboard/computers" : "/dashboard/my-issues"}
          className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-violet-300"
        >
          <ArrowLeft size={15} /> Back
        </Link>
        <h2 className="text-3xl font-extrabold text-slate-900">
          PC-{pc.pc_no}
        </h2>
        <span
          className={"rounded-full px-3 py-1 text-xs font-semibold " + riskCls}
        >
          {risk} risk
        </span>
        <span
          className={
            "rounded-full px-3 py-1 text-xs font-semibold capitalize " +
            PILL[pc.status]
          }
        >
          {pc.status}
        </span>
        <span className="flex items-center gap-2 text-sm text-slate-500">
          <Building2 size={16} /> {pc.labs?.name}
        </span>
      </div>

      {msg && (
        <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {msg}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className={CARD + " lg:col-span-2"}>
          <div className="flex flex-wrap items-center gap-8">
            <div
              className="grid h-40 w-40 shrink-0 place-items-center rounded-full"
              style={{
                background: `conic-gradient(${ring} ${score}%, #e2e8f0 0)`,
              }}
            >
              <div className="grid h-32 w-32 place-items-center rounded-full bg-white">
                <div className="text-center leading-tight">
                  <div className="text-3xl font-extrabold text-slate-900">
                    {score}
                  </div>
                  <div className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">
                    Health
                  </div>
                </div>
              </div>
            </div>
            <div className="grid min-w-[16rem] flex-1 gap-4 sm:grid-cols-2">
              {specs.map(([Icon, label, value]) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-2xl bg-slate-50/80 p-4"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-600">
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      {label}
                    </div>
                    <div className="truncate font-semibold text-slate-800">
                      {value || "-"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={CARD}>
          <h3 className="mb-4 flex items-center gap-2 font-bold text-slate-900">
            <Lightbulb size={18} className="text-violet-600" /> Suggested next
            steps
          </h3>
          <div className="space-y-4">
            {tips.map((t) => (
              <div
                key={t.title}
                className={"rounded-2xl border p-4 " + TONE[t.tone]}
              >
                <div className="flex gap-3">
                  <span
                    className={
                      "grid h-9 w-9 shrink-0 place-items-center rounded-xl " +
                      TONE_ICON[t.tone]
                    }
                  >
                    <t.Icon size={18} />
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold leading-snug text-slate-900">
                      {t.title}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {t.text}
                    </p>
                    {t.action === "ticket" && (
                      <button
                        onClick={createTicket}
                        disabled={busy}
                        className={`mt-3 flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white shadow transition hover:-translate-y-0.5 active:scale-[0.97] disabled:opacity-70 ${GRAD}`}
                      >
                        {busy && (
                          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        )}
                        Report problem
                      </button>
                    )}
                    {t.href && (
                      <Link
                        href={t.href}
                        className={`mt-3 inline-block rounded-full px-4 py-2 text-xs font-semibold text-white shadow transition hover:-translate-y-0.5 ${GRAD}`}
                      >
                        {t.cta}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {staff && (
        <div className={CARD}>
          <h3 className="mb-4 font-bold text-slate-900">Update status</h3>
          <div className="flex flex-wrap gap-3">
            {STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={
                  "rounded-full border px-5 py-2 text-sm font-semibold capitalize transition " +
                  (pc.status === s
                    ? `${GRAD} border-transparent text-white shadow`
                    : "border-slate-200 bg-white/80 text-slate-600 hover:border-violet-300")
                }
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={CARD}>
        <h3 className="mb-4 font-bold text-slate-900">
          Issue history{" "}
          <span className="ml-1 font-normal text-slate-400">
            ({issues.length})
          </span>
        </h3>
        {issues.length === 0 ? (
          <p className="py-4 text-sm text-slate-500">
            No issues have been reported for this PC.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="pb-3 pr-4 font-semibold">Reported</th>
                  <th className="pb-3 pr-4 font-semibold">Issue</th>
                  <th className="pb-3 pr-4 font-semibold">Category</th>
                  <th className="pb-3 pr-4 font-semibold">Priority</th>
                  <th className="pb-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((i) => (
                  <tr
                    key={i.id}
                    className="border-t border-slate-100 text-slate-700"
                  >
                    <td className="whitespace-nowrap py-3.5 pr-4 text-slate-500">
                      {ago(i.created_at)} ago
                    </td>
                    <td className="py-3.5 pr-4">{i.title}</td>
                    <td className="py-3.5 pr-4">{i.category}</td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={
                          "rounded-full px-2.5 py-0.5 text-xs font-semibold " +
                          (PRI[i.priority] || "bg-slate-100 text-slate-600")
                        }
                      >
                        {i.priority}
                      </span>
                    </td>
                    <td className="py-3.5">
                      <span
                        className={
                          "rounded-full px-3 py-1 text-xs font-semibold " +
                          (ISSUE_CLS[i.status] || "bg-slate-100 text-slate-600")
                        }
                      >
                        {i.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Monitor,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  PowerOff,
  Ticket,
  Clock,
  Wrench,
  ArrowRight,
  PenLine,
  MapPin,
  ListChecks,
  Inbox,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useProfile } from "../../lib/profile";

const STUCK_DAYS = 3;
const GRAD = "bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500";
const CARD =
  "rounded-3xl border border-white/80 bg-white/75 p-5 shadow-[0_10px_40px_-20px_rgba(99,102,241,0.35)] backdrop-blur";
const TONES = {
  violet: "bg-violet-100 text-violet-600",
  blue: "bg-sky-100 text-sky-600",
  green: "bg-emerald-100 text-emerald-600",
  amber: "bg-amber-100 text-amber-600",
  red: "bg-rose-100 text-rose-600",
  slate: "bg-slate-100 text-slate-500",
};
const BOX = {
  working: "bg-emerald-50 border-emerald-200 text-emerald-700",
  degraded: "bg-amber-50 border-amber-200 text-amber-700",
  broken: "bg-rose-50 border-rose-200 text-rose-700",
  offline: "bg-slate-100 border-slate-200 text-slate-500",
};
const PRIORITY = {
  Critical: "bg-rose-100 text-rose-600",
  High: "bg-orange-100 text-orange-600",
  Medium: "bg-amber-100 text-amber-700",
  Low: "bg-emerald-100 text-emerald-600",
};
const STATUS = {
  Open: "bg-emerald-100 text-emerald-700",
  Assigned: "bg-violet-100 text-violet-700",
  "In Progress": "bg-sky-100 text-sky-700",
  Resolved: "bg-slate-100 text-slate-600",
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
const ageDays = (d) => (Date.now() - new Date(d).getTime()) / 86400000;

function Stat({ Icon, label, value, sub, tone }) {
  return (
    <div className={CARD + " flex items-center gap-4 !p-4"}>
      <div
        className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${TONES[tone]}`}
      >
        <Icon size={24} />
      </div>
      <div className="min-w-0">
        <div className="truncate text-sm text-slate-500">{label}</div>
        <div className="text-2xl font-extrabold tracking-tight text-slate-900">
          {value}
          {sub && (
            <span className="ml-1.5 text-sm font-semibold text-slate-400">
              {sub}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function Badge({ children, cls }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {children}
    </span>
  );
}

function Head({ Icon, title, href, link }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-violet-600">
          <Icon size={17} />
        </span>
        {title}
      </h3>
      {href && (
        <Link
          href={href}
          className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
        >
          {link || "View all"} <ArrowRight size={14} />
        </Link>
      )}
    </div>
  );
}

function Empty({ Icon, text, href, cta }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        <Icon size={22} />
      </div>
      <p className="text-sm text-slate-500">{text}</p>
      {href && (
        <Link
          href={href}
          className={`mt-1 rounded-full px-5 py-2 text-sm font-semibold text-white ${GRAD}`}
        >
          {cta}
        </Link>
      )}
    </div>
  );
}

function Loading() {
  return (
    <div className="space-y-5">
      <div className="h-40 animate-pulse rounded-3xl bg-white/70" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-3xl bg-white/70" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-64 animate-pulse rounded-3xl bg-white/70" />
        ))}
      </div>
    </div>
  );
}

function IssueTable({ issues, pcs, labs, empty }) {
  const pc = (id) => pcs.find((x) => x.id === id);
  const lab = (id) => labs.find((l) => l.id === id)?.name || "";
  if (!issues.length) return empty;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
            <th className="pb-2 pr-3 font-semibold">#</th>
            <th className="pb-2 pr-3 font-semibold">PC</th>
            <th className="pb-2 pr-3 font-semibold">Issue</th>
            <th className="pb-2 pr-3 font-semibold">Priority</th>
            <th className="pb-2 pr-3 font-semibold">Status</th>
            <th className="pb-2 font-semibold">Open for</th>
          </tr>
        </thead>
        <tbody>
          {issues.map((i) => {
            const x = pc(i.pc_id);
            return (
              <tr
                key={i.id}
                className="border-t border-slate-100 text-slate-700"
              >
                <td className="py-2.5 pr-3 text-slate-400">#{i.id}</td>
                <td className="py-2.5 pr-3 whitespace-nowrap">
                  {x ? (
                    <Link
                      href={"/dashboard/pcs/" + x.id}
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      PC-{x.pc_no}
                    </Link>
                  ) : (
                    "-"
                  )}
                  <div className="text-xs text-slate-400">
                    {x ? lab(x.lab_id) : ""}
                  </div>
                </td>
                <td className="py-2.5 pr-3 max-w-[200px] truncate">
                  {i.title}
                </td>
                <td className="py-2.5 pr-3">
                  <Badge
                    cls={PRIORITY[i.priority] || "bg-slate-100 text-slate-600"}
                  >
                    {i.priority}
                  </Badge>
                </td>
                <td className="py-2.5 pr-3">
                  <Badge
                    cls={STATUS[i.status] || "bg-slate-100 text-slate-600"}
                  >
                    {i.status}
                  </Badge>
                </td>
                <td className="py-2.5 whitespace-nowrap text-slate-400">
                  {ago(i.created_at)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function DashboardHome() {
  const p = useProfile();
  const [d, setD] = useState(null);
  const [labId, setLabId] = useState(null);

  useEffect(() => {
    async function load() {
      const [a, b, c] = await Promise.all([
        supabase.from("labs").select("id,name,total_pcs").order("id"),
        supabase
          .from("pcs")
          .select("id,lab_id,pc_no,status")
          .order("lab_id")
          .order("pc_no"),
        supabase
          .from("issues")
          .select(
            "id,pc_id,title,category,priority,status,assigned_to,reported_by,created_at",
          ).neq("title", "PC is working")
          .order("created_at", { ascending: false }),
      ]);
      const labs = a.data || [];
      setD({ labs, pcs: b.data || [], issues: c.data || [] });
      if (labs.length) setLabId(labs[0].id);
    }
    load();
  }, []);

  if (!d) return <Loading />;
  const { labs, pcs, issues } = d;
  const count = (s) => pcs.filter((x) => x.status === s).length;
  const labName = (id) => labs.find((l) => l.id === id)?.name || "";
  const pcOf = (id) => pcs.find((x) => x.id === id);

  // ---------- STUDENT ----------
  if (p.role === "student") {
    const mine = issues.filter((i) => i.reported_by === p.id);
    const n = (s) => mine.filter((i) => i.status === s).length;
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat
            Icon={Ticket}
            label="My issues"
            value={mine.length}
            tone="violet"
          />
          <Stat
            Icon={Inbox}
            label="Open"
            value={n("Open") + n("Assigned")}
            tone="amber"
          />
          <Stat
            Icon={Clock}
            label="In progress"
            value={n("In Progress")}
            tone="blue"
          />
          <Stat
            Icon={CheckCircle2}
            label="Resolved"
            value={n("Resolved")}
            tone="green"
          />
        </div>
        <div
          className={
            CARD + " flex flex-wrap items-center justify-between gap-4"
          }
        >
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Something not working?
            </h3>
            <p className="text-sm text-slate-500">
              Report a problem with a lab PC and the admin will look into it.
            </p>
          </div>
          <Link
            href="/dashboard/report"
            className={`flex items-center gap-2 rounded-full px-6 py-3 font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 ${GRAD}`}
          >
            <PenLine size={18} /> Report an issue
          </Link>
        </div>
        <div className={CARD}>
          <Head
            Icon={Ticket}
            title="My recent issues"
            href="/dashboard/my-issues"
          />
          <IssueTable
            issues={mine.slice(0, 5)}
            pcs={pcs}
            labs={labs}
            empty={
              <Empty
                Icon={Ticket}
                text="You have not reported any issues yet."
                href="/dashboard/report"
                cta="Report an issue"
              />
            }
          />
        </div>
      </div>
    );
  }

  // ---------- ADMIN + TECHNICIAN ----------
  const tech = p.role === "technician";
  const unresolved = issues.filter((i) => i.status !== "Resolved");
  const noTech = unresolved.filter((i) => i.status === "Open" && ageDays(i.created_at) <= STUCK_DAYS);
  const stuck = unresolved.filter(
    (i) => ageDays(i.created_at) > STUCK_DAYS,
  );
  const withTicket = new Set(unresolved.map((i) => i.pc_id));
  const downNoTicket = pcs.filter(
    (x) =>
      (x.status === "broken" || x.status === "offline") &&
      !withTicket.has(x.id),
  );
  const down = count("broken") + count("offline");
  const assignedToMe = unresolved.filter((i) => i.assigned_to === p.id);
  const labPcs = pcs.filter((x) => x.lab_id === labId);
  const workingPct = pcs.length
    ? Math.round((count("working") / pcs.length) * 100)
    : 0;

  const items = [
    ...noTech.map((i) => {
      const x = pcOf(i.pc_id);
      return {
        key: "n" + i.id,
        tone: "red",
        href: "/dashboard/issues?pc=" + i.pc_id,
        cta: "Open issues",
        who: x ? `PC-${x.pc_no}, ${labName(x.lab_id)}` : "PC",
        text: `"${i.title}" is open for ${ago(i.created_at)}`,
      };
    }),
    ...stuck.map((i) => {
      const x = pcOf(i.pc_id);
      return {
        key: "s" + i.id,
        tone: "amber",
        href: "/dashboard/issues?pc=" + i.pc_id,
        cta: "Open issues",
        who: x ? `PC-${x.pc_no}, ${labName(x.lab_id)}` : "PC",
        text: `"${i.title}" is still ${i.status.toLowerCase()} after ${ago(i.created_at)}`,
      };
    }),
    ...downNoTicket.map((x) => ({
      key: "d" + x.id,
      tone: "amber",
      href: "/dashboard/pcs/" + x.id,
      cta: "Report problem",
      who: `PC-${x.pc_no}, ${labName(x.lab_id)}`,
      text: `is ${x.status} and nobody has reported it`,
    })),
  ];
  const shown = items.slice(0, 6);

  const repeat = pcs
    .map((x) => ({
      ...x,
      total: issues.filter((i) => i.pc_id === x.id).length,
      last: issues.find((i) => i.pc_id === x.id)?.created_at,
    }))
    .filter((x) => x.total >= 2)
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);
  const barCls = (h) =>
    h < 60 ? "bg-rose-400" : h < 85 ? "bg-amber-400" : "bg-emerald-400";
  const first = (p.full_name || "there").split(" ")[0];

  return (
    <div className="space-y-5">
      {labs.length === 0 ? (
        <div className={CARD}>
          <Empty
            Icon={Building2}
            text="No labs yet. Add your first lab to see live numbers here."
            href={tech ? null : "/dashboard/labs"}
            cta="Add a lab"
          />
        </div>
      ) : (
        <>
          {items.length === 0 ? (
            <div className="flex items-center gap-4 rounded-3xl border border-emerald-200 bg-emerald-50/80 p-5">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-emerald-600">
                <CheckCircle2 size={26} />
              </div>
              <div>
                <div className="text-lg font-bold text-emerald-800">
                  All clear, {first}
                </div>
                <div className="text-sm text-emerald-700">
                  No new issue is waiting, nothing is stuck, and
                  every broken PC has been reported.
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-rose-200 bg-white shadow-[0_20px_60px_-20px_rgba(244,63,94,0.45)]">
              <div className="flex flex-wrap items-center gap-3 bg-gradient-to-r from-rose-600 via-rose-500 to-orange-500 px-5 py-4 text-white">
                <span className="relative flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/70" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-white" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-extrabold leading-tight">
                    {items.length}{" "}
                    {items.length === 1 ? "thing needs" : "things need"} your
                    attention
                  </h3>
                  <p className="text-sm text-white/85">
                    Students may be affected until these are handled.
                  </p>
                </div>
                <Link
                  href="/dashboard/issues"
                  className="rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold transition hover:bg-white/30"
                >
                  All issues
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {shown.map((it) => (
                  <div
                    key={it.key}
                    className="flex flex-wrap items-center gap-3 px-5 py-3.5"
                  >
                    <span
                      className={
                        "grid h-9 w-9 shrink-0 place-items-center rounded-xl " +
                        (it.tone === "red"
                          ? "bg-rose-100 text-rose-600"
                          : "bg-amber-100 text-amber-600")
                      }
                    >
                      <AlertTriangle size={18} />
                    </span>
                    <div className="min-w-0 flex-1 text-sm">
                      <div className="font-semibold text-slate-900">
                        {it.who}
                      </div>
                      <div className="text-slate-600">{it.text}</div>
                    </div>
                    <Link
                      href={it.href}
                      className={
                        "flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white shadow transition hover:-translate-y-0.5 " +
                        (it.tone === "red" ? "bg-rose-600" : "bg-amber-500")
                      }
                    >
                      {it.cta} <ArrowRight size={13} />
                    </Link>
                  </div>
                ))}
                {items.length > shown.length && (
                  <div className="px-5 py-3 text-sm text-slate-500">
                    and {items.length - shown.length} more.{" "}
                    <Link
                      href="/dashboard/issues"
                      className="font-medium text-blue-600 hover:underline"
                    >
                      See all issues
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Stat
              Icon={CheckCircle2}
              label="PCs working"
              value={count("working")}
              sub={`of ${pcs.length} (${workingPct}%)`}
              tone="green"
            />
            {tech ? (
              <Stat
                Icon={ListChecks}
                label="Assigned to me"
                value={assignedToMe.length}
                tone="violet"
              />
            ) : (
              <Stat
                Icon={Inbox}
                label="New issues"
                value={unresolved.filter((i) => i.status === "Open").length}
                tone={noTech.length ? "red" : "slate"}
              />
            )}
            <Stat
              Icon={Clock}
              label={`Stuck over ${STUCK_DAYS} days`}
              value={stuck.length}
              tone={stuck.length ? "amber" : "slate"}
            />
            <Stat
              Icon={XCircle}
              label="PCs down"
              value={down}
              sub={`${count("broken")} broken, ${count("offline")} offline`}
              tone={down ? "red" : "slate"}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <div className={CARD}>
              <Head
                Icon={Building2}
                title="Lab availability"
                href="/dashboard/labs"
                link="View labs"
              />
              <div className="space-y-4">
                {labs.map((l) => {
                  const lp = pcs.filter((x) => x.lab_id === l.id);
                  const w = lp.filter((x) => x.status === "working").length;
                  const h = lp.length ? Math.round((w / lp.length) * 100) : 0;
                  return (
                    <div key={l.id}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="font-semibold text-slate-900">
                          {l.name}
                        </span>
                        <span className="text-slate-500">
                          {w} of {lp.length} working ({h}%)
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${barCls(h)}`}
                          style={{ width: h + "%" }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={CARD}>
              <Head Icon={MapPin} title="Lab map" />
              <div className="mb-4 flex flex-wrap gap-2">
                {labs.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => setLabId(l.id)}
                    className={
                      "rounded-full border px-3.5 py-1.5 text-sm font-medium transition " +
                      (labId === l.id
                        ? `${GRAD} border-transparent text-white shadow`
                        : "border-slate-200 bg-white text-slate-600 hover:border-violet-300")
                    }
                  >
                    {l.name}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {labPcs.map((x) => (
                  <Link
                    key={x.id}
                    href={"/dashboard/pcs/" + x.id}
                    className={`rounded-xl border px-2 py-2.5 text-center text-xs font-semibold transition hover:-translate-y-0.5 hover:shadow-md ${BOX[x.status]}`}
                  >
                    PC{x.pc_no}
                  </Link>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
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
              </div>
            </div>

            <div className={CARD}>
              <Head
                Icon={Ticket}
                title="Recent issues"
                href="/dashboard/issues"
              />
              <IssueTable
                issues={issues.slice(0, 5)}
                pcs={pcs}
                labs={labs}
                empty={<Empty Icon={Ticket} text="No issues reported yet." />}
              />
            </div>

            <div className={CARD}>
              <Head
                Icon={Wrench}
                title="Repeat failures"
                href="/dashboard/computers"
                link="Report problems"
              />
              {repeat.length === 0 ? (
                <Empty
                  Icon={CheckCircle2}
                  text="No PC has been reported twice or more yet. This list will show which PCs keep failing."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
                        <th className="pb-2 pr-3 font-semibold">PC</th>
                        <th className="pb-2 pr-3 font-semibold">
                          Issues reported
                        </th>
                        <th className="pb-2 font-semibold">Last reported</th>
                      </tr>
                    </thead>
                    <tbody>
                      {repeat.map((x) => (
                        <tr
                          key={x.id}
                          className="border-t border-slate-100 text-slate-700"
                        >
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            <Link
                              href={"/dashboard/pcs/" + x.id}
                              className="font-semibold text-blue-600 hover:underline"
                            >
                              PC-{x.pc_no}
                            </Link>
                            <div className="text-xs text-slate-400">
                              {labName(x.lab_id)}
                            </div>
                          </td>
                          <td className="py-2.5 pr-3">
                            <Badge
                              cls={
                                x.total >= 4
                                  ? "bg-rose-100 text-rose-600"
                                  : "bg-amber-100 text-amber-700"
                              }
                            >
                              {x.total} issues
                            </Badge>
                          </td>
                          <td className="py-2.5 whitespace-nowrap text-slate-400">
                            {x.last ? ago(x.last) + " ago" : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

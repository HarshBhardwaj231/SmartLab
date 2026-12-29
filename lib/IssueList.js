"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Ticket, Hand, FileImage, ExternalLink } from "lucide-react";
import { supabase } from "./supabase";
import { useProfile } from "./profile";
import Select from "./Select";

const GRAD = "bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500";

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

const DOT = {
  Open: "bg-emerald-500",
  Assigned: "bg-violet-500",
  "In Progress": "bg-sky-500",
  Resolved: "bg-slate-400",
};

const STATUSES = ["Open", "Assigned", "In Progress", "Resolved"];

const OPTIONS = STATUSES.map((s) => ({
  value: s,
  label: s,
  dot: DOT[s],
}));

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

export default function IssueList({ mode, limit }) {
  const p = useProfile();
  const staff = p.role !== "student";
  const tech = p.role === "technician";

  const [rows, setRows] = useState(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");

    let q = supabase
      .from("issues")
      .select(
        "id,title,category,priority,status,assigned_to,created_at,reported_by,pcs(id,pc_no,labs(name))",
      )
      .order("created_at", { ascending: false });

    if (mode === "mine") q = q.eq("reported_by", p.id);
    if (mode === "assigned") q = q.eq("assigned_to", p.id);
    if (limit) q = q.limit(limit);

    const { data: issues, error: issueError } = await q;

    if (issueError) {
      setErr(issueError.message);
      setRows([]);
      return;
    }

    if (!issues || issues.length === 0) {
      setRows([]);
      return;
    }

    const ids = issues.map((i) => i.id);

    // Fetch student details linked to each issue
    const { data: reports, error: reportError } = await supabase
      .from("issue_reports")
      .select(
        "issue_id,full_name,enrollment_no,class_name,year,pc_working,media_path",
      )
      .in("issue_id", ids);

    if (reportError) {
      setErr("Could not load report details: " + reportError.message);
    }

    const reportMap = {};

    // Generate temporary secure links for private media files
    for (const report of reports || []) {
      let mediaUrl = null;

      if (report.media_path) {
        const { data: signedData, error: mediaError } = await supabase.storage
          .from("reports")
          .createSignedUrl(report.media_path, 3600);

        if (!mediaError && signedData) {
          mediaUrl = signedData.signedUrl;
        }
      }

      reportMap[report.issue_id] = {
        ...report,
        mediaUrl,
      };
    }

    const enrichedIssues = issues.map((issue) => ({
      ...issue,
      report: reportMap[issue.id] || null,
    }));

    setRows(enrichedIssues);
  }, [mode, limit, p.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function update(id, patch) {
    setErr("");

    const { error } = await supabase.from("issues").update(patch).eq("id", id);

    if (error) setErr(error.message);

    await load();
  }

  function changeStatus(issue, status) {
    const patch = { status };

    if (status === "Open") {
      patch.assigned_to = null;
    } else if (tech && !issue.assigned_to) {
      patch.assigned_to = p.id;
    }

    update(issue.id, patch);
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

  if (rows.length === 0) {
    return (
      <div className={CARD}>
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
            <Ticket size={22} />
          </div>
          <p className="text-sm text-slate-500">No issues here yet.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={CARD}>
      {err && (
        <p className="mb-3 rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-600">
          {err}
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
              <th className="pb-2 pr-3 font-semibold">#</th>
              <th className="pb-2 pr-3 font-semibold">PC</th>
              <th className="pb-2 pr-3 font-semibold">Student</th>
              <th className="pb-2 pr-3 font-semibold">Issue</th>
              <th className="pb-2 pr-3 font-semibold">Category</th>
              <th className="pb-2 pr-3 font-semibold">Priority</th>
              <th className="pb-2 pr-3 font-semibold">Status</th>
              <th className="pb-2 pr-3 font-semibold">Evidence</th>
              <th className="pb-2 pr-3 font-semibold">Open for</th>
              {staff && <th className="pb-2 font-semibold">Owner</th>}
            </tr>
          </thead>

          <tbody>
            {rows.map((i) => {
              const report = i.report;

              return (
                <tr
                  key={i.id}
                  className="border-t border-slate-100 text-slate-700"
                >
                  <td className="py-3 pr-3 text-slate-400">#{i.id}</td>

                  <td className="whitespace-nowrap py-3 pr-3">
                    {i.pcs ? (
                      <Link
                        href={"/dashboard/pcs/" + i.pcs.id}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        PC-{i.pcs.pc_no}
                      </Link>
                    ) : (
                      "-"
                    )}

                    <div className="text-xs text-slate-400">
                      {i.pcs?.labs?.name}
                    </div>
                  </td>

                  <td className="min-w-[180px] py-3 pr-3">
                    <div className="font-semibold text-slate-800">
                      {report?.full_name || "Student"}
                    </div>

                    <div className="text-xs text-slate-500">
                      {report?.enrollment_no || "No enrollment"}
                    </div>

                    <div className="text-xs text-slate-400">
                      {report?.class_name || "-"}
                      {report?.year ? " · Year " + report.year : ""}
                    </div>
                  </td>

                  <td className="max-w-[220px] truncate py-3 pr-3">
                    {i.title}
                  </td>

                  <td className="py-3 pr-3">{i.category}</td>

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
                    {staff ? (
                      <Select
                        value={i.status}
                        options={OPTIONS}
                        onChange={(v) => changeStatus(i, v)}
                        ariaLabel="Change status"
                        className={
                          "rounded-full py-1 pl-3.5 pr-3 text-xs font-semibold " +
                          (STATUS_CLS[i.status] ||
                            "bg-slate-100 text-slate-600")
                        }
                      />
                    ) : (
                      <span
                        className={
                          "inline-block rounded-full px-3 py-1 text-xs font-semibold " +
                          (STATUS_CLS[i.status] ||
                            "bg-slate-100 text-slate-600")
                        }
                      >
                        {i.status}
                      </span>
                    )}
                  </td>

                  <td className="min-w-[120px] py-3 pr-3">
                    {report?.mediaUrl ? (
                      <a
                        href={report.mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
                      >
                        <FileImage size={14} />
                        View file
                        <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">
                        No evidence
                      </span>
                    )}
                  </td>

                  <td className="whitespace-nowrap py-3 pr-3 text-slate-400">
                    {ago(i.created_at)}
                  </td>

                  {staff && (
                    <td className="py-3">
                      {i.assigned_to ? (
                        <span className="text-xs font-medium text-slate-500">
                          {i.assigned_to === p.id ? "You" : "Assigned"}
                        </span>
                      ) : (
                        <button
                          onClick={() =>
                            update(i.id, {
                              assigned_to: p.id,
                              status: "Assigned",
                            })
                          }
                          className={
                            "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white shadow transition hover:-translate-y-0.5 active:scale-[0.97] " +
                            GRAD
                          }
                        >
                          <Hand size={13} />
                          Take
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

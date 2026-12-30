"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Monitor,
  User,
  Camera,
  Video,
  Image as Gallery,
  CheckCircle2,
  AlertTriangle,
  Send,
} from "lucide-react";
import { supabase } from "../../../lib/supabase";
import { useProfile } from "../../../lib/profile";

const GRAD = "bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500";
const CARD =
  "rounded-3xl border border-white/80 bg-white/75 p-5 shadow-[0_10px_40px_-20px_rgba(99,102,241,0.35)] backdrop-blur";
const FIELD =
  "w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/15";
const FIELDS = [
  ["full_name", "Name"],
  ["enrollment_no", "Enrollment number"],
  ["class_name", "Branch"],
  ["year", "Year"],
];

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

function Title({ Icon, text }) {
  return (
    <h3 className="mb-4 flex items-center gap-2 font-bold text-slate-900">
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-violet-600">
        <Icon size={17} />
      </span>
      {text}
    </h3>
  );
}

export default function Report() {
  const router = useRouter();
  const p = useProfile();
  const [pcs, setPcs] = useState(null);
  const [pcId, setPcId] = useState("");
  const [who, setWho] = useState({
    full_name: p.full_name || "",
    enrollment_no: "",
    class_name: "",
    year: "",
  });
  const [working, setWorking] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [files, setFiles] = useState({});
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
      setPcId(new URLSearchParams(window.location.search).get("pc") || "");
      try {
        const saved = JSON.parse(localStorage.getItem("student-" + p.id));
        if (saved) setWho(saved);
      } catch {}
    }
    load();
  }, [p.id]);

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    const chosen = Object.values(files);
    if (chosen.some((f) => f.size > 50 * 1024 * 1024))
      return setMsg("Each file must be under 50 MB.");
    setBusy(true);
    const fail = (text) => {
      setMsg(text);
      setBusy(false);
    };

    const paths = [];
    for (const f of chosen) {
      const kind = f.type.startsWith("video") ? "video" : "photo";
      const path = p.id + "/" + Date.now() + "-" + kind + "." + f.name.split(".").pop();
      const { error } = await supabase.storage.from("reports").upload(path, f);
      if (error) return fail(error.message);
      paths.push(path);
    }
    const media_path = paths.join(",") || null;


    const heading = working ? "PC is working" : title;
    const t = working
      ? { category: "Hardware", priority: "Low" }
      : triage(title + " " + desc);
    const { data, error } = await supabase
      .from("issues")
      .insert({
        pc_id: Number(pcId),
        title: heading,
        description: desc,
        ...t,
        status: "Open",
        reported_by: p.id,
      })
      .select("id")
      .single();
    if (error) return fail(error.message);

    const { error: e2 } = await supabase
      .from("issue_reports")
      .insert({ issue_id: data.id, ...who, pc_working: working, media_path });
    if (e2) return fail(e2.message);

    try {
      localStorage.setItem("student-" + p.id, JSON.stringify(who));
    } catch {}
    router.push("/dashboard/my-issues");
  }

  if (pcs === null)
    return <div className="h-72 animate-pulse rounded-3xl bg-white/70" />;
  if (pcs.length === 0)
    return (
      <div className={CARD + " text-slate-600"}>
        No PCs have been added yet.
      </div>
    );

  const choice = (on, color) =>
    "flex items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-semibold transition " +
    (on ? color : "border-slate-200 bg-white/80 text-slate-500");

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-5">
      <div className={CARD}>
        <Title Icon={Monitor} text="Which PC?" />
        <select
          required
          value={pcId}
          onChange={(e) => setPcId(e.target.value)}
          className={FIELD}
        >
          <option value="">Choose a PC</option>
          {pcs.map((x) => (
            <option key={x.id} value={x.id}>
              PC-{x.pc_no} ({x.labs?.name})
            </option>
          ))}
        </select>
      </div>

      <div className={CARD}>
        <Title Icon={User} text="Your details" />
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map(([key, label]) => (
            <input
              key={key}
              required
              placeholder={label}
              aria-label={label}
              value={who[key]}
              onChange={(e) => setWho({ ...who, [key]: e.target.value })}
              className={FIELD}
            />
          ))}
        </div>
      </div>

      <div className={CARD + " space-y-3"}>
        <Title Icon={AlertTriangle} text="PC condition" />
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            aria-pressed={!working}
            onClick={() => setWorking(false)}
            className={choice(
              !working,
              "border-rose-300 bg-rose-50 text-rose-600",
            )}
          >
            <AlertTriangle size={17} /> Not working
          </button>
          <button
            type="button"
            aria-pressed={working}
            onClick={() => setWorking(true)}
            className={choice(
              working,
              "border-emerald-300 bg-emerald-50 text-emerald-700",
            )}
          >
            <CheckCircle2 size={17} /> Working
          </button>
        </div>
        {!working && (
          <input
            required
            placeholder="What is wrong?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={FIELD}
          />
        )}
        <textarea
          rows="3"
          placeholder="More details (optional)"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          className={FIELD}
        />

        <div className="grid grid-cols-3 gap-2">
          {[
            ["Photo", Camera, "image/*", "environment", files.photo],
            ["Video", Video, "video/*", "environment", files.video],
            ["Gallery", Gallery, "image/*,video/*", undefined, null],
          ].map(([label, Icon, accept, capture, done]) => (
            <label key={label} className={"flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border py-3 text-xs font-semibold " + (done ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-violet-100 bg-violet-50 text-violet-700")}>
              {done ? <CheckCircle2 size={22} /> : <Icon size={22} />}
              {done ? label + " added" : label}
              <input type="file" accept={accept} capture={capture} className="sr-only"
                onChange={(e) => {
                  const f = e.target.files[0];
                  if (f) setFiles((old) => ({ ...old, [f.type.startsWith("video") ? "video" : "photo"]: f }));
                }} />
            </label>
          ))}
        </div>
        <p className="text-center text-xs text-slate-500">One photo and one video, up to 50 MB each.</p>
      </div>

      {msg && (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600"
        >
          {msg}
        </p>
      )}

      <button
        disabled={busy}
        className={`flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 disabled:opacity-60 ${GRAD}`}
      >
        <Send size={18} /> {busy ? "Submitting..." : "Submit report"}
      </button>
    </form>
  );
}

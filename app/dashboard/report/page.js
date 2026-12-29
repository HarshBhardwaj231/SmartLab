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
  const [who, setWho] = useState({
    full_name: p.full_name || "",
    enrollment_no: "",
    class_name: "",
    year: "",
  });
  const [working, setWorking] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [file, setFile] = useState(null);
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
    if (file && file.size > 50 * 1024 * 1024)
      return setMsg("File is too big. Keep it under 50 MB.");
    setBusy(true);
    const fail = (text) => {
      setMsg(text);
      setBusy(false);
    };

    let media_path = null;
    if (file) {
      media_path = `${p.id}/${Date.now()}.${file.name.split(".").pop()}`;
      const { error } = await supabase.storage
        .from("reports")
        .upload(media_path, file);
      if (error) return fail(error.message);
    }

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

  if (pcs === null) return <p className="text-slate-500">Loading...</p>;
  if (pcs.length === 0)
    return <p className="text-slate-600">No PCs have been added yet.</p>;

  const box = "w-full border rounded-lg px-3 py-2 mb-3 text-slate-900";
  const fields = [
    ["full_name", "Name"],
    ["enrollment_no", "Enrollment number"],
    ["class_name", "Class"],
    ["year", "Year"],
  ];

  return (
    <form
      onSubmit={submit}
      className="bg-white rounded-xl p-6 shadow-sm max-w-xl"
    >
      <h2 className="font-semibold text-slate-900 mb-4">Report a PC</h2>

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

      {fields.map(([key, label]) => (
        <input
          key={key}
          required
          placeholder={label}
          value={who[key]}
          onChange={(e) => setWho({ ...who, [key]: e.target.value })}
          className={box}
        />
      ))}

      <div className="flex gap-4 mb-3 text-slate-900">
        <label>
          <input
            type="radio"
            checked={!working}
            onChange={() => setWorking(false)}
          />{" "}
          Not working
        </label>
        <label>
          <input
            type="radio"
            checked={working}
            onChange={() => setWorking(true)}
          />{" "}
          Working
        </label>
      </div>

      {!working && (
        <input
          required
          placeholder="What is wrong?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={box}
        />
      )}
      <textarea
        rows="3"
        placeholder="More details (optional)"
        value={desc}
        onChange={(e) => setDesc(e.target.value)}
        className={box}
      />

      <label className="text-sm text-slate-500">
        Photo or short video (optional)
      </label>
      <input
        type="file"
        accept="image/*,video/*"
        onChange={(e) => setFile(e.target.files[0] || null)}
        className={box}
      />

      {msg && <p className="text-red-600 text-sm mb-2">{msg}</p>}
      <button
        disabled={busy}
        className="w-full bg-blue-600 text-white rounded-lg py-2.5 font-semibold"
      >
        {busy ? "Submitting..." : "Submit"}
      </button>
    </form>
  );
}

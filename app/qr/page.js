"use client";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "../../lib/supabase";

const SITE = "https://smart-lab-drab.vercel.app";

export default function QRPage() {
  const [pcs, setPcs] = useState([]);

  useEffect(() => {
    supabase
      .from("pcs")
      .select("id,pc_no,labs(name)")
      .order("lab_id")
      .order("pc_no")
      .then(({ data }) => setPcs(data || []));
  }, []);

  if (!pcs.length)
    return (
      <p className="p-6">
        No PCs to show. Log in first, then reload this page.
      </p>
    );

  return (
    <div className="min-h-screen bg-white p-4 text-black">
      <div className="grid grid-cols-3 gap-3">
        {pcs.map((x) => (
          <div
            key={x.id}
            className="flex break-inside-avoid flex-col items-center border border-black p-3"
          >
            <QRCodeSVG
              value={`${SITE}/dashboard/report?pc=${x.id}`}
              size={140}
            />
            <b className="mt-2">PC-{x.pc_no}</b>
            <span className="text-sm">{x.labs?.name}</span>
            <span className="text-xs">Scan to report a problem</span>
          </div>
        ))}
      </div>
    </div>
  );
}

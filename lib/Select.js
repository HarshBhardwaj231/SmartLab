"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check } from "lucide-react";

export default function Select({
  value,
  options,
  onChange,
  className = "",
  capitalize = false,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });
  const btn = useRef(null);
  const items = options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o,
  );
  const current = items.find((o) => o.value === value);

  function toggle() {
    if (!open && btn.current) {
      const r = btn.current.getBoundingClientRect();
      const h = items.length * 40 + 16;
      const up = r.bottom + h > window.innerHeight && r.top > h;
      setPos({
        top: up ? r.top - h - 6 : r.bottom + 6,
        left: r.left,
        width: r.width,
      });
    }
    setOpen(!open);
  }

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btn}
        type="button"
        onClick={toggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={
          "inline-flex items-center justify-between gap-2 outline-none transition focus-visible:ring-4 focus-visible:ring-violet-500/15 " +
          (capitalize ? "capitalize " : "") +
          className
        }
      >
        <span className="truncate">{current ? current.label : value}</span>
        <ChevronDown
          size={14}
          className={
            "shrink-0 transition-transform " + (open ? "rotate-180" : "")
          }
        />
      </button>
      {open &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-[60]"
              onClick={() => setOpen(false)}
            />
            <ul
              role="listbox"
              style={{
                top: pos.top,
                left: pos.left,
                minWidth: Math.max(pos.width, 160),
              }}
              className="fixed z-[61] rounded-2xl border border-white/80 bg-white p-1.5 shadow-[0_20px_50px_-15px_rgba(79,70,229,0.35)] ring-1 ring-slate-200/70"
            >
              {items.map((o) => (
                <li key={o.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={o.value === value}
                    onClick={() => {
                      setOpen(false);
                      if (o.value !== value) onChange(o.value);
                    }}
                    className={
                      "flex h-10 w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-sm transition " +
                      (capitalize ? "capitalize " : "") +
                      (o.value === value
                        ? "bg-violet-50 font-semibold text-violet-700"
                        : "text-slate-700 hover:bg-slate-50")
                    }
                  >
                    <span className="flex items-center gap-2">
                      {o.dot && (
                        <span className={"h-2 w-2 rounded-full " + o.dot} />
                      )}
                      {o.label}
                    </span>
                    {o.value === value && <Check size={15} />}
                  </button>
                </li>
              ))}
            </ul>
          </>,
          document.body,
        )}
    </>
  );
}

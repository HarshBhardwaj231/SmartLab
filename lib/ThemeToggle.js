"use client";

export default function ThemeToggle() {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {}
  }

  return (
    <button
      onClick={toggle}
      aria-label="Switch dark or light mode"
      className="fixed bottom-4 right-4 z-50 h-12 w-12 rounded-full border border-slate-200 bg-white text-xl shadow-lg print:hidden"
    >
      🌙
    </button>
  );
}

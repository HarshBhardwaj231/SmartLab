"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Building2,
  Monitor,
  Ticket,
  PenLine,
  Pin,
  Bell,
  Menu,
  X,
  LogOut,
  Users,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { ProfileProvider } from "../../lib/profile";

const D = ["Dashboard", "/dashboard", LayoutDashboard];
const MENUS = {
  admin: [
    D,
    ["Labs", "/dashboard/labs", Building2],
    ["Computers", "/dashboard/computers", Monitor],
    ["Issues", "/dashboard/issues", Ticket],
    ["Users", "/dashboard/users", Users],
  ],
  technician: [
    D,
    ["Assigned Issues", "/dashboard/assigned", Pin],
    ["All Issues", "/dashboard/issues", Ticket],
    ["Computers", "/dashboard/computers", Monitor],
  ],
  student: [
    D,
    ["Report Issue", "/dashboard/report", PenLine],
    ["My Issues", "/dashboard/my-issues", Ticket],
  ],
};
const GRAD = "bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500";

function Logo({ id, size = 36 }) {
  return (
    <svg width={size} height={size * 0.953} viewBox="0 0 450 429" fill="none">
      <defs>
        <linearGradient
          id={id}
          x1="0"
          y1="0"
          x2="450"
          y2="429"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      <polygon
        points="0,0 52,0 224,148 397,0 450,0 450,429 397,429 247,295 327,227 327,274 377,321 377,114 224,244 71,114 71,321 122,274 122,227 202,295 52,429 0,429"
        fill={`url(#${id})`}
      />
    </svg>
  );
}

function Brand({ id }) {
  return (
    <div className="flex items-center gap-2.5">
      <Logo id={id} size={34} />
      <span className="text-2xl font-extrabold tracking-tight text-slate-900">
        Smart
        <span className="bg-gradient-to-r from-violet-600 to-blue-500 bg-clip-text text-transparent">
          Lab
        </span>
      </span>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-slate-50 to-violet-50 p-4 lg:flex lg:gap-5">
      <div
        className="hidden w-64 shrink-0 animate-pulse rounded-3xl bg-white/70 lg:block"
        style={{ height: "calc(100vh - 2rem)" }}
      />
      <div className="flex-1 space-y-5">
        <div className="h-16 animate-pulse rounded-2xl bg-white/70" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl bg-white/70"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-white/70" />
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const path = usePathname();
  const [profile, setProfile] = useState(null);
  const [open, setOpen] = useState(false);
  const [waiting, setWaiting] = useState(0);

  useEffect(() => {
    async function check() {
      const { data } = await supabase.auth.getSession();
      const qr = new URLSearchParams(window.location.search).get("pc");
      if (!data.session) {
        if (qr) localStorage.setItem("qr-pc", qr);
        return router.replace("/");
      }
      const saved = localStorage.getItem("qr-pc");
      if (saved) {
        localStorage.removeItem("qr-pc");
        router.replace("/dashboard/report?pc=" + saved);
      }
      const { data: p } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", data.session.user.id)
        .single();
      setProfile(p || false);
      if (p && p.role !== "student") {
        const { count } = await supabase
          .from("issues")
          .select("id", { count: "exact", head: true })
          .is("assigned_to", null)
          .neq("status", "Resolved");
        setWaiting(count || 0);
      }
    }
    check();
  }, [router, path]);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (profile === null) return <Skeleton />;
  if (profile === false) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <div className="rounded-2xl bg-white p-8 text-center shadow-lg">
          <p className="mb-4 text-slate-700">Your profile was not found.</p>
          <button
            onClick={logout}
            className={`rounded-full px-6 py-2.5 font-semibold text-white ${GRAD}`}
          >
            Log out
          </button>
        </div>
      </div>
    );
  }

  const staff = profile.role !== "student";
  const menu = MENUS[profile.role] || MENUS.student;
  const isActive = (href) =>
    href === "/dashboard"
      ? path === href
      : path === href ||
        path.startsWith(href + "/") ||
        (href === "/dashboard/computers" && path.startsWith("/dashboard/pcs"));
  const current = menu.find((m) => isActive(m[1]));
  const title = current ? current[0] : "SmartLab";
  const home = path === "/dashboard";
  const first = (profile.full_name || "there").split(" ")[0];
  const initial = (profile.full_name || profile.email || "?")
    .charAt(0)
    .toUpperCase();

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-3 py-4">
        <Brand id={"lg" + (open ? "M" : "D")} />
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-1">
        {menu.map(([label, href, Icon]) => (
          <Link
            key={href}
            href={href}
            className={
              "flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-medium transition " +
              (isActive(href)
                ? `${GRAD} text-white shadow-lg shadow-violet-500/30`
                : "text-slate-600 hover:bg-white hover:text-slate-900")
            }
          >
            <Icon size={20} />
            {label}
          </Link>
        ))}
      </nav>

      <div className="m-2 rounded-2xl border border-white/80 bg-white/70 p-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-bold text-white ${GRAD}`}
          >
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-slate-900">
              {profile.full_name || "User"}
            </div>
            <div className="text-xs capitalize text-slate-500">
              {profile.role}
            </div>
          </div>
          <button
            onClick={logout}
            aria-label="Log out"
            title="Log out"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <ProfileProvider value={profile}>
      <div className="relative min-h-screen bg-gradient-to-br from-white via-slate-50 to-violet-50">
        <div className="pointer-events-none fixed -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-violet-300/30 blur-3xl" />
        <div className="pointer-events-none fixed -bottom-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-sky-300/30 blur-3xl" />

        <aside className="fixed inset-y-3 left-3 z-30 hidden w-64 rounded-3xl border border-white/80 bg-white/60 p-2 shadow-[0_20px_60px_-25px_rgba(99,102,241,0.35)] backdrop-blur-xl lg:block">
          {sidebar}
        </aside>

        {open && (
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          />
        )}
        <aside
          className={
            "fixed inset-y-0 left-0 z-50 w-72 bg-white p-2 shadow-2xl transition-transform duration-300 lg:hidden " +
            (open ? "translate-x-0" : "-translate-x-full")
          }
        >
          <button
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="absolute right-3 top-4 rounded-xl p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
          {sidebar}
        </aside>

        <div className="relative z-10 min-w-0 p-4 sm:p-6 lg:ml-72">
          <header className="mb-6 flex items-center gap-3">
            <button
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="rounded-2xl border border-white/80 bg-white/80 p-2.5 text-slate-700 shadow-sm lg:hidden"
            >
              <Menu size={22} />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                {home ? (
                  <>
                    Welcome Back, {first} <span>👋</span>
                  </>
                ) : (
                  title
                )}
              </h1>
              {home && (
                <p className="hidden text-sm text-slate-500 sm:block">
                  Here’s what’s happening with your SmartLab today.
                </p>
              )}
            </div>

            {staff && (
              <Link
                href="/dashboard/issues"
                aria-label={
                  waiting
                    ? `${waiting} issues waiting for a technician`
                    : "Issues"
                }
                title={
                  waiting
                    ? `${waiting} waiting for a technician`
                    : "No issues waiting"
                }
                className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/80 bg-white/80 text-slate-600 shadow-sm transition hover:text-violet-600"
              >
                <Bell size={20} />
                {waiting > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white ring-2 ring-white">
                    {waiting > 9 ? "9+" : waiting}
                  </span>
                )}
              </Link>
            )}
          </header>

          {children}
        </div>
      </div>
    </ProfileProvider>
  );
}

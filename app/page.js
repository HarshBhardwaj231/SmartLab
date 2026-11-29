"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  Check,
  Monitor,
  Wrench,
  Activity,
  User,
  GraduationCap,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "../lib/supabase";

const GRAD = "bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500";
const DEMO = [
  { label: "Student", email: "student@example.com", Icon: GraduationCap },
  { label: "Technician", email: "tech@example.com", Icon: Wrench },
  { label: "Admin", email: "admin@example.com", Icon: ShieldCheck },
];
const FEATURES = [
  { Icon: Monitor, label: "Lab Management" },
  { Icon: Wrench, label: "Issue Tracking" },
  { Icon: Activity, label: "Real-Time Insights" },
];
// Flip a provider to true after it is switched on in Supabase
const SOCIAL_READY = { github: false, google: false, apple: false };

function Logo({ id, size = 48 }) {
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

const GithubIcon = () => (
  <svg width="22" height="22" viewBox="0 0 16 16" fill="#111827">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
  </svg>
);
const GoogleIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.81z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.94H1.28v3.09A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.29 14.3A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.39-2.3V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4.01-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4.01 3.09C6.23 6.88 8.88 4.77 12 4.77z"
    />
  </svg>
);
const AppleIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="#111827">
    <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
  </svg>
);

function Field({ icon: Icon, right, ...props }) {
  return (
    <div className="relative">
      <Icon
        size={18}
        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
      />
      <input
        {...props}
        className="w-full h-12 rounded-2xl bg-white/70 border border-slate-200 pl-11 pr-11 text-slate-900 placeholder:text-slate-400 outline-none transition focus:bg-white focus:border-violet-400 focus:ring-4 focus:ring-violet-500/15"
      />
      {right}
    </div>
  );
}

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [status, setStatus] = useState("idle");
  const [msg, setMsg] = useState(null);
  const busy = status !== "idle";

  useEffect(() => {
    try {
      const saved = localStorage.getItem("smartlab_email");
      if (saved) setEmail(saved);
    } catch {}
  }, []);

  function done() {
    setStatus("success");
    setTimeout(() => router.push("/dashboard"), 700);
  }

  async function signIn(em, pw, save) {
    setStatus("loading");
    setMsg(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: em,
      password: pw,
    });
    if (error) {
      setStatus("idle");
      setMsg({ type: "error", text: "Wrong email or password." });
      return;
    }
    try {
      if (save && remember) localStorage.setItem("smartlab_email", em);
      else if (save) localStorage.removeItem("smartlab_email");
    } catch {}
    done();
  }

  async function submit(e) {
    e.preventDefault();
    if (mode === "signin") return signIn(email, password, true);
    setStatus("loading");
    setMsg(null);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });
    if (error) {
      setStatus("idle");
      setMsg({
        type: "error",
        text: /already/i.test(error.message)
          ? "This email already has an account. Try signing in."
          : error.message,
      });
      return;
    }
    if (!data.session) {
      setStatus("idle");
      setMsg({
        type: "ok",
        text: "Account created. Check your email to confirm, then sign in.",
      });
      return;
    }
    done();
  }

  async function social(provider) {
    setMsg(null);
    if (!SOCIAL_READY[provider]) {
      setMsg({
        type: "info",
        text:
          provider === "apple"
            ? "Apple sign-in needs a paid Apple developer account, so it is not planned yet."
            : `${provider === "google" ? "Google" : "GitHub"} sign-in is not switched on yet. It arrives with the login upgrade.`,
      });
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin + "/dashboard" },
    });
  }

  const msgStyle = {
    error: "bg-rose-50 text-rose-600",
    ok: "bg-emerald-50 text-emerald-700",
    info: "bg-violet-50 text-violet-700",
  };

  return (
    <main className="relative min-h-screen overflow-hidden grid lg:grid-cols-2 bg-gradient-to-br from-white via-slate-50 to-violet-50">
      <style>{`
        @keyframes floaty { 0%,100% { transform: translate(0,0) scale(1) } 50% { transform: translate(24px,-20px) scale(1.06) } }
        @keyframes fadeup { from { opacity: 0; transform: translateY(16px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes slide { 0% { transform: translateX(-100%) } 100% { transform: translateX(300%) } }
      `}</style>

      <div
        className="pointer-events-none absolute -top-40 -left-40 h-[34rem] w-[34rem] rounded-full bg-violet-300/50 blur-3xl"
        style={{ animation: "floaty 16s ease-in-out infinite" }}
      />
      <div
        className="pointer-events-none absolute -bottom-52 -left-32 h-[30rem] w-[30rem] rounded-full bg-indigo-300/40 blur-3xl"
        style={{ animation: "floaty 20s ease-in-out infinite reverse" }}
      />
      <div
        className="pointer-events-none absolute -top-32 -right-32 h-[30rem] w-[30rem] rounded-full bg-sky-300/50 blur-3xl"
        style={{ animation: "floaty 18s ease-in-out infinite reverse" }}
      />
      <div
        className="pointer-events-none absolute -bottom-40 -right-40 h-[32rem] w-[32rem] rounded-full bg-blue-300/40 blur-3xl"
        style={{ animation: "floaty 22s ease-in-out infinite" }}
      />

      {status === "loading" && (
        <div className="fixed top-0 left-0 z-50 h-1 w-full overflow-hidden">
          <div
            className={`h-full w-1/3 ${GRAD}`}
            style={{ animation: "slide 1s ease-in-out infinite" }}
          />
        </div>
      )}

      <section className="relative z-10 hidden lg:flex flex-col justify-center gap-10 px-16 xl:px-24 py-8">
        <div className="max-w-xl">
          <div className="mb-8 flex items-center gap-4">
            <Logo id="lgA" size={60} />
            <div className="text-5xl xl:text-6xl font-extrabold tracking-tight text-slate-900">
              Smart
              <span className="bg-gradient-to-r from-violet-600 to-blue-500 bg-clip-text text-transparent">
                Lab
              </span>
            </div>
          </div>
          <h1 className="text-4xl xl:text-5xl font-extrabold leading-[1.1] tracking-tight text-slate-900">
            Manage{" "}
            <span className="bg-gradient-to-r from-violet-600 to-fuchsia-500 bg-clip-text text-transparent">
              Smarter
            </span>
            <br />
            Maintain{" "}
            <span className="bg-gradient-to-r from-blue-600 to-sky-400 bg-clip-text text-transparent">
              Better
            </span>
          </h1>
          <p className="mt-5 max-w-md text-base xl:text-lg text-slate-600">
            A unified platform to manage laboratory resources, track technical
            issues and streamline maintenance.
          </p>
          <div className="mt-9 flex items-start">
            {FEATURES.map(({ Icon, label }, i) => (
              <div key={label} className="flex items-start">
                {i > 0 && (
                  <span className="mx-6 h-20 w-px bg-gradient-to-b from-transparent via-slate-400/60 to-transparent" />
                )}
                <div className="w-28 text-center">
                  <div className="mx-auto mb-2 grid h-14 w-14 place-items-center rounded-2xl bg-white/80 text-violet-600 shadow-md shadow-violet-200/60">
                    <Icon size={26} />
                  </div>
                  <div className="text-sm leading-tight text-slate-600">
                    {label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex max-w-xl items-center gap-4 text-sm text-slate-500">
          <span className="h-px flex-1 bg-slate-200" />
          SmartLab • Empowering Smarter Campuses
          <span className="h-px flex-1 bg-slate-200" />
        </div>
      </section>

      <section className="relative z-10 flex flex-col items-center justify-center p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3 lg:hidden">
          <Logo id="lgB" size={38} />
          <span className="text-3xl font-extrabold tracking-tight text-slate-900">
            Smart
            <span className="bg-gradient-to-r from-violet-600 to-blue-500 bg-clip-text text-transparent">
              Lab
            </span>
          </span>
        </div>

        <div
          className="w-full max-w-[440px] rounded-[2rem] border border-white/80 bg-white/70 p-6 shadow-[0_30px_80px_-20px_rgba(99,102,241,0.35)] backdrop-blur-2xl sm:p-8"
          style={{ animation: "fadeup .7s ease both" }}
        >
          <div key={mode} style={{ animation: "fadeup .35s ease both" }}>
            <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900">
              {mode === "signin" ? "Welcome Back" : "Create Account"}
            </h2>
            <p className="mb-5 mt-1 text-center text-sm text-slate-500">
              {mode === "signin"
                ? "Sign in to continue to SmartLab"
                : "Join SmartLab as a student"}
            </p>

            <form onSubmit={submit} className="space-y-3">
              {mode === "signup" && (
                <Field
                  icon={User}
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                />
              )}
              <Field
                icon={Mail}
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
              <Field
                icon={Lock}
                type={show ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
                right={
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    aria-label="Show or hide password"
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                  >
                    {show ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                }
              />

              {mode === "signin" && (
                <div className="flex items-center justify-between text-sm">
                  <label className="flex cursor-pointer items-center gap-2 text-slate-700">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="h-4 w-4 rounded accent-blue-600"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setMsg({
                        type: "info",
                        text: "Password reset by email is switched on with the email upgrade. For now, ask your admin or use a demo role.",
                      })
                    }
                    className="font-medium text-blue-600 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {msg && (
                <p
                  className={`rounded-xl px-4 py-2 text-sm ${msgStyle[msg.type]}`}
                >
                  {msg.text}
                </p>
              )}

              <button
                disabled={busy}
                className={`flex h-12 w-full items-center justify-center gap-2.5 rounded-full font-semibold text-white shadow-lg shadow-violet-500/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-500/40 active:scale-[0.98] disabled:cursor-default ${GRAD}`}
              >
                {status === "idle" && (
                  <>
                    <LogIn size={19} />
                    {mode === "signin" ? "Sign In" : "Create Account"}
                  </>
                )}
                {status === "loading" && (
                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    {mode === "signin"
                      ? "Signing you in"
                      : "Creating your account"}
                  </>
                )}
                {status === "success" && (
                  <>
                    <Check size={19} />
                    Welcome to SmartLab
                  </>
                )}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3 text-sm text-slate-500">
              <span className="h-px flex-1 bg-slate-200" />
              or continue with
              <span className="h-px flex-1 bg-slate-200" />
            </div>
            <div className="flex justify-center gap-3">
              {[
                ["github", GithubIcon],
                ["google", GoogleIcon],
                ["apple", AppleIcon],
              ].map(([p, I]) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => social(p)}
                  aria-label={p}
                  className="grid h-12 w-[4.5rem] place-items-center rounded-2xl border border-slate-200 bg-white/80 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <I />
                </button>
              ))}
            </div>

            <p className="mt-4 text-center text-sm text-slate-600">
              {mode === "signin"
                ? "Don’t have an account? "
                : "Already have an account? "}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === "signin" ? "signup" : "signin");
                  setMsg(null);
                }}
                className="font-semibold text-blue-600 hover:underline"
              >
                {mode === "signin" ? "Sign Up" : "Sign In"}
              </button>
            </p>

            <div className="mt-4 border-t border-slate-200/70 pt-4">
              <p className="mb-2 text-center text-[11px] uppercase tracking-widest text-slate-400">
                Try a demo role
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO.map(({ label, email: em, Icon }) => (
                  <button
                    key={label}
                    type="button"
                    disabled={busy}
                    onClick={() => signIn(em, "demo123456", false)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white/70 py-2 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50 disabled:opacity-60"
                  >
                    <Icon size={15} />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

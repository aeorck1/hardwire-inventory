import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { DEMO_USERS, useAuth } from "../data/auth";
import { Button, Field, Icon, cx, inputCls } from "../components/ui";
import heroImage from "../assets/auth-hero.jpg";

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const from = location.state?.from ?? "/catalog";

  if (user) return <Navigate to={from} replace />;

  const submit = (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return setError("Enter your email and password.");
    if (!login(email, password, remember)) return setError("Invalid credentials. Use one of the demo accounts below.");
    navigate(from, { replace: true });
  };

  const fill = (u) => {
    setEmail(u.email);
    setPassword(u.password);
    setError("");
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="relative isolate hidden flex-col justify-between overflow-hidden bg-inverse-surface p-10 text-white lg:flex">
        <img src={heroImage} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
        {/* Navy scrim keeps copy legible: lighter at the top so the board shows, solid behind the stats. */}
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-inverse-surface/70 via-inverse-surface/80 to-inverse-surface/95" />
        <div className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded bg-blue-600">
            <Icon name="memory" fill />
          </span>
          <div className="leading-tight">
            <p className="text-headline-sm">Godwin Hardwire</p>
            <p className="label-sm uppercase text-slate-400">Core Inventory</p>
          </div>
        </div>

        <div>
          <p className="label-sm uppercase text-blue-300">Telemetry Grid · FAC-A // BLDG-04</p>
          <h1 className="mt-3 text-headline-lg">Precision inventory for hardware integrators.</h1>
          <p className="mt-3 max-w-md text-body-lg text-slate-300">
            Serial-level tracking, dock reconciliation and live bin telemetry across every depot.
          </p>
          <dl className="mt-8 grid max-w-md grid-cols-3 gap-3">
            {[
              ["99.4%", "Count accuracy"],
              ["42 min", "Dock-to-bin"],
              ["1,428", "Active SKUs"],
            ].map(([v, l]) => (
              <div key={l} className="rounded border border-white/15 bg-inverse-surface/60 p-3 backdrop-blur-sm">
                <dd className="data-tabular text-[18px] font-semibold">{v}</dd>
                <dt className="mt-1 label-sm uppercase text-slate-400">{l}</dt>
              </div>
            ))}
          </dl>
        </div>

        <p className="flex items-center gap-2 label-sm text-emerald-300">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          All depots synced
        </p>
      </aside>

      <main className="flex items-center justify-center bg-canvas px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="grid size-10 place-items-center rounded bg-blue-600 text-white">
              <Icon name="memory" fill />
            </span>
            <p className="text-headline-sm">Godwin Hardwire</p>
          </div>

          <h2 className="text-headline-md">Sign in to your workspace</h2>
          <p className="mt-1 text-body-md text-slate-600">Use your Godwin Hardwire operator account.</p>

          <form onSubmit={submit} className="mt-6 space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-l1" noValidate>
            <Field label="Email">
              <input
                type="email"
                autoComplete="username"
                autoFocus
                className={cx(inputCls, "h-11")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@hardwire.io"
              />
            </Field>
            <Field label="Password">
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className={cx(inputCls, "h-11 pr-11")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded text-slate-500 hover:bg-slate-100"
                >
                  <Icon name={showPassword ? "visibility_off" : "visibility"} className="text-[18px]" />
                </button>
              </div>
            </Field>

            <label className="flex items-center gap-2 text-body-md text-slate-700">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="size-4 accent-blue-600"
              />
              Keep me signed in on this device
            </label>

            {error && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded border border-red-300 bg-red-50 px-3 py-2 text-body-sm text-red-600"
              >
                <Icon name="error" className="text-[18px]" />
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" size="lg" icon="login" className="w-full">
              Sign in
            </Button>
          </form>

          <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
            <p className="label-sm uppercase text-slate-500">Demo accounts · click to fill</p>
            <ul className="mt-3 space-y-2">
              {DEMO_USERS.map((u) => (
                <li key={u.email}>
                  <button
                    type="button"
                    onClick={() => fill(u)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded border border-slate-200 px-3 py-2 text-left hover:bg-slate-100"
                  >
                    <span className="min-w-0">
                      <span className="block text-body-md font-medium">{u.role}</span>
                      <span className="block truncate label-md text-slate-600">{u.email}</span>
                    </span>
                    <span className="shrink-0 rounded bg-slate-100 px-2 py-1 label-md">{u.password}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { onHand, stockStatus, useStore } from "../data/store";
import { initials, useAuth } from "../data/auth";
import { Icon, cx, money, num } from "./ui";
const NAV = [
  {
    group: "Operations",
    items: [
      { to: "/catalog", icon: "inventory_2", label: "Inventory Catalog" },
      { to: "/ledger", icon: "qr_code", label: "Item Ledger & Serials" },
      { to: "/inbound", icon: "input_circle", label: "Inbound & POs" },
      { to: "/bins", icon: "shelves", label: "Warehouse Bin Map & Audit" },
    ],
  },
  {
    group: "Management",
    items: [
      { to: "/suppliers", icon: "storefront", label: "Suppliers & Vendors" },
      { to: "/rma", icon: "assignment_return", label: "RMA & Returns" },
      { to: "/settings", icon: "settings", label: "Settings" },
    ],
  },
];
const HUBS = ["Main Hub - Bay 4", "East Annex - Rack 14", "Downtown Retail"];
export function Shell() {
  const { state, dispatch } = useStore();
  const [navOpen, setNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  useEffect(() => setNavOpen(false), [location.pathname]);
  const activeSkus = state.products.length;
  const valuation = state.products.reduce((n, p) => n + onHand(p) * p.cost, 0);
  return (
    <div className="flex min-h-dvh">
      {navOpen && <div className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden" onClick={() => setNavOpen(false)} />}
      <aside
        className={cx(
          "fixed inset-y-0 left-0 z-40 flex w-68 flex-col border-r border-slate-200 bg-white transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0",
          navOpen ? "translate-x-0" : "-translate-x-full",
          collapsed && "lg:w-[72px]",
        )}
      >
        <div className="flex h-16 items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <span className="grid size-9 shrink-0 place-items-center rounded bg-blue-600 text-white">
              <Icon name="memory" fill />
            </span>
            {!collapsed && (
              <div className="leading-tight">
                <p className="whitespace-nowrap text-headline-sm">Godwin Hardwire</p>
                <p className="label-sm uppercase text-slate-500">Core Inventory</p>
              </div>
            )}
          </div>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden size-8 cursor-pointer place-items-center rounded text-slate-500 hover:bg-slate-100 lg:grid"
            aria-label="Toggle sidebar"
          >
            <Icon name="dock_to_right" />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {NAV.map((g) => (
            <div key={g.group}>
              {!collapsed && <p className="mb-2 px-2 label-sm uppercase text-slate-500">{g.group}</p>}
              <ul className="space-y-1">
                {g.items.map((it) => (
                  <li key={it.to}>
                    <NavLink
                      to={it.to}
                      title={it.label}
                      className={({ isActive }) =>
                        cx(
                          "flex h-10 items-center gap-3 rounded px-3 text-body-md transition-colors",
                          isActive ? "bg-blue-600 text-white" : "text-slate-700 hover:bg-slate-100",
                        )
                      }
                    >
                      <Icon name={it.icon} />
                      {!collapsed && <span className="truncate">{it.label}</span>}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {!collapsed && (
          <div className="m-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between">
              <span className="label-sm uppercase text-slate-500">System Telemetry</span>
              <span className="flex items-center gap-1 label-sm text-emerald-600">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
            </div>
            <dl className="mt-2 space-y-1 text-body-sm">
              <div className="flex justify-between">
                <dt className="text-slate-600">Active SKUs</dt>
                <dd className="data-tabular">{num(activeSkus)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Valuation</dt>
                <dd className="data-tabular text-blue-600">{money(valuation, 0)}</dd>
              </div>
            </dl>
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setNavOpen(true)} />
        <main className="mx-auto w-full max-w-[1680px] flex-1 space-y-6 px-4 py-6 md:px-6 xl:px-10">
          <Outlet />
        </main>
      </div>

      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col items-end gap-2" aria-live="polite">
        {state.toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex max-w-sm items-center gap-2 rounded-lg border border-slate-300 bg-white py-2.5 pl-3 pr-2 text-body-md shadow-l2"
          >
            <Icon
              name={{ ok: "check_circle", warn: "warning", danger: "error", info: "info" }[t.tone]}
              className={{ ok: "text-emerald-600", warn: "text-amber-600", danger: "text-red-600", info: "text-blue-600" }[t.tone]}
              fill
            />
            <span className="flex-1">{t.text}</span>
            <button
              className="grid size-6 cursor-pointer place-items-center rounded text-slate-400 hover:bg-slate-100"
              onClick={() => dispatch({ type: "dismiss", id: t.id })}
              aria-label="Dismiss"
            >
              <Icon name="close" className="text-[16px]" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
function TopBar({ onMenu }) {
  const { state, dispatch } = useStore();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const searchRef = useRef(null);
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState(null);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const submit = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    // Exact serial → its SKU ledger; exact SKU → ledger; otherwise filter the catalog.
    const serial = state.serials.find((s) => s.sn.toLowerCase() === q.toLowerCase());
    const sku = serial?.sku ?? state.products.find((p) => p.sku.toLowerCase() === q.toLowerCase() || p.ean === q)?.sku;
    navigate(sku ? `/ledger/${sku}` : `/catalog?q=${encodeURIComponent(q)}`);
    setQuery("");
    searchRef.current?.blur();
  };
  const alerts = [
    ...state.products
      .filter((p) => stockStatus(p) !== "in")
      .map((p) => ({
        icon: "warning",
        tone: stockStatus(p) === "out" ? "text-red-600" : "text-amber-600",
        text: `${p.sku} ${stockStatus(p) === "out" ? "is out of stock" : `low: ${onHand(p)} units`}`,
        to: `/ledger/${p.sku}`,
      })),
    ...state.pos
      .filter((p) => p.status === "discrepancy")
      .map((p) => ({
        icon: "report_problem",
        tone: "text-red-600",
        text: `${p.id} discrepancy — ${p.note}`,
        to: "/inbound",
      })),
  ];
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-6">
      <button
        onClick={onMenu}
        className="grid size-9 cursor-pointer place-items-center rounded hover:bg-slate-100 lg:hidden"
        aria-label="Open navigation"
      >
        <Icon name="menu" />
      </button>

      <form onSubmit={submit} className="relative min-w-0 max-w-sm flex-1">
        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          ref={searchRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Barcode, SKU, Serial"
          aria-label="Search barcode, SKU or serial"
          className="h-9 w-full rounded border border-slate-200 bg-slate-50 pl-10 pr-16 text-body-md outline-none transition focus:border-blue-600 focus:bg-white focus:shadow-[0_0_0_3px_rgba(37,99,235,0.12)]"
        />
        <kbd className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-slate-300 bg-white px-1.5 label-sm text-slate-500 sm:block">
          Ctrl K
        </kbd>
      </form>

      <div className="relative hidden md:block">
        <button
          onClick={() => setMenu(menu === "hub" ? null : "hub")}
          className="flex h-9 cursor-pointer items-center gap-2 rounded border border-slate-200 bg-white px-3 text-body-md hover:bg-slate-100"
        >
          <Icon name="warehouse" className="text-slate-500" />
          {state.hub}
          <Icon name="expand_more" className="text-slate-500" />
        </button>
        {menu === "hub" && (
          <Dropdown onClose={() => setMenu(null)}>
            {HUBS.map((h) => (
              <button
                key={h}
                onClick={() => {
                  dispatch({ type: "hub", hub: h });
                  setMenu(null);
                }}
                className={cx(
                  "flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-body-md hover:bg-slate-100",
                  h === state.hub && "text-blue-600",
                )}
              >
                {h}
                {h === state.hub && <Icon name="check" className="text-[18px]" />}
              </button>
            ))}
          </Dropdown>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={() => navigate("/inbound?new=1")}
          className="hidden h-9 cursor-pointer items-center gap-1.5 rounded bg-blue-600 px-3.5 text-body-md font-medium text-white hover:bg-blue-700 sm:flex"
        >
          <Icon name="add_box" className="text-[18px]" />
          New Inbound / Item
        </button>
        <div className="relative">
          <button
            onClick={() => setMenu(menu === "alerts" ? null : "alerts")}
            className="relative grid size-9 cursor-pointer place-items-center rounded hover:bg-slate-100"
            aria-label={`Notifications (${alerts.length})`}
          >
            <Icon name="notifications" />
            {alerts.length > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-red-500 ring-2 ring-white" />}
          </button>
          {menu === "alerts" && (
            <Dropdown onClose={() => setMenu(null)} align="right" width="w-80">
              <p className="border-b border-slate-200 px-3 py-2 label-sm uppercase text-slate-500">Alerts · {alerts.length}</p>
              {alerts.length === 0 && <p className="px-3 py-4 text-body-sm text-slate-500">All systems nominal.</p>}
              {alerts.map((a) => (
                <button
                  key={a.text}
                  onClick={() => {
                    navigate(a.to);
                    setMenu(null);
                  }}
                  className="flex w-full cursor-pointer items-start gap-2 px-3 py-2 text-left text-body-sm hover:bg-slate-100"
                >
                  <Icon name={a.icon} className={cx("text-[18px]", a.tone)} />
                  {a.text}
                </button>
              ))}
            </Dropdown>
          )}
        </div>
        <div className="relative">
          <button
            onClick={() => setMenu(menu === "user" ? null : "user")}
            className="flex cursor-pointer items-center gap-2.5 rounded py-1 pl-1 pr-2 hover:bg-slate-100"
            aria-label="Account menu"
          >
            <span className="grid size-9 place-items-center rounded-full bg-slate-800 label-md text-white">{initials(user.name)}</span>
            <span className="hidden text-left leading-tight xl:block">
              <span className="block text-body-md font-medium">{user.name}</span>
              <span className="block label-sm text-slate-500">{user.role}</span>
            </span>
          </button>
          {menu === "user" && (
            <Dropdown onClose={() => setMenu(null)} align="right">
              <div className="border-b border-slate-200 px-3 py-2">
                <p className="text-body-md font-medium">{user.name}</p>
                <p className="truncate label-sm text-slate-500">{user.email}</p>
              </div>
              <button
                onClick={() => navigate("/settings")}
                className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-body-md hover:bg-slate-100"
              >
                <Icon name="settings" className="text-[18px]" />
                Settings
              </button>
              <button
                onClick={logout}
                className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-body-md text-red-600 hover:bg-red-50"
              >
                <Icon name="logout" className="text-[18px]" />
                Sign out
              </button>
            </Dropdown>
          )}
        </div>
      </div>
    </header>
  );
}
function Dropdown({ children, onClose, align = "left", width = "w-56" }) {
  const ref = useRef(null);
  useEffect(() => {
    const onDown = (e) => !ref.current?.parentElement?.contains(e.target) && onClose();
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [onClose]);
  return (
    <div
      ref={ref}
      className={cx(
        "absolute top-11 z-30 overflow-hidden rounded-lg border border-slate-300 bg-white py-1 shadow-l2",
        width,
        align === "right" ? "right-0" : "left-0",
      )}
    >
      {children}
    </div>
  );
}

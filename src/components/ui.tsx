import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { StockStatus } from "../data/types";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export const money = (n: number, digits = 2) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: digits, maximumFractionDigits: digits });
export const num = (n: number) => n.toLocaleString("en-US");

export function Icon({ name, className, fill }: { name: string; className?: string; fill?: boolean }) {
  return <span aria-hidden className={cx("ms", fill && "icon-fill", className)}>{name}</span>;
}

type Variant = "primary" | "secondary" | "destructive" | "ghost";
const variants: Record<Variant, string> = {
  primary: "bg-blue-600 text-white hover:bg-blue-700 border border-blue-600 hover:border-blue-700",
  secondary: "bg-white text-slate-900 border border-slate-200 hover:bg-slate-100",
  destructive: "bg-red-50 text-red-600 border border-red-300 hover:bg-red-600 hover:text-white hover:border-red-600",
  ghost: "text-blue-600 hover:bg-blue-50 border border-transparent",
};

export function Button({
  variant = "secondary", icon, size = "md", className, children, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: string; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      type="button"
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded font-medium whitespace-nowrap transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
        size === "sm" && "h-8 px-2.5 text-body-sm",
        size === "md" && "h-9 px-3.5 text-body-md",
        size === "lg" && "h-11 px-5 text-body-md",
        variants[variant],
        className,
      )}
      {...rest}
    >
      {icon && <Icon name={icon} className="text-[18px]" />}
      {children}
    </button>
  );
}

/** Level-1 workbench surface. */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cx("rounded-lg border border-slate-200 bg-white shadow-l1", className)}>{children}</section>;
}

export function CardHeader({ icon, title, sub, right }: { icon?: string; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
      <div className="flex min-w-0 items-start gap-2.5">
        {icon && <Icon name={icon} className="mt-1 text-blue-600" />}
        <div className="min-w-0">
          <h2 className="text-headline-sm">{title}</h2>
          {sub && <p className="mt-0.5 text-body-sm text-slate-500">{sub}</p>}
        </div>
      </div>
      {right}
    </header>
  );
}

const tones = {
  ok: { bg: "bg-emerald-50", text: "text-emerald-600", dot: "bg-emerald-500" },
  warn: { bg: "bg-amber-50", text: "text-amber-600", dot: "bg-amber-500" },
  danger: { bg: "bg-red-50", text: "text-red-600", dot: "bg-red-500" },
  info: { bg: "bg-blue-50", text: "text-blue-700", dot: "bg-blue-500" },
  neutral: { bg: "bg-slate-100", text: "text-slate-600", dot: "bg-slate-400" },
  vault: { bg: "bg-purple-50", text: "text-purple-700", dot: "bg-purple-500" },
};
export type Tone = keyof typeof tones;

/** Status pill: full radius, tinted canvas, 0.5rem status light. */
export function Pill({ tone, children, dot = true, className }: { tone: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  const t = tones[tone];
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 label-sm whitespace-nowrap", t.bg, t.text, className)}>
      {dot && <span className={cx("size-2 shrink-0 rounded-full", t.dot)} />}
      {children}
    </span>
  );
}

export const stockPill: Record<StockStatus, { tone: Tone; label: string }> = {
  in: { tone: "ok", label: "In Stock" },
  low: { tone: "warn", label: "Low Stock" },
  out: { tone: "danger", label: "Out of Stock" },
};

/** Warehouse bin indicator. */
export function BinTag({ children }: { children: ReactNode }) {
  return <span className="inline-block rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 label-sm text-slate-700 whitespace-nowrap">{children}</span>;
}

export function Progress({ value, tone = "bg-blue-600", className }: { value: number; tone?: string; className?: string }) {
  return (
    <div className={cx("h-1.5 overflow-hidden rounded-full bg-slate-200", className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx("h-full rounded-full transition-all", tone)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("label-sm uppercase text-slate-500", className)}>{children}</p>;
}

export function Kpi({
  label, value, unit, note, icon, iconTone = "bg-blue-50 text-blue-600", valueTone, progress, progressTone,
}: {
  label: string; value: ReactNode; unit?: ReactNode; note?: ReactNode; icon: string; iconTone?: string;
  valueTone?: string; progress?: number; progressTone?: string;
}) {
  return (
    <Card className="flex flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <Eyebrow>{label}</Eyebrow>
        <span className={cx("grid size-8 place-items-center rounded", iconTone)}><Icon name={icon} /></span>
      </div>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
        <span className={cx("text-headline-lg font-bold", valueTone)}>{value}</span>
        {unit && <span className="label-md">{unit}</span>}
      </div>
      {note && <p className="mt-1 text-body-sm text-slate-600">{note}</p>}
      {progress !== undefined && <div className="mt-auto pt-4"><Progress value={progress} tone={progressTone} /></div>}
    </Card>
  );
}

export function Crumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 label-sm uppercase text-slate-500">
      {items.map((it, i) => (
        <span key={it.label} className="flex items-center gap-1">
          {i > 0 && <Icon name="chevron_right" className="text-[14px]" />}
          {it.to ? <Link to={it.to} className="hover:text-blue-600">{it.label}</Link> : <span className="text-blue-700">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function PageHeader({ crumbs, title, sub, actions }: { crumbs: ReactNode; title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {crumbs}
        <h1 className="mt-2 text-display-mobile md:text-display-lg">{title}</h1>
        {sub && <p className="mt-1 text-body-md text-slate-600">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function ChipTabs<T extends string>({
  items, value, onChange,
}: { items: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex gap-2 overflow-x-auto pb-1">
      {items.map((it) => {
        const active = it.id === value;
        return (
          <button
            key={it.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(it.id)}
            className={cx(
              "flex shrink-0 cursor-pointer items-center gap-2 rounded px-3 h-9 label-md transition-colors",
              active ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200",
            )}
          >
            {it.label}
            {it.count !== undefined && (
              <span className={cx("rounded-full px-1.5 label-sm", active ? "bg-white/20" : "bg-slate-200 text-slate-600")}>{num(it.count)}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const inputCls =
  "h-9 w-full rounded border border-slate-300 bg-white px-3.5 text-body-md placeholder:text-slate-400 outline-none transition focus:border-blue-600 focus:shadow-[0_0_0_3px_rgba(37,99,235,0.12)]";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block label-sm uppercase text-slate-500">{label}</span>
      {children}
    </label>
  );
}

/** Level-3 modal. */
export function Modal({ open, onClose, title, children, footer }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal aria-label={title} className="w-full max-w-lg rounded-lg border border-slate-300 bg-white shadow-l3" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-headline-sm">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="grid size-8 cursor-pointer place-items-center rounded hover:bg-slate-100"><Icon name="close" /></button>
        </div>
        <div className="space-y-4 px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3.5">{footer}</div>}
      </div>
    </div>
  );
}

export function Pager({ page, pages, onPage, total, shown, noun }: {
  page: number; pages: number; onPage: (p: number) => void; total: number; shown: [number, number]; noun: string;
}) {
  const btn = "grid h-8 min-w-8 cursor-pointer place-items-center rounded px-2 label-md disabled:cursor-default disabled:opacity-40";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
      <p className="label-sm text-slate-500">
        Showing {total ? `${shown[0]}–${shown[1]}` : 0} of {num(total)} {noun}
      </p>
      <div className="flex items-center gap-1">
        <button className={cx(btn, "hover:bg-slate-100")} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><Icon name="chevron_left" /></button>
        {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
          <button key={p} onClick={() => onPage(p)} className={cx(btn, p === page ? "bg-blue-600 text-white" : "hover:bg-slate-100")}>{p}</button>
        ))}
        <button className={cx(btn, "hover:bg-slate-100")} disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><Icon name="chevron_right" /></button>
      </div>
    </div>
  );
}

export function Empty({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-slate-500">
      <Icon name={icon} className="text-[32px] text-slate-400" />
      <p className="text-body-md">{text}</p>
    </div>
  );
}

export function timeAgo(at: number) {
  const m = Math.round((Date.now() - at) / 60_000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}

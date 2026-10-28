import { useState } from "react";
import { Link } from "react-router-dom";
import { AISLES } from "../data/seed";
import { onHand, useStore } from "../data/store";
import {
  Button,
  Card,
  CardHeader,
  ChipTabs,
  Eyebrow,
  Icon,
  PageHeader,
  Pill,
  Progress,
  cx,
  downloadCsv,
  inputCls,
  num,
} from "../components/ui";
const binStyle = {
  optimal: { cell: "bg-emerald-700 text-white", legend: "bg-emerald-700", label: "Optimal (60–90%)" },
  pick: { cell: "bg-blue-600 text-white", legend: "bg-blue-600", label: "Active Pick" },
  low: { cell: "bg-amber-500 text-white", legend: "bg-amber-500", label: "Low Stock (<20%)" },
  empty: { cell: "bg-red-700 text-white", legend: "bg-red-700", label: "Empty / Restock" },
  vault: { cell: "bg-purple-600 text-white", legend: "bg-purple-600", label: "Secured Vault" },
};
const ZONES = [
  { id: "all", label: "All Zones (Bays 1–8)", aisles: [1, 2, 3, 4] },
  { id: "A", label: "Zone A – GPUs & CPUs", aisles: [2] },
  { id: "B", label: "Zone B – Chassis & Cooling", aisles: [1] },
  { id: "C", label: "Zone C – Cables & Peripherals", aisles: [3] },
  { id: "V", label: "Zone V – Secured Vault", aisles: [4] },
];
const FACILITIES = ["Main Hub - Facility A", "East Annex - Facility B"];
export function BinMap() {
  const { state, dispatch } = useStore();
  const [zone, setZone] = useState("all");
  const [facility, setFacility] = useState(FACILITIES[0]);
  const [selectedId, setSelectedId] = useState("02-B04");
  const { bins, tasks, aging, products } = state;
  const visible = ZONES.find((z) => z.id === zone).aisles;
  const occupied = bins.filter((b) => b.fill > 0).length;
  const utilization = (bins.reduce((n, b) => n + b.fill, 0) / (bins.length * 100)) * 100;
  const selected = bins.find((b) => b.id === selectedId);
  const product = products.find((p) => p.sku === selected?.sku);
  const openTasks = tasks.filter((t) => t.done < t.total);
  const doneTasks = tasks.length - openTasks.length;
  const startAudit = () => {
    const target = openTasks.find((t) => !t.auditor) ?? openTasks[0];
    if (target && !target.auditor) dispatch({ type: "assignTask", taskId: target.id, auditor: "Elena R." });
    else if (!target) dispatch({ type: "auditBay", binId: selectedId });
    else dispatch({ type: "toast", tone: "info", text: `${target.zone} count already in progress` });
  };
  return (
    <>
      <PageHeader
        crumbs={
          <p className="flex items-center gap-2 label-sm uppercase">
            <span className="flex items-center gap-1 text-blue-700">
              <span className="size-1.5 rounded-full bg-blue-600" />
              Telemetry Grid
            </span>
            <span className="text-slate-500">FAC-A // BLDG-04</span>
          </p>
        }
        title="Warehouse Bin Map & Stock Audit"
        sub={`${facility} (Bays 1–8, high-value secured vault & staging area)`}
        actions={
          <>
            <select
              className={cx(inputCls, "w-auto!")}
              value={facility}
              onChange={(e) => setFacility(e.target.value)}
              aria-label="Facility"
            >
              {FACILITIES.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            <Button
              icon="print"
              onClick={() =>
                downloadCsv("rack-barcodes.csv", [
                  ["Bin", "State", "Fill %", "SKU"],
                  ...bins.map((b) => [b.id, b.state, b.fill, b.sku ?? ""]),
                ])
              }
            >
              Print Rack Barcodes
            </Button>
            <Button variant="primary" icon="fact_check" onClick={startAudit}>
              Start Cycle Count Audit
            </Button>
          </>
        }
      />

      <ChipTabs items={ZONES.map((z) => ({ id: z.id, label: z.label }))} value={zone} onChange={setZone} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4">
          <div className="flex justify-between rounded bg-slate-50 px-3 py-2">
            <Eyebrow>Bin Capacity Utilization</Eyebrow>
            <span className="label-sm text-blue-600">Bay 1–8</span>
          </div>
          <div className="mt-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-display-mobile md:text-display-lg">{utilization.toFixed(1)}%</p>
              <p className="label-md text-slate-600">
                {num(occupied)} / {num(bins.length)} bins occupied
              </p>
            </div>
            <Ring value={utilization} />
          </div>
          <Progress value={utilization} tone="bg-emerald-600" className="mt-4" />
        </Card>
        <Card className="p-4">
          <div className="flex justify-between rounded bg-slate-50 px-3 py-2">
            <Eyebrow>Inventory Accuracy</Eyebrow>
            <span className="label-sm text-emerald-600">● Audit Pass</span>
          </div>
          <div className="mt-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-display-mobile md:text-display-lg">99.4%</p>
              <p className="text-body-sm text-slate-600">Variance ±3 SKUs reconciled · target 99.0%</p>
            </div>
            <span className="grid size-12 place-items-center rounded bg-blue-50 text-blue-600">
              <Icon name="verified" className="text-[28px]" />
            </span>
          </div>
          <div className="mt-4 flex justify-between label-sm text-slate-600">
            <span>Cycle: Monthly rolling</span>
            <span>{doneTasks} counts closed</span>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex justify-between rounded bg-slate-50 px-3 py-2">
            <Eyebrow>Vault Sensor Telemetry</Eyebrow>
            <span className="label-sm text-blue-600">Node #VT-09</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded bg-surface-container-low p-3">
              <p className="flex items-center gap-1 label-sm text-slate-600">
                <Icon name="thermostat" className="text-[16px]" />
                Temperature
              </p>
              <p className="mt-1 text-headline-md">21.2°C</p>
              <p className="label-sm text-emerald-600">Nominal (±0.3)</p>
            </div>
            <div className="rounded bg-surface-container-low p-3">
              <p className="flex items-center gap-1 label-sm text-slate-600">
                <Icon name="water_drop" className="text-[16px]" />
                Relative RH
              </p>
              <p className="mt-1 text-headline-md">42% RH</p>
              <p className="label-sm text-blue-600">Anti-static target</p>
            </div>
          </div>
          <div className="mt-3 flex justify-between label-sm text-slate-600">
            <span>HVAC: Air filtration 100%</span>
            <span className="text-emerald-600">● Sensors online</span>
          </div>
        </Card>
      </div>

      <Card className="pb-5">
        <CardHeader
          icon="grid_view"
          title="Warehouse Rack & Bay Floor Matrix"
          sub="Real-time optical density of vertical racks. Click any bay cell for its SKU manifest and barcode actions."
          right={
            <ul className="flex flex-wrap gap-x-4 gap-y-1 rounded bg-slate-50 px-3 py-2">
              {Object.keys(binStyle).map((s) => (
                <li key={s} className="flex items-center gap-1.5 label-sm">
                  <span className={cx("size-3 rounded-sm", binStyle[s].legend)} />
                  {binStyle[s].label}
                </li>
              ))}
            </ul>
          }
        />
        <div className="mx-5 mt-5 overflow-x-auto rounded border border-slate-200 bg-slate-50 p-3">
          <div className="flex flex-wrap gap-4">
            {AISLES.filter((a) => visible.includes(a.n)).map((a) => (
              <div key={a.n} className="rounded border border-slate-200 bg-white p-3">
                <div className="flex justify-between gap-6 label-sm uppercase">
                  <span className={cx(a.n === 4 && "flex items-center gap-1 text-purple-700")}>
                    {a.n === 4 && <Icon name="lock" className="text-[14px]" />}
                    {a.label}
                  </span>
                  <span className="text-blue-600">{a.zone}</span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {["01", "02", "03", "04"].map((b) => (
                    <span key={b} className="text-center label-sm text-slate-500">
                      BAY {b}
                    </span>
                  ))}
                  {bins
                    .filter((b) => b.aisle === a.n)
                    .map((b) => (
                      <button
                        key={b.id}
                        onClick={() => setSelectedId(b.id)}
                        aria-pressed={b.id === selectedId}
                        aria-label={`Bin ${b.id}, ${binStyle[b.state].label}, ${b.fill}%`}
                        className={cx(
                          "flex h-12 w-14 cursor-pointer flex-col items-center justify-center rounded label-sm transition hover:brightness-110",
                          binStyle[b.state].cell,
                          b.id === selectedId && "ring-2 ring-slate-900 ring-offset-2",
                        )}
                      >
                        <span className="font-semibold">{b.code}</span>
                        <span className="opacity-90">{b.state === "pick" ? "Pick" : `${b.fill}%`}</span>
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {selected && (
          <div className="mx-5 mt-4 flex flex-col gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-center">
            <span className="grid size-12 shrink-0 place-items-center rounded bg-white text-blue-600 shadow-l1">
              <Icon name="shelves" className="text-[28px]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-white px-2 py-0.5 label-md shadow-l1">Shelf {selected.id}</span>
                <span className="label-sm text-blue-600">{AISLES.find((a) => a.n === selected.aisle).zone}</span>
                <Pill
                  tone={
                    selected.state === "empty"
                      ? "danger"
                      : selected.state === "low"
                        ? "warn"
                        : selected.state === "vault"
                          ? "vault"
                          : selected.state === "pick"
                            ? "info"
                            : "ok"
                  }
                >
                  {binStyle[selected.state].label}
                </Pill>
              </div>
              <p className="mt-1 text-headline-sm">
                {product
                  ? `${onHand(product)}× ${product.name}`
                  : selected.state === "empty"
                    ? "Empty — awaiting restock"
                    : "Mixed / unassigned stock"}
                <span className="font-normal text-slate-600">
                  {" "}
                  (occupancy {selected.fill}%, capacity {selected.capacity})
                </span>
              </p>
              {product && (
                <p className="text-body-sm text-slate-600">
                  Primary barcode: <span className="label-md">HW-{product.sku}</span> ·{" "}
                  <Link to={`/ledger/${product.sku}`} className="text-blue-600 hover:underline">
                    Open ledger
                  </Link>
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Button size="lg" onClick={() => dispatch({ type: "auditBay", binId: selected.id })}>
                Audit This Bay
              </Button>
              <Button
                size="lg"
                variant="primary"
                icon="print"
                onClick={() => dispatch({ type: "toast", tone: "info", text: `Shelf label ${selected.id} sent to printer` })}
              >
                Print Shelf Label
              </Button>
            </div>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Card className="pb-5">
          <CardHeader
            icon="assignment_turned_in"
            title="Active Cycle Count Tasks"
            sub="Rolling blind counts to prevent phantom shrinkage and maintain 99%+ compliance."
            right={
              <Pill tone="neutral" dot={false}>
                {openTasks.length} scheduled
              </Pill>
            }
          />
          <ul className="mt-4 space-y-3 px-5">
            {tasks.map((t, i) => {
              const done = t.done >= t.total;
              return (
                <li
                  key={t.id}
                  className={cx("rounded-lg border p-4", done ? "border-emerald-200 bg-emerald-50/40" : "border-slate-200 bg-slate-50")}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <Pill tone={done ? "ok" : i === 0 ? "danger" : "neutral"} dot={false}>
                        {done ? "Done" : `Priority ${i + 1}`}
                      </Pill>
                      <span className="label-md">{t.zone}</span>
                    </span>
                    <span className="label-md text-blue-600">{Math.round((t.done / t.total) * 100)}%</span>
                  </div>
                  <p className="mt-1 text-body-sm text-slate-600">
                    Due: <b className="text-slate-900">{t.due}</b> · Auditor: {t.auditor ?? "Unassigned"}
                  </p>
                  <Progress value={(t.done / t.total) * 100} className="mt-3" tone={done ? "bg-emerald-600" : "bg-blue-600"} />
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="label-sm text-slate-600">
                      {t.done} / {t.total} SKUs verified
                    </span>
                    {!done &&
                      (t.auditor ? (
                        <Button variant="primary" onClick={() => dispatch({ type: "submitCount", taskId: t.id })}>
                          Submit Count
                        </Button>
                      ) : (
                        <Button onClick={() => dispatch({ type: "assignTask", taskId: t.id, auditor: "Marcus T." })}>Assign Auditor</Button>
                      ))}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mx-5 mt-4 flex justify-between rounded bg-slate-50 px-3 py-2 label-sm text-slate-600">
            <span>Weekly cycle goal: {doneTasks + 3} / 6 completed</span>
            <span className="text-emerald-600">On schedule</span>
          </div>
        </Card>

        <Card className="overflow-hidden pb-4">
          <CardHeader
            icon="warning"
            title="Stock Health & Aging Inventory"
            sub="Items without sales turnover beyond the 120-day threshold, with telemetry-engine recommendations."
          />
          <div className="mt-4 overflow-x-auto px-5">
            <table className="w-full min-w-[560px]">
              <thead>
                <tr className="border-b border-slate-300 bg-canvas text-left label-sm uppercase text-slate-500">
                  <th className="px-3 py-2.5 font-medium">Item SKU & Specs</th>
                  <th className="px-3 py-2.5 text-right font-medium">Age</th>
                  <th className="px-3 py-2.5 text-right font-medium">Stock</th>
                  <th className="px-3 py-2.5 font-medium">Recommendation</th>
                  <th className="px-3 py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {aging.map((a) => (
                  <tr key={a.sku} className="border-b border-slate-200 hover:bg-slate-100">
                    <td className="px-3 py-3">
                      <p className="font-medium">{a.name}</p>
                      <p className="label-sm text-slate-500">
                        SKU: {a.sku} · Bay {a.bin}
                      </p>
                    </td>
                    <td className={cx("px-3 py-3 text-right data-tabular", a.days > 180 ? "text-red-600" : "text-amber-600")}>
                      {a.days} days
                    </td>
                    <td className="px-3 py-3 text-right data-tabular">{a.stock}</td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-1 label-sm text-blue-700">
                        <Icon name={a.icon} className="text-[14px]" />
                        {a.rec}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      {a.applied ? (
                        <Pill tone="ok">Applied</Pill>
                      ) : (
                        <Button size="sm" variant="ghost" onClick={() => dispatch({ type: "applyAging", sku: a.sku })}>
                          {a.action}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mx-5 mt-4 flex items-center gap-2 rounded bg-emerald-50 px-3 py-2 label-sm text-slate-700">
            <Icon name="check_circle" className="text-[16px] text-emerald-600" />
            Dead stock exposure:{" "}
            {aging
              .filter((a) => !a.applied)
              .reduce((n, a) => n + a.stock * (products.find((p) => p.sku === a.sku)?.cost ?? 0), 0)
              .toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })}{" "}
            total cost
          </p>
        </Card>
      </div>
    </>
  );
}
function Ring({ value }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-16 shrink-0" role="img" aria-label={`${Math.round(value)}% utilized`}>
      <svg viewBox="0 0 64 64" className="size-full -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-slate-200" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          className="stroke-blue-600"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center label-sm">{Math.round(value)}%</span>
    </div>
  );
}

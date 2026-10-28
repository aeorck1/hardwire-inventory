import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { DEPOTS } from "../data/seed";
import { onHand, sellable, stockStatus, useStore } from "../data/store";
import { AdjustDialog, TransferDialog } from "../components/Dialogs";
import {
  BinTag,
  Button,
  Card,
  CardHeader,
  Crumbs,
  Empty,
  Eyebrow,
  Icon,
  Pager,
  Pill,
  Progress,
  cx,
  downloadCsv,
  inputCls,
  money,
  stockPill,
  timeAgo,
} from "../components/ui";
const PAGE_SIZE = 6;
const serialTone = {
  available: { tone: "ok", label: "Available for Sale" },
  reserved: { tone: "info", label: "Reserved" },
  qc: { tone: "neutral", label: "QC Stress Testing" },
  rma: { tone: "danger", label: "RMA Hold" },
};
const kindIcon = {
  allocate: "build",
  inbound: "input",
  transfer: "local_shipping",
  rma: "assignment_return",
  adjust: "tune",
  audit: "fact_check",
};
export function Ledger() {
  const { sku = "GPU-NV-4090-OC" } = useParams();
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const p = state.products.find((x) => x.sku === sku);
  const [tab, setTab] = useState("serials");
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const serials = useMemo(() => state.serials.filter((s) => s.sku === sku), [state.serials, sku]);
  const movements = state.movements.filter((m) => m.sku === sku);
  if (!p) {
    return (
      <Card>
        <Empty icon="search_off" text={`No SKU "${sku}" in the catalog.`} />
        <p className="pb-6 text-center">
          <Link className="text-blue-600" to="/catalog">
            Back to catalog
          </Link>
        </p>
      </Card>
    );
  }
  const shown = serials.filter(
    (s) =>
      (statusFilter === "all" || s.status === statusFilter) &&
      (!filter || `${s.sn} ${s.po} ${s.location}`.toLowerCase().includes(filter.toLowerCase())),
  );
  const rmaSerials = serials.filter((s) => s.status === "rma");
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const total = onHand(p);
  const margin = ((p.price - p.cost) / p.price) * 100;
  const st = stockPill[stockStatus(p)];
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Crumbs items={[{ label: "Inventory", to: "/catalog" }, { label: p.category, to: "/catalog" }, { label: p.name }]} />
        <div className="flex items-center gap-2">
          <Pill tone={st.tone}>{st.label}</Pill>
          <select
            className={cx(inputCls, "h-8 w-auto! label-md")}
            value={sku}
            onChange={(e) => navigate(`/ledger/${e.target.value}`)}
            aria-label="Switch SKU"
          >
            {state.products.map((x) => (
              <option key={x.sku}>{x.sku}</option>
            ))}
          </select>
        </div>
      </div>

      <Card className="flex flex-col gap-5 p-5 md:flex-row md:items-center">
        <span className="grid size-28 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
          <Icon name={p.icon} className="text-[56px]" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-display-mobile md:text-headline-lg">{p.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 label-md text-slate-600">
            <BinTag>{p.socket}</BinTag>
            <span className="flex items-center gap-1">
              SKU: <span className="text-slate-900">{p.sku}</span>
            </span>
            <span>
              EAN/UPC: <span className="text-slate-900">{p.ean || "—"}</span>
            </span>
            <span className="flex items-center gap-1 text-blue-600">
              <Icon name="qr_code" className="text-[16px]" />
              Code 128 Verified
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button icon="print" onClick={() => dispatch({ type: "toast", tone: "info", text: `${total} shelf labels queued for ${p.sku}` })}>
            Shelf Labels
          </Button>
          <Button icon="swap_horiz" onClick={() => setDialog("transfer")}>
            Transfer
          </Button>
          <Button icon="tune" onClick={() => setDialog("adjust")}>
            Stock Adjust
          </Button>
          <Button variant="primary" icon="add_box" onClick={() => navigate("/inbound")}>
            Receive More Units
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <Eyebrow>Total Physical</Eyebrow>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="text-display-mobile">{total}</span>
            <span className="text-body-sm text-slate-500">Units on hand</span>
          </p>
          <Progress value={(total / (total + p.reorder)) * 100} className="mt-3" />
        </Card>
        <Card className="p-4">
          <div className="flex justify-between">
            <Eyebrow>Sellable Stock</Eyebrow>
            <Pill tone="ok" dot={false}>
              Ready
            </Pill>
          </div>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="text-display-mobile text-emerald-600">{sellable(p)}</span>
            <span className="text-body-sm text-slate-500">Available now</span>
          </p>
          <p className="mt-2 label-sm text-slate-500">Reorder at {p.reorder}</p>
        </Card>
        <Card className="p-4">
          <Eyebrow>Reserved Builds</Eyebrow>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="text-display-mobile">{p.reserved}</span>
            <span className="text-body-sm text-slate-500">Rig work-orders</span>
          </p>
          <p className="mt-2 label-sm text-slate-500">
            {serials
              .filter((s) => s.status === "reserved")
              .map((s) => s.ref)
              .join(" / ") || "None staged"}
          </p>
        </Card>
        <Card className="p-4">
          <Eyebrow>SKU Valuation · FIFO</Eyebrow>
          <p className="mt-2 text-display-mobile text-blue-600">{money(total * p.cost, 0)}</p>
          <p className="mt-2 label-sm text-slate-500">
            Retail total: {money(total * p.price, 0)} · <span className="text-emerald-600">+{margin.toFixed(0)}% margin</span>
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader icon="memory" title="Technical Specifications" />
            <dl className="mt-3 divide-y divide-slate-100 px-5 pb-3">
              {p.techSpecs.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-body-sm text-slate-600">{k}</dt>
                  <dd className="text-right data-tabular">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="pb-5">
            <CardHeader
              icon="payments"
              title="Cost & Valuation"
              right={
                <Pill tone="ok" dot={false}>
                  +{margin.toFixed(1)}% GM
                </Pill>
              }
            />
            <div className="mx-5 mt-4 grid grid-cols-3 divide-x divide-slate-200 rounded bg-slate-50 py-3 text-center">
              <div>
                <Eyebrow>Cost</Eyebrow>
                <p className="mt-1 data-tabular">{money(p.cost)}</p>
              </div>
              <div>
                <Eyebrow>MAP</Eyebrow>
                <p className="mt-1 data-tabular">{money(p.price * 0.95)}</p>
              </div>
              <div>
                <Eyebrow>Retail</Eyebrow>
                <p className="mt-1 data-tabular text-blue-600">{money(p.price)}</p>
              </div>
            </div>
            <div className="mx-5 mt-4 flex justify-between label-sm">
              <span className="uppercase text-slate-500">Gross profit / unit</span>
              <span className="text-emerald-600">+{money(p.price - p.cost)}</span>
            </div>
            <div className="mx-5 mt-2 flex h-2 overflow-hidden rounded-full">
              <span className="bg-slate-400" style={{ width: `${100 - margin}%` }} />
              <span className="bg-emerald-500" style={{ width: `${margin}%` }} />
            </div>
          </Card>

          <Card className="pb-4">
            <CardHeader
              icon="warehouse"
              title="Facility Allocation"
              right={<span className="label-sm text-slate-500">{p.allocations.length} hubs</span>}
            />
            <ul className="mt-4 space-y-2 px-4">
              {p.allocations.map((a) => (
                <li key={a.depot} className="rounded bg-slate-50 p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-semibold">
                      <span className={cx("size-2 rounded-full", DEPOTS[a.depot].dot)} />
                      {DEPOTS[a.depot].name}
                    </span>
                    <span className="data-tabular">{a.qty} units</span>
                  </div>
                  <p className="mt-1 label-sm text-slate-500">Bin: {a.bin}</p>
                  <Progress
                    value={(a.qty / Math.max(1, total)) * 100}
                    className="mt-2"
                    tone={a.depot === "rma" ? "bg-red-500" : "bg-blue-600"}
                  />
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div role="tablist" className="flex overflow-x-auto border-b border-slate-200">
              {[
                ["serials", "qr_code", "Serialized Units", serials.length],
                ["log", "history", "Movement Log", movements.length],
                ["rma", "assignment_return", "RMA & Defects", rmaSerials.length],
              ].map(([id, icon, label, count]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={cx(
                    "flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-4 py-3 label-md",
                    tab === id ? "border-blue-600 text-blue-600" : "border-transparent text-slate-600 hover:text-slate-900",
                  )}
                >
                  <Icon name={icon} className="text-[18px]" />
                  {label}
                  <span className={cx("rounded-full px-1.5 label-sm", tab === id ? "bg-blue-600 text-white" : "bg-slate-100")}>
                    {count}
                  </span>
                </button>
              ))}
              <button
                onClick={() =>
                  downloadCsv(`${p.sku}-serials.csv`, [
                    ["Serial", "PO", "Location", "Status", "Warranty"],
                    ...serials.map((s) => [s.sn, s.po, s.location, s.status, s.warranty]),
                  ])
                }
                className="ml-auto flex shrink-0 cursor-pointer items-center gap-1 px-4 label-md text-blue-600 hover:underline"
              >
                <Icon name="download" className="text-[18px]" />
                CSV
              </button>
            </div>

            {tab === "serials" && (
              <>
                <div className="flex flex-wrap gap-2 p-4">
                  <div className="relative min-w-48 flex-1">
                    <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      className={cx(inputCls, "pl-10 font-mono")}
                      placeholder="Scan or filter serial / PO / bay"
                      value={filter}
                      onChange={(e) => {
                        setFilter(e.target.value);
                        setPage(1);
                      }}
                    />
                  </div>
                  <select
                    className={cx(inputCls, "w-auto!")}
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Serial status"
                  >
                    <option value="all">All Statuses ({serials.length})</option>
                    {Object.keys(serialTone).map((s) => (
                      <option key={s} value={s}>
                        {serialTone[s].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px]">
                    <thead>
                      <tr className="border-y border-slate-300 bg-canvas text-left label-sm uppercase text-slate-500">
                        <th className="px-4 py-2.5 font-medium">Serial Number</th>
                        <th className="px-3 py-2.5 font-medium">PO / Batch</th>
                        <th className="px-3 py-2.5 font-medium">Location</th>
                        <th className="px-3 py-2.5 font-medium">Lifecycle</th>
                        <th className="px-3 py-2.5 text-right font-medium">Warranty</th>
                        <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((s) => (
                        <tr
                          key={s.sn}
                          className={cx("h-10 border-b border-slate-200 hover:bg-slate-100", s.status === "reserved" && "bg-blue-50/40")}
                        >
                          <td className="whitespace-nowrap px-4 py-2.5 data-tabular">{s.sn}</td>
                          <td className="whitespace-nowrap px-3 py-2.5 data-tabular text-slate-600">{s.po}</td>
                          <td className="px-3 py-2.5">
                            <BinTag>{s.location}</BinTag>
                          </td>
                          <td className="px-3 py-2.5">
                            <Pill tone={serialTone[s.status].tone}>
                              {s.ref ? `${serialTone[s.status].label} · ${s.ref}` : serialTone[s.status].label}
                            </Pill>
                          </td>
                          <td className="px-3 py-2.5 text-right data-tabular">{s.warranty}</td>
                          <td className="px-4 py-2.5 text-right">
                            {s.status !== "rma" && (
                              <button
                                onClick={() => dispatch({ type: "rmaHold", sku: p.sku, sn: s.sn })}
                                className="cursor-pointer rounded px-2 py-1 label-sm text-red-600 hover:bg-red-50"
                              >
                                RMA
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {rows.length === 0 && <Empty icon="qr_code" text="No serials match." />}
                </div>
                <Pager
                  page={current}
                  pages={pages}
                  onPage={setPage}
                  total={shown.length}
                  shown={[(current - 1) * PAGE_SIZE + 1, (current - 1) * PAGE_SIZE + rows.length]}
                  noun="serial records"
                />
              </>
            )}

            {tab === "log" && <MovementList items={movements} />}

            {tab === "rma" && (
              <ul className="divide-y divide-slate-200">
                {rmaSerials.map((s) => (
                  <li key={s.sn} className="flex items-center justify-between px-4 py-3">
                    <span className="data-tabular">{s.sn}</span>
                    <Pill tone="danger">RMA Quarantine</Pill>
                  </li>
                ))}
                {rmaSerials.length === 0 && <Empty icon="verified" text="No defect claims for this SKU." />}
              </ul>
            )}
          </Card>

          <Card className="pb-2">
            <CardHeader
              icon="receipt_long"
              title="Ledger Movement & Audit Stream"
              right={
                <Link to="/settings" className="label-sm text-blue-600 hover:underline">
                  Full Audit Log
                </Link>
              }
            />
            <MovementList items={movements.slice(0, 5)} />
          </Card>
        </div>
      </div>

      {dialog === "transfer" && <TransferDialog product={p} open onClose={() => setDialog(null)} />}
      {dialog === "adjust" && <AdjustDialog product={p} open onClose={() => setDialog(null)} />}
    </>
  );
}
export function MovementList({ items }) {
  if (!items.length) return <Empty icon="history" text="No movements recorded yet." />;
  return (
    <ul className="space-y-2 p-4">
      {items.map((m) => (
        <li key={m.id} className="flex gap-3 rounded bg-slate-50 p-3">
          <span
            className={cx(
              "grid size-9 shrink-0 place-items-center rounded",
              m.kind === "rma"
                ? "bg-red-50 text-red-600"
                : m.kind === "inbound"
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-blue-50 text-blue-600",
            )}
          >
            <Icon name={kindIcon[m.kind]} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap justify-between gap-x-3">
              <p className="text-body-md font-semibold">{m.title}</p>
              <time className="label-sm text-slate-500">{timeAgo(m.at)}</time>
            </div>
            <p className="text-body-sm text-slate-600">{m.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

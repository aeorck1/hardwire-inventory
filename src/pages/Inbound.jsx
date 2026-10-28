import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "../data/store";
import {
  BinTag,
  Button,
  Card,
  CardHeader,
  ChipTabs,
  Crumbs,
  Empty,
  Field,
  Icon,
  Kpi,
  Modal,
  PageHeader,
  Pager,
  Pill,
  Progress,
  cx,
  downloadCsv,
  inputCls,
  money,
  num,
} from "../components/ui";
const PAGE_SIZE = 5;
const statusMeta = {
  receiving: { label: "Receiving", tone: "ok", bar: "bg-emerald-500" },
  pending: { label: "Pending", tone: "info", bar: "bg-blue-500" },
  partial: { label: "Partial", tone: "warn", bar: "bg-amber-500" },
  discrepancy: { label: "Flagged", tone: "danger", bar: "bg-red-500" },
  completed: { label: "Completed", tone: "neutral", bar: "bg-slate-500" },
  binned: { label: "Binned", tone: "ok", bar: "bg-emerald-600" },
};
const FILTERS = [
  { id: "all", label: "All Orders", match: () => true },
  { id: "receiving", label: "Receiving", match: (p) => p.status === "receiving" },
  { id: "partial", label: "Partial / Flagged", match: (p) => p.status === "partial" || p.status === "discrepancy" },
  { id: "pending", label: "Pending Inbound", match: (p) => p.status === "pending" },
  { id: "done", label: "Completed & Archived", match: (p) => p.status === "completed" || p.status === "binned" },
];
const shipmentMeta = {
  unloading: { label: "Unloading", tone: "ok" },
  scheduled: { label: "Gate Scheduled", tone: "info" },
  enroute: { label: "En Route", tone: "neutral" },
};
const isOpen = (p) => p.received < p.expected && p.status !== "completed" && p.status !== "binned";
export function Inbound() {
  const { state, dispatch } = useStore();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(state.pos.find(isOpen)?.id ?? "");
  const scannerRef = useRef(null);
  const { pos, shipments } = state;
  const list = useMemo(() => {
    const m = FILTERS.find((f) => f.id === filter).match;
    const needle = q.toLowerCase();
    return pos.filter((p) => m(p) && (!needle || `${p.id} ${p.vendor} ${p.desc} ${p.sku} ${p.bol}`.toLowerCase().includes(needle)));
  }, [pos, filter, q]);
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const open = pos.filter((p) => p.status !== "completed" && p.status !== "binned");
  const flagged = pos.filter((p) => p.status === "discrepancy");
  const arriving = shipments.filter((s) => s.state !== "enroute");
  const focusScanner = (poId) => {
    if (poId) setTarget(poId);
    scannerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <>
      <PageHeader
        crumbs={<Crumbs items={[{ label: "Procurement", to: "/inbound" }, { label: "Inbound Freight & POs" }]} />}
        title="Inbound Dock & Purchase Orders"
        sub="Track inbound freight, reconcile manifests against PO line items, and audit component serials."
        actions={
          <>
            <Button
              icon="file_download"
              onClick={() =>
                downloadCsv("receiving-log.csv", [
                  ["PO", "BOL", "Vendor", "Ordered", "Expected", "Received", "Status", "Value"],
                  ...pos.map((p) => [p.id, p.bol, p.vendor, p.ordered, p.expected, p.received, p.status, p.cost]),
                ])
              }
            >
              Download Receiving Log
            </Button>
            <Button icon="document_scanner" onClick={() => focusScanner()}>
              Scan Inbound BOL
            </Button>
            <Button variant="primary" icon="add_circle" onClick={() => setParams({ new: "1" })}>
              Create New PO
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Awaiting Dock Receiving"
          icon="local_shipping"
          value={arriving.length}
          unit="Shipments"
          note={`${num(arriving.reduce((n, s) => n + (pos.find((p) => p.id === s.poId)?.expected ?? 0), 0))} items arriving today`}
        />
        <Kpi
          label="Active Purchase Orders"
          icon="receipt"
          value={open.length}
          unit="Open POs"
          note={
            <>
              Allocated value{" "}
              <span className="data-tabular text-blue-600">
                {money(
                  open.reduce((n, p) => n + p.cost, 0),
                  0,
                )}
              </span>
            </>
          }
        />
        <Kpi
          label="Inspection Discrepancies"
          icon="warning"
          iconTone="bg-red-50 text-red-600"
          valueTone="text-red-600"
          value={flagged.length}
          unit="Flagged"
          note={flagged[0]?.note ?? "No open discrepancies"}
        />
        <Kpi
          label="Dock-to-Bin Velocity"
          icon="speed"
          iconTone="bg-emerald-50 text-emerald-600"
          value="42"
          unit="min cycle"
          note={
            <>
              SLA target &lt; 60 min · <span className="text-emerald-600">↓ 14% vs avg</span>
            </>
          }
        />
      </div>

      <Card className="pb-5">
        <CardHeader
          icon="conveyor_belt"
          title="Active Inbound Freight Deliveries"
          right={
            <Pill tone="info" dot={false}>
              {shipments.length} in transit / unloading
            </Pill>
          }
        />
        <div className="mt-4 grid grid-cols-1 gap-4 px-5 md:grid-cols-3">
          {shipments.map((s) => {
            const po = pos.find((p) => p.id === s.poId);
            return (
              <article
                key={s.tracking}
                className={cx(
                  "rounded-lg border p-4",
                  s.state === "unloading" ? "border-blue-200 bg-blue-50/40" : "border-slate-200 bg-slate-50",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="label-sm uppercase text-blue-700">{s.carrier}</p>
                  <Pill tone={shipmentMeta[s.state].tone}>{shipmentMeta[s.state].label}</Pill>
                </div>
                <p className="mt-2 label-md text-slate-500">{s.tracking}</p>
                <p className="mt-1 text-body-md">
                  Supplier: <span className="font-semibold">{s.supplier}</span>
                </p>
                <p className="text-body-sm text-slate-600">{s.summary}</p>
                <div className="mt-3 rounded bg-white p-3">
                  <div className="flex justify-between label-sm text-slate-600">
                    <span>{s.dock}</span>
                    <span>ETA: {s.eta}</span>
                  </div>
                  {po && (
                    <>
                      <Progress value={(po.received / po.expected) * 100} className="mt-2" />
                      <p className="mt-1 text-right label-sm text-blue-600">
                        {po.received} / {po.expected}
                      </p>
                    </>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between text-body-sm">
                  <span className="text-slate-600">{s.contact}</span>
                  {po && isOpen(po) && (
                    <button onClick={() => focusScanner(po.id)} className="cursor-pointer label-sm text-blue-600 hover:underline">
                      Open Scanner →
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader
          title="Purchase Orders Ledger"
          sub="Reconcile incoming stock against bills of lading and trace serial allocations."
          right={
            <div className="relative w-64 max-w-full">
              <Icon name="filter_alt" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                className={cx(inputCls, "pl-10")}
                placeholder="Filter PO, vendor, SKU…"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          }
        />
        <div className="px-5 pt-4">
          <ChipTabs
            items={FILTERS.map((f) => ({ id: f.id, label: f.label, count: pos.filter(f.match).length }))}
            value={filter}
            onChange={(f) => {
              setFilter(f);
              setPage(1);
            }}
          />
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[920px]">
            <thead>
              <tr className="border-y border-slate-300 bg-canvas text-left label-sm uppercase text-slate-500">
                <th className="px-5 py-2.5 font-medium">PO Number</th>
                <th className="px-3 py-2.5 font-medium">Vendor / Distributor</th>
                <th className="px-3 py-2.5 font-medium">Order / ETA</th>
                <th className="px-3 py-2.5 text-right font-medium">Items & Cost</th>
                <th className="px-3 py-2.5 font-medium">Receiving Progress</th>
                <th className="px-3 py-2.5 font-medium">Handler</th>
                <th className="px-5 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className={cx("border-b border-slate-200 hover:bg-slate-100", p.status === "discrepancy" && "bg-red-50/50")}>
                  <td className="px-5 py-3">
                    <p className="flex items-center gap-2 whitespace-nowrap label-md text-blue-700">
                      {p.id}
                      {p.status === "discrepancy" && (
                        <Pill tone="danger" dot={false}>
                          Discrepancy
                        </Pill>
                      )}
                    </p>
                    <p className="label-sm text-slate-500">BOL: {p.bol}</p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium">{p.vendor}</p>
                    <p className={cx("text-body-sm", p.note && p.status === "discrepancy" ? "text-red-600" : "text-slate-500")}>
                      {p.status === "discrepancy" ? p.note : p.desc}
                    </p>
                  </td>
                  <td className="px-3 py-3 label-md">
                    <p>{p.ordered}</p>
                    <p className="label-sm text-slate-500">{p.eta}</p>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <p className="data-tabular">{money(p.cost)}</p>
                    <p className="label-sm text-slate-500">{p.expected} units</p>
                  </td>
                  <td className="px-3 py-3">
                    <Pill tone={statusMeta[p.status].tone} dot={false}>
                      {p.received} / {p.expected} · {statusMeta[p.status].label}
                    </Pill>
                    <Progress value={(p.received / p.expected) * 100} tone={statusMeta[p.status].bar} className="mt-1.5 w-36" />
                  </td>
                  <td className="px-3 py-3">
                    <span className="flex items-center gap-2 text-body-sm">
                      <span className="grid size-7 place-items-center rounded-full bg-slate-100 label-sm">
                        {p.handler
                          .split(/[ .]+/)
                          .map((s) => s[0])
                          .join("")}
                      </span>
                      {p.handler}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {p.status === "discrepancy" ? (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => dispatch({ type: "toast", tone: "warn", text: `RMA claim opened against ${p.vendor} for ${p.id}` })}
                      >
                        RMA Claim
                      </Button>
                    ) : isOpen(p) ? (
                      <Button size="sm" icon="barcode_scanner" onClick={() => focusScanner(p.id)}>
                        Receive
                      </Button>
                    ) : (
                      <BinTag>{p.bin}</BinTag>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <Empty icon="receipt_long" text="No purchase orders match." />}
        </div>
        <Pager
          page={current}
          pages={pages}
          onPage={setPage}
          total={list.length}
          shown={[(current - 1) * PAGE_SIZE + 1, (current - 1) * PAGE_SIZE + rows.length]}
          noun="purchase orders"
        />
      </Card>

      <div ref={scannerRef} className="grid scroll-mt-20 grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <DockScanner target={target} setTarget={setTarget} />
        <Card className="pb-3">
          <CardHeader
            icon="pin_drop"
            title="Allocated Bin Destinations"
            right={<span className="label-sm text-blue-600">Bay 4 Hub</span>}
          />
          <ul className="mt-3 divide-y divide-slate-100 px-5">
            {pos
              .filter((p) => p.status !== "completed")
              .map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="flex min-w-0 items-center gap-2">
                    <BinTag>{p.bin}</BinTag>
                    <span className="truncate text-body-sm">{p.desc}</span>
                  </span>
                  <span className={cx("shrink-0 label-sm", p.status === "binned" ? "text-emerald-600" : "text-blue-600")}>
                    {p.received} · {statusMeta[p.status].label}
                  </span>
                </li>
              ))}
          </ul>
        </Card>
      </div>

      {params.get("new") && <NewPoDialog onClose={() => setParams({})} />}
    </>
  );
}
function DockScanner({ target, setTarget }) {
  const { state, dispatch } = useStore();
  const [manual, setManual] = useState("");
  const po = state.pos.find((p) => p.id === target);
  const openPos = state.pos.filter(isOpen);
  const recent = state.scans.filter((s) => s.poId === target).slice(0, 5);
  const scan = (sn) => po && dispatch({ type: "scan", poId: po.id, sn: sn.trim().toUpperCase() });
  const simulate = () => {
    if (!po) return;
    const prefix = po.sku.split("-").slice(0, 2).join("-");
    scan(`SN-${prefix}-${String(Math.floor(Math.random() * 9e9)).padStart(10, "0")}`);
  };
  const submitManual = (e) => {
    e.preventDefault();
    if (manual.trim().length < 6) return dispatch({ type: "toast", tone: "danger", text: "Serial must be at least 6 characters" });
    scan(manual);
    setManual("");
  };
  return (
    <Card className="pb-5">
      <CardHeader
        icon="barcode_scanner"
        title="Dock Serial Scanner"
        sub={<span className="label-sm text-emerald-600">● Zebra DS3678-ER connected</span>}
        right={
          <Pill tone="neutral" dot={false}>
            BLE Dock #2
          </Pill>
        }
      />
      <div className="mx-5 mt-4 rounded bg-slate-50 p-3">
        <Field label="Active reconciliation target">
          <select className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)}>
            {!po && <option value="">Select a purchase order…</option>}
            {state.pos
              .filter((p) => isOpen(p) || p.id === target)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} — {p.vendor}
                </option>
              ))}
          </select>
        </Field>
        {po && (
          <div className="mt-2 flex flex-wrap justify-between gap-2 label-sm text-slate-600">
            <span>Expected: {po.expected}</span>
            <span className="text-emerald-600">Scanned: {po.received}</span>
            <span>Pending: {po.expected - po.received}</span>
          </div>
        )}
      </div>

      <div className="relative mx-5 mt-4 grid h-40 place-items-center overflow-hidden rounded-lg bg-inverse-surface text-center text-white">
        <div className="absolute inset-x-0 top-1/2 h-px bg-red-500 shadow-[0_0_12px_2px_rgba(239,68,68,0.6)] animate-scanline" />
        <div>
          <Icon name="barcode_scanner" className="text-[36px] text-emerald-300" />
          <p className="mt-2 label-sm uppercase tracking-widest">
            {po && isOpen(po) ? "Laser aim active · ready for barcode" : "No open PO selected"}
          </p>
          <p className="text-body-sm text-slate-300">Point scanner at serial or 2D DataMatrix / QR</p>
        </div>
        <Button
          size="sm"
          variant="primary"
          icon="bolt"
          className="absolute bottom-3 right-3"
          onClick={simulate}
          disabled={!po || !isOpen(po)}
        >
          Simulate Scan
        </Button>
      </div>

      <form onSubmit={submitManual} className="mx-5 mt-4 flex gap-2">
        <input
          className={cx(inputCls, "font-mono uppercase")}
          placeholder="Manual key-in serial, e.g. SN-ASUS-9948210398"
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          disabled={!po || !isOpen(po)}
          aria-label="Manual serial entry"
        />
        <Button type="submit" disabled={!po || !isOpen(po)}>
          Verify
        </Button>
      </form>

      <div className="mx-5 mt-4 flex justify-between label-sm uppercase text-slate-500">
        <span>Recently verified serials</span>
        <span className="text-emerald-600">Real-time feed</span>
      </div>
      <ul className="mx-5 mt-2 space-y-1">
        {recent.map((s) => (
          <li key={s.sn} className="flex items-center justify-between rounded bg-slate-50 px-3 py-2">
            <span className="flex items-center gap-2 data-tabular">
              <span className="size-2 rounded-full bg-emerald-500" />
              {s.sn}
            </span>
            <span className="label-sm text-slate-500">MATCH · {s.bin}</span>
          </li>
        ))}
        {recent.length === 0 && (
          <li className="rounded bg-slate-50 px-3 py-3 text-body-sm text-slate-500">No serials scanned for this PO in this session.</li>
        )}
      </ul>

      <div className="mx-5 mt-4 grid grid-cols-2 gap-2">
        <Button
          variant="destructive"
          size="lg"
          icon="warning"
          disabled={!po}
          onClick={() => po && dispatch({ type: "flagPO", poId: po.id })}
        >
          Flag Mismatch
        </Button>
        <Button
          variant="primary"
          size="lg"
          icon="check_circle"
          disabled={!po || po.received === 0}
          onClick={() => {
            if (po) {
              dispatch({ type: "completePO", poId: po.id });
              setTarget(openPos.find((p) => p.id !== po.id)?.id ?? "");
            }
          }}
        >
          Batch Complete
        </Button>
      </div>
    </Card>
  );
}
function NewPoDialog({ onClose }) {
  const { state, dispatch } = useStore();
  const [f, setF] = useState({ vendor: "", sku: state.products[0].sku, qty: 10, eta: "", bin: "STG-RACK-01" });
  const product = state.products.find((p) => p.sku === f.sku);
  const nextId = `PO-2024-${Math.max(...state.pos.map((p) => Number(p.id.split("-")[2]))) + 1}`;
  const valid = f.vendor.trim() && f.qty > 0;
  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    dispatch({
      type: "createPO",
      po: {
        id: nextId,
        bol: "Pending",
        vendor: f.vendor.trim(),
        desc: product.name,
        sku: f.sku,
        ordered: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        eta: f.eta || "TBD",
        cost: f.qty * product.cost,
        expected: f.qty,
        received: 0,
        status: "pending",
        handler: "E. Rostova",
        bin: f.bin,
      },
    });
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={`Create ${nextId}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="po-form" disabled={!valid}>
            Create PO · {money(f.qty * product.cost, 0)}
          </Button>
        </>
      }
    >
      <form id="po-form" onSubmit={submit} className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Field label="Vendor / Distributor">
            <input
              required
              className={inputCls}
              value={f.vendor}
              onChange={(e) => setF({ ...f, vendor: e.target.value })}
              placeholder="ASUS Global Direct"
            />
          </Field>
        </div>
        <div className="col-span-2">
          <Field label="SKU">
            <select className={cx(inputCls, "font-mono")} value={f.sku} onChange={(e) => setF({ ...f, sku: e.target.value })}>
              {state.products.map((p) => (
                <option key={p.sku} value={p.sku}>
                  {p.sku} — {p.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Quantity">
          <input
            type="number"
            min={1}
            className={cx(inputCls, "font-mono")}
            value={f.qty}
            onChange={(e) => setF({ ...f, qty: Number(e.target.value) })}
          />
        </Field>
        <Field label="Destination bin">
          <input className={cx(inputCls, "font-mono")} value={f.bin} onChange={(e) => setF({ ...f, bin: e.target.value })} />
        </Field>
        <div className="col-span-2">
          <Field label="ETA">
            <input
              className={inputCls}
              value={f.eta}
              onChange={(e) => setF({ ...f, eta: e.target.value })}
              placeholder="Oct 30, 10:00 AM"
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}

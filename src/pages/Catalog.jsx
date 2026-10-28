import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CATEGORIES, DEPOTS, TURNOVER } from "../data/seed";
import { onHand, stockStatus, useStore } from "../data/store";
import { AddSkuDialog, TransferDialog } from "../components/Dialogs";
import {
  Button,
  Card,
  CardHeader,
  ChipTabs,
  Crumbs,
  Empty,
  Eyebrow,
  Icon,
  Kpi,
  PageHeader,
  Pager,
  Pill,
  cx,
  downloadCsv,
  inputCls,
  money,
  num,
  stockPill,
} from "../components/ui";
const PAGE_SIZE = 6;
export function Catalog() {
  const { state, dispatch } = useStore();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const [cat, setCat] = useState("all");
  const [socket, setSocket] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(new Set());
  const [inspect, setInspect] = useState("GPU-NV-4090-OC");
  const [adding, setAdding] = useState(false);
  const { products, pos, tasks } = state;
  const sockets = [...new Set(products.map((p) => p.socket))].sort();
  const filtered = useMemo(() => {
    const needle = q.toLowerCase();
    return products.filter(
      (p) =>
        (cat === "all" || p.category === cat) &&
        (socket === "all" || p.socket === socket) &&
        (status === "all" || stockStatus(p) === status) &&
        (!needle ||
          [p.sku, p.name, p.brand, ...p.specs].some((s) => s.toLowerCase().includes(needle)) ||
          state.serials.some((s) => s.sku === p.sku && s.sn.toLowerCase().includes(needle))),
    );
  }, [products, q, cat, socket, status, state.serials]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.sku));
  const totalUnits = products.reduce((n, p) => n + onHand(p), 0);
  const low = products.filter((p) => stockStatus(p) !== "in");
  const inbound = pos.filter((p) => ["receiving", "pending", "partial"].includes(p.status));
  const inboundUnits = inbound.reduce((n, p) => n + p.expected - p.received, 0);
  const reserved = products.reduce((n, p) => n + p.reserved, 0);
  const counted =
    tasks.reduce((n, t) => n + t.done, 0) /
    Math.max(
      1,
      tasks.reduce((n, t) => n + t.total, 0),
    );
  const setQ = (v) => {
    setParams(v ? { q: v } : {}, { replace: true });
    setPage(1);
  };
  const reset = () => {
    setQ("");
    setCat("all");
    setSocket("all");
    setStatus("all");
  };
  const toggle = (sku) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(sku) ? n.delete(sku) : n.add(sku);
      return n;
    });
  const exportCsv = () => {
    const list = selected.size ? products.filter((p) => selected.has(p.sku)) : filtered;
    downloadCsv("hardwire-catalog.csv", [
      ["SKU", "Name", "Category", "Socket", "On Hand", "Reserved", "Status", "Cost", "MSRP"],
      ...list.map((p) => [p.sku, p.name, p.category, p.socket, onHand(p), p.reserved, stockPill[stockStatus(p)].label, p.cost, p.price]),
    ]);
    dispatch({ type: "toast", tone: "ok", text: `Exported ${list.length} SKUs to CSV` });
  };
  const inspected = products.find((p) => p.sku === inspect);
  return (
    <>
      <PageHeader
        crumbs={<Crumbs items={[{ label: "Inventory", to: "/catalog" }, { label: "All Components" }]} />}
        title="Inventory Master Catalog"
        actions={
          <>
            <Button icon="file_download" onClick={exportCsv}>
              Export CSV{selected.size ? ` (${selected.size})` : ""}
            </Button>
            <Button
              icon="barcode"
              onClick={() =>
                dispatch({ type: "toast", tone: "info", text: `Sent ${selected.size || filtered.length} barcode labels to Zebra ZT411` })
              }
            >
              Bulk Barcode Print
            </Button>
            <Button variant="primary" icon="add_box" onClick={() => setAdding(true)}>
              Add New Hardware SKU
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Total Available Units"
          icon="inventory_2"
          value={num(totalUnits)}
          unit={<span className="text-emerald-600">↑ 4.2% MoM</span>}
          note={`Active across ${new Set(products.map((p) => p.category)).size} hardware categories`}
          progress={72}
        />
        <Kpi
          label="Critical Low Stock"
          icon="warning"
          iconTone="bg-red-50 text-red-600"
          valueTone="text-red-600"
          value={low.length}
          unit={<span className="text-red-600">Auto-PO Queued</span>}
          note="Reorder trigger breached"
          progress={(low.length / products.length) * 100}
          progressTone="bg-red-600"
        />
        <Kpi
          label="Inbound Pending"
          icon="local_shipping"
          value={num(inboundUnits)}
          unit={<span className="text-blue-600">{inbound.length} open POs</span>}
          note="Dock 3 & 4 manifests"
          progress={60}
          progressTone="bg-slate-600"
        />
        <Kpi
          label="Reserved Builds"
          icon="build"
          value={reserved}
          unit="Allocated"
          note="Dedicated to assembly bench line A–D"
          progress={(reserved / Math.max(1, totalUnits)) * 100 * 4}
        />
      </div>

      <Card className="space-y-4 p-4">
        <ChipTabs
          items={CATEGORIES.map((c) => ({
            id: c.id,
            label: c.label,
            count: c.id === "all" ? products.length : products.filter((p) => p.category === c.id).length,
          }))}
          value={cat}
          onChange={(c) => {
            setCat(c);
            setPage(1);
          }}
        />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_auto_auto]">
          <div className="relative">
            <Icon name="filter_list" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className={cx(inputCls, "pl-10")}
              placeholder="Filter by SKU, chipset, or serial"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <select
            className={inputCls}
            value={socket}
            onChange={(e) => {
              setSocket(e.target.value);
              setPage(1);
            }}
            aria-label="Socket / bus"
          >
            <option value="all">Socket / Bus: All</option>
            {sockets.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            className={inputCls}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Stock status"
          >
            <option value="all">Stock Status: All</option>
            <option value="in">In Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
          <Button onClick={reset} className="label-md">
            Reset Filters
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse">
              <thead>
                <tr className="border-b border-slate-300 bg-canvas text-left label-sm uppercase text-slate-500">
                  <th className="w-12 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select page"
                      checked={allOnPage}
                      onChange={() =>
                        setSelected((s) => {
                          const n = new Set(s);
                          rows.forEach((r) => (allOnPage ? n.delete(r.sku) : n.add(r.sku)));
                          return n;
                        })
                      }
                      className="size-4 accent-blue-600"
                    />
                  </th>
                  <th className="px-3 py-3 font-medium">SKU / Monospace ID</th>
                  <th className="px-3 py-3 font-medium">Component Specs & Class</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right font-medium">On Hand</th>
                  <th className="hidden px-4 py-3 text-right font-medium 2xl:table-cell">MSRP</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <ProductRow
                    key={p.sku}
                    p={p}
                    selected={selected.has(p.sku)}
                    active={inspect === p.sku}
                    onToggle={() => toggle(p.sku)}
                    onInspect={() => setInspect(p.sku)}
                  />
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <Empty icon="search_off" text="No components match these filters." />}
          </div>
          <Pager
            page={current}
            pages={pages}
            onPage={setPage}
            total={filtered.length}
            shown={[(current - 1) * PAGE_SIZE + 1, (current - 1) * PAGE_SIZE + rows.length]}
            noun="SKUs"
          />
        </Card>

        {inspected ? (
          <DepotInspection p={inspected} onClose={() => setInspect(null)} />
        ) : (
          <Card className="hidden xl:block">
            <Empty icon="troubleshoot" text="Select a row to inspect depot allocation." />
          </Card>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="pb-4">
          <CardHeader
            icon="local_shipping"
            title="Inbound Shipments (Today)"
            right={
              <Link to="/inbound">
                <Pill tone="info" dot={false}>
                  {inbound.length} open
                </Pill>
              </Link>
            }
          />
          <ul className="mt-4 space-y-2 px-4">
            {inbound.slice(0, 3).map((po) => (
              <li key={po.id} className="flex justify-between gap-3 rounded bg-slate-50 p-3">
                <div className="min-w-0">
                  <p className="truncate text-body-md font-medium">{po.desc}</p>
                  <p className="label-sm text-slate-500">{po.vendor}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="data-tabular font-semibold text-emerald-600">+{po.expected - po.received} units</p>
                  <p className="text-body-sm text-slate-500">ETA {po.eta}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Turnover />
        <Card className="flex flex-col pb-4">
          <CardHeader
            icon="fact_check"
            title="Cycle Count Status"
            right={
              <Pill tone="info" dot={false}>
                {(counted * 100).toFixed(1)}% sync
              </Pill>
            }
          />
          <p className="mt-3 px-5 text-body-md text-slate-600">
            {tasks.filter((t) => t.done < t.total).length} open counts across {state.bins.length} bins. Last physical count verified by Bay
            4 RFID scanners.
          </p>
          <div className="mt-auto px-4 pt-6">
            <Link
              to="/bins"
              className="flex h-11 items-center justify-center gap-2 rounded bg-slate-100 text-body-md font-medium hover:bg-slate-200"
            >
              <Icon name="qr_code_scanner" />
              Open Cycle Audit
            </Link>
          </div>
        </Card>
      </div>

      {adding && <AddSkuDialog open onClose={() => setAdding(false)} />}
    </>
  );
}
function ProductRow({ p, selected, active, onToggle, onInspect }) {
  const { dispatch } = useStore();
  const st = stockPill[stockStatus(p)];
  const copy = (e) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(p.sku).catch(() => {});
    dispatch({ type: "toast", tone: "info", text: `Copied ${p.sku}` });
  };
  return (
    <tr
      onClick={onInspect}
      className={cx("cursor-pointer border-b border-slate-200 transition-colors", active ? "bg-blue-50/60" : "hover:bg-slate-100")}
    >
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <input type="checkbox" checked={selected} onChange={onToggle} aria-label={`Select ${p.sku}`} className="size-4 accent-blue-600" />
      </td>
      <td className="px-3 py-3">
        <span className="inline-flex items-center gap-1">
          <span className="whitespace-nowrap rounded bg-slate-100 px-2 py-1 label-md">{p.sku}</span>
          <button
            onClick={copy}
            className="grid size-7 cursor-pointer place-items-center rounded text-slate-400 hover:bg-white hover:text-blue-600"
            aria-label={`Copy ${p.sku}`}
          >
            <Icon name="content_copy" className="text-[16px]" />
          </button>
        </span>
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded bg-blue-50 text-blue-600">
            <Icon name={p.icon} />
          </span>
          <div className="min-w-0">
            <p className="font-semibold">{p.name}</p>
            <p className="label-sm text-slate-500">{p.specs.join(" · ")}</p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3">
        <Pill tone={st.tone}>{st.label}</Pill>
      </td>
      <td className="px-3 py-3 text-right data-tabular">{num(onHand(p))}</td>
      <td className="hidden px-4 py-3 text-right data-tabular 2xl:table-cell">{money(p.price)}</td>
    </tr>
  );
}
function DepotInspection({ p, onClose }) {
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const [transfer, setTransfer] = useState(false);
  const serials = state.serials.filter((s) => s.sku === p.sku).slice(0, 3);
  return (
    <Card className="p-4 shadow-l2 xl:sticky xl:top-20">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-headline-sm">
          <Icon name="query_stats" className="text-blue-600" />
          Depot Inspection
        </h2>
        <button
          onClick={onClose}
          aria-label="Close inspection"
          className="grid size-8 cursor-pointer place-items-center rounded hover:bg-slate-100"
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="mt-4 flex gap-3 border-b border-slate-200 pb-4">
        <span className="grid size-16 shrink-0 place-items-center rounded bg-slate-100 text-slate-600">
          <Icon name={p.icon} className="text-[32px]" />
        </span>
        <div className="min-w-0">
          <p className="label-sm text-blue-600">SKU: {p.sku}</p>
          <p className="font-semibold">{p.name}</p>
          <p className="text-body-sm text-slate-500">{p.brand}</p>
          <p className="label-lg text-blue-600">{money(p.price)} MSRP</p>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded bg-slate-50">
        <div className="flex justify-between px-3 py-2 label-sm uppercase text-slate-500">
          <span>Depot / Location</span>
          <span>Allocated</span>
        </div>
        {p.allocations.map((a) => (
          <div key={a.depot} className="flex items-center justify-between border-t border-slate-200 px-3 py-2.5 text-body-md">
            <span className="flex items-center gap-2">
              <span className={cx("size-2 rounded-full", DEPOTS[a.depot].dot)} />
              {DEPOTS[a.depot].name} <span className="label-sm text-slate-500">({a.bin})</span>
            </span>
            <span className={cx("data-tabular font-semibold", a.depot === "rma" && "text-red-600")}>{a.qty}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <Eyebrow>Active Serial Units</Eyebrow>
        <Link to={`/ledger/${p.sku}`} className="label-sm text-blue-600 hover:underline">
          Full Log →
        </Link>
      </div>
      <ul className="mt-2 space-y-1">
        {serials.map((s) => (
          <li key={s.sn} className="flex items-center justify-between rounded px-2 py-2 hover:bg-slate-50">
            <span className="label-md">{s.sn}</span>
            <Pill tone={s.status === "available" ? "ok" : s.status === "rma" ? "danger" : "info"} dot={false}>
              {s.ref ?? s.status}
            </Pill>
          </li>
        ))}
        {serials.length === 0 && <li className="px-2 py-2 text-body-sm text-slate-500">No serialized units registered.</li>}
      </ul>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="primary" size="lg" icon="swap_horiz" className="col-span-2" onClick={() => setTransfer(true)}>
          Transfer Bin Location
        </Button>
        <Button
          className="label-md"
          icon="print"
          onClick={() => dispatch({ type: "toast", tone: "info", text: `Barcode for ${p.sku} sent to printer` })}
        >
          Print Barcode
        </Button>
        <Button variant="destructive" className="label-md" onClick={() => dispatch({ type: "rmaHold", sku: p.sku })}>
          Mark RMA Hold
        </Button>
        <Button variant="ghost" className="col-span-2" icon="open_in_new" onClick={() => navigate(`/ledger/${p.sku}`)}>
          Open item ledger
        </Button>
      </div>
      {transfer && <TransferDialog product={p} open onClose={() => setTransfer(false)} />}
    </Card>
  );
}
function Turnover() {
  const [active, setActive] = useState(1);
  const avg = TURNOVER.reduce((n, t) => n + t.days, 0) / TURNOVER.length;
  const max = Math.max(...TURNOVER.map((t) => t.days));
  const sel = TURNOVER[active];
  return (
    <Card className="pb-4">
      <CardHeader
        icon="trending_up"
        title="30-Day Turnover Velocity"
        right={<span className="label-sm text-slate-600">{avg.toFixed(1)} days avg</span>}
      />
      <p className="mt-2 px-5 text-body-sm text-slate-600">
        <span className="label-md text-blue-600">{sel.label}</span> turns every <span className="data-tabular">{sel.days}</span> days
      </p>
      <div className="mt-3 flex h-32 items-end gap-3 px-5" role="list">
        {TURNOVER.map((t, i) => (
          <button
            key={t.label}
            role="listitem"
            onClick={() => setActive(i)}
            className="flex flex-1 cursor-pointer flex-col items-center gap-1.5"
            aria-label={`${t.label}: ${t.days} days`}
          >
            <span
              className={cx("w-full rounded-t transition-colors", i === active ? "bg-blue-600" : "bg-blue-200 hover:bg-blue-300")}
              style={{ height: `${(t.days / max) * 96}px` }}
            />
            <span className={cx("label-sm", i === active ? "text-blue-600" : "text-slate-500")}>{t.label}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

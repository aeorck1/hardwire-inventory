import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { seedAging, seedBins, seedMovements, seedPOs, seedProducts, seedSerials, seedShipments, seedTasks, DEPOTS } from "./seed";
import type {
  AgingItem, BinCell, CycleTask, DepotId, Movement, MovementKind, Product, PurchaseOrder, Serial, Shipment, StockStatus, Toast,
} from "./types";

interface State {
  hub: string;
  products: Product[];
  serials: Serial[];
  movements: Movement[];
  pos: PurchaseOrder[];
  shipments: Shipment[];
  bins: BinCell[];
  tasks: CycleTask[];
  aging: AgingItem[];
  scans: { sn: string; poId: string; bin: string; at: number }[];
  toasts: Toast[];
}

type Action =
  | { type: "hub"; hub: string }
  | { type: "addProduct"; product: Product }
  | { type: "transfer"; sku: string; from: DepotId; to: DepotId; qty: number }
  | { type: "adjust"; sku: string; depot: DepotId; delta: number; reason: string }
  | { type: "rmaHold"; sku: string; sn?: string }
  | { type: "scan"; poId: string; sn: string }
  | { type: "flagPO"; poId: string }
  | { type: "completePO"; poId: string }
  | { type: "createPO"; po: PurchaseOrder }
  | { type: "auditBay"; binId: string }
  | { type: "submitCount"; taskId: string }
  | { type: "assignTask"; taskId: string; auditor: string }
  | { type: "applyAging"; sku: string }
  | { type: "toast"; tone: Toast["tone"]; text: string }
  | { type: "dismiss"; id: number }
  | { type: "reset" };

const STORAGE_KEY = "hardwire:v1";

export const initial = (): State => ({
  hub: "Main Hub - Bay 4",
  products: seedProducts,
  serials: seedSerials,
  movements: seedMovements,
  pos: seedPOs,
  shipments: seedShipments,
  bins: seedBins,
  tasks: seedTasks,
  aging: seedAging,
  scans: [],
  toasts: [],
});

function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...initial(), ...JSON.parse(raw), toasts: [] };
  } catch {}
  return initial();
}

let seq = 0;
const log = (s: State, kind: MovementKind, title: string, detail: string, sku?: string): Movement[] => [
  { id: `m${Date.now()}-${seq++}`, at: Date.now(), kind, sku, title, detail },
  ...s.movements,
];
const toast = (s: State, tone: Toast["tone"], text: string): Toast[] => [...s.toasts, { id: Date.now() + seq++, tone, text }];

function moveQty(p: Product, depot: DepotId, delta: number, bin = depot === "rma" ? "Quarantine" : "Unassigned"): Product {
  const exists = p.allocations.some((a) => a.depot === depot);
  const allocations = exists
    ? p.allocations.map((a) => (a.depot === depot ? { ...a, qty: Math.max(0, a.qty + delta) } : a))
    : [...p.allocations, { depot, bin, qty: Math.max(0, delta) }];
  return { ...p, allocations };
}

const updateProduct = (s: State, sku: string, fn: (p: Product) => Product) => s.products.map((p) => (p.sku === sku ? fn(p) : p));

export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "hub":
      return { ...s, hub: a.hub, toasts: toast(s, "info", `Switched context to ${a.hub}`) };
    case "addProduct":
      return {
        ...s,
        products: [a.product, ...s.products],
        movements: log(s, "adjust", `New SKU registered: ${a.product.sku}`, `${a.product.name} added to the master catalog.`, a.product.sku),
        toasts: toast(s, "ok", `${a.product.sku} added to catalog`),
      };
    case "transfer": {
      const product = s.products.find((p) => p.sku === a.sku);
      const available = product?.allocations.find((x) => x.depot === a.from)?.qty ?? 0;
      if (!product || a.qty <= 0 || a.qty > available || a.from === a.to)
        return { ...s, toasts: toast(s, "danger", `Transfer rejected: ${available} units available at ${DEPOTS[a.from].name}`) };
      return {
        ...s,
        products: updateProduct(s, a.sku, (p) => moveQty(moveQty(p, a.from, -a.qty), a.to, a.qty)),
        movements: log(s, "transfer", `Internal Transfer: ${a.qty} units to ${DEPOTS[a.to].name}`, `${a.sku} moved from ${DEPOTS[a.from].name}. Manifest #TR-${8820 + seq}.`, a.sku),
        toasts: toast(s, "ok", `Moved ${a.qty} × ${a.sku} to ${DEPOTS[a.to].name}`),
      };
    }
    case "adjust":
      return {
        ...s,
        products: updateProduct(s, a.sku, (p) => moveQty(p, a.depot, a.delta)),
        movements: log(s, "adjust", `Stock Adjustment: ${a.delta > 0 ? "+" : ""}${a.delta} units`, `${DEPOTS[a.depot].name} — ${a.reason}`, a.sku),
        toasts: toast(s, "ok", `Stock adjusted for ${a.sku}`),
      };
    case "rmaHold": {
      const product = s.products.find((p) => p.sku === a.sku);
      const source = product?.allocations.find((x) => x.depot !== "rma" && x.qty > 0);
      if (!product || !source) return { ...s, toasts: toast(s, "danger", "No sellable unit available to place on RMA hold") };
      const target = a.sn ? s.serials.find((x) => x.sn === a.sn) : s.serials.find((x) => x.sku === a.sku && x.status === "available");
      return {
        ...s,
        products: updateProduct(s, a.sku, (p) => moveQty(moveQty(p, source.depot, -1), "rma", 1)),
        serials: s.serials.map((x) => (x === target ? { ...x, status: "rma", location: "RMA Quarantine", ref: undefined } : x)),
        movements: log(s, "rma", `RMA Hold: ${target?.sn ?? "1 unit"}`, `Unit pulled from ${DEPOTS[source.depot].name} into RMA Quarantine Bay pending defect review.`, a.sku),
        toasts: toast(s, "warn", `${target?.sn ?? a.sku} placed on RMA hold`),
      };
    }
    case "scan": {
      const po = s.pos.find((p) => p.id === a.poId);
      if (!po) return s;
      if (s.serials.some((x) => x.sn === a.sn)) return { ...s, toasts: toast(s, "danger", `Duplicate serial ${a.sn} — already registered`) };
      if (po.received >= po.expected) return { ...s, toasts: toast(s, "warn", `${po.id} is already fully received`) };
      const received = po.received + 1;
      return {
        ...s,
        pos: s.pos.map((p) => (p.id === po.id ? { ...p, received, status: received >= p.expected ? "completed" : "receiving" } : p)),
        products: updateProduct(s, po.sku, (p) => moveQty(p, "main", 1)),
        serials: [{ sn: a.sn, sku: po.sku, po: po.id, location: po.bin, status: "available", warranty: "Oct 2028" }, ...s.serials],
        scans: [{ sn: a.sn, poId: po.id, bin: po.bin, at: Date.now() }, ...s.scans].slice(0, 20),
        toasts: toast(s, "ok", `Verified ${a.sn} → ${po.bin}`),
      };
    }
    case "flagPO":
      return {
        ...s,
        pos: s.pos.map((p) => (p.id === a.poId ? { ...p, status: "discrepancy", note: p.note ?? `Shortage: ${p.expected - p.received} units missing` } : p)),
        movements: log(s, "rma", `Discrepancy flagged on ${a.poId}`, "Manifest mismatch escalated to procurement for vendor claim."),
        toasts: toast(s, "warn", `${a.poId} flagged as discrepancy`),
      };
    case "completePO": {
      const po = s.pos.find((p) => p.id === a.poId);
      if (!po) return s;
      return {
        ...s,
        pos: s.pos.map((p) => (p.id === a.poId ? { ...p, status: p.received >= p.expected ? "binned" : "partial" } : p)),
        movements: log(s, "inbound", `Inbound Receipt: ${po.received} units verified`, `Batch closed under ${po.id} from ${po.vendor}. Slotted to ${po.bin}.`, po.sku),
        toasts: toast(s, "ok", `Batch for ${po.id} closed`),
      };
    }
    case "createPO":
      return { ...s, pos: [a.po, ...s.pos], toasts: toast(s, "ok", `${a.po.id} created for ${a.po.vendor}`) };
    case "auditBay": {
      if (s.tasks.some((t) => t.zone === `Bay ${a.binId}` && t.done < t.total))
        return { ...s, toasts: toast(s, "info", `Bay ${a.binId} already has an open count`) };
      const task: CycleTask = { id: `T${Date.now()}`, zone: `Bay ${a.binId}`, due: "Today, 20:00", auditor: null, done: 0, total: 1 };
      return { ...s, tasks: [...s.tasks, task], toasts: toast(s, "ok", `Cycle count queued for bay ${a.binId}`) };
    }
    case "submitCount": {
      const task = s.tasks.find((t) => t.id === a.taskId);
      if (!task) return s;
      return {
        ...s,
        tasks: s.tasks.map((t) => (t.id === a.taskId ? { ...t, done: t.total } : t)),
        movements: log(s, "audit", `Cycle count verified: ${task.zone}`, `${task.total} of ${task.total} SKUs verified by ${task.auditor ?? "Elena R."}. Variance ±0.`),
        toasts: toast(s, "ok", `Count submitted for ${task.zone}`),
      };
    }
    case "assignTask":
      return { ...s, tasks: s.tasks.map((t) => (t.id === a.taskId ? { ...t, auditor: a.auditor } : t)), toasts: toast(s, "ok", `${a.auditor} assigned`) };
    case "applyAging": {
      const item = s.aging.find((i) => i.sku === a.sku);
      return {
        ...s,
        aging: s.aging.map((i) => (i.sku === a.sku ? { ...i, applied: true } : i)),
        movements: log(s, "adjust", `Aging action: ${item?.rec}`, `${item?.name} — ${item?.days} days without turnover.`, a.sku),
        toasts: toast(s, "ok", `${item?.action} applied to ${a.sku}`),
      };
    }
    case "toast":
      return { ...s, toasts: toast(s, a.tone, a.text) };
    case "dismiss":
      return { ...s, toasts: s.toasts.filter((t) => t.id !== a.id) };
    case "reset":
      return { ...initial(), toasts: toast(s, "info", "Demo data reset") };
  }
}

const Ctx = createContext<{ state: State; dispatch: (a: Action) => void } | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    try {
      const { toasts, ...persisted } = state;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {}
  }, [state]);

  useEffect(() => {
    if (!state.toasts.length) return;
    const t = setTimeout(() => dispatch({ type: "dismiss", id: state.toasts[0]!.id }), 3200);
    return () => clearTimeout(t);
  }, [state.toasts]);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

// Derived helpers
export const onHand = (p: Product) => p.allocations.filter((a) => a.depot !== "rma").reduce((n, a) => n + a.qty, 0);
export const sellable = (p: Product) => Math.max(0, onHand(p) - p.reserved);
export const stockStatus = (p: Product): StockStatus => (onHand(p) === 0 ? "out" : onHand(p) <= p.reorder ? "low" : "in");

export type Category = "GPU" | "CPU" | "Motherboard" | "Memory" | "Storage" | "PSU" | "Cooling";
export type DepotId = "main" | "annex" | "retail" | "rma";
export type StockStatus = "in" | "low" | "out";

export interface Allocation {
  depot: DepotId;
  bin: string;
  qty: number;
}

export interface Product {
  sku: string;
  name: string;
  brand: string;
  category: Category;
  icon: string;
  specs: [string, string, string];
  socket: string;
  cost: number;
  price: number;
  reorder: number;
  ean: string;
  allocations: Allocation[];
  reserved: number;
  techSpecs: [string, string][];
}

export type SerialStatus = "available" | "reserved" | "qc" | "rma";

export interface Serial {
  sn: string;
  sku: string;
  po: string;
  location: string;
  status: SerialStatus;
  ref?: string;
  warranty: string;
}

export type MovementKind = "allocate" | "inbound" | "transfer" | "rma" | "adjust" | "audit";

export interface Movement {
  id: string;
  at: number;
  kind: MovementKind;
  sku?: string;
  title: string;
  detail: string;
}

export type POStatus = "receiving" | "pending" | "partial" | "discrepancy" | "completed" | "binned";

export interface PurchaseOrder {
  id: string;
  bol: string;
  vendor: string;
  desc: string;
  sku: string;
  ordered: string;
  eta: string;
  cost: number;
  expected: number;
  received: number;
  status: POStatus;
  handler: string;
  bin: string;
  note?: string;
}

export interface Shipment {
  carrier: string;
  tracking: string;
  supplier: string;
  summary: string;
  state: "unloading" | "scheduled" | "enroute";
  dock: string;
  eta: string;
  poId?: string;
  contact: string;
}

export type BinState = "optimal" | "pick" | "low" | "empty" | "vault";

export interface BinCell {
  id: string;
  aisle: number;
  code: string;
  fill: number;
  state: BinState;
  sku?: string;
  capacity: number;
}

export interface CycleTask {
  id: string;
  zone: string;
  due: string;
  auditor: string | null;
  done: number;
  total: number;
}

export interface AgingItem {
  sku: string;
  name: string;
  bin: string;
  days: number;
  stock: number;
  rec: string;
  icon: string;
  action: string;
  applied?: boolean;
}

export interface Toast {
  id: number;
  tone: "ok" | "warn" | "danger" | "info";
  text: string;
}

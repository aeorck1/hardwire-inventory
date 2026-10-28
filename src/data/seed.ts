import type {
  AgingItem, BinCell, BinState, Category, CycleTask, DepotId, Movement, Product, PurchaseOrder, Serial, Shipment,
} from "./types";

export const DEPOTS: Record<DepotId, { name: string; dot: string }> = {
  main: { name: "Main Hub", dot: "bg-emerald-500" },
  annex: { name: "East Annex", dot: "bg-slate-500" },
  retail: { name: "Downtown Retail", dot: "bg-blue-500" },
  rma: { name: "RMA Quarantine", dot: "bg-red-500" },
};

export const CATEGORIES: { id: Category | "all"; label: string }[] = [
  { id: "all", label: "All Components" },
  { id: "GPU", label: "GPUs" },
  { id: "CPU", label: "Processors / CPUs" },
  { id: "Motherboard", label: "Motherboards" },
  { id: "Memory", label: "Memory / RAM" },
  { id: "Storage", label: "Storage / NVMe" },
  { id: "PSU", label: "Power Supplies" },
  { id: "Cooling", label: "Cooling" },
];

export const CATEGORY_ICON: Record<Category, string> = {
  GPU: "memory", CPU: "developer_board", Motherboard: "grid_view", Memory: "straighten",
  Storage: "save", PSU: "bolt", Cooling: "mode_fan",
};

type Seed = Omit<Product, "icon" | "reserved" | "techSpecs"> & Partial<Pick<Product, "reserved" | "techSpecs">>;

const seeds: Seed[] = [
  {
    sku: "GPU-NV-4090-OC", name: "GeForce RTX 4090 ROG Strix OC", brand: "ASUS Tech Inc.", category: "GPU",
    specs: ["24GB GDDR6X", "PCIe 4.0", "Ada Lovelace"], socket: "PCIe 4.0", cost: 1540, price: 1999.99, reorder: 12,
    ean: "4711081938217", reserved: 4,
    allocations: [{ depot: "main", bin: "02-B04", qty: 28 }, { depot: "retail", bin: "Case #2", qty: 8 }, { depot: "annex", bin: "Rack 09", qty: 6 }],
    techSpecs: [["Graphics Processor", "AD102-300-A1"], ["CUDA Core Array", "16,384 Cores"], ["Memory", "24GB GDDR6X (384-bit)"],
      ["Boost Clock", "2640 MHz (OC Mode)"], ["Thermal Design Power", "450W (Max 600W)"], ["System PSU Rec.", "1000W ATX 3.0"],
      ["Physical Form Factor", "3.57-Slot (357.6 mm)"], ["Display Outputs", "2× HDMI 2.1a, 3× DP 1.4a"]],
  },
  {
    sku: "GPU-NV-4080-SUP", name: "GeForce RTX 4080 Super TUF", brand: "ASUS Tech Inc.", category: "GPU",
    specs: ["16GB GDDR6X", "PCIe 4.0", "Ada Lovelace"], socket: "PCIe 4.0", cost: 905, price: 1099, reorder: 10,
    ean: "4711387412205", allocations: [{ depot: "main", bin: "02-A01", qty: 22 }],
  },
  {
    sku: "GPU-AMD-7900XTX", name: "Radeon RX 7900 XTX Nitro+", brand: "Sapphire", category: "GPU",
    specs: ["24GB GDDR6", "PCIe 4.0", "RDNA 3"], socket: "PCIe 4.0", cost: 760, price: 949, reorder: 8,
    ean: "4895106294112", allocations: [{ depot: "main", bin: "02-B03", qty: 3 }],
  },
  {
    sku: "CPU-AMD-7800X3D", name: "AMD Ryzen 7 7800X3D Processor", brand: "AMD", category: "CPU",
    specs: ["8-Core 16-Thread", "AM5", "96MB 3D V-Cache"], socket: "AM5", cost: 329, price: 449, reorder: 20,
    ean: "0730143314442", reserved: 6, allocations: [{ depot: "main", bin: "02-A02", qty: 64 }, { depot: "annex", bin: "Rack 14", qty: 12 }],
  },
  {
    sku: "CPU-AMD-7950X", name: "AMD Ryzen 9 7950X Processor", brand: "AMD", category: "CPU",
    specs: ["16-Core 32-Thread", "AM5", "5.7GHz Boost"], socket: "AM5", cost: 489, price: 599, reorder: 10,
    ean: "0730143314190", allocations: [{ depot: "main", bin: "02-C02", qty: 0 }],
  },
  {
    sku: "CPU-INT-14900K", name: "Intel Core i9-14900K", brand: "Intel", category: "CPU",
    specs: ["24-Core 32-Thread", "LGA1700", "6.0GHz Boost"], socket: "LGA1700", cost: 455, price: 589, reorder: 12,
    ean: "5032037278546", allocations: [{ depot: "main", bin: "02-A04", qty: 31 }],
  },
  {
    sku: "MB-ASUS-X670E-E", name: "ASUS ROG Crosshair X670E Hero", brand: "ASUS Tech Inc.", category: "Motherboard",
    specs: ["ATX Form Factor", "PCIe 5.0", "WiFi 6E + Dual 2.5G"], socket: "AM5", cost: 519, price: 699, reorder: 6,
    ean: "4711081754862", allocations: [{ depot: "main", bin: "01-B02", qty: 14 }],
  },
  {
    sku: "MB-ASUS-Z790-A", name: "ASUS PRIME Z790-A WiFi", brand: "ASUS Tech Inc.", category: "Motherboard",
    specs: ["ATX Form Factor", "PCIe 5.0", "DDR5 7200"], socket: "LGA1700", cost: 219, price: 289, reorder: 6,
    ean: "4711081889213", allocations: [{ depot: "main", bin: "02-C03", qty: 4 }],
  },
  {
    sku: "RAM-COR-DDR5-64G", name: "Corsair Dominator Titanium RGB", brand: "Corsair", category: "Memory",
    specs: ["64GB (2x32GB)", "DDR5-6000 CL30", "Intel XMP / EXPO"], socket: "DDR5", cost: 199, price: 269, reorder: 15,
    ean: "0840006689201", allocations: [{ depot: "main", bin: "03-A01", qty: 46 }],
  },
  {
    sku: "RAM-CMK-DDR4-32G", name: "Corsair Vengeance LPX DDR4", brand: "Corsair", category: "Memory",
    specs: ["32GB (2x16GB)", "DDR4-3200 CL16", "Intel XMP 2.0"], socket: "DDR4", cost: 58, price: 79, reorder: 10,
    ean: "0843591070966", allocations: [{ depot: "main", bin: "03-C02", qty: 12 }],
  },
  {
    sku: "SSD-SAM-990P-2TB", name: "Samsung 990 PRO PCIe 4.0 NVMe", brand: "Samsung", category: "Storage",
    specs: ["2TB M.2 2280", "7,450 MB/s Read", "Heatsink Model"], socket: "M.2 NVMe", cost: 139, price: 189, reorder: 25,
    ean: "8806094215038", allocations: [{ depot: "main", bin: "01-A12", qty: 180 }],
  },
  {
    sku: "SSD-WD-SN850X-4T", name: "WD Black SN850X NVMe", brand: "Western Digital", category: "Storage",
    specs: ["4TB M.2 2280", "7,300 MB/s Read", "Game Mode 2.0"], socket: "M.2 NVMe", cost: 229, price: 299, reorder: 12,
    ean: "0718037891804", allocations: [{ depot: "main", bin: "01-A04", qty: 9 }],
  },
  {
    sku: "PSU-SEA-1000W-TX", name: "Seasonic PRIME TX-1000 1000W", brand: "Seasonic", category: "PSU",
    specs: ["80+ Titanium", "ATX 3.0 / PCIe 5.0", "12VHPWR"], socket: "ATX 3.0", cost: 289, price: 379, reorder: 8,
    ean: "4711173877953", allocations: [{ depot: "main", bin: "01-C01", qty: 17 }],
  },
  {
    sku: "CL-NZ-X53RGB-24", name: "NZXT Kraken X53 RGB 240mm AIO", brand: "NZXT", category: "Cooling",
    specs: ["240mm Radiator", "AM5 / LGA1700", "RGB Pump Cap"], socket: "Universal", cost: 96, price: 129, reorder: 5,
    ean: "5060301696390", allocations: [{ depot: "main", bin: "01-C04", qty: 7 }],
  },
];

export const seedProducts: Product[] = seeds.map((s) => ({
  reserved: 0,
  techSpecs: [["Brand", s.brand], ["Interface / Socket", s.socket], ...s.specs.map((v, i): [string, string] => [`Spec ${i + 1}`, v])],
  ...s,
  icon: CATEGORY_ICON[s.category],
}));

const warranties = ["May 2027", "Apr 2027", "Mar 2027", "Jan 2028"];
export const seedSerials: Serial[] = seedProducts.flatMap((p, pi) => {
  const prefix = p.sku.split("-").slice(1, 3).join("-");
  return Array.from({ length: p.sku === "GPU-NV-4090-OC" ? 9 : 4 }, (_, i): Serial => {
    const status = (["available", "available", "reserved", "qc", "available", "reserved", "available", "available", "available"] as const)[i]!;
    return {
      sn: `SN-${prefix}-${(88291040 + pi * 977 + i * 13).toString()}`,
      sku: p.sku,
      po: `PO-2024-${884 - (i % 3) * 11}`,
      location: status === "reserved" ? `Staging #0${(i % 3) + 2}` : status === "qc" ? "Tech Bench A" : `Bay ${p.allocations[0]!.bin}`,
      status,
      ref: status === "reserved" ? `Build #${9102 + i}` : undefined,
      warranty: warranties[i % warranties.length]!,
    };
  });
});

const now = Date.now();
const mins = (m: number) => now - m * 60_000;
export const seedMovements: Movement[] = [
  { id: "m1", at: mins(38), kind: "allocate", sku: "GPU-NV-4090-OC", title: "Allocated 2 units for Custom Work Order #1049", detail: "Technician Dave M. reserved serials and staged them into Assembly Bay 3." },
  { id: "m2", at: mins(60 * 21), kind: "inbound", sku: "GPU-NV-4090-OC", title: "Inbound Receipt: 10 units verified", detail: "Checked in under PO-2024-884 from ASUS Direct. Barcodes scanned, slotted to Main Hub Aisle 02-B04." },
  { id: "m3", at: mins(60 * 24 * 5), kind: "transfer", sku: "GPU-NV-4090-OC", title: "Internal Transfer: 4 units to Downtown Retail", detail: "Courier transfer manifest #TR-8819 signed by Marcus Vance. Retail glass case replenished." },
  { id: "m4", at: mins(90), kind: "audit", sku: "CPU-AMD-7800X3D", title: "Cycle count verified: Zone A", detail: "48 of 60 SKUs verified by Marcus T. Variance ±0." },
];

export const seedPOs: PurchaseOrder[] = [
  { id: "PO-2024-1049", bol: "#FX-9921401", vendor: "ASUS Global Direct", desc: "Z790 Apex & ROG Strix 4080 Super", sku: "GPU-NV-4080-SUP", ordered: "Oct 24, 2024", eta: "Today (Door #2)", cost: 42800, expected: 120, received: 118, status: "receiving", handler: "M. Jenkins", bin: "BIN-C-02" },
  { id: "PO-2024-1048", bol: "#1Z9982410", vendor: "AMD Partner Direct", desc: "Ryzen 7 7800X3D & Ryzen 9 CPUs", sku: "CPU-AMD-7800X3D", ordered: "Oct 24, 2024", eta: "2:30 PM", cost: 89250, expected: 250, received: 0, status: "pending", handler: "E. Rostova", bin: "STG-RACK-04" },
  { id: "PO-2024-1044", bol: "#FX-884019", vendor: "Micro Distribution Americas", desc: "Ryzen 9 7950X boxed CPUs", sku: "CPU-AMD-7950X", ordered: "Oct 23, 2024", eta: "Arrived yesterday", cost: 16400, expected: 50, received: 48, status: "discrepancy", handler: "T. Chen", bin: "STG-RACK-02", note: "Shortage: missing 2× 7950X CPUs" },
  { id: "PO-2024-1042", bol: "#WD-991209", vendor: "Western Digital Commercial", desc: "WD Black SN850X 2TB / 4TB NVMe", sku: "SSD-WD-SN850X-4T", ordered: "Oct 23, 2024", eta: "Verified Dock Bay 2", cost: 28950, expected: 180, received: 180, status: "binned", handler: "E. Rostova", bin: "BIN-A-12" },
  { id: "PO-2024-1039", bol: "#NOC-7721", vendor: "Noctua Cooling GmbH", desc: "NH-D15 G2 & NF-A12x25 PWM fans", sku: "CL-NZ-X53RGB-24", ordered: "Oct 22, 2024", eta: "Received & stocked", cost: 17100, expected: 160, received: 160, status: "completed", handler: "M. Jenkins", bin: "BIN-C-04" },
  { id: "PO-2024-1037", bol: "#UPS-55102", vendor: "Corsair Memory BV", desc: "DDR5 Dominator & SF PSUs", sku: "RAM-COR-DDR5-64G", ordered: "Oct 21, 2024", eta: "Tomorrow 4:15 PM", cost: 31200, expected: 310, received: 120, status: "partial", handler: "T. Chen", bin: "BIN-A-01" },
];

export const seedShipments: Shipment[] = [
  { carrier: "FedEx Freight Priority", tracking: "#FX-9921401", supplier: "ASUS Distribution Global", summary: "120 units • Motherboards & RTX 4080 GPUs", state: "unloading", dock: "Dock Door #2 • Bay 4", eta: "Now", poId: "PO-2024-1049", contact: "Auditor: M. Jenkins" },
  { carrier: "UPS Heavy Freight", tracking: "#1Z9982410-FR", supplier: "AMD Partner Direct", summary: "250 units • Ryzen 7000 / 8000 boxed CPUs", state: "scheduled", dock: "Dock Door #1 • Bay 4", eta: "2:30 PM Today", poId: "PO-2024-1048", contact: "Staging: Rack Staging C-04" },
  { carrier: "DHL Express Aviation", tracking: "#DHL-48192-EU", supplier: "Corsair Memory BV", summary: "310 units • DDR5 Dominator & SFX PSUs", state: "enroute", dock: "Air Freight • Flight DA48", eta: "4:15 PM", poId: "PO-2024-1037", contact: "Driver contact assigned (DHL)" },
];

// Rack matrix: aisles 1–3 are general stock, aisle 4 is the secured vault.
const fills: Record<number, number[]> = {
  1: [90, 75, -1, 80, 12, 80, 0, 68, 80, 73, -1, 13],
  2: [80, 90, -1, 75, -1, 77, 15, 70, 70, 84, 0, 80],
  3: [91, 83, 75, 15, 84, -1, 71, 0, 85, 77, -1, 80],
  4: [80, 80, 70, 75, 80, 16, 83, 87, 0, 72, 64, 90],
};
const binSku: Record<string, string> = {
  "02-B04": "GPU-NV-4090-OC", "02-A01": "GPU-NV-4080-SUP", "02-B03": "GPU-AMD-7900XTX", "02-A02": "CPU-AMD-7800X3D",
  "02-C02": "CPU-AMD-7950X", "02-A04": "CPU-INT-14900K", "01-B02": "MB-ASUS-X670E-E", "02-C03": "MB-ASUS-Z790-A",
  "03-A01": "RAM-COR-DDR5-64G", "03-C02": "RAM-CMK-DDR4-32G", "01-A04": "SSD-WD-SN850X-4T", "01-C01": "PSU-SEA-1000W-TX", "01-C04": "CL-NZ-X53RGB-24",
};

export function binState(fill: number, aisle: number): BinState {
  if (fill < 0) return "pick";
  if (fill === 0) return "empty";
  if (fill < 20) return "low";
  return aisle === 4 ? "vault" : "optimal";
}

export const AISLES = [
  { n: 1, label: "Aisle 01 (Cases/PSU)", zone: "Zone B" },
  { n: 2, label: "Aisle 02 (GPU/CPU)", zone: "Zone A" },
  { n: 3, label: "Aisle 03 (Periph/Cable)", zone: "Zone C" },
  { n: 4, label: "Vault 04 (Secured)", zone: "Zone V" },
];

export const seedBins: BinCell[] = Object.entries(fills).flatMap(([a, row]) =>
  row.map((f, i): BinCell => {
    const aisle = Number(a);
    const code = `${"ABC"[Math.floor(i / 4)]}0${(i % 4) + 1}`;
    const id = `0${aisle}-${code}`;
    return { id, aisle, code, fill: Math.max(f, 0) || (f < 0 ? 55 : 0), state: binState(f, aisle), sku: binSku[id], capacity: 40 };
  }),
);

export const seedTasks: CycleTask[] = [
  { id: "T1", zone: "Zone A (CPUs & NVMe SSDs)", due: "Today, 18:00", auditor: "Marcus T.", done: 48, total: 60 },
  { id: "T2", zone: "Memory & SFF Power Supplies", due: "Friday, 16:00", auditor: null, done: 0, total: 42 },
];

export const seedAging: AgingItem[] = [
  { sku: "RAM-CMK-DDR4-32G", name: "Corsair Vengeance LPX DDR4 3200MHz (2×16GB)", bin: "03-C02", days: 184, stock: 12, icon: "sell", rec: "Mark down 15%", action: "Apply Sale" },
  { sku: "MB-ASUS-Z790-A", name: "ASUS PRIME Z790-A (Intel 13th Gen LGA1700)", bin: "02-C03", days: 210, stock: 4, icon: "inventory_2", rec: "Bundle budget build", action: "Create Bundle" },
  { sku: "CL-NZ-X53RGB-24", name: "NZXT Kraken X53 RGB 240mm AIO Cooler", bin: "01-C04", days: 142, stock: 7, icon: "swap_horiz", rec: "Transfer Bay East", action: "Route PO" },
];

export const TURNOVER = [
  { label: "GPU", days: 11.2 }, { label: "CPU", days: 8.6 }, { label: "RAM", days: 14.1 },
  { label: "SSD", days: 9.9 }, { label: "MB", days: 21.4 }, { label: "PSU", days: 18.7 },
];

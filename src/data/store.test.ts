import { expect, test } from "bun:test";
import { initial, onHand, reducer, stockStatus } from "./store";

const product = (s: ReturnType<typeof initial>, sku: string) => s.products.find((p) => p.sku === sku)!;

test("transfer moves units between depots and logs a movement", () => {
  const s0 = initial();
  const s1 = reducer(s0, { type: "transfer", sku: "GPU-NV-4090-OC", from: "main", to: "retail", qty: 5 });
  const p = product(s1, "GPU-NV-4090-OC");
  expect(p.allocations.find((a) => a.depot === "main")!.qty).toBe(23);
  expect(p.allocations.find((a) => a.depot === "retail")!.qty).toBe(13);
  expect(onHand(p)).toBe(onHand(product(s0, "GPU-NV-4090-OC")));
  expect(s1.movements[0]!.kind).toBe("transfer");
});

test("transfer over available quantity is rejected", () => {
  const s1 = reducer(initial(), { type: "transfer", sku: "GPU-AMD-7900XTX", from: "main", to: "retail", qty: 99 });
  expect(product(s1, "GPU-AMD-7900XTX").allocations).toEqual(product(initial(), "GPU-AMD-7900XTX").allocations);
  expect(s1.toasts.at(-1)!.tone).toBe("danger");
});

test("RMA hold quarantines a serial and removes it from sellable stock", () => {
  const s0 = initial();
  const s1 = reducer(s0, { type: "rmaHold", sku: "GPU-NV-4090-OC" });
  expect(onHand(product(s1, "GPU-NV-4090-OC"))).toBe(onHand(product(s0, "GPU-NV-4090-OC")) - 1);
  expect(s1.serials.filter((x) => x.status === "rma")).toHaveLength(1);
});

test("scanning a serial receives it against the PO and rejects duplicates", () => {
  let s = reducer(initial(), { type: "scan", poId: "PO-2024-1049", sn: "SN-TEST-0001" });
  expect(s.pos.find((p) => p.id === "PO-2024-1049")!.received).toBe(119);
  expect(onHand(product(s, "GPU-NV-4080-SUP"))).toBe(23);
  s = reducer(s, { type: "scan", poId: "PO-2024-1049", sn: "SN-TEST-0001" });
  expect(s.pos.find((p) => p.id === "PO-2024-1049")!.received).toBe(119);
  s = reducer(s, { type: "scan", poId: "PO-2024-1049", sn: "SN-TEST-0002" });
  expect(s.pos.find((p) => p.id === "PO-2024-1049")!.status).toBe("completed");
});

test("stock status follows reorder thresholds", () => {
  const s = initial();
  expect(stockStatus(product(s, "CPU-AMD-7950X"))).toBe("out");
  expect(stockStatus(product(s, "GPU-AMD-7900XTX"))).toBe("low");
  expect(stockStatus(product(s, "GPU-NV-4090-OC"))).toBe("in");
});

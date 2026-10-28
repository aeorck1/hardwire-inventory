import { useState } from "react";
import { CATEGORIES, CATEGORY_ICON, DEPOTS } from "../data/seed";
import { useStore } from "../data/store";
import { Button, Field, Modal, inputCls } from "./ui";
const depotIds = Object.keys(DEPOTS);
export function TransferDialog({ product, open, onClose }) {
  const { dispatch } = useStore();
  const firstStocked = product.allocations.find((a) => a.qty > 0)?.depot ?? "main";
  const [from, setFrom] = useState(firstStocked);
  const [to, setTo] = useState(firstStocked === "retail" ? "main" : "retail");
  const [qty, setQty] = useState(1);
  const available = product.allocations.find((a) => a.depot === from)?.qty ?? 0;
  const submit = (e) => {
    e.preventDefault();
    dispatch({ type: "transfer", sku: product.sku, from, to, qty });
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Transfer Bin Location"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            icon="swap_horiz"
            type="submit"
            form="transfer-form"
            disabled={from === to || qty < 1 || qty > available}
          >
            Transfer {qty} units
          </Button>
        </>
      }
    >
      <form id="transfer-form" onSubmit={submit} className="space-y-4">
        <p className="label-md text-blue-700">{product.sku}</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From depot">
            <select className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)}>
              {depotIds.map((d) => (
                <option key={d} value={d}>
                  {DEPOTS[d].name} ({product.allocations.find((a) => a.depot === d)?.qty ?? 0})
                </option>
              ))}
            </select>
          </Field>
          <Field label="To depot">
            <select className={inputCls} value={to} onChange={(e) => setTo(e.target.value)}>
              {depotIds.map((d) => (
                <option key={d} value={d} disabled={d === from}>
                  {DEPOTS[d].name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label={`Quantity (max ${available})`}>
          <input
            type="number"
            min={1}
            max={available}
            className={`${inputCls} font-mono`}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
          />
        </Field>
      </form>
    </Modal>
  );
}
export function AdjustDialog({ product, open, onClose }) {
  const { dispatch } = useStore();
  const [depot, setDepot] = useState("main");
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState("Cycle count correction");
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Stock Adjustment"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={delta === 0}
            onClick={() => {
              dispatch({ type: "adjust", sku: product.sku, depot, delta, reason });
              onClose();
            }}
          >
            Apply adjustment
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Depot">
          <select className={inputCls} value={depot} onChange={(e) => setDepot(e.target.value)}>
            {depotIds.map((d) => (
              <option key={d} value={d}>
                {DEPOTS[d].name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Delta (±units)">
          <input type="number" className={`${inputCls} font-mono`} value={delta} onChange={(e) => setDelta(Number(e.target.value))} />
        </Field>
      </div>
      <Field label="Reason">
        <input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
    </Modal>
  );
}
export function AddSkuDialog({ open, onClose }) {
  const { state, dispatch } = useStore();
  const [f, setF] = useState({ sku: "", name: "", brand: "", category: "GPU", s1: "", s2: "", s3: "", cost: 0, price: 0, qty: 0, bin: "" });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const sku = f.sku.trim().toUpperCase();
  const duplicate = state.products.some((p) => p.sku === sku);
  const valid = /^[A-Z0-9-]{4,}$/.test(sku) && !duplicate && f.name.trim() && f.price > 0;
  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    dispatch({
      type: "addProduct",
      product: {
        sku,
        name: f.name.trim(),
        brand: f.brand.trim() || "Unbranded",
        category: f.category,
        icon: CATEGORY_ICON[f.category],
        specs: [f.s1 || "—", f.s2 || "—", f.s3 || "—"],
        socket: f.s2 || "—",
        cost: f.cost,
        price: f.price,
        reorder: 5,
        ean: "",
        reserved: 0,
        allocations: [{ depot: "main", bin: f.bin || "Unassigned", qty: f.qty }],
        techSpecs: [
          ["Brand", f.brand || "—"],
          ["Spec 1", f.s1 || "—"],
          ["Spec 2", f.s2 || "—"],
          ["Spec 3", f.s3 || "—"],
        ],
      },
    });
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add New Hardware SKU"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="sku-form" icon="add_box" disabled={!valid}>
            Register SKU
          </Button>
        </>
      }
    >
      <form id="sku-form" onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="SKU / Monospace ID">
          <input
            required
            className={`${inputCls} font-mono uppercase`}
            placeholder="GPU-NV-5090-FE"
            value={f.sku}
            onChange={(e) => set("sku", e.target.value)}
          />
          {duplicate && <span className="mt-1 block text-body-sm text-red-600">SKU already exists</span>}
        </Field>
        <Field label="Class">
          <select className={inputCls} value={f.category} onChange={(e) => set("category", e.target.value)}>
            {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        <div className="col-span-2">
          <Field label="Product name">
            <input required className={inputCls} value={f.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
        </div>
        <Field label="Brand / Vendor">
          <input className={inputCls} value={f.brand} onChange={(e) => set("brand", e.target.value)} />
        </Field>
        <Field label="Bin">
          <input className={`${inputCls} font-mono`} placeholder="02-A03" value={f.bin} onChange={(e) => set("bin", e.target.value)} />
        </Field>
        <Field label="Spec 1">
          <input className={`${inputCls} font-mono`} value={f.s1} onChange={(e) => set("s1", e.target.value)} />
        </Field>
        <Field label="Socket / Bus">
          <input className={`${inputCls} font-mono`} value={f.s2} onChange={(e) => set("s2", e.target.value)} />
        </Field>
        <Field label="Unit cost">
          <input
            type="number"
            min={0}
            className={`${inputCls} font-mono`}
            value={f.cost}
            onChange={(e) => set("cost", Number(e.target.value))}
          />
        </Field>
        <Field label="MSRP">
          <input
            type="number"
            min={0}
            className={`${inputCls} font-mono`}
            value={f.price}
            onChange={(e) => set("price", Number(e.target.value))}
          />
        </Field>
        <Field label="Opening quantity">
          <input
            type="number"
            min={0}
            className={`${inputCls} font-mono`}
            value={f.qty}
            onChange={(e) => set("qty", Number(e.target.value))}
          />
        </Field>
        <Field label="Spec 3">
          <input className={`${inputCls} font-mono`} value={f.s3} onChange={(e) => set("s3", e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

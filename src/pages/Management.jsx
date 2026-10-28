import { Link } from "react-router-dom";
import { useStore } from "../data/store";
import { MovementList } from "./Ledger";
import { BinTag, Button, Card, CardHeader, Crumbs, Empty, PageHeader, Pill, money } from "../components/ui";
export function Suppliers() {
  const { state } = useStore();
  const vendors = Object.values(
    state.pos.reduce((acc, p) => {
      const v = (acc[p.vendor] ??= { name: p.vendor, pos: 0, spend: 0, open: 0, flagged: 0 });
      v.pos++;
      v.spend += p.cost;
      if (p.received < p.expected) v.open++;
      if (p.status === "discrepancy") v.flagged++;
      return acc;
    }, {}),
  ).sort((a, b) => b.spend - a.spend);
  return (
    <>
      <PageHeader
        crumbs={<Crumbs items={[{ label: "Management", to: "/suppliers" }, { label: "Suppliers & Vendors" }]} />}
        title="Suppliers & Vendors"
        sub="Vendor scorecard derived from purchase order history."
      />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="border-b border-slate-300 bg-canvas text-left label-sm uppercase text-slate-500">
              <th className="px-5 py-3 font-medium">Vendor</th>
              <th className="px-3 py-3 text-right font-medium">POs</th>
              <th className="px-3 py-3 text-right font-medium">Open</th>
              <th className="px-3 py-3 text-right font-medium">Total Spend</th>
              <th className="px-5 py-3 font-medium">Health</th>
            </tr>
          </thead>
          <tbody>
            {vendors.map((v) => (
              <tr key={v.name} className="h-10 border-b border-slate-200 hover:bg-slate-100">
                <td className="px-5 py-3 font-medium">{v.name}</td>
                <td className="px-3 py-3 text-right data-tabular">{v.pos}</td>
                <td className="px-3 py-3 text-right data-tabular">{v.open}</td>
                <td className="px-3 py-3 text-right data-tabular">{money(v.spend, 0)}</td>
                <td className="px-5 py-3">
                  {v.flagged ? <Pill tone="danger">{v.flagged} discrepancy</Pill> : <Pill tone="ok">Verified</Pill>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
export function Rma() {
  const { state } = useStore();
  const held = state.serials.filter((s) => s.status === "rma");
  const flagged = state.pos.filter((p) => p.status === "discrepancy");
  return (
    <>
      <PageHeader
        crumbs={<Crumbs items={[{ label: "Management", to: "/rma" }, { label: "RMA & Returns" }]} />}
        title="RMA & Returns"
        sub="Units in quarantine and inbound discrepancies awaiting vendor claims."
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card className="pb-2">
          <CardHeader icon="assignment_return" title="Quarantined Serials" right={<Pill tone="danger">{held.length} held</Pill>} />
          <ul className="mt-3 divide-y divide-slate-200">
            {held.map((s) => (
              <li key={s.sn} className="flex items-center justify-between gap-3 px-5 py-3">
                <div>
                  <p className="data-tabular">{s.sn}</p>
                  <Link to={`/ledger/${s.sku}`} className="label-sm text-blue-600 hover:underline">
                    {s.sku}
                  </Link>
                </div>
                <BinTag>{s.location}</BinTag>
              </li>
            ))}
          </ul>
          {held.length === 0 && <Empty icon="verified" text="No units on RMA hold. Use “Mark RMA Hold” in the catalog or ledger." />}
        </Card>
        <Card className="pb-2">
          <CardHeader
            icon="report_problem"
            title="Inbound Discrepancies"
            right={
              <Link to="/inbound">
                <Pill tone="info" dot={false}>
                  Inbound dock →
                </Pill>
              </Link>
            }
          />
          <ul className="mt-3 divide-y divide-slate-200">
            {flagged.map((p) => (
              <li key={p.id} className="px-5 py-3">
                <p className="label-md text-blue-700">
                  {p.id} · {p.vendor}
                </p>
                <p className="text-body-sm text-red-600">{p.note}</p>
              </li>
            ))}
          </ul>
          {flagged.length === 0 && <Empty icon="verified" text="No flagged purchase orders." />}
        </Card>
      </div>
    </>
  );
}
export function Settings() {
  const { state, dispatch } = useStore();
  return (
    <>
      <PageHeader
        crumbs={<Crumbs items={[{ label: "Management", to: "/settings" }, { label: "Settings" }]} />}
        title="Settings & Audit Log"
      />
      <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="text-headline-sm">Demo data</h2>
          <p className="text-body-md text-slate-600">
            State is persisted in this browser. Reset restores the seeded catalog, POs and bin map.
          </p>
        </div>
        <Button
          variant="destructive"
          icon="restart_alt"
          onClick={() => confirm("Reset all inventory data to the seeded demo state?") && dispatch({ type: "reset" })}
        >
          Reset demo data
        </Button>
      </Card>
      <Card>
        <CardHeader
          icon="receipt_long"
          title="Full Audit Log"
          right={<span className="label-sm text-slate-500">{state.movements.length} entries</span>}
        />
        <MovementList items={state.movements} />
      </Card>
    </>
  );
}

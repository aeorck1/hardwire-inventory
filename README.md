# HardWire — Core Inventory

React (plain JavaScript / JSX) implementation of the Stitch designs in `../stitch_hardwire_hardware_inventory_manager`, following the
**HardWire Modern Precision** design system (`hardwire_modern_precision/DESIGN.md`). Runs entirely on Bun:
`Bun.serve` HTML imports for dev, `Bun.build` + `bun-plugin-tailwind` for production.

```sh
bun install
bun run dev        # http://localhost:3000 (hot reload)
bun test           # reducer/business-logic tests
bun run build      # static bundle in ./dist
bun run start      # serve in production mode
```

## Screens

| Route | Design source |
| --- | --- |
| `/catalog` | `inventory_master_catalog` — filters, category tabs, CSV export, depot inspection, transfers, RMA hold, new SKU |
| `/ledger/:sku` | `item_ledger_serial_tracking` — serial table, movement log, stock adjust, valuation |
| `/inbound` | `inbound_shipments_purchase_orders` — PO ledger, dock scanner (simulate / manual key-in), new PO |
| `/bins` | `warehouse_bin_map_audit` — interactive rack matrix, cycle-count tasks, aging recommendations |
| `/suppliers`, `/rma`, `/settings` | Derived views + full audit log and demo-data reset |

Ctrl/⌘ K focuses global search: an exact SKU, EAN or serial opens its ledger, and any other text filters the catalog.

## Structure

- `src/styles.css`: design tokens (`@theme`: type scale, elevation levels, surfaces) and mono `label-*` / `data-tabular` utilities.
- `src/components/ui.jsx`: primitives that encode the component specs (buttons, status pills, bin tags, cards, modal, pager).
- `src/data/store.jsx`: a single reducer for all inventory mutations, persisted to `localStorage`. To connect a real
  backend, replace the dispatch calls with API calls, or add `/api/*` routes to `src/server.js`.
- `src/data/seed.js`: demo catalog, serials, POs, bin map.

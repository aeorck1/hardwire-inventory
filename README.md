# Godwin Hardwire — Core Inventory

React (plain JavaScript / JSX) implementation of the Stitch designs in `../stitch_hardwire_hardware_inventory_manager`, following the
**HardWire Modern Precision** design system (`hardwire_modern_precision/DESIGN.md`). Runs entirely on Bun:
`Bun.serve` HTML imports for dev, `Bun.build` + `bun-plugin-tailwind` for production.

```sh
bun install
bun run dev        # http://localhost:3000 (hot reload)
bun test           # reducer/business-logic tests
bun run build      # static bundle in ./dist
bun run start      # serve ./dist in production mode (run `bun run build` first)
```

## Demo login

| Role | Email | Password |
| --- | --- | --- |
| Inventory Lead | `elena@hardwire.io` | `hardwire123` |
| Floor Auditor | `marcus@hardwire.io` | `auditor123` |

The login screen also lists these accounts, and you can click one to fill the form. The login is a **client-side gate only**,
defined in `src/data/auth.jsx`. The credentials are part of the JS bundle, so it keeps casual visitors out of the demo but does not
protect anything. Before the app holds real data, move authentication to the server (for example a `/api/login` route in `src/server.js` with
an HTTP-only session cookie).

## Deploy to Render

The repo includes a `Dockerfile` (based on `oven/bun:1.4.3`) and a `render.yaml` Blueprint.

1. Push this folder to a GitHub/GitLab repo, with `hardwire/` as the repository root.
2. In Render, choose **New → Blueprint** and select the repo. Render reads `render.yaml` and creates the `hardwire` web service.
3. Render builds the image (tests run during the build) and starts `bun src/server.js` on the `PORT` it assigns. The health check
   is `GET /healthz`.

To use a plain web service instead of a Blueprint, pick **Docker** as the runtime. No environment variables are required.
On the free plan, the service sleeps after inactivity, so the first request after idle takes a few seconds.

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

## Credits

The login screen photo (`src/assets/auth-hero.jpg`, cropped) is
[Atari 7800 motherboard close-up](https://commons.wikimedia.org/wiki/File:Atari-7800-Motherboard-Euro-wRGB-Closeup2.jpg)
by Evan-Amos, released into the **public domain**, so no attribution is required. To use your own photo, replace that file
with any image; it is shown with `object-cover` under a navy overlay.

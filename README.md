# AriArian — Asset Lifecycle Management

Interactive, high-fidelity prototype of **AriArian**, asset lifecycle management for DOST and
partner agencies: registry, custodianship, maintenance triage, and COA-compliant property forms.

Built from the **Final Prototype** page of the Figma file
[`rvlu1upwT2GPqYT3ZKlP3k`](https://www.figma.com/design/rvlu1upwT2GPqYT3ZKlP3k/AriArian---Asset-Lifecycle-Management-System?node-id=4773-1311)
(`4773:1311`) — the approved Version 2 screens plus the Selected Direction record layout, wired as working software
rather than linked frames.

Next.js 16 (App Router) · React 19 · Tailwind v4 · Motion · deployed on Vercel.

**Live:** https://ariarian.vercel.app — sign in with any password as `m.bergancia@dost.gov.ph` (admin) or `juandelacruz@dost.gov.ph` (custodian).

---

## What works

| Area | Figma | In the prototype |
|---|---|---|
| Dashboard | `4773:1312` | Live KPIs, four analytic cards; each card **morphs into its drill-down** (shared-layout animation) |
| Drill-downs | `4773:1733` `4773:1772` `4773:1811` `4773:1850` | Agency split, health donut, attention monitor, warranty chart + filterable breakdown table |
| Asset Registry | `4773:1889` (+ Empty `4773:4704`, No Results `4773:5002`, Loading `4773:5300`) | Record table with Category / Status choices, paging, page valuation; a row opens the **split view** panel (kept in code; retired in Figma at `4773:2045`), *View full record* opens the drawer (admin) or the **read-only record** `4773:2360` (custodian); loading, empty and no-results states |
| Asset Details | `4773:3492` | Drawer with Overview / Service / Value / Documents tabs, generated QR + barcode label |
| Transfer Asset | `4773:4040` `4773:4374` | Custodian swap animation, searchable staff picker, writes audit + notification |
| Employees | `4773:5708` `4773:5986` `4773:6174` `4773:6400` | Active / On Leave / Clearance / All, KPI cards, bulk bar, employee drawer |
| Maintenance | `4773:7115` `4773:7401` | KPI strip, List ↔ Board toggle, **drag cards between stages**, new / edit / cancel work orders with undo |
| Resolve Issue | `4773:7887` `4773:7970` | Move to storage / Return to service; the first Canon iR2630 confirm hits **Refresh before resolving** — refresh loads the new custodian and keeps the draft |
| Audit Log | `4773:8059` | Asset **registrations only**, grouped by year with the registering officer; new registrations land here as *Just now*. Transfers, repairs and status changes are not inferred into it |
| Financial Reports | `4773:8166` | Category / department / date filters recompute every figure; animated line chart |
| Notifications, Settings | `4773:8362` `4773:8947` `4773:9477` `4773:10003` | Filterable panel, mark-as-read; settings tabs with save states |
| Sign in | `4809:12942` `4809:13030` `4809:13118` `4809:13273` `4809:13407` | Log In, Request Access, Forgot Password / Reset Link Sent / Request Sent modals |
| Asset modals | `4829:20566` `4773:2402` `4773:2940` `4809:9468` `4809:9094` `4809:9293` | Figma Add / Edit / View Asset, Delete → Successfully Deleted |
| Popups | Popovers section `4809:7679` | Sort, filter, export (Excel/CSV/PDF), department, calendar |
| Permission denied | `4773:10543` | Switch to the custodian role — Financial Reports and Export are restricted |
| Physical Count | `4773:8205` `4773:8252` `4773:8314` | Phone flow (full-screen below `md`, no sidebar): scan or type a tag → confirm condition → count review and RPCPPE submission |
| PAR / ICS | `4594:1024` `4596:1014` | Generated from live custody data; ₱50,000 threshold splits PAR and ICS; printable |

**Prototype controls** live behind the profile card (bottom-left): switch role, preview the empty
registry, jump to the physical count review, reset demo data. State persists in `localStorage`.

## Numbers are computed, not typed

The seed (`lib/seed.ts`) writes the rows visible in Figma by hand and generates the rest of the
72 assets and 48 staff under the constraints the design's headline figures imply. Every KPI is
then derived in `lib/selectors.ts`, so the first paint reproduces the design — ₱14,948,500 portfolio,
22 open work orders, 36 critical, 62/10 warranty split, Juan Dela Cruz accountable for ₱489,045,
₱742,300 repair spend YTD — and every action moves those numbers consistently across screens.

## Motion

One curve for everything — `cubic-bezier(0.32, 0.72, 0, 1)` — with the vault's durations:
120ms hover · 200ms state · 240ms page · 260ms overlay. Every overlay closes on `Escape`.
`prefers-reduced-motion` is respected.

## Run

```bash
npm install
npm run dev
```

`supabase/` holds the v1 reference schema; the prototype runs entirely client-side.

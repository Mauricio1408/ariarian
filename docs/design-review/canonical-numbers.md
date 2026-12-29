# Canonical numbers (seed, as of Mar 14, 2026)

Code is the source of truth. Every figure below is computed from `buildSeed()` by
`lib/selectors.ts` (`overview`) and `lib/dashboard-metrics.ts`. Figma and the Notion
case study get updated to match these values, not the other way round.

Regenerate: run the selectors against `buildSeed()` (see `lib/dashboard-metrics.test.ts`).

## Portfolio

| Figure | Value | Source |
|---|---|---|
| Assets | 72 | `seed.assets.length` |
| Employees | 48 | `seed.employees.length` |
| Work orders | 39 | `seed.workOrders.length` |
| Portfolio value | ₱14,948,500 | `overview().total` |
| Added this quarter | ₱1,950,000 | `overview().addedThisQuarter` |
| Warranties lapsing in 2026 | 14 | `overview().lapsingThisYear` |

## Maintenance

| Figure | Value | Source |
|---|---|---|
| Open work orders | 22 | `overview().needsTriage` |
| Reported (awaiting triage) | 12 | `overview().reported` |
| In repair | 10 | `overview().inRepair` |
| Overdue | 3 | `overview().overdue` |
| Triaged this week | 6 | `overview().triageThisWeek` |

## Attention monitor (Damaged)

| Figure | Value | Was (hard-coded / Figma) |
|---|---|---|
| Damaged assets | 29 | 29 |
| Value at risk | ₱5,973,255 | ₱3,412,600 in Figma + Notion |
| Damaged since Feb 14 | ▲ 5 | ▲ 4 |
| Reported this quarter | 10 | 12 |
| Awaiting decision | 27 | computed already |

## Asset health

| Card | Assets | Progress | Stats |
|---|---|---|---|
| Poor | 36 | 11 of 36 actioned | Queued 6 • In repair 5 • Not yet actioned 25 |
| Fair | 27 | 4 of 27 serviced this year | Open work orders 9 • Overdue 0 • Avg age 5.0 yrs |
| Excellent | 9 | 9 of 9 audited in 2026 | Due for audit 0 • Under warranty 8 • Avg age 4.4 yrs |

- Critical needs (Poor): **36**, with **14** having a work order reported since Feb 14 (was hard-coded 4).
- Fair stats changed label: "Due this quarter 9" (invented) became "Open work orders".

## Agency movement

- Transfers since Dec 14: **0**. The seed has no `Transferred` audit entries in that window,
  so the card shows its empty state. The old card showed 7 transfers and a fake per-agency
  +/- list. To show movement, add real transfer entries to the seed rather than literals.

## Sync status (2026-12-06)

- [x] Figma Attention Monitor `4773:1811`: value at risk, ▲ 5, reported 10, awaiting 27; recent list re-ordered to code (names, serials, dates, values, thumbnails).
- [x] Figma Asset Health `4773:1772`: Poor/Fair/Excellent stats, progress labels and bar widths; lists match code (extra rows hidden, thumbnails swapped).
- [x] Figma Agency Split `4773:1733`: value-by-agency rows and bars; Movement card shows the 0-transfer empty state (fake rows hidden, not deleted).
- [x] Figma Financial Reports `4773:8166` (2026-12-07): KPI cards, depreciation card (₱124,420, ₱5,793,765, 1 asset, 39% bar), category and office tables match code; the Figma-only "Asset Valuation Ledger" table `4850:11903` is hidden, not deleted.
- [x] Figma Dashboard `4773:1312` (2026-12-20): new KPI strip and Needs attention card match code (72, ₱9.15M, 22, 62; 3 / 12 / 27 / 14); the old KPI row and greeting are hidden, not deleted.
- [x] Figma Dashboard `4773:1312` (2026-12-20, widgets): two-column cards, new top bar and Customize match code (72, ₱9.15M, 22, 62 of 72; 3 / 12 / 27 / 14; 7 categories incl. Essentials); old KPI strip, tiles and category cards hidden, not deleted.
- [x] Figma (2026-12-23): KPI Link Cards `4880:16423` on Dashboard `4773:1312` match code (72, ₱9.15M of ₱14.9M, 22 = 12 to triage + 10 in repair, 62 of 72); Resolution Choice `4880:24227` in Resolve issue `4773:7938`; flush sidebar with divider and white pages on every desktop frame. Old layers hidden, not deleted.
- [x] Figma (2026-12-25): Audit Log `4773:8059`, registry pop-ups and empty / no-results / loading states, Maintenance list `4773:7401` and board `4773:7115`, Resolve and Save Conflict backgrounds, and Employees tabs, table and people match the app. Old layers hidden, not deleted.
- [x] Notion case study: Attention Monitor values, financial figures (book value, accumulated, monthly depreciation) and the category table.

Still differs (not computed by code, left as is): the Attention Monitor's Maintenance / Standby / In Use /
Decommissioned detail cards exist only in Figma; Notion's TCO ₱16,314,900 and "46 days average" idle time.

## Finance and categories (seed)

| Figure | Value |
|---|---|
| Book value | ₱9,154,735 (accumulated ₱5,793,765) |
| Monthly depreciation | ₱124,420 (1 asset fully depreciated) |
| Categories | Vehicles 3 ₱5,850,000 · Hardware 24 ₱3,180,000 · Others 8 ₱2,510,000 · Office 14 ₱1,486,500 · Appliances 8 ₱968,000 · Software 9 ₱702,000 · Essentials 6 ₱252,000 |
| Operational value | Damaged ₱5,973,255 · Maintenance ₱4,665,150 · In Use ₱3,642,495 · Standby ₱667,600 |

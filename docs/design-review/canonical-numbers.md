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
| Needs triage (open orders) | 22 | `overview().needsTriage` |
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

## Update checklist (Task 6, needs Mauricio's OK)

- [ ] Figma Attention Monitor `4773:1811`: value at risk, ▲ 5, reported 10.
- [ ] Figma Asset Health `4773:1772`: Poor/Fair/Excellent stats and progress labels above.
- [ ] Figma Agency Split `4773:1733`: Movement card (empty state or seeded transfers).
- [ ] Notion case study: value at risk ₱5,973,255 and any quoted dashboard figure.

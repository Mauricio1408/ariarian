# AriArian: design, motion, parity and case-study review

Reviewed 2026-12-05 against:
- **Figma:** `rvlu1upwT2GPqYT3ZKlP3k`, page **Final Prototype** (`4773:1311`). The Retired section was excluded.
- **Code:** `main` @ `46bf237`. Logged-in screens were checked on local dev (`npm run dev`) with the demo admin account. The deployed site (https://ariarian.vercel.app) was only checked for its public screens (sign-in, request access), because it sits behind the demo login.
- **Case study:** Notion "DOST AriArian", last edited 2026-11-18.
- **Code audit:** a second-opinion sweep of motion and a11y by agy (`gemini-4-neon-high`). I spot-checked every P0 in the source before including it.

Screenshots:
- `shots/figma/`: 32 Final Prototype frames.
- `shots/local/`: the local build.
- `shots/live/`: the deployed public pages.

Files with `countup-midflight` in the name caught a count-up animation part-way through. The browser pane throttles animation frames, so those numbers are **not** bugs.

---

## TL;DR

**Where it stands:** the coded product is strong, and in several places **ahead of Figma**. The things holding it back are claims that don't survive inspection:
1. The case study says "one truth", but the figures differ between Figma, code and Notion.
2. The case study describes a disciplined motion system, but the code has no reduced-motion support and hard-codes durations and easings.
3. Accessibility is solid on the surface but hollow underneath: no focus trap, nested interactive elements, and a drag-only board.
4. The case study is thorough but reads like a spec. It doesn't sell you as a *design engineer* yet.

**Top 5 fixes, in order:**

| # | Fix | Where | Effort |
|---|---|---|---|
| 1 | Reconcile the dataset numbers across Figma, code and Notion, and delete the magic offsets | `components/dashboard/drilldowns.tsx:76,131,137,139`, Figma drill-downs | M |
| 2 | Add real reduced-motion support: `<MotionConfig reducedMotion="user">`, and wire the Settings toggle to it | `app/layout.tsx`, `components/shell/settings-modal.tsx:227` | S |
| 3 | Add a focus trap, initial focus and focus return to Modal and Drawer | `components/ui/overlay.tsx:61-116` | S |
| 4 | Give the board a keyboard "Move stage" alternative, and fix the nested button in registry rows | `components/maintenance/board.tsx:106`, `app/(app)/assets/page.tsx:152,175` | M |
| 5 | Rebuild the case study around visuals and the engineering story (see §5) | Notion | M |

---

## 1. Parity scorecard: Final Prototype vs code

Legend: ✅ match · 🟡 minor drift · 🟠 major drift · 🔵 code ahead of Figma (update Figma) · ⚪ Figma captured, not compared side by side this pass.

| Frame | Figma ID | Route / component | Status | Top issue |
|---|---|---|---|---|
| Dashboard | `4773:1312` | `/` | 🟡 | KPI delta "▲ 6 this week" vs Figma "▲ 2 this week". The donut centre reads "9 excellent" by default (Figma: "72 assets"). The Poor ring is a pastel coral vs a saturated red in Figma. Code adds a **Physical Count** nav item that no Figma frame has. |
| Drill: Agency Split | `4773:1733` | `/?view=split` | 🟠 | "Value held by agency" lists **DA ₱3,646,400 / SEI ₱2,989,045 / DPWH ₱2,437,550**. Figma lists **SEI ₱2,610,000 / DOST ₱2,120,000 / DepEd ₱1,980,000 / DA ₱1,890,000**. The subtitle promises "top three **and DOST**", but the code doesn't pin DOST. |
| Drill: Asset Health | `4773:1772` | `/?view=health` | 🟡 | Layout matches. Same donut-centre difference. The card stats are partly hard-coded (see §3). |
| Drill: Attention Monitor | `4773:1811` | `/?view=attention` | 🟠 | Damaged "value at risk" is **₱5,973,255** in code vs **₱3,412,600** in Figma *and in the case study*. "Awaiting decision" is 27 vs 9. The "most recently reported" list differs (Figma starts with Acer Aspire, Mar 12; code with Brother DCP, Feb 7). |
| Drill: Warranty | `4773:1850` | `/?view=warranty` | ⚪ | Text check only: the year bars (14·12·11·8·7·6·4) match. |
| Asset Registry | `4773:1889` | `/assets` | ✅ | Same rows, chips and footer. There is a fake 650 ms skeleton on every visit and 420 ms on every filter (`assets/page.tsx:68-69`). |
| Read-only record modal | `4773:2214` | none | 🟠 | In Figma, "View →" opens a read-only **modal**. In code it opens the **4-tab drawer** (`?asset=`). Pick one flow and retire the other frame. |
| Asset Details Drawer | `4773:3492` | `asset-drawer.tsx` | 🔵 | Matches. Code adds **Dispose** and drops the expand icon. The Figma backdrop shows a *stale V2 registry* (checkbox column, coloured category chips). |
| Transfer | `4773:4040` | `transfer-modal.tsx` | ✅ | Near pixel match. |
| Transfer recorded / Add / Edit / Status-cleared / Delete | `4773:4374` `2402` `2940` `4809:9468` `9094` `9293` | `asset-form-modal.tsx` | ⚪ | Not opened this pass. |
| Registry Empty / No results / Loading | `4773:4704` `5002` `5300` | `/assets` | ⚪ | The loading state was seen live (skeleton OK). Empty and No results weren't forced. |
| Permission denied | `4773:10543` | `/restricted` | ⚪ | Not compared. |
| Employees (Active) | `4773:5708` | `/employees` | ✅ | KPIs land on 48 / 41 / 6 / 3. The Figma Transfer backdrop says "1-6 of 44", which is fine (Active tab). |
| Employees On Leave / Clearance / All, Drawer, Register, PAR, ICS | `4773:5986` `6174` `6400` `6718` `4809:10014` `10331` `10895` | `components/employees/*`, `/forms/[id]` | ⚪ | PAR/ICS are wired from the drawer (`employee-drawer.tsx:36`). |
| Maintenance Board | `4773:7115` | `/maintenance` | 🟡 | Code opens on **List** by default. The title is "Maintenance Queue" vs "Maintenance" on the Figma board. The filters are Problem/Priority vs Office/Priority/Technician. "▲ 5 this week" and "avg. 10.8 days" vs Figma "▲ 2" and "6.4". |
| Maintenance List | `4773:7401` | `/maintenance` | 🔵 | **The Figma frame is stale**: checkbox column, four icon actions per row (including trash), no KPI strip. It also drops the Epson row that the Figma board shows. Code is better, so update Figma. |
| Resolve Issue | `4773:7887` | `resolve-modal.tsx` | 🟠 | Code uses the "icon above radio label" card variant, with the description sitting *under* the card. Figma uses the row variant with the radio on the right and "Return to service" preselected. |
| Save Conflict | `4773:7970` | `resolve-modal.tsx` | ✅ | Excellent match. |
| Audit Log | `4773:8059` | `/audit-log` | ✅ | Matches. See the concept issue in §2. |
| Financial Reports | `4773:8166` | `/financial-reports` | ⚪ | Figures match the case study (₱14.9M, ₱9.1M, ₱16.3M, ₱124.5K). A visual pass was blocked by pane throttling. |
| Physical Count Scan | `4773:8205` | `/physical-count` | 🟡 | Hint copy reads **DOST-CAT-NNN** (code, correct for tags) vs **DOST-YYYY-NNNN** (Figma, which is the *record ID* format). Update Figma. The flashlight icon differs. |
| Physical Count Confirm / Complete | `4773:8252` `8314` | `/physical-count` | ⚪ | |
| Notifications / Settings ×3 | `4773:8362` `8947` `9477` `10003` | `components/shell/*` | ⚪ | The Settings "Interface motion" toggle is not wired (§3). |
| Sign in | `4809:12942` | `/login` (deployed) | ✅ | Matches. Deployed adds a demo hint and a visible focus ring, both good. |
| Request access / Forgot / Reset sent / Request sent | `4809:13030` `13118` `13273` `13407` | `/request-access`, `/login` | ⚪ | The deployed request-access page was captured in `shots/live/`. |
| Popovers section | `4809:7679` | `components/ui/popups.tsx` | ⚪ | |

**Coverage:** 13 of ~55 frames were compared side by side, 2 by text, and the rest are captured or listed only. The ⚪ rows are the next pass.

### Figma housekeeping
- **The README's Figma map is stale.** Its IDs point to Draft and Selected Direction nodes (`4677:*`, `4666:*`, `4571:*`, `1601:*`) instead of Final Prototype (`4773:*`, `4809:*`). Swap in the IDs from this table.
- **Figma is inconsistent with itself.** The Registry and Audit Log frames use solid sidebar dividers and no Maintenance badge, while the Dashboard and drill-down frames use dashed dividers and a "12" badge. Several overlay backdrops (drawer, transfer, resolve) are old V2 screens.
- **Add Physical Count to the Figma sidebar.** Code has it; Figma doesn't.
- **Category chips use semantic red.** "Hardware" is a red chip in the Figma drawer, transfer and record frames. That breaks your own rule that "semantic colour never doubles as accent".
- **Casing:** Figma uses "New Work Order", "Add Employee" and "Add asset"; code uses "New work order". Pick sentence case everywhere.

---

## 2. Design critique

### What's working
- **The information hierarchy is the real win.** "22 assets need triage today" as the H1, cards that each answer one question, and an action at the end of every status card. This is the best part of the product.
- **The save-conflict modal** names who, what and when, keeps your draft, and disables Confirm until you refresh. It's portfolio-grade, and it matches Figma exactly.
- **Transfer** shows accountable value before and after for both custodians. That's a smart, domain-specific detail.
- **Restraint:** one accent, semantic colour for state, 48 px rows, tabular numbers. It feels government-calm without feeling dated.
- **Status pills pair colour with text.** Nothing in the tables is colour-only.
- **Brand-action token** (`#006f9a`, 5.61:1) for primary buttons, keeping `#00ADEF` for decoration. That's a correct, mature call.

### What to fix
- **P0: the "one truth" claim breaks.**
  - There are three sources of numbers: Figma (hand-typed), code (computed from the seed) and Notion (copied from Figma). They disagree on value at risk, agency values, "this week" deltas and repair days.
  - Code also fudges some figures to look like Figma, with offsets like `+ 9`, `- 9` and `7 + transfers` (`drilldowns.tsx:76,131,137`) and the hard-coded `"Due this quarter", 9` (`:139`).
  - **Fix:** make code the source of truth, export the numbers, update the Figma text and the Notion copy, and remove the offsets.
- **P1: Resolve Issue offers the wrong choices.**
  - The Attention Monitor and the case study both say a damaged asset needs "repair, transfer or dispose".
  - The modal only offers **Move to storage** and **Return to service**.
  - Either add **Send for repair / Transfer / Start disposal**, or change the copy everywhere.
- **P1: the Audit Log contradicts the system.** It says "No inferred history… transfers are not added". Yet the Transfer modal promises "The audit log records the handover", and the case study says every write creates an Audit Event. Show transfers, resolutions and disposals in the log. Right now it's a registration log.
- **P1: two "view an asset" patterns.** Commit to the drawer (it's richer), and retire the read-only modal frame or turn it into the print view.
- **P2: fake latency.** The 650 ms and 420 ms skeletons on local data make the app *feel* slower than it is. Show the skeleton only on first load, or behind a demo toggle so you can still show off the state.
- **P2: SSR renders the cards at `opacity: 0`.** Every section starts invisible and waits for hydration, which hurts LCP. Start with `initial={false}` on first render, or render visible and animate only on later changes.
- **P2: the donut centre shows "9 excellent" by default.** The default should be the total ("72 assets", as in Figma). Show a slice's count only on hover or focus.
- **P2: a "Medicine · N/A" record** appears in the Audit Log, in both Figma and code. Placeholder data in a hero list undercuts credibility.

### Where to push further
- **Density toggle:** Settings already says "48 px comfortable / 40 px compact". Make it real. Supply officers will love it.
- **A cross-link from the Attention Monitor straight into a pre-filtered Resolve queue** (`/maintenance?status=reported`), so the "every alert has a next action" principle is visible in the URL.
- **Physical Count:** add a real camera via `BarcodeDetector`, with the manual fallback you already have. It's the one screen where a working demo would beat a mock.

---

## 3. Motion critique

### What's working
- **Tokens exist in two places that agree:** `components/ui/motion.ts` (`EASE`, `T.*`, springs, `stagger`) and `--ease-ariarian` / `--dur-*` in `globals.css`.
- **Overlays have the right bones.** A LIFO Escape stack and ref-counted scroll lock (`overlay.tsx:15-49`), so a drawer under a modal closes in the right order.
- **The popover is origin-aware**: it scales from 0.98 at its trigger corner, not from 0.
- **Card → drill-down `layoutId` morph** on the dashboard. A good spatial-continuity idea.
- **Press feedback:** `whileTap` at 0.94–0.97 on primitives, and the chart bars grow on `scaleY`.

### What to fix
| Sev | Finding | Where | Fix |
|---|---|---|---|
| **P0** | **No reduced-motion support for Motion JS.** There's no `MotionConfig` or `useReducedMotion` anywhere. The CSS rule only affects CSS. Springs, morphs, CountUp and infinite loops all still run. | `app/layout.tsx`, `globals.css:213` | Wrap the app in `<MotionConfig reducedMotion="user">`. Guard CountUp and loops. |
| **P0** | **The scanner line animates `top` forever**, which forces layout every frame on the screen meant for low-end phones. | `physical-count/page.tsx:150` | Animate `y` (transform) instead. Stop it under reduced motion. |
| P1 | **The "Interface motion" toggle is fake.** It's local `useState`, resets on close, and its helper text claims behaviour that doesn't exist. | `settings-modal.tsx:227` | Persist it in the store and drive `MotionConfig` from it. |
| P1 | **The tokens aren't used.** About 55 sites hard-code `duration-[120ms]`, `duration-200` or bare `transition-colors` (150 ms), and only 5 use `ease-ariarian`. JS also hard-codes 0.16 / 0.34 / 0.42 / 0.9 and the literal bezier. | `overlay.tsx:58-173`, `notifications.tsx:65`, `sidebar.tsx:52,95`, `primitives.tsx:204`, `shared.tsx:28` | Route everything through `T.*` and `--dur-*`. Add `T.morph` (0.42) and `T.exit` if you need them, and document them. |
| P1 | **`transition-all`** on dashboard cards animates unintended properties. | `dashboard.tsx:262` | Use `transition-[border-color,transform]`. |
| P1 | **Sidebar collapse animates `width` 308→160**, which reflows the whole app every frame. | `sidebar.tsx:51` | Use a CSS grid-template transition, or a transform on the inner content. |
| P1 | **The board's drop placeholder animates `height`** mid-drag, which moves hit targets under the pointer. `whileDrag` animates `boxShadow`. | `board.tsx:76,109` | Use an absolutely positioned indicator, and fade a pre-rendered shadow layer with opacity. |
| P1 | **AnimatePresence children are unkeyed fragments**, so open/close spam can strand exits. | `overlay.tsx:71-113` | Use keyed `motion.div` direct children. |
| P2 | **CountUp re-runs on every route mount.** In a tool people open 30× a day, numbers that count from 0 are noise. | `primitives.tsx:194` | Count up only the first time per session, or only when a value changes. |
| P2 | **The case study says "260 ms overlay"**, but the drawer is 0.34 s and the morph 0.42 s. | | Either align the values or update the documented scale. |

---

## 4. Accessibility (from the code audit, P0s verified)

- **P0: Modal and Drawer have no focus trap**, no initial focus, no focus return and no `inert` background (`overlay.tsx:61-116`). They do have `role="dialog"`, `aria-modal` and a label.
- **P0: registry rows are `div role="button"` with a nested `<button>View →</button>`** (`assets/page.tsx:152,175`). Use a real `<table>`, and keep row selection and View separate.
- **P0: the Maintenance board is drag-only.** Cards are non-focusable `motion.div`s (`board.tsx:106`). Add a "Move to…" menu and an `aria-live` announcement.
- **P1:**
  - Toasts have no `role="status"` (`overlay.tsx:167`).
  - The unread dot on notifications is colour-only (`topbar.tsx:33`).
  - The collapsed sidebar has no `aria-label` and no `aria-current` (`sidebar.tsx:121-169`).
  - The search input has `outline-none` and no replacement (`table.tsx:51`).
  - The checkbox (18 px), toggle (22 px) and column resize handle (13 px, pointer only) are under 24 px.
  - Popovers have no listbox role and no arrow keys.
- **Good:** visible `.focus-ring` on primitives, and colour paired with text on every status.

---

## 5. Case study: is it compelling for startup PDE roles?

**Verdict:** a solid **B**. It proves you can think in systems, rules and states better than most junior portfolios. But it's written like a requirements doc, and it under-sells the *engineering* half of "Product Design Engineer". A startup hiring manager skims for 90 seconds. Right now they'd get through sections 01–03 and still not have seen the product.

### What already lands
- Real constraints (the ₱50,000 PAR/ICS threshold, the COA deadline, GAM depreciation), shown rather than cited. The PAR/ICS split for one custodian is the best idea in the doc.
- **V1 → V2 self-critique with numbers** (style coverage 29% → 89%, 1,749 nodes, the hidden Title Case bug). This is exactly the rigour startups want.
- The **save-conflict** section and the "Why it matters" framing about concurrency.
- The **honesty block** (real vs simulated vs not done), plus a testing protocol with targets instead of invented results.

### What hurts it
1. **No visuals.** The fetched page has no image blocks: just text, tables and mermaid. The "V1 vs V2 Dashboard comparison" caption has no image above it. *If the images are embeds the API didn't return, ignore this one, but check.* A PDE case study needs a hero shot or video in the first screen and a visual every scroll.
2. **The engineering story is missing.** You built things most designers can't, and none of them are in the doc:
   - A **seeded PRNG dataset generator** that satisfies the design's headline constraints (`lib/seed.ts`).
   - A **Figma bridge plugin** and setup script (`figma-bridge/`, `scripts/figma_setup_final_prototype.js`).
   - **Motion tokens shared between Figma, CSS and JS.**
   - **A localStorage store with "Reset demo".**
   - **A save conflict simulated in state** (`lib/store.tsx:130`).
   - **The brand-action contrast fix.**

   That's your differentiator. Give it its own section: "Design ↔ code: how the system stays in sync".
3. **Claims the build contradicts:**
   - "One truth": value at risk is ₱3,412,600 in the doc but ₱5,973,255 in the product.
   - The motion section claims one system, but there's no reduced-motion support and durations drift.
   - "Every alert has a next action", but Resolve can't repair, transfer or dispose.

   A sharp reviewer *will* click the live link. Fix the product, or soften the claims.
4. **A quote with no research.** §03 quotes a "DOST Property Officer", while §15 says "Not yet done: user interviews". Say where the quote came from (for example, "said during onboarding"), or cut it.
5. **The persona is you.** "Mauricio Bergancia, Administrative Officer V" reads like a mistake to an outsider. Rename the persona, and keep your name in the demo account only.
6. **The "Next" section is stale.** It says PAR/ICS isn't wired from the Employees drawer yet, but it is (`employee-drawer.tsx:36` → `/forms/[id]`). Claim it as shipped.
7. **The Reflection is generic** ("Designing with heart", "Finding strength in authenticity"). Swap it for 3 specific lessons with a trade-off each. For example: "I cut the pie chart for status cards; it cost visual variety but every card now ends in an action."
8. **Length and order.** 15 sections, with the screens arriving at §08. Vanity counts ("767 wired interactions") dilute the strong numbers.

### Suggested structure (≈ half the length)
1. **Hero:** one-line outcome, a looping 15 s video of triage → resolve → conflict, and links to the **live prototype, Figma and GitHub**.
2. **Problem in one screen:** the 3 symptoms table, plus the rules (PAR/ICS, COA).
3. **The key decisions** (4 max, each a before/after image plus one sentence): triage headline, status cards over a pie, PAR/ICS split, save conflict.
4. **The system:** lifecycle state diagram, data model, tokens. Keep the mermaid diagrams.
5. **Design ↔ code** *(new)*: seed generator, Figma bridge, shared motion tokens, contrast token. Include a code snippet and a Figma screenshot side by side.
6. **V1 → V2 self-critique**: keep the table, and add the images.
7. **States and edge cases**: a grid of 5 screenshots.
8. **What I'd measure**: keep as is.
9. **What's real vs simulated, and next steps**: keep, and update.

---

## 6. Prioritized backlog (input for the fix plan)

| Pri | Item | Area | Effort |
|---|---|---|---|
| P0 | Reconcile the numbers across Figma, code and Notion; remove the magic offsets | data | M |
| P0 | `MotionConfig reducedMotion="user"`, and wire the settings toggle | motion | S |
| P0 | Focus trap, initial focus and focus return in Modal and Drawer | a11y | S |
| P0 | Fix the nested button and adopt a semantic table in the registry | a11y | M |
| P0 | Keyboard "Move stage" on the board, plus `aria-live` | a11y | M |
| P0 | Scanner line: `top` → `y` | motion | S |
| P1 | Resolve options: repair, transfer, dispose (or rewrite the copy) | product | M |
| P1 | Audit Log shows transfers, resolutions and disposals | product | M |
| P1 | Route all durations and easings through the tokens; drop `transition-all` | motion | M |
| P1 | Sidebar collapse and board placeholder without layout animation | motion | M |
| P1 | Toast `role="status"`, unread count label, `aria-current`, 24 px targets | a11y | S |
| P1 | Update the README's Figma map to Final Prototype IDs | docs | S |
| P1 | Update the stale Figma frames (Maintenance List, Resolve variant, backdrops, sidebar, scanner copy, chip colours) | figma | M |
| P1 | Case study rewrite (§5) | portfolio | M |
| P2 | Remove the fake skeleton delay; render visible on SSR | perf | S |
| P2 | CountUp once per session | motion | S |
| P2 | Donut centre defaults to the total | ui | S |
| P2 | Real density toggle | ui | S |
| P2 | Finish the ⚪ frames in the scorecard | review | M |

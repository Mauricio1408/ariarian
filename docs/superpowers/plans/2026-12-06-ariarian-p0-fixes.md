# AriArian P0 fixes: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** close the six P0s from the design review:
- dataset honesty
- reduced motion
- the scanner layout loop
- overlay focus
- registry semantics
- keyboard access to the board

Each fix is proven by a test.

**Architecture:**
- Dashboard figures move into pure selectors in `lib/dashboard-metrics.ts`, read from live store state, with no hard-coded offsets.
- Motion preference becomes a persisted setting that drives one app-wide `<MotionConfig>`.
- Overlay focus is one reusable hook used by `Modal` and `Drawer`.
- The registry becomes a real `<table>`.
- The board gets a menu-driven "Move to…" path that shares the drag path's logic.

**Tech stack:**
- App: Next.js 16.3.6, React 19.2, Tailwind v4, `motion` 13 (`motion/react`), lucide-react.
- New dev deps: `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`.

**Spec:** `docs/design-review/README.md` (§1 scorecard, §2–4 findings, §6 backlog, P0 rows).

**Decisions already made by Mauricio (2026-12-06):**
1. **Code is the source of truth for every number.** Figma text and Notion copy get updated to match, not the other way round.
2. **Add Vitest and Testing Library** as dev dependencies.

## Global constraints

- Before writing any Next.js-specific code, read the relevant guide in `node_modules/next/dist/docs/` (see `AGENTS.md`).
- **No new runtime dependencies.** Dev dependencies only, and only those listed above.
- **Motion values come from tokens only:** `EASE`, `T.*`, `stagger` from `components/ui/motion.ts`, and `--ease-ariarian` / `--dur-*` in CSS. No new literal durations or bezier arrays.
- **Animate transform and opacity only** in new or changed motion. Never `top`, `left`, `width` or `height`.
- **Copy is sentence case** ("Move to", "Interface motion"). Currency is formatted with the existing `php()` / `phpShort()`.
- **Keep the localStorage key `ariarian:v5`.** Older saved states must load without migration errors.
- **Visual parity:** the registry, board and overlays must look the same as before at 1440×1024. Each UI task ends with a screenshot check against `docs/design-review/shots/local/`.

## Review focus

1. **Stacked overlays** (asset drawer → Transfer modal): focus is trapped in the top layer only. Escape closes only the top layer, and focus returns to the drawer's Transfer button. *(Test in Task 3.)*
2. **Old saved state with no `reduceMotion` field** loads as "follow system" and doesn't crash. *(Test in Task 2.)*
3. **Metrics recompute after user actions.** Resolving or transferring a damaged asset changes the value at risk and the awaiting-decision count, because selectors read live state, not the seed. *(Test in Task 1.)*
4. **Board menu offers only valid moves.** Resolved cards offer no moves. Choosing "Resolved" opens Resolve Issue instead of moving the card instantly, exactly like a drop. *(Test in Task 5.)*
5. **Registry keyboard flow:** Tab reaches each row's select button and then its View button; Enter or Space toggles selection; View opens `?asset=`; no control sits inside another. *(Test in Task 4.)*

---

### Task 1: Test harness and honest dashboard metrics

**Files:**
- Create: `vitest.config.mts`, `test/setup.ts`, `lib/dashboard-metrics.ts`, `lib/dashboard-metrics.test.ts`
- Modify: `package.json` (devDeps, `"test": "vitest run"`), `lib/selectors.ts:25-44` (`overview`), `components/dashboard/drilldowns.tsx:28-46,118-146,215-250`

**Interfaces:**
- Produces (all pure; take `Dataset`, return plain numbers or arrays):
  - `attention(d: Dataset): { damaged: Asset[]; atRisk: number; reportedThisQuarter: number; damagedSince: number; awaitingDecision: number }`
    - `reportedThisQuarter` = work orders with `reportedOn >= "2026-01-01"` whose asset is Damaged.
    - `damagedSince` = Damaged assets with a work order `reportedOn >= "2026-02-14"`.
    - `awaitingDecision` = Damaged assets with no open work order.
  - `healthCards(d: Dataset): Record<PhysicalCondition, { items: Asset[]; actioned: number; stats: [string, number | string][]; progressLabel: string }>`
    - Poor: actioned = queued + in repair.
    - Fair: serviced = resolved work orders closed in 2026 on Fair assets. Stats are "Open work orders" and "Overdue" (open, past `promisedOn`, **Fair assets only**).
    - Excellent: unchanged logic.
    - **No `+9`, `-9`, `+2` or literal `9`.**
  - `transfersThisQuarter(d: Dataset): { count: number; byAgency: [string, number][] }`
    - Counts audit entries with `action === "Transferred"` and `date >= "2025-12-14"`, grouped by the asset's current `agency`, sorted descending.
    - Replaces the hard-coded `movement` array and `7 + transfers`.
  - In `overview()`: `criticalSinceFeb` = Poor assets with a work order `reportedOn >= "2026-02-14"`. Replaces the literal `4`.

- [ ] **Step 1: Add the harness.**
  - `npm i -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom`
  - `vitest.config.mts`: `environment: "jsdom"`, `setupFiles: ["test/setup.ts"]`, alias `@` → repo root, plugin `react()`.
  - `test/setup.ts`: imports `@testing-library/jest-dom/vitest` and sets `MotionGlobalConfig.skipAnimations = true`.
- [ ] **Step 2: Write failing tests** in `lib/dashboard-metrics.test.ts`, using `buildSeed()` from `lib/seed.ts`:
  - `attention(seed).atRisk === 5973255`, and `damaged.length === 29`
  - `attention` on a copy where one damaged asset's `operational` is `"Standby"` gives a lower `atRisk` and `damaged.length === 28` *(Review focus 3)*
  - `healthCards(seed).Poor.actioned <= healthCards(seed).Poor.items.length`
  - Fair "Overdue" equals open work orders on Fair assets with `promisedOn < AS_OF`
  - `transfersThisQuarter` on a seed with one added `{ action: "Transferred", date: "2026-03-14" }` entry gives `count === previous + 1`
  - `overview(seed).criticalSinceFeb` equals the Poor-with-recent-work-order count computed inline in the test
- [ ] **Step 3: Run `npm test -- lib/dashboard-metrics`.** Expected: FAIL (module not found).
- [ ] **Step 4: Implement the selectors** in `lib/dashboard-metrics.ts` and the `overview()` change in `lib/selectors.ts`.
- [ ] **Step 5: Run `npm test -- lib/dashboard-metrics`.** Expected: PASS.
- [ ] **Step 6: Wire `drilldowns.tsx` to the selectors.**
  - Delete the `movement` literal, `7 + transfers`, `- 9`, `+ 9`, `+ 2`, `"Due this quarter", 9`, the `"Reported this quarter"` literal `12`, and the `▲ 4` literal.
  - The Fair list sub-labels use each asset's open work order `promisedOn` via `deadline()`, not the hard-coded `["Apr", "May"]`.
- [ ] **Step 7: Check.** `npx tsc --noEmit` and `npm run lint` are clean. In the browser, `/?view=health`, `/?view=attention` and `/?view=split` render with no `NaN` and no empty cards.
- [ ] **Step 8: Write `docs/design-review/canonical-numbers.md`.** List every figure now shown on the Dashboard and the four drill-downs, read from the running app. Task 6 copies these into Figma and Notion.
- [ ] **Step 9: Commit.** `feat(data): compute every dashboard figure from live state; add vitest`

### Task 2: Reduced motion, end to end

**Files:**
- Create: `components/ui/motion-provider.tsx`, `components/ui/motion-provider.test.tsx`
- Modify:
  - `lib/types.ts:131-137` (`Settings.reduceMotion?: boolean`)
  - `app/layout.tsx` (wrap `{children}<Toaster/>` in `<MotionProvider>` inside `StoreProvider`)
  - `components/shell/settings-modal.tsx:225-233`
  - `components/ui/primitives.tsx:194-208` (`CountUp`)
  - `app/(app)/physical-count/page.tsx:150`

**Interfaces:**
- Consumes: `useStore()` → `state.settings`, `dispatch({ type: "settings", patch })` (existing).
- Produces:
  - `MotionProvider({ children })` renders `<MotionConfig reducedMotion={state.settings.reduceMotion ? "always" : "user"}>`. It also sets `document.documentElement.dataset.motion = "reduced" | "system"`.
  - Settings toggle: **on** = `reduceMotion: false` (motion follows the system); **off** = `reduceMotion: true` (always reduced). It reads from and dispatches to the store, with no local `useState`.

- [ ] **Step 1: Write failing tests** in `motion-provider.test.tsx`:
  - With `settings.reduceMotion: true`, `document.documentElement.dataset.motion === "reduced"`.
  - With a hydrated state whose `settings` object lacks `reduceMotion`, the value is `"system"` and nothing throws *(Review focus 2)*.
  - Toggling "Interface motion" in a rendered `PreferencesTab` flips the dataset value, and the value survives unmount and remount.
- [ ] **Step 2: Run `npm test -- motion-provider`.** Expected: FAIL.
- [ ] **Step 3: Implement** `MotionProvider` and the settings wiring. Keep the toggle's helper text. It becomes true once this is wired.
- [ ] **Step 4: Guard `CountUp`.** Under `useReducedMotion()` it sets the final value immediately.
- [ ] **Step 5: Fix the scanner line.**
  - Replace `animate={{ top: [...] }}` with an absolutely positioned line at `top-0` animating `y` across the frame height (174 px − 2×16 inset → `y: [31, 142, 31]`).
  - Under `useReducedMotion()`, render the line static at the centre.
  - Ease is `EASE`; the duration stays 2.4 s. Add `T.scan = { duration: 2.4, ease: EASE }` to `motion.ts` rather than a literal.
- [ ] **Step 6: Extend `globals.css:213`** with `:root[data-motion="reduced"]`, applying the same rules as the media query, so the forced setting covers CSS transitions too.
- [ ] **Step 7: Run `npm test`.** Expected: PASS.
- [ ] **Step 8: Browser check.**
  - Turn the toggle off: the drill-down morph and CountUp land instantly.
  - Turn it back on with OS reduced motion enabled: same result.
  - On `/physical-count`, the line moves with no layout cost (in Performance, no Layout events per frame).
- [ ] **Step 9: Commit.** `feat(motion): app-wide reduced motion with a working settings toggle`

### Task 3: Focus management for Modal and Drawer

**Files:**
- Create: `components/ui/use-focus-trap.ts`, `components/ui/overlay.test.tsx`
- Modify: `components/ui/overlay.tsx:61-116`

**Interfaces:**
- Produces `useFocusTrap(open: boolean, ref: React.RefObject<HTMLElement | null>): void`.
  - **On open:** remember `document.activeElement`. Focus the first element matching `[data-autofocus]`; otherwise the first tabbable element; otherwise the container (`tabIndex={-1}`).
  - **While open:** Tab and Shift+Tab wrap inside `ref`. Only the top-most trap is active, using a module-level stack in the style of the existing `escapeStack`.
  - **On close:** restore focus to the remembered element if it's still connected.
- `Modal` and `Drawer` attach the ref to their `role="dialog"` element and call the hook.
- Also in `Modal` and `Drawer`: make each `AnimatePresence` child a keyed element (`key="modal"` / `key="drawer"`) instead of an unkeyed fragment.

- [ ] **Step 1: Write failing tests** in `overlay.test.tsx` (render a button that opens a `Modal` with two buttons inside):
  - After opening, `document.activeElement` is inside the dialog.
  - Tab from the last button lands on the first; Shift+Tab from the first lands on the last.
  - After Escape, focus returns to the opener.
  - Drawer containing a button that opens a Modal: Tab stays in the Modal; Escape closes only the Modal; focus returns to the drawer's opener button; the Drawer is still open *(Review focus 1)*.
- [ ] **Step 2: Run `npm test -- overlay`.** Expected: FAIL.
- [ ] **Step 3: Implement** `useFocusTrap` and wire it into `Modal` and `Drawer`.
- [ ] **Step 4: Run `npm test -- overlay`.** Expected: PASS.
- [ ] **Step 5: Browser check.** Open asset drawer → Transfer → Tab through it → Escape. Focus is back on Transfer. The visuals match `shots/local/10-transfer.jpg`.
- [ ] **Step 6: Commit.** `fix(a11y): trap and restore focus in modals and drawers`

### Task 4: Semantic registry table

**Files:**
- Modify: `app/(app)/assets/page.tsx:117-185` (header and rows)
- Create: `app/(app)/assets/registry-table.test.tsx`
- If the page body is too large to test directly, extract `RegistryRows({ assets, split, selectedId, onSelect, onView, flash })` into `components/assets/registry-table.tsx`, and test that.

**Interfaces:**
- Produces `RegistryRows` as above.
  - Markup is `<table className="w-full table-fixed">` with `<colgroup>` widths from `LIST_COLS` / `SPLIT_COLS`, a `<thead>` of `<th scope="col">`, and one `<tr>` per asset.
  - The asset-name cell holds `<button aria-pressed={sel} onClick={onSelect}>`, which is the selection control.
  - The last cell holds the existing "View →" `<button>`.
  - `<tr onClick>` remains for mouse convenience, with no role and no `tabIndex`.

- [ ] **Step 1: Write failing tests:**
  - No `button` has an ancestor that is a `button` or `[role=button]`.
  - `getAllByRole("columnheader")` has 6 items in list mode and 3 in split mode.
  - The select button toggles `aria-pressed` and calls `onSelect(id)`.
  - Clicking "View →" calls `onView(id)` and not `onSelect` *(Review focus 5)*.
- [ ] **Step 2: Run `npm test -- registry-table`.** Expected: FAIL.
- [ ] **Step 3: Implement.** Keep row height at 60 px, keep the classes on cells, and keep the selected inset bar. `focus-visible` styling moves to the select button.
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Browser check.** At 1440×1024, `/assets` matches `shots/local/06-registry.jpg`. Keyboard: Tab, then Enter, selects a row and opens the split panel.
- [ ] **Step 6: Commit.** `fix(a11y): registry rows as a semantic table without nested controls`

### Task 5: Keyboard path for the maintenance board

**Files:**
- Modify: `components/maintenance/board.tsx`, `components/ui/overlay.tsx:163-167` (Toaster gets `role="status" aria-live="polite"`)
- Create: `lib/board-moves.ts`, `components/maintenance/board.test.tsx`

**Interfaces:**
- Produces:
  - `movesFor(stage: WorkOrderStage): WorkOrderStage[]`: `reported` → `["in_repair", "resolved"]`, `in_repair` → `["reported", "resolved"]`, `resolved` → `[]`.
  - The board's existing `drop(wo, to)` becomes the single path for both drag and menu.
- `Card` changes:
  - It gets a visible-on-focus or hover `IconButton` labelled `Move ${wo.summary}`. It opens the existing `Popover` with one `MenuItem` per `movesFor(wo.stage)`, labelled with the column title. It's not rendered when the list is empty.
  - Card open becomes a real `<button>` wrapping the title area (`onOpen`).
  - The drag handlers read `info.point` from Motion's callback instead of casting to `PointerEvent`.
- Drop placeholder: replace `height: 0 → 64` with a fixed-height element animating `opacity` and `scaleY` from `origin-top`.
- `whileDrag`: remove the `boxShadow` key; apply the shadow via the `dragging &&` class instead.

- [ ] **Step 1: Write failing tests:**
  - `movesFor("resolved")` is `[]`.
  - Rendered `Board`: the card "Recurring paper jam" has a button named `Move Recurring paper jam`. Choosing "In repair" dispatches `{ type: "stage", stage: "in_repair" }`, and a toast appears inside `role="status"`.
  - Choosing "Resolved" calls `onResolve(id)` and dispatches nothing *(Review focus 4)*.
  - Resolved cards have no Move button.
- [ ] **Step 2: Run `npm test -- board`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Browser check.**
  - Drag still works between columns.
  - Keyboard: Tab to Move → Enter → Arrow → Enter moves the card.
  - The placeholder no longer shifts the cards beneath it.
- [ ] **Step 6: Commit.** `fix(a11y): keyboard move menu on the maintenance board`

### Task 6: Sync design artefacts and verify

**Files:**
- Modify: `README.md` (Figma map → Final Prototype IDs from `docs/design-review/README.md` §1), `docs/design-review/README.md` (mark the P0 rows done)
- **External, ask Mauricio before each write:**
  - Figma text nodes on page `4773:1311` (drill-downs `4773:1733`, `1772`, `1811`, `1850`; Dashboard `4773:1312`; Maintenance `4773:7115`)
  - The Notion case study's figures (§08, §09)
  - Both take their values from `canonical-numbers.md`.

- [ ] **Step 1:** Run `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run build`. All must pass.
- [ ] **Step 2:** Walk the Review focus list in the browser at 1440×1024 and 390×844, using the `verification-before-completion` skill.
- [ ] **Step 3:** Update the README Figma map, then commit: `docs: point the Figma map at Final Prototype`
- [ ] **Step 4:** With Mauricio's OK, update the Figma text using the `figma:figma-use` skill, and the Notion figures. Then re-screenshot the changed frames into `docs/design-review/shots/figma/`.

---

## Self-review notes
- **Spec coverage:** every P0 row in §6 maps to a task (data → 1; reduced motion and toggle → 2; scanner → 2 step 5; focus → 3; registry → 4; board → 5). P1 items aren't in scope, except two: keyed AnimatePresence children (Task 3) and Toaster `role="status"` (Task 5), because those tasks' tests depend on them.
- **Names stay consistent across tasks:** `drop`, `movesFor`, `useFocusTrap`, `MotionProvider`, `attention`, `healthCards`, `transfersThisQuarter`.

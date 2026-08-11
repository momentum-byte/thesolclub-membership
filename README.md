# The Sol Club — Membership Decision Intelligence System v2 (corrected + refined)

**This is the corrected v2.** The original prototype is preserved unchanged in `../Sol_Club_Decision_App/` for comparison. Engine corrections CR-1…CR-6 (see Calculation_Correction_Report.md), 74-test suite (`node tests.js` — parity fixture, 16 sensitivity tests, 28 control-coverage tests, 11 reconciliations, 7 import-validation tests), refined hierarchy (hero insight → warning → visual → metrics → drilldown), corporate ARR movement bridge, member waterfall, tornado sensitivity, daypart/sport views, schematic catchment (not-to-scale, labelled), named saved scenarios, validated JSON import, honest approval language, sticky scenario state, reduced-motion support.

A premium internal decision application for board, management, commercial and operations teams. Governing source: **v1.3 workbook** (`The_Sol_Club_Membership_Capacity_ARR_Model_v1.3.xlsx`) and its decision-lock reports. This is NOT a public sales page.

## Viewing locally
1. Open `index.html` in any modern browser (double-click works — no server, no build step, no external dependencies, works offline).
2. Recommended: Chrome/Edge/Safari, viewport ≥360px. Board View → "Print / Save as PDF" uses the browser print dialog.

## Structure
```
Sol_Club_Decision_App/
├── index.html            app shell + navigation
├── assets/app.css        design system (cream / forest green / muted gold)
├── assets/data.js        data layer — generated from v1.3 workbook, pipeline CSV, Intelligence Base, Footfall R&D
├── assets/calc.js        calculation engine (reimplements v1.3 logic; runs in browser and Node)
├── assets/app.js         UI: 10 sections incl. TRX Intelligence Centre
├── parity_test.js        Node parity test (run: node parity_test.js)
├── Calculation_Manifest.md · Metric_Dictionary.md · Parity_Report.md
```

## Sections
TRX Intelligence Centre (headline provenance cards, catchment matrix, tower directory, segments, TAM→capacity funnel, footfall scenarios, opportunity heatmap, research queue) · Executive Cockpit · Board View (print-ready) · Membership Products (incl. Founding governance) · Corporate Products (incl. CP design comparison + third-account guard) · Scenario Lab (Low/Base/High presets, Reset to v1.3 Base, JSON export/import, approved-scenario marking) · Capacity & Yield (bridges, waterfall, alerts) · Corporate Pipeline (40 orgs, search/filter/sort, capacity-weighted value) · Assumptions & Evidence (30-row register + live parity table) · Decisions & Experiments (7 decisions, 11 experiments, local persistence).

## Persistence
User scenarios and decision statuses live in browser localStorage only. Reset to v1.3 Base clears them. Export/import via JSON. No database, no auth, no personal employee data stored.

## Test & report suite
`node tests.js` runs 74 automated tests. Reports: Base_Parity_Report, Sensitivity_Test_Report, Control_Coverage_Report, CP_Dynamic_Comparison_Report, Responsive_Test_Report, Accessibility_Test_Report, Calculation_Correction_Report, Defect_Resolution_Log.

## Screenshots
Browser screenshots require opening `index.html` on a device (the build sandbox has no display). To capture the mandated set: open in Chrome → device toolbar → 1440 / 1024 / 768 / 390px → capture; before/after = v1 folder vs v2 folder side by side. If the Claude-in-Chrome extension is connected, ask Claude to open both folders and capture the set automatically.

## Known limitations
- **EBITDA, break-even and funding figures are PROVISIONAL** — fixed costs are placeholders (flagged throughout).
- Regression mode reproduces v1.3 exactly; the default engine adds corporate movement effects (CR-2) and activation-at-signing (CR-6) — deltas documented with before/after.
- Corporate monthly phasing scales the v1.3 grid shape for growth and places churn replacements at month 7 (approximation, reconciled annually).
- Behavioural inputs (churn, CAC, visits, attach, redemption) are unvalidated assumptions — labelled everywhere.
- No real map: coordinates/walk-times are not in the source files, so the catchment view is a location matrix with "requires validation" flags (nothing fabricated).
- Heatmap scores are structured management judgement, not measurements.
- Single-user, no concurrency; print layout tuned for A4 portrait.
- LTV clarification: contribution ÷ churn (Premium RM17.6k at 22%); earlier report prose paired sensitivity numbers incorrectly — the engine and workbook were always consistent.

## Integration path into The Sol Club OS (recommended)
1. **Keep `calc.js` as the single pricing/capacity engine** — it is dependency-free and already runs server-side (Node). Wrap it in an API service.
2. Replace `data.js` with a database-backed config service (same JSON shapes; versioned assumption sets with owner + as-of metadata, mirroring the register).
3. Add auth + roles (board read-only, management scenario-write, admin assumption-write); move scenario persistence from localStorage to per-user server storage keeping the same export JSON schema.
4. Feed live data where experiments close: booking curves → replace daypart assumptions; membership system → replace churn/visits; POS → attach rates; finance → fixed costs (flips EBITDA off provisional automatically via the register status).
5. Pipeline: sync with the CRM; preserve employer/partner/future/unqualified classes and the capacity-weighted value metric.
6. Keep the parity harness: every engine change must pass `node parity_test.js` against the governing workbook before deploy.

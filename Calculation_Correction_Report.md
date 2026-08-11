# Calculation Correction Report — Decision App v2

Governing baseline: v1.3 workbook. Engine rewritten (`assets/calc.js`); v1 app, workbook and audit reports preserved unchanged.

## Corrections implemented

**CR-1 · Dynamic membership economics.** v1 displayed static Base contribution values regardless of price edits. v2 recomputes per tier, per scenario: annual fee, allowance cost (allowance × 80% redemption × 12), service cost (15% of fees), Sol Points cost (2% of fees), contribution, margin — and everything downstream (LTV, payback, EBITDA, cash, break-even). Verified: base prices reproduce v1.3 contributions exactly (1,780.08 / 3,878.88 / 2,484.48); Social +10% and Premium −10% sensitivity tests pass with all price-linked ratios applied. Each tier is computed separately before totals.

**CR-2 · Real corporate account & ARR movements.** v1 exposed corporate churn/expansion controls that had no calculation effect (inert). v2 models per product per year: opening/new/renewed/churned/closing accounts; opening/new/renewal/expansion/churned/exit ARR; recognised revenue with proration — renewals recognise a full year, expansion lands mid-year (×0.5), growth contracts follow the v1.3 phasing grid, churn replacements sign mid-year (×0.5). Churn and expansion now genuinely move recognised revenue, exit ARR, contribution, EBITDA, cash, capacity and renewal/pipeline requirements. Exit ARR is never recognised revenue; no new contract contributes a full signing year.

**CR-3 · Corporate Plus design pass-through.** v1's design selector changed only hours/ACV; padel weighting and top-up were cosmetic. v2 passes every attribute (ACV, hours, redemption, product-specific padel/pickleball mix, allowance, programme/service/sales/AM costs, top-up share) into the engine. v2-design effects verified: 96 hours, 20% paid top-up revenue, 25% padel weighting flowing into padel-hour burden, peak-padel utilisation, capacity alerts, revenue-per-committed-hour, contribution-per-redeemed-hour and a dynamic max-safe account count. The comparison table recomputes all five designs under the live scenario — no static values.

**CR-4 · Capacity separation.** Padel/pickleball, peak/off-peak, member/corporate, included-vs-top-up and committed-vs-redeemed are now computed separately (engine `sportSplit`/`daypart`). A product-specific CP sport mix no longer inherits the global padel share. Breaches display "Financially attractive, operationally infeasible under current policy" with the exact constraint and the products causing it (largest burdens named).

**CR-5 · Founding governance.** Cap 80, churn-decline, zero default tranches preserved; approved tranches now flow through members, recognised revenue, exit ARR, contribution, EBITDA, capacity AND a dynamic discount-cost-vs-Premium calculation that responds to price edits (v1 showed a hard-coded RM134,400).

**CR-6 · Activation-fee recognition (justified logic change).** v1/v1.3 spread activation-fee contribution evenly across the contract year; v2 recognises it at signing (one-time fee). Effect on Base EBITDA: Y1 −1,764,015 → −1,748,227 (+15,788); Y2 −55,628 → −75,361 (−19,733); Y3 749,202 → 722,575 (−26,627); peak funding −2,466,397 → −2,464,722. ≤1.3%% of contribution in any year. Fixture rows retain the workbook values marked "superseded by CR-6" with corrected expectations alongside — nothing was silently re-baselined.

## Regression guarantee
With `corpChurn=0, corpExpansion=0` the v2 engine reproduces v1.3 recognised revenue, exit ARRs, capacity, peak padel, members, Founding cohort and break-even **exactly** (12/12 fixture rows). Default mode (churn 12%, expansion 5%) differences are the intended CR-2 effects: e.g. Base Y2 corporate exit ARR 1,086,000 → 1,120,320 (+34,320 expansion uplift); Y2 recognised 4,514,729 → 4,491,089 (−23,640 replacement proration).

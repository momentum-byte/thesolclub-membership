# Calculation Manifest — Decision App v2 ↔ v1.3 Workbook

**v2 engine changes (see Calculation_Correction_Report.md):** CR-1 membership economics fully dynamic from prices; CR-2 corporate movements (churn/expansion) flow into recognised revenue, exit ARR, contribution, cash; CR-3 Corporate Plus designs pass all attributes (hours, ACV, sport mix, top-up) into the engine; CR-4 sport/daypart/product capacity separated; CR-5 Founding tranches + dynamic discount cost; CR-6 activation fees recognised at signing (justified change, before/after documented). Regression mode (corpChurn=0, corpExpansion=0) reproduces v1.3 exactly.

Every application metric, its source and formula. Classifications: FACT / ASSUMPTION / MODEL OUTPUT. The app recomputes everything from raw assumptions in `assets/calc.js`; nothing is hand-entered.

| Metric | Definition | Workbook source | Formula (engine) | Unit | Period | Class | Confidence | UI location |
|---|---|---|---|---|---|---|---|---|
| Recognised revenue (LEAD) | Revenue earned in period: monthly members×fees + prorated contracts + court/partner/activation | EBITDA & Cash B5:D5 | Σmonthly(memRev+corpRev+actFees+courtPartner) | RM | Y1–Y3 | MODEL OUTPUT | Med | Cockpit, Board, Scenario |
| Exit ARR / run-rate | Year-end run-rate: closing members×fees×12 + contracted corporate ARR | Scenarios K+L | membExit+corpExit | RM | year-end | MODEL OUTPUT | Med | Cockpit, Board |
| Membership exit ARR | Closing members × fee × 12 | Scenarios K | Σtier closing×fee×12 | RM | year-end | MODEL OUTPUT | Med | Cockpit |
| Corporate exit ARR | Signed contracts annualised | Scenarios L | Σproduct counts×ACV | RM | year-end | MODEL OUTPUT | Med | Cockpit, Board |
| Contribution | Revenue − variable costs (allowances, service, points, court opex, programme, sales, AM) | EBITDA & Cash B6 | Σmonthly contribution | RM | Y1–Y3 | MODEL OUTPUT | Med | Cockpit, Scenario |
| EBITDA (provisional) | Contribution − fixed costs | EBITDA & Cash B8 | contribution − fixed×12 | RM | Y1–Y3 | MODEL OUTPUT (PROVISIONAL) | None until fixed costs real | Cockpit, Board, Scenario |
| Break-even month | First month EBITDA ≥ 0 | Monthly Phasing C27 | first m: ebd[m]≥0 | month | 1–36 | MODEL OUTPUT (PROVISIONAL) | Low | Cockpit, Board |
| Peak funding requirement | Minimum cumulative cash, months 1–36 | Monthly Phasing C28 | min(cum cash) | RM | 36m | MODEL OUTPUT (PROVISIONAL) | Low | Cockpit, Board |
| Corporate capacity utilisation | Redeemed corporate hrs ÷ (off-peak sellable×15%×redemption) | Scenarios AI | R/(24322.32×0.15×red) | % | per year | MODEL OUTPUT | Med | Cockpit, Capacity |
| Peak-padel utilisation | Peak hrs × padel share ÷ padel peak sellable | Scenarios AM | T×padelShare/5667.66 | % | per year | MODEL OUTPUT | Low (assumption-dependent) | Cockpit, Capacity |
| Weighted pipeline | Σ qualified employer ACV × probability | Pipeline P46 | Σ acv×prob (cat=employer) | RM | current | ASSUMPTION | Low | Cockpit, Pipeline |
| Founding cohort | Y1=min(80,request); later ×(1−churn)+tranche | Scenario Drivers E5:E13 | governed formula | members | per year | MODEL OUTPUT (policy FACT: cap) | High (rule) | Membership |
| Corporate Plus limit | Base cap 2 accounts (current design) | Decision #6 / checks | guard in app | accounts | — | FACT (policy) | High | Corporate, Scenario |
| LTV (per tier) | Annual contribution ÷ annual churn | Acquisition Economics F | contribution/12 × 12/churn | RM | lifetime | MODEL OUTPUT | Low (churn unvalidated) | Membership, Scenario |
| Contribution / constrained hr | Product contribution ÷ redeemed hours | CP Diagnostic ★ row | contrib/(inclHrs×red) | RM/hr | annual | MODEL OUTPUT | Med | Corporate, Scenario |
| Court rates | RM90/140 padel, RM70/110 pickleball | Assumptions 21–24 | constants | RM/hr | — | FACT | High | Capacity |
| TRX catchment figures | See TRX tab provenance cards | Intelligence Base §11 / Footfall R&D | sourced ranges | various | as-of dates shown | EXTERNAL RESEARCH / INFERENCE | per card | TRX Centre |
| TAM funnel stages | Catchment × adjustable conversion shares | app-only (never writes to Base) | catchment×shares, overlap-corrected | people | — | ASSUMPTION | Low | TRX Centre |

| Corporate movement metrics (new) | Opening/new/renewed/churned accounts & ARR per product-year | Corporate Sales Economics bridge (concept) | engine mv[][] | RM / accounts | Y1–Y3 | MODEL OUTPUT | Med | Board View bridge |
| Top-up revenue (CP v2) | Paid overage on engaged accounts | CP Optimisation (v1.3) | hours×topupShare×red×blended rate | RM | annual | MODEL OUTPUT | Low | Corporate Products |
| Max safe CP accounts (dynamic) | floor(85% budget headroom ÷ per-account redeemed hrs) | Capacity bridge | engine maxSafeCP | accounts | Y3 | MODEL OUTPUT | Med | Corporate, Scenario |
| Founding discount cost (dynamic) | cohort × (Premium−Founding price) × 12 | Tranche panel | engine foundingDiscountCost | RM | per year | MODEL OUTPUT | Med | Membership |

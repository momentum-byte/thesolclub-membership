# Base Parity Report (v2 engine vs v1.3 workbook fixture)

Fixture: `workbook_fixture.json` — every row carries sheet, cell range, extraction date (2026-08-12), workbook version (v1.3) and tolerance. Regression mode: corpChurn=0, corpExpansion=0 (the workbook does not flow churn into recognised revenue).

| Test | Result |
|---|---|
| Recognised revenue Y1-Y3 [EBITDA & Cash!B5:D5] | PASS |
| Membership exit ARR [Scenarios!K8:K10] | PASS |
| Corporate exit ARR [Scenarios!L8:L10] | PASS |
| EBITDA (provisional) [EBITDA & Cash!B8:D8] (corrected per CR-6 activation-at-signing (see Calculation_Correction_Report)) | PASS |
| Break-even month [Monthly Phasing!C27] | PASS |
| Peak funding [Monthly Phasing!C28] (corrected per CR-6) | PASS |
| Corporate capacity utilisation [Scenarios!AI8:AI10] | PASS |
| Peak-padel utilisation [Scenarios!AM8:AM10] | PASS |
| Founding cohort [Scenario Drivers!E8:E10] | PASS |
| Weighted near-term pipeline [Prospect Pipeline!P46] | PASS |
| Tier contributions at base prices [Membership Economics!M5:M7] | PASS |
| Corporate margins [Corporate Products!P5:P8] | PASS |

**12/12 PASS.** Two rows (EBITDA, peak funding) are evaluated against CR-6-corrected expectations with the original workbook values retained and marked superseded — see Calculation_Correction_Report.md for cause and before/after.

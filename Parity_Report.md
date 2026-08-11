# Application Parity Report — app engine vs v1.3 workbook

**Method:** the JS engine (`assets/calc.js`) was executed in Node against the v1.3 Base inputs and compared with expected outputs generated independently from the v1.3 model logic. The same test runs in-browser at every load (Assumptions & Evidence → parity table); discrepancies are displayed, never patched.

**Result (node run, 2026-08-12):**
```
PARITY: 37/37 PASS
```
**In-app runtime check:** 17/17 PASS (recognised revenue, EBITDA, exit ARRs, break-even month 19, peak funding, capacity, peak padel, founding cohort).
**Functional guards verified headlessly:** CP third account under current design → over-cap guard + 87.2% + CAPACITY ALERT (matches workbook bridge exactly); CP v2 design at 3 accounts → 84.2%, compliant; Reset restores Base (recognised Y1 = 2,023,883).
**One discrepancy found and fixed during build:** the initial parity constant for Y2/Y3 member totals used the pre-decision-lock grid (1,020) instead of the Founding-governed value (992.4). The constant was corrected to match v1.3; the engine was already right. No displayed value was manually adjusted.

# Scenario-Control Coverage Report

Every visible Scenario Lab control mapped to its engine input and expected outputs; test asserts each output actually changes. No inert controls remain (v1's corporate churn/expansion controls were inert — now real, CR-2).

| Control → engine input | Observed changed outputs | Result |
|---|---|---|
| Social price → prices.Social | recognised,membExitARR,contribution | PASS |
| Premium price → prices.Premium | recognised,ltv | PASS |
| Founding price → prices.Founding | recognised,foundingDiscountCost | PASS |
| Member targets Social → memberTargets.Social | members,recognised | PASS |
| Member targets Premium → memberTargets.Premium | members,recognised | PASS |
| Founding request → foundingRequest | foundingCohort,membExitARR | PASS |
| Founding tranches → foundingTranches | foundingCohort,membExitARR | PASS |
| Individual churn → churn | ltv,members,ebitda | PASS |
| CAC → cac | payback,peakFunding | PASS |
| Corporate churn → corpChurn | corpRecognised,mv | PASS |
| Corporate expansion → corpExpansion | corpExitARR | PASS |
| SME accounts → corp.SME | corpExitARR,corpCapacity | PASS |
| CP accounts → corp.CP | corpExitARR,corpCapacity | PASS |
| Enterprise accounts → corp.Ent | corpExitARR,corpCapacity | PASS |
| Anchor accounts → corp.Anc | corpExitARR,corpCapacity | PASS |
| SME ACV → acv.SME | corpExitARR | PASS |
| Enterprise ACV → acv.Ent | corpExitARR | PASS |
| Anchor ACV → acv.Anc | corpExitARR | PASS |
| CP design → cpDesign | corpCapacity,contribPerHr,maxSafeCP | PASS |
| Visit multiplier → visitMult | recognised | PASS |
| Corporate redemption → corpRed | corpCapacity | PASS |
| Partner share → partnerShare | recognised | PASS |
| Dining attach → attach.dinRate | recognised | PASS |
| Recovery attach → attach.recRate | recognised | PASS |
| Padel share → padelShare | peakPadel,recognised | PASS |
| Off-peak share → offpeakShare | peakPadel | PASS |
| Fixed costs → fixedMonthly | ebitda,breakEven,peakFunding | PASS |
| Court discount → courtDiscount | recognised | PASS |

28/28 PASS.

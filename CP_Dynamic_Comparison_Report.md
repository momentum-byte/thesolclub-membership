# Corporate Plus Dynamic Comparison Report

The design comparison is now recomputed live under the current scenario (CR-3) — verified values at v1.3 Base:

| Design | ACV | Incl. hrs | Redeemed | Contribution | Contribution/hr | Padel burden | Max safe accounts |
|---|---|---|---|---|---|---|---|
| Current (132h, global 40% padel) | RM72,000 | 132 | 85.8 | RM39,138 | RM456 | 34.3 hrs | **2** |
| ★ v2 (96h + 20% top-up + 25% padel) | RM72,000 | 96 | 62.4 | RM40,109* | RM643* | 15.6 hrs | **3** |
| Lower hours (96h) | RM72,000 | 96 | 62.4 | RM39,777 | RM637 | 25.0 hrs | 3 |
| Pickleball-weighted (132h, 20% padel) | RM72,000 | 132 | 85.8 | RM39,315 | RM458 | 17.2 hrs | 2 |
| Courts paid separately | RM60,000 | 0 | 0 | RM33,200 | n/a | 0 | not capacity-capped |

*v2 includes top-up revenue net of court opex (engine-computed; varies with scenario sport mix).

Guard lifecycle (headless-verified): 3 accounts under Current → over-cap + 87.2% + CAPACITY ALERT naming the constraint; Apply v2 → clears at 84.2% with ceiling 3; 4 accounts under v2 → over-cap + 86.8% + alert. The interface can never approve a third Base-case account silently — a visible design change or a flagged alert is always required.

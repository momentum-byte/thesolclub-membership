# Metric Dictionary — board vocabulary (locked, v1.3)

**Recognised revenue (LEAD metric).** Revenue actually earned in the period. Members contribute from join month; contracts prorate from start month. Y1 Base: RM2.02M. Never interchangeable with any ARR figure.
**Contracted ARR (corporate).** Annualised value of signed corporate contracts at a point in time. Y1 Base: RM780k.
**Exit ARR / run-rate.** Year-end annualised run-rate (closing members × fees ×12 + contracted corporate ARR). Y1 Base: RM3.65M. A speedometer, not distance travelled — always label "run-rate".
**New / Renewal / Expansion / Churned ARR.** Corporate ARR motion per the Corporate Sales Economics bridge; new ARR includes replacement of churned ARR.
**Pipeline ARR (qualified, unweighted).** Σ proposed ACV, qualified near-term employers only: RM918k. Not committed.
**Probability-weighted pipeline.** Pipeline × management-assumed probabilities: RM346,380 near-term (+RM43,200 future PwC 2029). Not a forecast.
**Cash collected.** NOT MODELLED — do not report.
**Contribution.** Revenue minus variable costs; before fixed costs and CAC.
**EBITDA (provisional).** Contribution minus fixed costs. PROVISIONAL while fixed costs are placeholders (RM265k/mo).
**LTV (contribution-based).** Annual contribution ÷ annual churn. Premium: RM25.9k / RM17.6k / RM12.9k at 15% / 22% / 30% churn. (Corrects earlier narrative pairings; workbook formulas were always this definition.) Never computed on subscription revenue.
**CAC payback.** CAC ÷ monthly contribution. Premium at RM500: ~1.5 months.
**Corporate capacity utilisation.** Redeemed corporate hours ÷ redeemable budget (2,371 hrs Base). Alert >85%.
**Peak-padel utilisation.** Peak demand × padel share ÷ padel peak sellable (5,668 hrs). Assumption-dependent until booking curves exist.
**Contribution per constrained court-hour.** The corporate ranking metric: product contribution ÷ redeemed hours. CP current RM456; CP v2 ~RM637.
**Capacity-weighted opportunity value (pipeline).** Weighted ARR ÷ redeemed hours — makes low-capacity, high-ARR accounts visibly more attractive.

**Corporate ARR movement (v2).** Opening → renewal (−churn) → +expansion (mid-year) → +new (growth at grid proration; replacements at half-year) → exit. Churned ARR must be re-sold before growth counts — 'New ARR' is therefore the honest sales target.
**Top-up revenue (Corporate Plus v2).** Paid court overage beyond included credits, at member rates, consuming general off-peak inventory — NOT corporate allocation. Engine-computed per design.
**Max safe accounts (dynamic).** Recomputed per design + scenario: floor((85%×redeemable budget − other products' redeemed hours) ÷ per-account redeemed hours).
**Locally selected management scenario.** Browser-local marker only. Production approval requires authenticated user, timestamp, approver, rationale, version and an immutable audit record.

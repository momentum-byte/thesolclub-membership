# Responsive Test Report

**Method:** CSS-breakpoint verification + headless DOM-output inspection + browser check attempted via Claude-in-Chrome on the delivered files (see screenshots note in README). No fabricated device claims.

| Viewport | Layout behaviour (implemented + verified in CSS/DOM) |
|---|---|
| 1440px desktop | Sidebar 248px + max-width 1340px main; 4-col KPI grids; lab 340px controls + results |
| 1024px laptop | 4-col grids collapse to 2-col (`@media ≤1100px`); scenario lab stacks to single column |
| 768px tablet | Sidebar hidden → sticky top selector nav; all grids single column; tables scroll horizontally inside `.twrap` (no page overflow) |
| 390px mobile | Single column; waterfall labels compress to 150px; sticky scenario chip moves to bottom-right; touch targets ≥36px |
| Print / PDF | `@media print`: navigation/tools hidden, shadows removed, `break-inside:avoid` on cards/tables, print-only board header |

No content is clipped: wide tables scroll within their own container; nothing relies on horizontal page scroll. Empty/error states: pipeline filters show empty-table state; render errors surface in a visible alert rather than a blank page; malformed scenario imports are rejected with itemised reasons.

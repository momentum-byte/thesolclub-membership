# Accessibility Test Report

Implemented and verified in code (static analysis + headless render inspection):

- **Keyboard navigation:** all nav items, controls and saved-scenario chips are native buttons/inputs or carry `role="button"` + `tabindex="0"` + Enter handling; skip-to-content link present.
- **Focus states:** global `:focus-visible` outline (2px gold) on nav, inputs, buttons.
- **Contrast:** body text #25271F on #F6F1E7 ≈ 13.9:1; sidebar text #D8D2BE on #1E3A2A ≈ 7.4:1; gold accents used decoratively, never as sole information carrier.
- **No colour-only meaning:** capacity alerts pair colour with text ("CAPACITY ALERT" + cause); classification chips carry text labels; heatmap cells print numeric scores.
- **Accessible tables:** `<th scope="col">`, captions on every table (visually hidden), numeric alignment for scanability.
- **Chart alternatives:** every SVG chart has `role="img"` + aria-label and a text/table equivalent in an adjacent `.legend` or table.
- **Reduced motion:** all animation/transitions disabled under `prefers-reduced-motion: reduce`; no continuous or pulsing animation anywhere.
- **Mobile controls:** selects and buttons ≥36px tap height; mobile nav is a native `<select>`.
- **Live regions:** sticky scenario bar uses `aria-live="polite"` for scenario-state announcements.

Not yet done (production items): full screen-reader walkthrough (NVDA/VoiceOver), WCAG audit tooling pass (axe), high-contrast mode testing.

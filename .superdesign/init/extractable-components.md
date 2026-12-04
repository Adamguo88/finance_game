# Extractable reusable patterns

## CharacterStatus
- Source: src/app/components/StrategyDeck.tsx
- Category: basic
- Description: avatar and five observed life statuses; no invented goals.
- Extractable props: active scenario name/age/state displayed in draft.
- Hardcoded: labels, structure, colors and SVG avatar appearance.

## ResourceHud
- Source: src/app/page.tsx (Totals and studioFinances)
- Category: layout
- Description: current cash/assets/debt/netWorth/cash change plus expandable detail.
- Extractable props: currentMonth, age, riskVisible.
- Hardcoded: labels and visual styles; prototype values are explicitly synthetic.

## MonthInput
- Source: src/app/components/MonthInput.tsx
- Category: basic
- Description: month/age input; production semantics must remain unchanged.
- Extractable props: currentMonth.
- Hardcoded: labels, controls and focus styling.

No existing separate Navbar/Footer/Button component; shell is inline in page.tsx and native styled DOM. Brand is LIFE STUDIO text, not an image logo; app icon is not substituted as brand.

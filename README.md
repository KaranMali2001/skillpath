# Skillpath

Landing page for a fictional learning platform, built in Framer. The real work is the
**Courses section** — a React code component that pulls live data from a deliberately flaky API
and handles every failure state gracefully.

- **Live site:** https://sleepy-interfaces-077899.framer.app
- **The component:** [`src/components/CoursesSection.tsx`](src/components/CoursesSection.tsx)

## What this repo is

This Vite + React 18 project is the **source of truth** for the code component. The exact same
`CoursesSection.tsx` runs here (with hot reload against the live API) and inside Framer as a code
component — unchanged. The trick is a Vite alias in [`vite.config.ts`](vite.config.ts) that maps
the `"framer"` import (`addPropertyControls`, `ControlType`) to a local no-op shim
([`src/framer-shim.ts`](src/framer-shim.ts)), so the real Framer import compiles locally as a no-op.

React 18 is pinned on purpose — it matches Framer's runtime.

```bash
npm install
npm run dev     # open the local URL, hard-refresh to hit the ~1/3 API failures
npm run build   # typecheck + production build
```

## The Courses section — design decisions

**Data.** GET-only fetch with an AbortController and a small retry budget (up to 3 attempts with
backoff), so the API's intentional ~1/3 404/500s self-heal before the user ever sees an error. A
user-facing **Retry** button is the final fallback. Courses and country are fetched independently.

**Currency.** `pricePaise / 100` → ₹ (`Intl.NumberFormat('en-IN')`), `priceUsdCents / 100` → $
(`en-US`). 199900 paise renders as ₹1,999; 3999 cents as $39.99.

**The region-vs-courses failure split.** If the country call fails but courses load, the grid still
renders in **INR** (the platform's home currency — the `mangoId` is a TagMango id) with a small,
non-blocking notice and a "retry region" action. We never blank the page and never show two
currencies at once.

**Four states.** Loading → skeleton cards. Error → message + Retry. Empty → distinguishes an empty
API response from a search that filtered everything out. Working → the grid.

**Responsive.** Columns are chosen from the container's width via a `ResizeObserver` (3 / 2 / 1),
not viewport media queries — so it behaves correctly inside Framer at any canvas size and never
breaks between breakpoints. The CSS grid auto-flows, so a 5–10 card count always lays out cleanly.

**Card.** Name, 2-line-clamped description, price in the right currency, `courseType`
(Original/Workshop — the extra field a learner would want), and a Refundable badge shown only when
`refundable` is true.

**Extras.** Search (name/description/category), sort-by-price, skeleton loaders, retry, refundable
badge — all included.

**Property controls (two, for a designer).** Section heading text and the accent color, both driving
the live component in Framer's panel.

## Files

| File | Purpose |
|---|---|
| `src/components/CoursesSection.tsx` | The code component (fetch, states, currency, responsive, controls) |
| `src/components/Hero.tsx`, `Footer.tsx` | Local previews of the surrounding sections |
| `src/framer-shim.ts` + `vite.config.ts` | Lets the Framer import run locally unchanged |

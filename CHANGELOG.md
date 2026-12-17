# Changelog — Dream Trips Hurghada demo (merged A + B)

Static demo merged from Experiment A (services explorer, WhatsApp, EN/DE)
into Experiment B (this Astro codebase). No backend, bot or API calls.

## Homepage structure

Hero → Stats strip → Services explorer → About (short intro + link to the
full About page) → How it works → Guest notes → FAQ → Final CTA → Footer.
The old "Every trip, one clear price" price-board section was removed earlier;
prices live on the service cards (plus each service detail page).

## Services (20 trips)

- Explorer design/grid from Experiment A: 4 per row, 3 at ≤1250px, 2 at
  ≤880px, 1 at ≤560px; search box, sort dropdown (our ui/select), category
  pills (Islands & Sea, Safari & Adventure, Diving & Water, Culture & City,
  Wellness & Specials), result count, empty state.
- Card photos now stagger in per row (120ms→80ms per column, column count
  read from the live grid, so filters/sort/breakpoints stay correct).
- Every trip has its own photo (Unsplash, stored locally as avif/webp);
  sources in IMAGE_SOURCES.md. Every price shows "Round-trip transfer
  included" (DE: "Hin- und Rücktransfer inklusive").
- Card button "Inquire / Anfragen" opens WhatsApp (wa.me) with a pre-filled
  message naming the trip and price.

## WhatsApp (replaces phone calls)

- One config constant: `WHATSAPP_NUMBER` in `src/config.ts` (placeholder
  "REPLACE_ME"); all links built via `waLink()`.
- Header: "Plan a Trip" primary kept; phone button replaced by a WhatsApp
  button. Footer, contact page/modal error/call links, CTA section all
  point to wa.me. No `tel:` links remain; no floating WhatsApp button added.
- "Plan a Trip" modal keeps its 4-step flow; on submit it calls the
  `submitLead(data)` placeholder hook (Advanced package: API/Telegram/email)
  and opens WhatsApp with a clean summary (trip, hotel/area, stay type,
  persons, timing, name, phone/WhatsApp, email, transfer wish, notes).
  Contact form does the same. Focus trap/Esc handling kept from the template.

## Language EN/DE

- EN|DE toggle in header and mobile menu. Default DE; choice remembered in
  localStorage (`dt-lang`, try/catch); `<html lang>` follows.
- Single translations source `src/i18n.ts` applied at runtime (no duplicated
  pages): headings split-text rebuilds, plain strings, placeholders,
  aria-labels, buttons, services (titles/descriptions/categories), FAQ,
  guest notes, footer, meta title/description (home), modal + contact form
  copy (copyDe props), sort dropdown labels, browser title. German is
  Sie-form tourism wording; proper trip names stay.

## Header / placeholders / fixes

- Nav simplified to 5: Trips, How it works, Guest notes, FAQ, About.
- Guest notes labelled "Sample reviews (placeholder)" via
  `SHOW_PLACEHOLDER_TAG` in `src/config.ts`; first names only, no photos.
- Footer wordmark: "Dream Trips." spans the full width on one row and
  shrinks with the window (19.22cqw); footer photo credits line removed.
- Cream token is `#ededed`. About intro trimmed (link to /about/); heading
  spacing bugs fixed ("How a day…", "kind of day…" missing spaces).
- Removed earlier: hero badge line, hero ticket bar, price board section,
  card dividers/CTAs (WhatsApp CTA added back per merge spec).

## Verification (2026-12-12)

Dev server checks at 1440/900/800/390px: explorer search/pills/sort/empty
state, DE default + EN toggle + persistence, WhatsApp hrefs contain the trip
message, modal flow to the WhatsApp summary, all 20 images load, no
horizontal scroll, one h1 per page, `npm run build` passes (30 pages).
Full pytest suite not run (static demo; backend tests were removed).

## Not in this demo

Legacy single-file frontend (`index.html` / `dist-legacy`) unchanged.

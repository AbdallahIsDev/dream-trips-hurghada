# Services Explorer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. User said "go" on the approved design; implement inline in this session.

**Goal:** Rebuild the home services section as the `#trips` explorer from `C:/Users/11/dream-trips-hurghada.html` (same layout, grid, breakpoints, images) using our Card, EstimateButton and ui/select components, and move About under Services.

**Architecture:** Astro static cards (all 20 trips) rendered server-side with our `Card.astro`; a small inline script does search/category-pill/sort filtering by hiding and reordering the DOM cards. Sort dropdown is our React `ui/select` island dispatching a window event. Reference Unsplash photos are downloaded locally and converted to avif/webp like the existing travel photos.

**Tech Stack:** Astro, React islands (`@base-ui/react` Select), travel.css tokens, sharp for image conversion.

**Spec:** Approved design in chat, 2026-12-12 ("go"). Source section: `C:/Users/11/dream-trips-hurghada.html` lines 98-136 (CSS), 312-344 (markup), 520-592 (data), 608-660 + 784-785 (filter/sort logic).

## Global Constraints

- Same grid as reference: `repeat(4,1fr)`, ≤1250px 3 cols, ≤880px 2 cols, ≤560px 1 col, gap `40px 24px`.
- Same images as reference file (20 Unsplash photos, mapped by trip), stored locally in `assets/images/travel/trips/`.
- Our components only for card/button/dropdown: `Card.astro`, `EstimateButton.astro`, `ui/select.tsx`.
- No server: filtering is client-side over static cards.
- Cream token stays `#ededed`. Full pytest suite not run.
- Legacy `index.html` untouched.

## Review Focus

- Search with no matches shows empty state and "0 trips" (pinned in Task 4 check).
- Private Speed Boat shows "per person" under its price; no other card does.
- Sort price low→high reorders cards; featured restores original order.
- Card photo reveal hooks (`.card .ph img`) still present so load-order script keeps working.
- Mobile 390px: one column, toolbar wraps, pills wrap.

---

### Task 1: Reference images + trip categories in data

**Files:**
- Create: `assets/images/travel/trips/<slug>.jpg` (20 downloads), converted `.avif`/`.webp`
- Modify: `clients/dream-trips.json` (services[].image, services[].cat, private-speed-boat perPerson; new copy slots)
- Modify: `src/data/site.ts` (Service gains `cat?`, `perPerson?` if present passthrough is not automatic — check)

**Interfaces:**
- Produces: `Service.cat` in {"islands","safari","diving","culture","wellness"}; `Service.image` = `assets/images/travel/trips/<slug>.avif`.
- Copy slots added: `tripsSearchPlaceholder`, `tripsSortLabel`, `tripsSortFeatured`, `tripsSortPriceAsc`, `tripsSortPriceDesc`, `tripsSortName`, `tripsCatAll`, `tripsCatIslands`, `tripsCatSafari`, `tripsCatDiving`, `tripsCatCulture`, `tripsCatWellness`, `tripsEmptyTitle`, `tripsEmptyText`, `tripsPerPerson`, `tripsBookLabel`.

- [ ] **Step 1:** Map reference trips to our slugs (check `clients/dream-trips.json` slugs) and download each `U(id)` Unsplash photo (`?w=1100&q=80&auto=format&fit=crop`) with Invoke-WebRequest to a temp folder.
- [ ] **Step 2:** Convert each to `.avif` + `.webp` with sharp into `assets/images/travel/trips/<our-slug>.{avif,webp}`; delete jpg/temp copies.
- [ ] **Step 3:** Update each service in `clients/dream-trips.json`: image path, `cat` per reference mapping (islands: orange-bay-island, hula-hula-island, eden-island, mahmya-island, private-speed-boat, speed-boat-trip; safari: super-safari-baby-lion, super-safari, private-safari, horse-riding; diving: diving-two-dives, diving-four-dives, scuba-diving, parasailing; culture: cairo-trip, luxor-karnak-hatshepsut, luxor-balloon, hurghada-city-tour; wellness: massage-program, romantic-wedding), `perPerson: true` only on private-speed-boat. Add copy slots (English, from reference EN strings).
- [ ] **Step 4:** Verify JSON parses (`node -e JSON.parse`) and all 20 image files exist.

### Task 2: Card.astro foot (price + per-person + our button)

**Files:**
- Modify: `src/components/home/Card.astro`

**Interfaces:**
- Consumes: new props `perPerson?: boolean`, `bookLabel?: string`, `cat?: string`, `priceNum?: number`.
- Produces: `<article class="card" data-cat data-price data-name>` with `.card-foot` containing price block and `EstimateButton` when `bookLabel` given. Photo markup (`.photo > .ph[data-src] > picture`) unchanged.

- [ ] **Step 1:** Extend Props; import EstimateButton.
- [ ] **Step 2:** Replace trailing price `<p>` with foot: price span (+ `<small>` perPerson label when set) and EstimateButton (variant default, icon none, label bookLabel) when provided.
- [ ] **Step 3:** Add data attributes on article for filtering (`data-cat`, `data-price`, `data-name` from title+desc+tag lowercased at render).

### Task 3: Sort dropdown island (our ui/select)

**Files:**
- Create: `src/components/TripSortSelect.tsx`
- Consumes: `ui/select` exports (check its props: items, value, onValueChange).
- Produces: island rendering label + Select; on change dispatches `window.dispatchEvent(new CustomEvent("trips:sort", { detail: value }))`.

- [ ] **Step 1:** Read `ui/select.tsx` API; props = `{ label, options: {value,label}[], defaultValue }`.
- [ ] **Step 2:** Implement with Select/SelectTrigger/SelectValue/SelectContent/SelectItem; wrapper keeps reference `.select-wrap` look via className hooks styled in travel.css.

### Task 4: ServicesHome explorer + CSS + About order

**Files:**
- Modify: `src/components/home/ServicesHome.astro` (rewrite)
- Modify: `src/styles/travel.css` (services/explorer styles; remove old grid/more rules it replaces)
- Modify: `src/pages/index.astro` (ServicesHome before AboutHome)

**Interfaces:**
- Consumes: all trips from `getSite().services` (no slice), `Card` (Task 2), `TripSortSelect` (Task 3), copy slots (Task 1).
- Produces: `#services` section with `.sec-head` (stacked), toolbar (search input `#tripSearch`, sort island), pills `#tripPills` (All + 5 cats, server-rendered buttons with `data-cat`), `#tripCount` aria-live, `#tripGrid` of `.card`s, `#tripEmpty` hidden empty state, inline filter script.

- [ ] **Step 1:** Rewrite ServicesHome: head from copy (servicesTitleA/B/C + servicesIntro), toolbar, pills from cat list derived from services present, count, grid of all Cards (bookLabel from copy), empty state, script: state {cat, query, sort}; apply() hides non-matching (data-cat + search text in data-name), sorts by appending cards (featured = original order via stored index), updates count (`<strong>n</strong> trip(s)` + `: Category` when filtered) and empty toggle. Listen to search input, pill clicks, `trips:sort`.
- [ ] **Step 2:** travel.css: section bg/borders like reference `.trips` (light bone bg, border-block), `.sec-head` stacked margins, toolbar/search/pills/count/empty styles adapted to our tokens, grid with exact reference breakpoints/gaps, card media aspect 16/10 + body/foot/price/small styles for our markup, sort select wrapper. Remove superseded `.services .grid` column rules and card-price-dot usage.
- [ ] **Step 3:** index.astro: swap AboutHome/ServicesHome order.
- [ ] **Step 4:** Verify on dev server (puppeteer-core, no-save): HTTP 200; 20 cards; pill "Safari & Adventure" → 4 visible; search "orange" → 1; sort price-asc → first card price €25 and order ascending; no-match search → empty state visible; 390px one column. Screenshot `#services`.
- [ ] **Step 5:** `npm run build` passes. Clean temp scripts, `npm prune`.

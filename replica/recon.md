# Get Cabs — Replica Recon

**Project:** Get Cabs (getcabs.in)  
**Repository:** Fleezo-dev/Get-Cabs  
**Baseline branch:** main  
**Recon date:** 2026-12-12  
**Status:** Read-only source inspection; no production changes

## 1. Objective

Improve the existing Get Cabs website without discarding useful content, route coverage, SEO equity, or customer journeys. Use a controlled rebuild of the frontend and shared business logic, keeping the current site live until the replacement passes acceptance tests.

This document is a source-based inventory, not a claim that every current feature has been verified in a live browser.

## 2. Existing technical baseline

- Static multi-page HTML, CSS and vanilla JavaScript are the primary customer-facing implementation.
- Vite is used for asset/build processing.
- Express provides `/api/health`, `/api/autocomplete`, and `/api/chat`.
- React 19 and TypeScript dependencies exist, but `src/App.tsx` currently renders an empty div.
- Google GenAI is used by the chatbot.
- Ola Maps autocomplete is proxied through the Express backend, with an OSM Nominatim fallback.
- WhatsApp is the primary booking handoff.
- Google Ads / Analytics tags and conversion events are present.

## 3. Page and screen inventory

| ID | Page / screen | Current source | Main purpose |
|---|---|---|---|
| S01 | Homepage | `index.html` | Brand introduction, booking tabs, service discovery |
| S02 | Local booking | Homepage panel | City taxi enquiry |
| S03 | One-way booking | Homepage panel | Single-destination enquiry |
| S04 | Outstation booking | Homepage panel | Round-trip enquiry |
| S05 | Hourly booking | Homepage panel | Hourly rental enquiry |
| S06 | Routes | `routes.html` | Destination and route discovery |
| S07 | Tariff card | `tariffs.html` | Vehicle/service rates |
| S08 | Tour listing | Homepage sections / tour links | Tour discovery |
| S09 | Tour details | `tour-*.html` | Individual tour package pages |
| S10 | Blog listing | `blogs.html` | Travel content discovery |
| S11 | Blog details | `blog-*.html` | Individual travel articles |
| S12 | FAQ | `faq.html` and homepage FAQ | Customer questions |
| S13 | Contact | `contact.html` | Contact and enquiry |
| S14 | Policies | Privacy, terms, cancellation pages | Legal and customer policy information |

### Current page inventory from repository tree

- Homepage: `index.html`
- Routes: `routes.html`
- Tariffs: `tariffs.html`
- Blogs: `blogs.html`
- Contact: `contact.html`
- FAQ: `faq.html`
- Policies: `privacy-policy.html`, `terms-conditions.html`, `cancellation-policy.html`
- Tour pages: `tour-isha-yoga.html`, `tour-kanyakumari.html`, `tour-kerala-coastal.html`, `tour-kodaikanal.html`, `tour-munnar.html`, `tour-nilgiris.html`, `tour-pilgrimage.html`, `tour-wildlife-safari.html`, `tour-yercaud.html`
- Blog articles: `blog-airport-guide.html`, `blog-hill-drives.html`, `blog-isha-guide.html`, `blog-oneway-vs-round.html`, `blog-ooty-guide.html`

## 4. Core customer journeys

### F01 — Local ride
1. Select Local.
2. Enter pickup and destination.
3. Choose date/time and vehicle where available.
4. Review estimated fare.
5. Review booking details.
6. Continue to WhatsApp to submit the enquiry.

### F02 — One-way drop
1. Select One-way.
2. Enter pickup and destination.
3. Select travel date and vehicle.
4. Resolve a fixed destination fare or an approved formula.
5. Review estimate and exclusions.
6. Continue to WhatsApp.

### F03 — Outstation round trip
1. Select Outstation.
2. Enter pickup and destination.
3. Select departure and return dates.
4. Select vehicle category.
5. Calculate minimum daily distance and driver allowance separately.
6. Clearly disclose tolls, permits and parking treatment.
7. Continue to WhatsApp.

### F04 — Hourly rental
1. Select Hourly.
2. Choose duration/package.
3. Enter pickup and date/time.
4. Select vehicle.
5. Calculate included hours/distance and extra usage.
6. Continue to WhatsApp.

### F05 — AI assistant
1. Customer enters a question.
2. Frontend posts message/history to `/api/chat`.
3. Server responds using approved business information and tariff data.
4. Assistant offers a call/WhatsApp enquiry handoff.

### F06 — Address autocomplete
1. Customer types at least two characters.
2. Local suggestions appear.
3. Server-side Places lookup supplements local suggestions.
4. Customer selects a suggestion.
5. Selection populates the booking field.

## 5. Source-inspection findings

### P0 — Security and customer data
- A Maps credential is hardcoded in `server.ts` and repeated in `.env.example`. Treat it as exposed; rotate/revoke it and use an environment secret only. Do not copy the old value into new files or documentation.
- Booking summary and autocomplete values are inserted into HTML strings. Replace with safe DOM text rendering / React text nodes and validate all user inputs.
- Add server-side request validation, rate limiting and sensible upstream timeouts to public endpoints.
- Avoid logging customer phone numbers or full booking details unnecessarily.

### P1 — Pricing correctness
- Fare logic is duplicated in `script.js`, `tariffs.html`, homepage content and chatbot system/fallback prompts in `server.ts`.
- Local fare formula in JavaScript conflicts with comments and other public tariff text.
- One-way, round-trip and hourly values are inconsistent across files.
- Fixed-route prices must remain explicit route overrides; do not silently replace them with a general formula.
- No price should be published or deployed until its source and effective date are approved.

### P1 — Booking reliability
- Current form creates a summary and WhatsApp link; source inspection did not identify a booking persistence or SMS delivery service.
- Current confirmation copy implies SMS and driver details will be sent. Change to an accurate enquiry handoff unless those services are actually integrated.
- Preserve WhatsApp as a reliable fallback and ensure the message includes all validated booking fields.
- Prevent duplicate click/submission events and track successful WhatsApp handoff separately from an actual confirmed booking.

### P1 — Address autocomplete
- Homepage CSS hides the autocomplete dropdown, including its open state, with `display:none !important`.
- Remove the conflicting rule and ensure focus, keyboard navigation, selection, loading, empty and error states work on mobile and desktop.
- Verify Ola Maps and fallback provider usage, key restrictions, quotas, privacy and terms before launch.

### P1 — Build and routing
- Vite build input currently lists only a subset of repository HTML pages.
- Confirm all required public pages are included in production output.
- Express catch-all currently returns `dist/index.html` for unmatched paths; avoid masking missing pages as homepage responses.
- Verify hosting platform, build command, output directory, runtime and domain redirects before release. Do not assume a hosting provider.

### P2 — SEO and content integrity
- Homepage Open Graph type is `article`; homepage should generally use `website`.
- Verify canonical host consistency across redirects, page canonicals, sitemap and internal links.
- Verify Open Graph image URLs in production output.
- Sitemap contains stale last-modified values and both root and index homepage URLs.
- Validate business address, service-area claims, operating hours, reviews, fleet counts, security claims and dispatch guarantees before retaining structured data or marketing copy.
- Preserve existing indexed URLs where possible. If URLs change, create and test one-to-one redirects.

## 6. Tariff data policy

A single versioned tariff configuration is the source of truth. It must be consumed by:
- Fare estimator
- Booking summary
- Tariff pages
- AI assistant
- Any route/package quote component

Keep separate concepts:
- Vehicle category
- Service type
- Base fare
- Per-kilometre rate
- Minimum billable distance / daily coverage
- Included time and distance
- Extra kilometre / extra hour charges
- Driver allowance
- Tolls, permits and parking
- Fixed route overrides
- Effective date and publication status

### Latest known internally approved baseline — NOT YET APPROVED FOR PUBLICATION

| Service | Sedan | SUV |
|---|---:|---:|
| Local | ₹80 base + ₹28/km | ₹100 base + ₹45/km |
| One-way | ₹300 base + ₹28/km | ₹340 base + ₹45/km |
| Round trip | ₹500 base + ₹14/km | ₹500 base + ₹20/km |

Additional known rules:
- Round-trip driver allowance is separate.
- Hourly: latest available earlier instruction was ₹350/hour, 10 km included, additional distance ₹20/km. Reconfirm before publishing because it was not included in the latest vehicle-specific rate set.
- Keep fixed destination prices as explicit overrides until individually reconciled.
- Do not infer driver allowance, minimum coverage or tax treatment where not explicitly confirmed.
- Public quote should present the customer-facing total and relevant exclusions; internal calculation details need not be exposed.

**Important:** These rates are planning inputs from prior approved discussions, not a declaration that all tariffs are finalized for this website. The tariff config should initially mark unconfirmed items as `draft` / `not_public`.

## 7. Proposed information architecture

- Home
  - Hero / booking entry
  - Service categories
  - Why Get Cabs (verified claims only)
  - Popular routes
  - Fleet
  - Tour packages
  - Reviews (verified only)
  - FAQs
  - Contact / footer
- Book
  - Local
  - One-way
  - Round trip
  - Hourly
- Routes
  - Route index
  - Destination details where useful
- Tariffs
  - Local
  - One-way
  - Round trip
  - Hourly
  - Vehicle categories
  - Exclusions / notes
- Tours
  - Tour index
  - Tour detail
- Travel guides
  - Blog index
  - Article detail
- Help
  - FAQ
  - Contact
  - Policies

## 8. Acceptance criteria

- One tariff source powers every fare display and chatbot response.
- Unconfirmed tariffs cannot be accidentally published.
- Fixed-route overrides take precedence over formulas when configured.
- Booking fields are validated and safely rendered.
- WhatsApp enquiry is accurately described as an enquiry, not a confirmed dispatch.
- Autocomplete works by keyboard and touch.
- All public pages build and return the correct page.
- No hardcoded secrets remain in tracked source or sample env files.
- Canonical URLs, sitemap, redirects, structured data and metadata are consistent.
- Mobile layout is tested at common Android widths.
- Google Ads phone/WhatsApp events are distinct and do not falsely count an unsubmitted form as a completed booking.
- Existing public URLs and useful content are retained or redirected.
- Production deployment is not changed until staging acceptance is complete.

## 9. Explicit non-goals for this phase

- No live tariff changes.
- No domain/hosting migration.
- No removal of existing pages before URL/content mapping.
- No invented fleet, safety, review or availability claims.
- No claim of SMS, driver assignment or booking persistence until integrated and tested.
- No deployment to production as part of reconnaissance.

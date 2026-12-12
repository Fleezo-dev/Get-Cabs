# Get Cabs — Website Design Brief

**Brand:** Get Cabs  
**Website:** https://getcabs.in  
**Project type:** Improve and modernize the existing website  
**Design phase:** Approved direction; visual implementation not started  
**Primary audience:** People booking local taxis, one-way drops, outstation round trips, hourly rentals and tours from Coimbatore.

## 1. Design objective

Create a premium, trustworthy, conversion-focused taxi website that feels fast and effortless on Android phones. The site should make it immediately obvious how to book, what type of trip to choose, and how to contact Get Cabs.

Do not make the site look like a generic ride-hailing app dashboard. It is a local taxi operator website with direct enquiry and WhatsApp booking as important conversion paths.

## 2. Brand and visual direction

### Core visual language
- Primary accent: taxi yellow.
- Main dark: deep charcoal / near-black.
- Main canvas: clean white and warm off-white.
- Supporting text: slate / neutral grey.
- Use red sparingly only if required by existing brand assets; yellow should lead the new visual system.
- Use real, believable Indian taxi/fleet and destination photography.
- Prefer clean geometry, generous spacing, clear typography and restrained shadows.
- Avoid excessive gradients, glowing effects, glassmorphism, oversized rounded cards and artificial-looking stock imagery.

### Suggested design tokens

| Token | Direction |
|---|---|
| Primary | Taxi yellow, approximately #FFC928 |
| Ink | Deep charcoal, approximately #171717 |
| Surface | White, approximately #FFFFFF |
| Soft surface | Warm neutral, approximately #F7F7F4 |
| Body text | Dark slate, approximately #454545 |
| Muted text | Neutral grey, approximately #777777 |
| Border | Soft grey, approximately #E7E7E2 |
| Success | Accessible green for confirmed states only |
| Warning | Amber for pending or attention states |

These are starting tokens, not a requirement to recolor every existing asset.

### Typography
- Use a modern, highly legible sans-serif family.
- Strong, compact headings; comfortable body line-height.
- Keep mobile body copy readable without zoom.
- Use tabular numerals for prices and distances.

## 3. Homepage layout

### Header
- Compact utility strip only if it adds real value.
- Get Cabs logo and brand at left.
- Primary navigation: Home, Book a Cab, Routes, Tariffs, Tours, Travel Guides, Contact.
- Prominent Call and WhatsApp actions.
- Mobile menu must be accessible and easy to close.

### Hero
- Clear headline focused on Coimbatore taxi booking.
- Supporting sentence describing actual services, not unverifiable superlatives.
- Primary CTA: Book a Cab.
- Secondary CTA: Call Now / WhatsApp.
- Booking card visible immediately on mobile and desktop.
- Hero image should show a credible vehicle / taxi context, not a generic luxury car unrelated to the actual fleet.

### Booking widget
Use four clear service selectors:
1. Local
2. One-way
3. Round trip
4. Hourly

Each selector reveals only the fields relevant to that journey. Keep the form short. Pickup and destination should have reliable autocomplete. Use clear labels, date/time controls, vehicle selection and phone validation where required.

Display an estimate only when the inputs and tariff rules are sufficient. Show relevant exclusions and distinguish estimate from confirmed booking. Do not expose internal cost calculations unnecessarily.

### Homepage sections
1. Booking hero
2. Service type overview
3. Popular routes
4. Fleet categories
5. Tour packages
6. Why choose Get Cabs — verified facts only
7. Customer reviews — authentic and permissioned only
8. FAQs
9. Final call / WhatsApp CTA
10. Footer with service links, contact and policies

## 4. Booking interaction patterns

### Shared fields
- Pickup
- Destination where applicable
- Date
- Time
- Vehicle category
- Customer contact number

### Local
Keep it minimal: pickup, drop, date/time, vehicle and contact. Local fare calculation must follow the approved local tariff configuration.

### One-way
Pickup, destination, date/time, vehicle and contact. Fixed route prices should take precedence where a valid route override exists. Clearly explain what is and is not included.

### Round trip
Pickup, destination, departure date, return date, vehicle and contact. The calculator must respect minimum billable coverage and the approved allowance/extras policy.

### Hourly
Duration/package, pickup, date/time, vehicle and contact. Display included time/distance and overage policy in plain language.

### Submission state
- Before submit: show an estimate / enquiry summary.
- On WhatsApp handoff: say the enquiry is ready to send or WhatsApp is opening.
- Do not say the ride is booked or driver assigned unless the backend confirms it.
- Preserve the booking summary if WhatsApp cannot open.

## 5. Tariff presentation

- Tariff pages must read from the central tariff configuration.
- Separate Local, One-way, Round trip and Hourly.
- Separate Sedan, SUV and other vehicle categories.
- Show effective date and relevant exclusions.
- Show fixed route overrides as their own list/table.
- Do not publish draft or unconfirmed values.
- Do not imply tolls, permits, parking or driver allowance are included unless the approved rule explicitly says so.
- Keep internal calculation details out of customer-facing quotes unless the customer asks how the fare is calculated.

## 6. Routes and tours

### Routes
- Searchable or scannable route index.
- Group destinations by region or trip type.
- Route cards show destination, relevant vehicle options and approved fare only.
- Each route page should have a clear booking CTA and useful original travel information.
- Preserve existing route URLs wherever practical.

### Tours
- Use real destination imagery.
- Show itinerary, inclusions, exclusions, duration and booking CTA.
- Do not invent package inclusions, permits or sightseeing access.
- Keep tour prices separate from generic kilometre-based fares when they are fixed packages.

## 7. Travel guides and content

- Preserve useful existing articles.
- Improve article readability, headings, internal links and relevant booking CTAs.
- Add author/date information only when accurate.
- Avoid thin, repetitive location pages created only for keyword stuffing.
- Maintain canonical URLs and structured data consistency.

## 8. Mobile-first requirements

- Design for common Android screen widths first.
- Booking form must fit without horizontal scrolling.
- Inputs should have large touch targets.
- Keep Call and WhatsApp CTAs easy to reach without covering form controls.
- Use a sticky mobile booking/contact action only if it does not obscure content.
- Autocomplete list must remain visible above the keyboard and be scrollable.
- Test portrait layout, landscape, slow network and small screens.

## 9. Accessibility and trust

- Visible labels, not placeholder-only labels.
- Keyboard-accessible navigation and autocomplete.
- Clear focus indicators and sufficient contrast.
- Buttons must have explicit accessible names.
- Error messages must explain how to fix the input.
- Do not use fake countdowns, fake scarcity, invented ratings or unverifiable trust badges.
- Clearly distinguish fare estimate, enquiry submitted, booking confirmed and driver assigned.

## 10. SEO and technical constraints

- Preserve existing page URLs unless a documented redirect is created.
- Keep one canonical host and consistent trailing slash policy.
- Use unique title and description per page.
- Use accurate LocalBusiness / TaxiService structured data.
- Only use FAQ and review schema when page content and eligibility support it.
- Verify image URLs after production build.
- Ensure every public page is included in build output.
- Generate sitemap from actual canonical indexable pages.
- Keep Google Ads call and WhatsApp conversion tracking, but measure real events accurately.
- Do not expose API keys in frontend bundles, repository source or sample env files.

## 11. Content tone

- Direct, locally relevant and reassuring.
- Plain English; avoid inflated phrases like “No. 1” unless independently substantiated.
- Use Coimbatore naturally in headings and page copy.
- Make service availability and fare conditions explicit.
- Provide concise Tamil support only where content is properly reviewed.

## 12. Out of scope until separately approved

- Changing live tariffs.
- Hosting or domain migration.
- Replacing WhatsApp booking with a new booking platform.
- Adding SMS, driver dispatch or live GPS features that are not currently integrated.
- Publishing unverified safety, fleet, review or response-time claims.
- Removing old indexed pages without redirects.

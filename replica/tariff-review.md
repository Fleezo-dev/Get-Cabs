# Get Cabs tariff reconciliation — internal draft

**Status: NOT APPROVED / NOT PUBLISHED**

This worksheet records the latest business instructions available on 15 December 2026. It is an internal working reference, not a customer rate card. The website configuration deliberately remains `status: "draft"`, and the quote engine must reject customer quote attempts while it remains draft.

## Latest working tariff instructions

| Service | Sedan | SUV | Coverage and allowance |
|---|---:|---:|---|
| Local daytime | ₹80 base + ₹28/km | ₹100 base + ₹45/km | Local Normal / Minimum Bill waiting: ₹2/minute |
| Local after 10 PM | ₹100 base + ₹30/km | Not separately confirmed | Time-band selection is not yet implemented in the engine |
| Pure one-way drop | ₹18/km | ₹20/km | 130 km minimum + ₹500 driver bata |
| Round trip | ₹16/km | ₹19/km | 250 km minimum + ₹500 driver bata |
| Day rental | ₹2,000/day + ₹12/km | Vehicle applicability not yet confirmed | Variable CC is managed manually; do not hardcode a fixed CC |
| Hourly rental | Minimum 2 hours at ₹375/hour; subsequent hours ₹350/hour | Vehicle applicability not yet confirmed | 10 km per hour included; additional distance ₹25/km |

**Outstation vehicle treatment:** Sedan and SUV have separate per-kilometre rates. Both use the same minimum coverage by service and the same ₹500 driver bata.

## Confirmed handling instructions

1. **Sedan one-way:** ₹18/km, 130 km minimum and ₹500 driver bata.
2. **SUV one-way:** ₹20/km, 130 km minimum and ₹500 driver bata.
3. **Sedan round trip:** ₹16/km, 250 km minimum and ₹500 driver bata.
4. **SUV round trip:** ₹19/km, 250 km minimum and ₹500 driver bata.
5. **Minimum calculated totals:** Sedan one-way ₹2,840; SUV one-way ₹3,100; Sedan round trip ₹4,500; SUV round trip ₹5,250.
6. **Tolls, permits and parking:** Extra where applicable; do not silently include them in the distance rate.
7. **Local waiting:** Local Normal and Local Minimum Bill waiting is ₹2 per minute. Do not assume a grace period unless separately confirmed.
8. **Outstation waiting:** Add additional waiting manually only when required. Do not add an automatic waiting charge or invent a fixed hourly waiting rate.
9. **Day-rental CC:** Variable; manage it manually for the particular booking. Do not publish or hardcode a universal fixed CC amount.
10. **Customer quote display:** Show the final confirmed total and applicable exclusions. Do not expose internal fare arithmetic or the driver-allowance line item by default.
11. **No default tariff:** If a service/vehicle combination has no approved rate, ask for manual confirmation rather than silently substituting a default.

## Implementation gaps

- The current engine supports distance-based local, one-way and round-trip calculations. It does not yet model the local after-10-PM time band.
- Hourly rental needs duration, included distance per hour and excess-distance calculation. The latest figures are documented above but are not configured in the engine.
- Day rental needs day-count and applicable distance handling. The latest figures are documented above but are not configured in the engine.
- Local waiting and manually added outstation waiting are not implemented in the engine.
- Tolls, permits, parking and other trip-specific extras are not automatically added.
- The internal calculation breakdown must not be exposed as a customer-facing itemisation without separate approval.

## Website quotation-flow audit

- The TypeScript tariff engine is connected to a guarded server quote endpoint, and the booking enquiry flow can call it only after the server reports a published tariff configuration.
- The public booking forms still submit booking enquiries for team confirmation. Because the tariff configuration remains draft, they currently show manual fare confirmation and do not calculate or confirm a customer fare.
- The server exposes `/api/tariffs/status` and a guarded `POST /api/quotes/estimate` endpoint. The quote endpoint validates the service/vehicle request, obtains server-side Google Routes driving distance, handles round-trip distance in both directions, and returns only the final total (never internal fare components).
- The public chatbot's offline fallback and legacy tariff/package content previously contained older hardcoded amounts. Those displayed amounts have been replaced with quote-confirmation wording in the shared site script; route/package pricing must be individually re-approved before any figures are reintroduced.
- Explicit vehicle mapping is implemented for the quote endpoint: `sedan` and `prime_sedan` map to Sedan; `prime_suv` maps to SUV; `premium_suv` remains manual because no separate approved Premium SUV rate exists.
- The Google Routes adapter is implemented but requires a server-side `GOOGLE_MAPS_API_KEY`; it is not called while tariffs are draft. See `replica/route-distance-setup.md` for secure setup.
- Local requests at or after 10 PM remain manual because the night time band is not modelled by the current engine. Hourly/day rentals, waiting charges, and all trip-specific extras remain manual.
- Automated customer quotes remain disabled because the tariff config is still draft. The endpoint returns `409 TARIFFS_UNPUBLISHED` before making any Google Routes API request. A no-cost Maps Demo Key may be used for controlled integration testing; production requires a restricted key, confirmed billing and a daily quota. See `replica/route-distance-setup.md`. Do not change the status to published until the remaining service rules are implemented, the route key is configured securely, and end-to-end browser/mobile tests pass.

## Publication gate

Do not change `status` to `published` until the remaining time-band, waiting, hourly/day-rental, vehicle-mapping and extra-charge behaviours are implemented and tested, all required service/vehicle combinations are reviewed, and browser/mobile checks pass. A published configuration must be versioned with an effective date.

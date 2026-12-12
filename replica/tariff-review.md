# Get Cabs tariff reconciliation — internal draft

**Status: NOT APPROVED / NOT PUBLISHED**

This worksheet records the latest known business instructions. It is not a customer rate card. The website configuration deliberately remains `status: "draft"`, and the quote engine must reject customer quote attempts while it remains draft.

## Current working figures

| Service | Vehicle | Working calculation | Minimum / condition |
|---|---|---|---|
| Local | Mini | ₹80 + ₹28/km | No minimum confirmed |
| Local | Sedan | ₹80 + ₹28/km | No minimum confirmed |
| Local | SUV | ₹100 + ₹45/km | No minimum confirmed |
| One-way drop | Sedan | ₹16/km + fixed ₹500 driver allowance | 130 km minimum billable distance |
| One-way drop | SUV | ₹20/km + fixed ₹500 driver allowance | 130 km minimum billable distance |
| Round trip | Sedan | ₹500 + ₹14/km + ₹500 driver allowance per day | 250 km minimum coverage; ₹300 night-halt charge per night |
| Round trip | SUV | ₹500 + ₹20/km + ₹500 driver allowance per day | 250 km minimum coverage; ₹300 night-halt charge per night |
| Hourly rental | As applicable | ₹350/hour, includes 10 km; ₹20/km beyond included distance | Extra-hour / overtime rule still to confirm |
| Day rental | As applicable | ₹2,000/day + ₹12/km | 100 km minimum coverage; included hours and extra-hour rule still to confirm |

These are working figures for internal reconciliation only. The seven local, one-way and round-trip entries currently in the TypeScript configuration are for validation and tests; they cannot produce a public quote while status is draft. Hourly and day-rental figures are documented here but are not configured in the engine.

## Confirmed handling instructions

1. **One-way drop:** Use only the latest one-way rules above. Do not revive the earlier general outstation enquiry pricing or old table (Sedan ₹300 + ₹28/km; SUV ₹340 + ₹45/km). The fixed ₹500 driver allowance for Sedan and SUV is included in the calculated quote total and remains an internal breakdown item by default, not a separate customer-facing line.
2. **Local waiting:** Local Normal and Local Minimum Bill waiting is ₹2 per minute. The exact grace period, if any, and the vehicle/product mapping still need confirmation.
3. **Outstation waiting:** Add additional waiting manually only when required. Do not add an automatic waiting charge or invent a fixed hourly waiting rate.
4. **Day-rental CC:** Variable; manage it manually for the particular booking. Do not publish or hardcode a universal fixed CC amount.
5. **Customer quote display:** Show the final confirmed total and applicable exclusions. Do not expose internal fare arithmetic or the driver-allowance line item by default.
6. **Round-trip extras:** Add a ₹500 driver allowance per day and a separate ₹300 night-halt charge for each night. These are added to the round-trip customer total; count actual trip days and overnight halts. Do not apply a night-halt charge when there is no overnight halt.\n7. **No default tariff:** If a service/vehicle combination has no approved rate, the system must ask for manual confirmation rather than silently substituting a default.

## Rules still needing confirmation

1. **Round-trip driver allowance:** Confirm the amount, whether it is charged per calendar day, and how partial days are treated. It is not currently included in the configured round-trip formula.
2. **Round-trip minimum coverage:** Confirm whether the 250 km minimum applies per trip or per day, especially for multi-day trips.
3. **Hourly rental:** Confirm whether ₹350/hour with 10 km included and ₹20/km beyond is still current, and specify extra-hour / overtime billing.
4. **Day rental:** Confirm whether ₹2,000/day + ₹12/km with 100 km minimum is still current, how many hours are included per day, and extra-hour billing.
5. **Local waiting:** Confirm grace period and whether ₹2/minute applies to Mini, Sedan and SUV alike, for both Local Normal and Local Minimum Bill products.
6. **Tolls, permits and parking:** Confirm that these remain separate at actuals and define how applicable exclusions should appear on the final customer quote.
7. **Vehicle classes:** Confirm whether the local ₹80 + ₹28/km applies to both Mini and Sedan, and identify the exact SUV category covered by ₹100 + ₹45/km.
8. **Fixed route overrides:** Supply exact origin, destination, service, vehicle class and approved customer total for every exception. No historic website fare has been imported.

## Publication gate

Do not change `status` to `published` until all open rules above are confirmed, all required vehicle/service combinations exist, fixed-route exceptions are reconciled, and build/typecheck/browser tests pass. A published configuration must be versioned with an effective date.

## Calculation and implementation notes

- The engine currently adds only the configured one-way driver allowance to the quote total. The confirmed round-trip ₹500/day driver allowance and ₹300/night-halt charge are documented but not yet implemented in the engine; do not assume they are calculated automatically.
- The current engine does not yet model local waiting, manual outstation waiting, hourly rental or day rental. Do not simulate these with hidden defaults; implement them only after the business rules are confirmed.
- Tolls, permits, parking and other extras are not automatically added.
- The internal calculation breakdown must not be exposed as a customer-facing itemisation without separate approval.

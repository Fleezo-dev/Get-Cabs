# Get Cabs tariff reconciliation — internal draft

**Status: NOT APPROVED / NOT PUBLISHED**

This worksheet records the latest known internal figures as a starting point. It is not a customer rate card. The website configuration deliberately remains `status: "draft"`, and the quote engine must reject all customer quote attempts while it remains draft.

## Working figures to verify

| Service | Vehicle | Base | Distance rate | Minimum |
|---|---|---:|---:|---|
| Local | Mini | ₹80 | ₹28/km | Not specified |
| Local | Sedan | ₹80 | ₹28/km | Not specified |
| Local | SUV | ₹100 | ₹45/km | Not specified |
| One-way drop | Sedan | ₹0 | ₹16/km + ₹500 driver allowance | 130 km minimum coverage |\n| Round trip | Sedan | ₹500 | ₹14/km | 250 km minimum coverage |
| One-way drop | SUV | ₹0 | ₹20/km + ₹500 driver allowance | 130 km minimum coverage |\n| Round trip | SUV | ₹500 | ₹20/km | 250 km minimum coverage |

These seven working entries are placed in the TypeScript configuration for validation and test coverage only. They cannot produce a public quote while the status remains draft.

## Rules needing confirmation before publication

1. **One-way drop — latest instruction:** Do not use the earlier general outstation enquiry pricing or the older vehicle-wise table (Sedan ₹300 + ₹28/km; SUV ₹340 + ₹45/km). The new one-way drop rules are Sedan ₹16/km + fixed ₹500 driver allowance, SUV ₹20/km + fixed ₹500 driver allowance, with a 130 km minimum billable distance for both. The calculator adds the fixed allowance internally to the quote total; it is not a separate customer-facing line item by default.
2. **Hourly rental.** Earlier working figure: ₹350/hour including 10 km, then ₹20/km beyond that. Confirm whether this is still current and how extra time is billed.
3. **Day rental.** Earlier working figure: ₹2,000/day + ₹12/km with 100 km minimum coverage. Confirm whether the distance rate is additional to the daily amount, the number of hours included, and extra-hour charges.
4. **Local waiting.** ₹2/minute was previously specified for Local Normal and Local Minimum Bill. Confirm which vehicle classes and local products this applies to, and whether any grace period exists.
5. **One-way driver allowance** is set to a fixed ₹500 for Sedan and SUV in this draft. **Round-trip driver allowance** still needs confirmation of amount and whether it is per calendar day; it is not included in the distance formula.
6. **Tolls, permits and parking.** Confirm that these remain separate at actuals and define how they appear in the final customer quote.
7. **Minimum coverage.** Confirm the 250 km round-trip minimum is per day and how multi-day trips are counted.
8. **Fixed route overrides.** Supply the exact origin, destination, service, vehicle class and approved customer total for every exception. No historic website fare has been imported.
9. **Vehicle classes.** Confirm whether the local ₹80 + ₹28/km rate applies to both Mini and Sedan, and confirm the applicable SUV category.

## Publication gate

Do not change `status` to `published` until the business confirms the open rules, all required vehicle/service combinations exist, fixed-route exceptions are reconciled, and build/typecheck/browser tests pass. A published configuration must be versioned with an effective date.

## Calculation notes

- The engine calculates a distance-based fare and adds an explicitly configured fixed driver allowance to the quote total. The internal breakdown retains the allowance for audit but customer UI should not automatically itemise it.
- Waiting, round-trip driver allowance, tolls, permits, parking and other extras are not automatically added. The configured one-way driver allowance is the exception and is included in the one-way quote total.
- The internal calculation breakdown must not be exposed as a customer-facing itemisation without separate approval.
- No automatic/default tariff may be substituted for a missing vehicle/service rate.

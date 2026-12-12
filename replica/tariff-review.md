# Get Cabs tariff reconciliation — internal draft

**Status: NOT APPROVED / NOT PUBLISHED**

This worksheet records the latest known internal figures as a starting point. It is not a customer rate card. The website configuration deliberately remains `status: "draft"`, and the quote engine must reject all customer quote attempts while it remains draft.

## Working figures to verify

| Service | Vehicle | Base | Distance rate | Minimum |
|---|---|---:|---:|---|
| Local | Mini | ₹80 | ₹28/km | Not specified |
| Local | Sedan | ₹80 | ₹28/km | Not specified |
| Local | SUV | ₹100 | ₹45/km | Not specified |
| Round trip | Sedan | ₹500 | ₹14/km | 250 km minimum coverage |
| Round trip | SUV | ₹500 | ₹20/km | 250 km minimum coverage |

These five working entries are placed in the TypeScript configuration for validation and test coverage only. They cannot produce a public quote while the status remains draft.

## Rules needing confirmation before publication

1. **One-way rates conflict.** A later vehicle-wise working table was ₹300 base + ₹28/km for Sedan and ₹340 base + ₹45/km for SUV. Earlier instructions also distinguished a specifically requested one-way drop at ₹16/km from a general outstation enquiry (even if it is one-way) at ₹30/km plus driver allowance. These rules are not equivalent. No one-way rate is activated in the config.
2. **Hourly rental.** Earlier working figure: ₹350/hour including 10 km, then ₹20/km beyond that. Confirm whether this is still current and how extra time is billed.
3. **Day rental.** Earlier working figure: ₹2,000/day + ₹12/km with 100 km minimum coverage. Confirm whether the distance rate is additional to the daily amount, the number of hours included, and extra-hour charges.
4. **Local waiting.** ₹2/minute was previously specified for Local Normal and Local Minimum Bill. Confirm which vehicle classes and local products this applies to, and whether any grace period exists.
5. **Round-trip driver allowance.** Confirm the amount and whether it is per calendar day. It is not included in the distance formula.
6. **Tolls, permits and parking.** Confirm that these remain separate at actuals and define how they appear in the final customer quote.
7. **Minimum coverage.** Confirm the 250 km round-trip minimum is per day and how multi-day trips are counted.
8. **Fixed route overrides.** Supply the exact origin, destination, service, vehicle class and approved customer total for every exception. No historic website fare has been imported.
9. **Vehicle classes.** Confirm whether the local ₹80 + ₹28/km rate applies to both Mini and Sedan, and confirm the applicable SUV category.

## Publication gate

Do not change `status` to `published` until the business confirms the open rules, all required vehicle/service combinations exist, fixed-route exceptions are reconciled, and build/typecheck/browser tests pass. A published configuration must be versioned with an effective date.

## Calculation notes

- The engine calculates a distance-based subtotal only.
- Waiting, driver allowance, tolls, permits, parking and other extras are not automatically added.
- The internal calculation breakdown must not be exposed as a customer-facing itemisation without separate approval.
- No automatic/default tariff may be substituted for a missing vehicle/service rate.

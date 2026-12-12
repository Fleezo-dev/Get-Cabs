import type { TariffConfig } from "./tariff-engine";

/**
 * Internal working draft only.
 *
 * These values are a reconciliation starting point based on the latest
 * vehicle-wise figures previously discussed. They are NOT approved for
 * publication. Keep status="draft" until every open item in
 * replica/tariff-review.md has been confirmed.
 *
 * Intentionally not configured yet:
 * - One-way: current vehicle-wise figures conflict with earlier special
 *   one-way vs general outstation enquiry rules.
 * - Hourly/day rental: duration, included-distance and excess-time rules need
 *   explicit modelling and confirmation before they can be calculated safely.
 * - Waiting, driver allowance, tolls, permits and parking: not silently
 *   included in distance rates.
 */
export const getCabsTariffs: TariffConfig = {
  schemaVersion: 1,
  configId: "getcabs-public-tariffs-v1",
  status: "draft",
  currency: "INR",
  rates: [
    { service: "local", vehicle: "mini", baseFare: 80, includedKm: 0, perKm: 28 },
    { service: "local", vehicle: "sedan", baseFare: 80, includedKm: 0, perKm: 28 },
    { service: "local", vehicle: "suv", baseFare: 100, includedKm: 0, perKm: 45 },
    {
      service: "round-trip",
      vehicle: "sedan",
      baseFare: 500,
      includedKm: 0,
      perKm: 14,
      minimumBillableKm: 250,
    },
    {
      service: "round-trip",
      vehicle: "suv",
      baseFare: 500,
      includedKm: 0,
      perKm: 20,
      minimumBillableKm: 250,
    },
  ],
  fixedRoutes: [],
};

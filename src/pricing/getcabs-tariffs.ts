import type { TariffConfig } from "./tariff-engine";

/**
 * Internal working draft only.
 *
 * These values are a reconciliation starting point based on the latest
 * vehicle-wise figures previously discussed. They are NOT approved for
 * publication. Keep status="draft" until every open item in
 * replica/tariff-review.md has been confirmed.
 *
 * One-way uses the newly specified per-kilometre rate, 130 km minimum and
 * fixed ₹500 driver allowance for both Sedan and SUV. This remains unpublished
 * until the complete tariff sheet and operational extras are approved.
 *
 * Hourly/day rental remain unconfigured pending confirmation. Waiting, tolls,
 * permits and parking are not silently included in distance rates.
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
      service: "one-way",
      vehicle: "sedan",
      baseFare: 0,
      includedKm: 0,
      perKm: 16,
      minimumBillableKm: 130,
      driverAllowance: 500,
    },
    {
      service: "one-way",
      vehicle: "suv",
      baseFare: 0,
      includedKm: 0,
      perKm: 20,
      minimumBillableKm: 130,
      driverAllowance: 500,
    },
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

import type { TariffConfig } from "./tariff-engine";

/**
 * Internal working draft only.
 *
 * Latest business-approved outstation figures are applied uniformly to Sedan
 * and SUV: one-way ₹18/km and round-trip ₹16/km, with a ₹500 driver allowance
 * and the applicable minimum coverage. Do not restore the older vehicle-wise
 * ₹16/₹20 and ₹14/₹20 rates.
 *
 * This configuration remains unpublished. Local time bands, waiting,
 * hourly/day rental and trip extras are not fully modelled by this engine.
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
      perKm: 18,
      minimumBillableKm: 130,
      driverAllowance: 500,
    },
    {
      service: "one-way",
      vehicle: "suv",
      baseFare: 0,
      includedKm: 0,
      perKm: 18,
      minimumBillableKm: 130,
      driverAllowance: 500,
    },
    {
      service: "round-trip",
      vehicle: "sedan",
      baseFare: 0,
      includedKm: 0,
      perKm: 16,
      minimumBillableKm: 250,
      driverAllowance: 500,
    },
    {
      service: "round-trip",
      vehicle: "suv",
      baseFare: 0,
      includedKm: 0,
      perKm: 16,
      minimumBillableKm: 250,
      driverAllowance: 500,
    },
  ],
  fixedRoutes: [],
};

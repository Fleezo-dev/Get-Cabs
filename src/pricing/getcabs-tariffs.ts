import type { TariffConfig } from "./tariff-engine";

/**
 * Internal working draft only.
 *
 * Latest approved outstation figures distinguish Sedan and SUV:
 * Sedan: one-way ₹18/km, round-trip ₹16/km.
 * SUV: one-way ₹20/km, round-trip ₹19/km.
 * Both use 130 km one-way / 250 km round-trip minimum coverage and
 * ₹500 driver allowance. Do not restore older tariff values.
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
      perKm: 20,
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
      perKm: 19,
      minimumBillableKm: 250,
      driverAllowance: 500,
    },
  ],
  fixedRoutes: [],
};

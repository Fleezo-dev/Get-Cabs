import type { TariffConfig } from "./tariff-engine";

/**
 * Intentionally empty draft.
 *
 * Do not add customer-facing prices until the business has reconciled:
 * - current vehicle-wise rates,
 * - service-specific minimum billing rules,
 * - driver allowance and waiting policies,
 * - toll / permit / parking treatment,
 * - fixed-route overrides and their vehicle classes.
 *
 * The tariff engine refuses to calculate quotes while status is "draft".
 */
export const getCabsTariffs: TariffConfig = {
  schemaVersion: 1,
  configId: "getcabs-public-tariffs-v1",
  status: "draft",
  currency: "INR",
  rates: [],
  fixedRoutes: [],
};

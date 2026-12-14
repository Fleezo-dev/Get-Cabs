/**
 * Get Cabs tariff engine
 *
 * This module is deliberately not wired into the live booking UI yet.
 * It provides a single, testable calculation contract for the next integration
 * step. Only a published configuration may produce a customer quote.
 */

export type TariffStatus = "draft" | "published";
export type ServiceType = "local" | "one-way" | "round-trip" | "hourly" | "day-rental";
export type VehicleClass = "mini" | "sedan" | "suv" | "premium-suv" | "tempo-traveller";

export interface DistanceRate {
  service: ServiceType;
  vehicle: VehicleClass;
  /** Fixed starting amount in INR. */
  baseFare: number;
  /** Distance already covered by baseFare, if applicable. */
  includedKm: number;
  /** Charge per additional kilometre in INR. */
  perKm: number;
  /** Optional minimum distance used for billing. */
  minimumBillableKm?: number;
  /** Optional minimum total fare in INR. */
  minimumFare?: number;
  /** Fixed driver allowance in INR, included in the quote total but kept internal. */
  driverAllowance?: number;
}

export interface FixedRouteOverride {
  service: ServiceType;
  vehicle: VehicleClass;
  origin: string;
  destination: string;
  /** Exact fixed customer fare in INR. */
  fare: number;
  /** Human-readable internal note; never display as a fare component. */
  note?: string;
}

export interface TariffConfig {
  schemaVersion: 1;
  configId: string;
  status: TariffStatus;
  currency: "INR";
  effectiveFrom?: string;
  rates: readonly DistanceRate[];
  fixedRoutes: readonly FixedRouteOverride[];
}

export interface FareQuote {
  currency: "INR";
  total: number;
  calculation: "fixed-route" | "distance";
  /** Internal calculation detail. Do not expose automatically in customer UI. */
  internalBreakdown: {
    baseFare?: number;
    billableKm?: number;
    includedKm?: number;
    perKm?: number;
    driverAllowance?: number;
    fixedRoute?: string;
  };
}

export class TariffConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TariffConfigurationError";
  }
}

const normalizePlace = (value: string): string =>
  value.trim().toLocaleLowerCase("en-IN").replace(/\s+/g, " ");

const isValidAmount = (value: number): boolean =>
  Number.isFinite(value) && value >= 0;

export function validateTariffConfig(config: TariffConfig): string[] {
  const errors: string[] = [];

  if (config.schemaVersion !== 1) errors.push("Unsupported tariff schema version.");
  if (!config.configId.trim()) errors.push("A tariff config ID is required.");
  if (config.currency !== "INR") errors.push("Only INR is supported.");

  const rateKeys = new Set<string>();
  for (const rate of config.rates) {
    const key = `${rate.service}:${rate.vehicle}`;
    if (rateKeys.has(key)) errors.push(`Duplicate rate for ${key}.`);
    rateKeys.add(key);

    if (!isValidAmount(rate.baseFare)) errors.push(`Invalid base fare for ${key}.`);
    if (!isValidAmount(rate.includedKm)) errors.push(`Invalid included kilometres for ${key}.`);
    if (!isValidAmount(rate.perKm)) errors.push(`Invalid per-kilometre rate for ${key}.`);
    if (rate.minimumBillableKm !== undefined && !isValidAmount(rate.minimumBillableKm)) {
      errors.push(`Invalid minimum billable distance for ${key}.`);
    }
    if (rate.minimumFare !== undefined && !isValidAmount(rate.minimumFare)) {
      errors.push(`Invalid minimum fare for ${key}.`);
    }
    if (rate.driverAllowance !== undefined && !isValidAmount(rate.driverAllowance)) {
      errors.push(`Invalid driver allowance for ${key}.`);
    }
  }

  const routeKeys = new Set<string>();
  for (const route of config.fixedRoutes) {
    const key = [
      route.service,
      route.vehicle,
      normalizePlace(route.origin),
      normalizePlace(route.destination),
    ].join(":");
    if (routeKeys.has(key)) errors.push(`Duplicate fixed-route override: ${key}.`);
    routeKeys.add(key);

    if (!route.origin.trim() || !route.destination.trim()) {
      errors.push("Fixed-route overrides require both origin and destination.");
    }
    if (!isValidAmount(route.fare)) errors.push(`Invalid fixed fare for ${key}.`);
  }

  if (config.effectiveFrom && Number.isNaN(Date.parse(config.effectiveFrom))) {
    errors.push("effectiveFrom must be a valid date.");
  }

  return errors;
}

function assertPublishedConfig(config: TariffConfig): void {
  if (config.status !== "published") {
    throw new TariffConfigurationError("Tariffs are in draft mode and cannot be used for customer quotes.");
  }
  const errors = validateTariffConfig(config);
  if (config.rates.length === 0 && config.fixedRoutes.length === 0) {
    errors.push("A published tariff must contain at least one rate or fixed-route override.");
  }
  if (errors.length) throw new TariffConfigurationError(errors.join(" "));
}

export function calculateFare(
  config: TariffConfig,
  input: {
    service: ServiceType;
    vehicle: VehicleClass;
    origin: string;
    destination: string;
    distanceKm: number;
  },
): FareQuote {
  assertPublishedConfig(config);

  if (!Number.isFinite(input.distanceKm) || input.distanceKm < 0) {
    throw new TariffConfigurationError("Distance must be a non-negative number.");
  }

  const origin = normalizePlace(input.origin);
  const destination = normalizePlace(input.destination);

  // Exact route overrides always take precedence over the distance formula.
  const fixedRoute = config.fixedRoutes.find((route) =>
    route.service === input.service &&
    route.vehicle === input.vehicle &&
    normalizePlace(route.origin) === origin &&
    normalizePlace(route.destination) === destination
  );

  if (fixedRoute) {
    return {
      currency: "INR",
      total: Math.round(fixedRoute.fare),
      calculation: "fixed-route",
      internalBreakdown: {
        fixedRoute: `${fixedRoute.origin} → ${fixedRoute.destination}`,
      },
    };
  }

  const rate = config.rates.find(
    (item) => item.service === input.service && item.vehicle === input.vehicle,
  );
  if (!rate) {
    throw new TariffConfigurationError(
      `No published rate exists for ${input.service} / ${input.vehicle}.`,
    );
  }

  const billableKm = Math.max(input.distanceKm, rate.minimumBillableKm ?? 0);
  const chargeableKm = Math.max(0, billableKm - rate.includedKm);
  const calculated = rate.baseFare + chargeableKm * rate.perKm;
  const fareWithAllowance = calculated + (rate.driverAllowance ?? 0);
  const total = Math.max(fareWithAllowance, rate.minimumFare ?? 0);

  return {
    currency: "INR",
    total: Math.round(total),
    calculation: "distance",
    internalBreakdown: {
      baseFare: rate.baseFare,
      billableKm,
      includedKm: rate.includedKm,
      perKm: rate.perKm,
      driverAllowance: rate.driverAllowance,
    },
  };
}

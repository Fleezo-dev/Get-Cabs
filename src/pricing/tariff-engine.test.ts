import assert from "node:assert/strict";
import { test } from "node:test";

import { getCabsTariffs } from "./getcabs-tariffs";
import {
  calculateFare,
  TariffConfigurationError,
  validateTariffConfig,
  type TariffConfig,
} from "./tariff-engine";

const publishedFixture: TariffConfig = {
  ...getCabsTariffs,
  status: "published",
  fixedRoutes: [],
};

const input = {
  service: "local" as const,
  vehicle: "sedan" as const,
  origin: "Gandhipuram, Coimbatore",
  destination: "Airport, Coimbatore",
  distanceKm: 5,
};

test("public tariff config stays draft and blocks quote generation", () => {
  assert.equal(getCabsTariffs.status, "draft");
  assert.throws(
    () => calculateFare(getCabsTariffs, input),
    (error: unknown) =>
      error instanceof TariffConfigurationError &&
      /draft mode/.test(error.message),
  );
});

test("draft configuration has valid unique working entries", () => {
  assert.deepEqual(validateTariffConfig(getCabsTariffs), []);
  assert.equal(getCabsTariffs.rates.length, 7);
  assert.equal(getCabsTariffs.fixedRoutes.length, 0);
});

test("local sedan calculation uses base plus travelled kilometres", () => {
  const quote = calculateFare(publishedFixture, input);
  assert.equal(quote.total, 220);
  assert.equal(quote.calculation, "distance");
  assert.equal(quote.internalBreakdown.baseFare, 80);
});

test("round trip applies the 250 km minimum coverage", () => {
  const quote = calculateFare(publishedFixture, {
    ...input,
    service: "round-trip",
    vehicle: "sedan",
    distanceKm: 100,
  });
  assert.equal(quote.total, 4000);
  assert.equal(quote.internalBreakdown.billableKm, 250);
});

test("exact fixed-route override takes precedence over distance rate", () => {
  const config: TariffConfig = {
    ...publishedFixture,
    fixedRoutes: [{
      service: "local",
      vehicle: "sedan",
      origin: "Gandhipuram, Coimbatore",
      destination: "Airport, Coimbatore",
      fare: 275,
    }],
  };
  const quote = calculateFare(config, input);
  assert.equal(quote.total, 275);
  assert.equal(quote.calculation, "fixed-route");
});

test("missing vehicle/service rate never falls back to a default", () => {
  assert.throws(
    () => calculateFare(publishedFixture, {
      ...input,
      service: "one-way",
      vehicle: "premium-suv",
    }),
    (error: unknown) =>
      error instanceof TariffConfigurationError &&
      /No published rate exists/.test(error.message),
  );
});

test("negative or non-finite distance is rejected", () => {
  for (const distanceKm of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(
      () => calculateFare(publishedFixture, { ...input, distanceKm }),
      /Distance must be a non-negative number/,
    );
  }
});


test("one-way sedan applies 130 km minimum plus fixed driver allowance", () => {
  const quote = calculateFare(publishedFixture, {
    ...input,
    service: "one-way",
    vehicle: "sedan",
    distanceKm: 80,
  });
  assert.equal(quote.total, 2580);
  assert.equal(quote.internalBreakdown.billableKm, 130);
  assert.equal(quote.internalBreakdown.driverAllowance, 500);
});

test("one-way SUV applies its per-km rate plus fixed driver allowance", () => {
  const quote = calculateFare(publishedFixture, {
    ...input,
    service: "one-way",
    vehicle: "suv",
    distanceKm: 150,
  });
  assert.equal(quote.total, 3500);
  assert.equal(quote.internalBreakdown.billableKm, 150);
  assert.equal(quote.internalBreakdown.driverAllowance, 500);
});

test("duplicate service/vehicle rates are rejected", () => {
  const duplicate: TariffConfig = {
    ...getCabsTariffs,
    rates: [...getCabsTariffs.rates, getCabsTariffs.rates[0]],
  };
  assert.ok(validateTariffConfig(duplicate).some((error) => /Duplicate rate/.test(error)));
});

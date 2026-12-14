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

test("round trip applies 250 km minimum plus ₹500 allowance", () => {
  const quote = calculateFare(publishedFixture, {
    ...input,
    service: "round-trip",
    vehicle: "sedan",
    distanceKm: 100,
  });
  assert.equal(quote.total, 4500);
  assert.equal(quote.internalBreakdown.billableKm, 250);
  assert.equal(quote.internalBreakdown.driverAllowance, 500);
});

test("one-way uses separate Sedan and SUV rates with 130 km minimum", () => {
  const sedan = calculateFare(publishedFixture, {
    ...input,
    service: "one-way",
    vehicle: "sedan",
    distanceKm: 80,
  });
  const suv = calculateFare(publishedFixture, {
    ...input,
    service: "one-way",
    vehicle: "suv",
    distanceKm: 80,
  });
  assert.equal(sedan.total, 2840);
  assert.equal(sedan.internalBreakdown.perKm, 18);
  assert.equal(suv.total, 3100);
  assert.equal(suv.internalBreakdown.perKm, 20);
  for (const quote of [sedan, suv]) {
    assert.equal(quote.internalBreakdown.billableKm, 130);
    assert.equal(quote.internalBreakdown.driverAllowance, 500);
  }
});

test("round trip uses separate Sedan and SUV rates with 250 km minimum", () => {
  const sedan = calculateFare(publishedFixture, {
    ...input,
    service: "round-trip",
    vehicle: "sedan",
    distanceKm: 200,
  });
  const suv = calculateFare(publishedFixture, {
    ...input,
    service: "round-trip",
    vehicle: "suv",
    distanceKm: 200,
  });
  assert.equal(sedan.total, 4500);
  assert.equal(sedan.internalBreakdown.perKm, 16);
  assert.equal(suv.total, 5250);
  assert.equal(suv.internalBreakdown.perKm, 19);
  for (const quote of [sedan, suv]) {
    assert.equal(quote.internalBreakdown.billableKm, 250);
    assert.equal(quote.internalBreakdown.driverAllowance, 500);
  }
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

test("duplicate service/vehicle rates are rejected", () => {
  const duplicate: TariffConfig = {
    ...getCabsTariffs,
    rates: [...getCabsTariffs.rates, getCabsTariffs.rates[0]],
  };
  assert.ok(validateTariffConfig(duplicate).some((error) => /Duplicate rate/.test(error)));
});

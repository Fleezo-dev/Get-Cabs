import assert from "node:assert/strict";
import { test } from "node:test";

import { getGoogleRouteDistanceKm, RouteDistanceError } from "./route-distance";

test("Google Routes distance converts metres to kilometres", async () => {
  const distance = await getGoogleRouteDistanceKm(
    "Gandhipuram, Coimbatore",
    "Coimbatore Airport",
    "test-key",
    async (_url, init) => {
      assert.equal(init?.method, "POST");
      const requestBody = JSON.parse(String(init?.body)) as { routingPreference?: string };
      assert.equal(requestBody.routingPreference, "TRAFFIC_UNAWARE");
      const headers = new Headers(init?.headers);
      assert.equal(headers.get("X-Goog-Api-Key"), "test-key");
      assert.equal(headers.get("X-Goog-FieldMask"), "routes.distanceMeters");
      return new Response(JSON.stringify({ routes: [{ distanceMeters: 12500 }] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    },
  );

  assert.equal(distance, 12.5);
});

test("Google Routes distance rejects API errors without leaking response bodies", async () => {
  await assert.rejects(
    () => getGoogleRouteDistanceKm("A", "B", "test-key", async () =>
      new Response("private provider detail", { status: 403 })),
    (error: unknown) =>
      error instanceof RouteDistanceError &&
      /HTTP 403/.test(error.message) &&
      !error.message.includes("private provider detail"),
  );
});

test("Google Routes distance rejects missing route distance", async () => {
  await assert.rejects(
    () => getGoogleRouteDistanceKm("A", "B", "test-key", async () =>
      new Response(JSON.stringify({ routes: [{}] }), { status: 200 })),
    /valid driving distance/,
  );
});

test("Google Routes distance requires a server-side API key", async () => {
  await assert.rejects(
    () => getGoogleRouteDistanceKm("A", "B", " ", async () => {
      throw new Error("fetch must not run without a key");
    }),
    /not configured/,
  );
});

test("Google Routes distance normalizes network failures", async () => {
  await assert.rejects(
    () => getGoogleRouteDistanceKm("A", "B", "test-key", async () => {
      throw new Error("internal network details");
    }),
    (error: unknown) =>
      error instanceof RouteDistanceError &&
      /could not be completed/.test(error.message) &&
      !error.message.includes("internal network details"),
  );
});

test("Google Routes distance rejects unreadable JSON responses", async () => {
  await assert.rejects(
    () => getGoogleRouteDistanceKm("A", "B", "test-key", async () =>
      new Response("not-json", { status: 200 })),
    /unreadable response/,
  );
});

export class RouteDistanceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RouteDistanceError";
  }
}

/**
 * Returns driving distance from Google Routes API.
 * The API key is supplied by the server environment and is never sent to clients.
 */
export async function getGoogleRouteDistanceKm(
  origin: string,
  destination: string,
  apiKey: string,
  fetcher: typeof fetch = fetch,
): Promise<number> {
  if (!apiKey.trim()) {
    throw new RouteDistanceError("Google Routes API is not configured.");
  }

  let response: Response;
  try {
    response = await fetcher("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "routes.distanceMeters",
      },
      body: JSON.stringify({
        origin: { address: origin },
        destination: { address: destination },
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_UNAWARE",
        units: "METRIC",
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new RouteDistanceError("Google Routes API request could not be completed.");
  }

  if (!response.ok) {
    throw new RouteDistanceError(`Google Routes API request failed (HTTP ${response.status}).`);
  }

  let payload: { routes?: Array<{ distanceMeters?: number }> };
  try {
    payload = await response.json() as { routes?: Array<{ distanceMeters?: number }> };
  } catch {
    throw new RouteDistanceError("Google Routes API returned an unreadable response.");
  }
  const distanceMeters = payload.routes?.[0]?.distanceMeters;

  if (typeof distanceMeters !== "number" || !Number.isFinite(distanceMeters) || distanceMeters <= 0) {
    throw new RouteDistanceError("Google Routes API did not return a valid driving distance.");
  }

  return distanceMeters / 1000;
}

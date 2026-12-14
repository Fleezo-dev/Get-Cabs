# Get Cabs route-distance integration

**Status: implemented in code; not activated for customer quotes.**

The server-side quote endpoint uses Google Routes API (Compute Routes) to obtain driving distance. It sends address waypoints, uses `TRAFFIC_UNAWARE` routing for a stable distance calculation, and requests only `routes.distanceMeters`. For round trips, the server requests both directions and adds the returned distances (two route requests). The public endpoint also applies a basic per-process limit of 12 requests per minute per client IP.

## Deployment configuration

1. Enable **Routes API** in the Google Cloud project used by Get Cabs.
2. Create a server-side API key restricted to the Routes API. Where supported, also apply an appropriate server/IP restriction for the hosting environment.
3. Store the key in the hosting provider's encrypted environment variables as `GOOGLE_MAPS_API_KEY`.
4. Never put this key in HTML, JavaScript bundles, repository files, or WhatsApp messages.
5. Keep the key unset until the Google Cloud billing account, API restrictions and expected usage are reviewed.

No route request is made while the tariff configuration remains in draft mode. This avoids unnecessary API calls and prevents the website from presenting an unapproved fare.

## Quote endpoint

`POST /api/quotes/estimate`

Example request:

```json
{
  "service": "one-way",
  "vehicle": "sedan",
  "origin": "Gandhipuram, Coimbatore",
  "destination": "Coimbatore Airport",
  "departureAt": "2026-12-20T10:30"
}
```

Supported quote services are local, one-way and round-trip. The current public tariff configuration is deliberately unpublished, so requests return `409 TARIFFS_UNPUBLISHED` and must continue through manual confirmation.

Vehicle mapping is explicit: `sedan` and `prime_sedan` map to Sedan; `prime_suv` maps to SUV. `premium_suv` is not mapped and remains manual confirmation. Hourly and day rentals remain manual because duration, distance allowance, vehicle applicability and variable charges are not yet fully represented in the tariff engine.

Local requests after 10 PM remain manual because the time-band rule is not yet represented in the engine. Waiting, tolls, permits, parking and other trip-specific extras are not silently added to an automated quote.

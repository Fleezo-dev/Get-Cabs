# Get Cabs route-distance integration

**Status: implemented in code; not activated for customer quotes.**

The server-side quote endpoint uses Google Routes API (Compute Routes) to obtain driving distance. It sends address waypoints, uses `TRAFFIC_UNAWARE` routing for a stable distance calculation, and requests only `routes.distanceMeters`. For round trips, the server requests both directions and adds the returned distances (two route requests). The public endpoint also applies a basic per-process limit of 12 requests per minute per observed remote address.

## Deployment configuration

### Test without enabling billing

Google currently offers a no-cost Maps Demo Key for eligible personal Google Accounts. It supports Routes API `computeRoutes` with daily limits and does not require a Google Cloud project or billing account. This is suitable for a controlled integration test, not as an assumed production quota. See Google's [Routes API setup guide](https://developers.google.com/maps/documentation/routes/get-api-key?setupProd=enable) and [usage/billing guide](https://developers.google.com/maps/documentation/routes/usage-and-billing).

### Production setup

1. Confirm the Google Cloud project and billing account you intend to use.
2. Enable **Routes API** (`routes.googleapis.com`).
3. Create a separate server-side API key and restrict its API access to Routes API. Add an IP/application restriction appropriate to the hosting environment where supported.
4. Set a conservative daily quota in Google Maps Platform > Quotas and monitor usage before increasing it. A round-trip estimate uses two Compute Routes requests; a one-way or local estimate uses one.
5. Store the key in the host's encrypted secret manager as `GOOGLE_MAPS_API_KEY`. This repository's `.env.example` documents the variable. The project environment template indicates AI Studio/Cloud Run is one deployment path; if using AI Studio, configure it through the AI Studio Secrets panel. If the site is hosted elsewhere, use that host's secret manager.
6. Never put this key in HTML, JavaScript bundles, committed `.env` files, or WhatsApp messages.
7. Keep production quotes disabled until the key is restricted, quotas are set, and billing ownership is confirmed.

No route request is made while the tariff configuration remains in draft mode. This avoids unnecessary API calls and prevents the website from presenting an unapproved fare. The server also applies a basic in-memory limit of 12 quote requests per observed remote address per minute. Behind a reverse proxy, the app must be configured to trust only the verified proxy chain before this can reliably distinguish end users. This in-memory limit is not a substitute for Google Cloud daily quotas or a distributed rate limiter.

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

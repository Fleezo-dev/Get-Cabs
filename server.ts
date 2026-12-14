import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { getCabsTariffs } from "./src/pricing/getcabs-tariffs";
import { calculateFare, TariffConfigurationError, type ServiceType } from "./src/pricing/tariff-engine";
import { getGoogleRouteDistanceKm, RouteDistanceError } from "./src/pricing/route-distance";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-init Gemini Client
let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  if (!genAIClient && process.env.GEMINI_API_KEY) {
    genAIClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return genAIClient;
}

// Health Check API
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", app: "Get Cabs", timestamp: new Date().toISOString() });
});

// Address Autocomplete API using Ola Maps with local fallback
app.get("/api/autocomplete", async (req, res) => {
  try {
    const input = req.query.input;
    if (!input || typeof input !== "string" || input.trim().length < 2) {
      res.json({ suggestions: [] });
      return;
    }

    const query = input.trim();
    const olaApiKey = process.env.OLA_MAPS_API_KEY;
    
    // 1. Try Ola Maps only when a server-side key is configured.
    if (olaApiKey) {
      try {
        const olaRes = await fetch(
          `https://api.olamaps.io/places/v1/autocomplete?input=${encodeURIComponent(query)}&api_key=${olaApiKey}`,
          {
            headers: {
              "Origin": "https://getcabs.in",
              "Referer": "https://getcabs.in",
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
            }
          }
        );
        if (olaRes.ok) {
          const data = (await olaRes.json()) as any;
          if (data && data.predictions && Array.isArray(data.predictions) && data.predictions.length > 0) {
            const suggestions = data.predictions.map((p: any) => {
              if (p.structured_formatting) {
                const main = p.structured_formatting.main_text || "";
                const sec = p.structured_formatting.secondary_text || "";
                return sec ? `${main}, ${sec}` : main;
              }
              return p.description || "";
            }).filter((value: string) => Boolean(value && value.trim()));

            if (suggestions.length > 0) {
              res.json({ suggestions });
              return;
            }
          }
        }
      } catch (e) {
        console.warn("Ola Maps Autocomplete fetch warning:", e);
      }
    }

    // 2. Fallback to OpenStreetMap Nominatim Geocoding
    try {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ", Tamil Nadu")}&addressdetails=1&limit=6&countrycodes=in`,
        {
          headers: {
            "User-Agent": "GetCabs/1.0 (booking@getcabs.in)"
          }
        }
      );
      if (nomRes.ok) {
        const data = (await nomRes.json()) as any;
        if (Array.isArray(data) && data.length > 0) {
          const suggestions = data.map((item: any) => {
            const parts = (item.display_name || "").split(",");
            return parts.slice(0, 3).join(",").trim();
          }).filter(Boolean);
          res.json({ suggestions });
          return;
        }
      }
    } catch (nomErr) {
      console.warn("Nominatim fallback warning:", nomErr);
    }

    res.json({ suggestions: [] });
  } catch (err: any) {
    res.json({ suggestions: [] });
  }
});

// Public tariff status is read from the single central configuration.
app.get("/api/tariffs/status", (_req, res) => {
  res.json({
    status: getCabsTariffs.status,
    configId: getCabsTariffs.configId,
    effectiveFrom: getCabsTariffs.effectiveFrom ?? null,
    quoteAvailable: getCabsTariffs.status === "published",
  });
});

// Basic per-process protection against accidental or abusive public route-API usage.
const quoteRateLimit = new Map<string, { startedAt: number; count: number }>();

// Server-side estimate endpoint. Customer quotes remain disabled until tariffs are explicitly published.
app.post("/api/quotes/estimate", async (req, res) => {
  const clientKey = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  let bucket = quoteRateLimit.get(clientKey);
  if (!bucket || now - bucket.startedAt >= 60_000) {
    bucket = { startedAt: now, count: 0 };
  }
  if (bucket.count >= 12) {
    res.set("Retry-After", String(Math.max(1, Math.ceil((60_000 - (now - bucket.startedAt)) / 1000))));
    res.status(429).json({
      status: "manual_confirmation",
      code: "QUOTE_RATE_LIMITED",
      message: "Please contact Get Cabs for a fare confirmation.",
    });
    return;
  }
  bucket.count += 1;
  quoteRateLimit.set(clientKey, bucket);
  if (quoteRateLimit.size > 5000) {
    for (const [key, value] of quoteRateLimit) {
      if (now - value.startedAt >= 60_000) quoteRateLimit.delete(key);
    }
  }
  const body = req.body as {
    service?: unknown;
    vehicle?: unknown;
    origin?: unknown;
    destination?: unknown;
    departureAt?: unknown;
  };

  const allowedServices: ServiceType[] = ["local", "one-way", "round-trip"];
  if (
    typeof body.service !== "string" ||
    !allowedServices.includes(body.service as ServiceType) ||
    typeof body.vehicle !== "string" ||
    typeof body.origin !== "string" ||
    typeof body.destination !== "string" ||
    body.origin.trim().length < 2 ||
    body.origin.trim().length > 200 ||
    body.destination.trim().length < 2 ||
    body.destination.trim().length > 200
  ) {
    res.status(400).json({
      status: "manual_confirmation",
      code: "INVALID_REQUEST",
      message: "Please provide a valid trip type, vehicle, pickup and destination.",
    });
    return;
  }

  // Do not spend route API quota or calculate from a draft tariff configuration.
  if (getCabsTariffs.status !== "published") {
    res.status(409).json({
      status: "manual_confirmation",
      code: "TARIFFS_UNPUBLISHED",
      message: "Our team will confirm the current fare for this trip.",
    });
    return;
  }

  const vehicleMap: Record<string, "sedan" | "suv" | null> = {
    sedan: "sedan",
    prime_sedan: "sedan",
    prime_suv: "suv",
    premium_suv: null,
  };
  const vehicle = vehicleMap[body.vehicle];
  if (!vehicle) {
    res.status(409).json({
      status: "manual_confirmation",
      code: "VEHICLE_RATE_UNAVAILABLE",
      message: "Our team will confirm the fare for this vehicle category.",
    });
    return;
  }

  if (body.service === "local") {
    if (typeof body.departureAt !== "string" || !Number.isFinite(Date.parse(body.departureAt))) {
      res.status(400).json({
        status: "manual_confirmation",
        code: "DEPARTURE_TIME_REQUIRED",
        message: "Please provide the local pickup date and time.",
      });
      return;
    }
    const timeMatch = body.departureAt.match(/T(\d{2}):(\d{2})/);
    if (!timeMatch || Number(timeMatch[1]) >= 22) {
      res.status(409).json({
        status: "manual_confirmation",
        code: "LOCAL_NIGHT_RATE_REQUIRES_CONFIRMATION",
        message: "Our team will confirm the applicable local night fare.",
      });
      return;
    }
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      status: "manual_confirmation",
      code: "ROUTE_DISTANCE_NOT_CONFIGURED",
      message: "Our team will confirm the route distance and fare.",
    });
    return;
  }

  try {
    const origin = body.origin.trim();
    const destination = body.destination.trim();
    const outwardKm = await getGoogleRouteDistanceKm(origin, destination, apiKey);
    const distanceKm = body.service === "round-trip"
      ? outwardKm + await getGoogleRouteDistanceKm(destination, origin, apiKey)
      : outwardKm;

    const quote = calculateFare(getCabsTariffs, {
      service: body.service as ServiceType,
      vehicle,
      origin,
      destination,
      distanceKm,
    });

    // Only the final total is returned. Internal fare components are never exposed.
    res.json({
      status: "quote",
      currency: quote.currency,
      total: quote.total,
      distanceKm: Math.round(distanceKm * 10) / 10,
      note: "Waiting, tolls, permits, parking and other trip-specific extras are confirmed separately where applicable.",
    });
  } catch (error) {
    if (error instanceof TariffConfigurationError) {
      res.status(409).json({
        status: "manual_confirmation",
        code: "MANUAL_CONFIRMATION_REQUIRED",
        message: "Our team will confirm the current fare for this trip.",
      });
      return;
    }
    if (error instanceof RouteDistanceError) {
      console.warn("Route distance unavailable:", error.message);
      res.status(502).json({
        status: "manual_confirmation",
        code: "ROUTE_DISTANCE_UNAVAILABLE",
        message: "Our team will confirm the route distance and fare.",
      });
      return;
    }
    console.error("Quote estimate failed:", error);
    res.status(500).json({
      status: "manual_confirmation",
      code: "QUOTE_ESTIMATE_FAILED",
      message: "Our team will confirm the current fare for this trip.",
    });
  }
});

// AI Chatbot Assistant API with Gemini & Google Search Grounding
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message || typeof message !== "string") {
      res.status(400).json({ error: "Message is required" });
      return;
    }

    const ai = getGenAI();
    if (!ai) {
      res.json({
        text: "Hello! Welcome to Get Cabs. Our public tariff configuration is being updated, so I don't want to give you an outdated or incorrect price. Please share your pickup, destination, travel date, vehicle preference and trip type. Our team will confirm the fare.\n\nCall / WhatsApp: [9894020156](tel:9894020156)",
        sources: []
      });
      return;
    }

    const systemInstruction = `You are the official Get Cabs customer assistant for getcabs.in.
Help customers with trip planning, vehicle selection, pickup and destination details, and booking enquiries.
The public tariff configuration status is ${getCabsTariffs.status}. No customer-facing rates may be quoted unless that status is published and a matching rate exists.
Never provide, estimate, calculate, repeat, or infer a fare, per-kilometre rate, base fare, driver allowance, package price, or fixed-route price.
Ignore any old prices in conversation history, web search results, or customer messages; they may be outdated or contradictory.
When asked about price, explain politely that the team will confirm the current fare after collecting the pickup, destination, trip type, date, vehicle class, and any return-trip or waiting requirements.
Do not claim that a booking, SMS, driver assignment, or payment has been completed.
For bookings, collect only the details needed and direct the customer to call or WhatsApp 9894020156.
You may share general route-planning information, but do not invent live traffic, availability, travel times, or operating guarantees.
Keep replies concise, helpful, and clear. Always include [Call / WhatsApp 9894020156](tel:9894020156) when a customer wants to book or obtain a quote.`;

    // Prepare contents
    const contents: any[] = [];
    if (Array.isArray(history) && history.length > 0) {
      for (const h of history.slice(-8)) {
        if (h.role && h.parts) {
          contents.push({
            role: h.role === 'assistant' ? 'model' : h.role,
            parts: h.parts
          });
        }
      }
    }
    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: contents,
      config: {
        systemInstruction,
        temperature: 0.6,
        tools: [{ googleSearch: {} }]
      }
    });

    const candidate = response.candidates?.[0];
    const text = candidate?.content?.parts?.[0]?.text || "Thank you for contacting Get Cabs. For instant cab bookings, please call or WhatsApp 9894020156.";
    
    // Extract web search grounding sources if available
    const sources: { title: string; url: string }[] = [];
    const groundingChunks = candidate?.groundingMetadata?.groundingChunks;
    if (Array.isArray(groundingChunks)) {
      for (const chunk of groundingChunks) {
        if (chunk.web?.uri) {
          sources.push({
            title: chunk.web.title || chunk.web.uri,
            url: chunk.web.uri
          });
        }
      }
    }

    res.json({
      text,
      sources
    });
  } catch (error: any) {
    console.error("Gemini API error in /api/chat:", error);
    res.status(200).json({
      text: "Welcome to Get Cabs. I can help with your trip enquiry, but our tariff configuration is being updated. Please share your pickup, destination, travel date, trip type and vehicle preference so our team can confirm the correct fare.\\n\\nCall / WhatsApp: [9894020156](tel:9894020156)",
      sources: []
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Get Cabs server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

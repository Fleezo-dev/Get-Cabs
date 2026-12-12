import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { getCabsTariffs } from "./src/pricing/getcabs-tariffs";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "16kb" }));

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

// AI Chatbot Assistant API with Gemini & Google Search Grounding
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history } = req.body ?? {};
    if (typeof message !== "string" || !message.trim()) {
      res.status(400).json({ error: "Message is required" });
      return;
    }
    if (message.length > 1500) {
      res.status(413).json({ error: "Message is too long. Please keep it under 1,500 characters." });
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
      // Accept only plain-text user/model turns. Never forward arbitrary roles or
      // caller-supplied multimodal/tool parts into the model request.
      for (const h of history.slice(-8)) {
        if (!h || (h.role !== "user" && h.role !== "model") || !Array.isArray(h.parts)) continue;
        const textParts = h.parts
          .filter((part: any) => part && typeof part.text === "string")
          .map((part: any) => ({ text: part.text.slice(0, 1500) }))
          .filter((part: { text: string }) => part.text.trim().length > 0);
        if (textParts.length > 0) {
          contents.push({ role: h.role, parts: textParts });
        }
      }
    }
    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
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

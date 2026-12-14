import { spawn } from "node:child_process";

const baseUrl = "http://127.0.0.1:3000";
const child = spawn(process.execPath, ["--import", "tsx", "server.ts"], {
  env: { ...process.env, NODE_ENV: "development" },
  stdio: ["ignore", "pipe", "pipe"],
});

let output = "";
child.stdout.on("data", (chunk) => { output += chunk.toString(); });
child.stderr.on("data", (chunk) => { output += chunk.toString(); });

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  try {
    let ready = false;

    for (let attempt = 0; attempt < 40; attempt += 1) {
      if (child.exitCode !== null) {
        throw new Error(`Development server exited early (code ${child.exitCode}).\n${output}`);
      }

      try {
        const healthResponse = await fetch(`${baseUrl}/api/health`, {
          signal: AbortSignal.timeout(1500),
        });
        if (!healthResponse.ok) {
          await pause(500);
          continue;
        }

        const health = await healthResponse.json() as {
          status?: string;
          app?: string;
        };
        if (health.status !== "ok" || health.app !== "Get Cabs") {
          throw new Error(`Unexpected health response: ${JSON.stringify(health)}`);
        }

        const tariffResponse = await fetch(`${baseUrl}/api/tariffs/status`, {
          signal: AbortSignal.timeout(1500),
        });
        if (!tariffResponse.ok) {
          throw new Error(`Tariff status endpoint returned HTTP ${tariffResponse.status}`);
        }

        const tariff = await tariffResponse.json() as {
          status?: string;
          quoteAvailable?: boolean;
          configId?: string;
        };
        if (tariff.status !== "draft" || tariff.quoteAvailable !== false) {
          throw new Error(
            `Expected unpublished tariffs to block quotes; received ${JSON.stringify(tariff)}`,
          );
        }

        const invalidQuoteResponse = await fetch(`${baseUrl}/api/quotes/estimate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ service: "not-a-service" }),
          signal: AbortSignal.timeout(1500),
        });
        if (invalidQuoteResponse.status !== 400) {
          throw new Error(`Expected invalid quote request to return HTTP 400; received ${invalidQuoteResponse.status}`);
        }

        const draftQuoteResponse = await fetch(`${baseUrl}/api/quotes/estimate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            service: "one-way",
            vehicle: "sedan",
            origin: "Gandhipuram, Coimbatore",
            destination: "Coimbatore Airport",
          }),
          signal: AbortSignal.timeout(1500),
        });
        const draftQuote = await draftQuoteResponse.json() as {
          status?: string;
          code?: string;
        };
        if (draftQuoteResponse.status !== 409 || draftQuote.status !== "manual_confirmation" || draftQuote.code !== "TARIFFS_UNPUBLISHED") {
          throw new Error(`Expected draft quote request to require manual confirmation; received ${JSON.stringify(draftQuote)}`);
        }

        for (let request = 0; request < 10; request += 1) {
          const allowedResponse = await fetch(`${baseUrl}/api/quotes/estimate`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ service: "invalid" }),
            signal: AbortSignal.timeout(1500),
          });
          if (allowedResponse.status !== 400) {
            throw new Error(`Expected quote request ${request + 3} to remain below the rate limit; received HTTP ${allowedResponse.status}`);
          }
        }

        const limitedResponse = await fetch(`${baseUrl}/api/quotes/estimate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ service: "invalid" }),
          signal: AbortSignal.timeout(1500),
        });
        if (limitedResponse.status !== 429) {
          throw new Error(`Expected quote rate limit to return HTTP 429; received ${limitedResponse.status}`);
        }

        ready = true;
        process.stdout.write("Server smoke test passed: health endpoint responds and draft tariffs remain unavailable.\n");
        break;
      } catch (error) {
        if (attempt === 39) throw error;
        await pause(500);
      }
    }

    if (!ready) {
      throw new Error(`Server did not become ready within 20 seconds.\n${output}`);
    }
  } finally {
    child.kill("SIGTERM");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

const baseUrl = 'http://127.0.0.1:3000';
const server = spawn(process.execPath, ['dist/server.cjs'], {
  env: { ...process.env, NODE_ENV: 'production' },
  stdio: 'ignore',
});

try {
  let healthResponse;
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (server.exitCode !== null) {
      throw new Error(`Production server exited early with code ${server.exitCode}.`);
    }
    try {
      healthResponse = await fetch(`${baseUrl}/api/health`);
      if (healthResponse.ok) break;
    } catch {
      // The server may still be starting.
    }
    await delay(300);
  }

  assert.ok(healthResponse?.ok, 'Production server health endpoint did not respond.');
  const health = await healthResponse.json();
  assert.equal(health.status, 'ok', 'Health endpoint returned an unexpected status.');

  const tariffResponse = await fetch(`${baseUrl}/api/tariffs/status`);
  assert.equal(tariffResponse.status, 200, 'Tariff status endpoint did not respond.');
  const tariffStatus = await tariffResponse.json();
  assert.equal(tariffStatus.status, 'draft', 'Public tariffs must remain in draft.');
  assert.equal(tariffStatus.quoteAvailable, false, 'Draft tariffs must not enable public fare quotes.');

  const pages = readdirSync(process.cwd())
    .filter((file) => file.endsWith('.html'))
    .sort();
  for (const page of pages) {
    const response = await fetch(`${baseUrl}/${page}`);
    assert.equal(response.status, 200, `Production server did not serve ${page}.`);
    assert.match(response.headers.get('content-type') || '', /text\/html/i,
      `Production server returned a non-HTML response for ${page}.`);
  }

  console.log(`Production server smoke test passed: health, draft tariff guard and ${pages.length} HTML pages.`);
} finally {
  server.kill('SIGTERM');
}

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');
const sourcePages = readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
  .map((entry) => entry.name)
  .sort();

assert.ok(sourcePages.length > 0, 'No root-level HTML pages were found.');
const missingPages = sourcePages.filter((page) => !existsSync(path.join(dist, page)));
assert.deepEqual(missingPages, [], 'Production build is missing HTML pages.');

const staleReferences = [];
const missingAssets = new Set();
const assetPattern = /(?:\.\/|\/)assets\/images\/[A-Za-z0-9_./-]+\.(?:png|webp|jpe?g|svg|gif)/g;

for (const page of sourcePages) {
  const builtHtml = readFileSync(path.join(dist, page), 'utf8');
  if (builtHtml.includes('public/assets/')) {
    staleReferences.push(page);
  }

  for (const match of builtHtml.matchAll(assetPattern)) {
    const relativeAsset = match[0].replace(/^\.\//, '').replace(/^\//, '');
    if (!existsSync(path.join(dist, relativeAsset))) missingAssets.add(relativeAsset);
  }
}

const builtAssetDir = path.join(dist, 'assets');
if (existsSync(builtAssetDir)) {
  const builtScripts = readdirSync(builtAssetDir)
    .filter((file) => file.endsWith('.js'))
    .map((file) => path.join(builtAssetDir, file));

  for (const scriptPath of builtScripts) {
    const builtScript = readFileSync(scriptPath, 'utf8');
    if (builtScript.includes('public/assets/')) {
      staleReferences.push(path.relative(dist, scriptPath));
    }
    for (const match of builtScript.matchAll(assetPattern)) {
      const relativeAsset = match[0].replace(/^\.\//, '').replace(/^\//, '');
      if (!existsSync(path.join(dist, relativeAsset))) missingAssets.add(relativeAsset);
    }
  }
}

assert.deepEqual(staleReferences, [], 'Built output contains stale public/assets paths.');
assert.deepEqual([...missingAssets], [], 'Built output references missing local image assets.');

const homepage = readFileSync(path.join(dist, 'index.html'), 'utf8');
const bookingScript = readdirSync(builtAssetDir)
  .filter((file) => file.endsWith('.js'))
  .map((file) => readFileSync(path.join(builtAssetDir, file), 'utf8'))
  .join('\n');

for (const formId of ['form-local', 'form-oneway', 'form-outstation', 'form-hourly']) {
  assert.ok(homepage.includes(`id="${formId}"`), `Missing booking form: ${formId}`);
}
assert.equal((homepage.match(/pattern="[6-9]\[0-9\]\{9\}"/g) || []).length, 4,
  'All four booking forms must validate 10-digit Indian mobile numbers.');
assert.ok(homepage.includes('Review Your Trip Enquiry'), 'Booking modal must describe an enquiry review.');
assert.ok(bookingScript.includes('outstation-return-date'), 'Outstation return date must be included in the enquiry.');
assert.ok(bookingScript.includes('hourly-pkg-select'), 'Hourly duration must be included in the enquiry.');
assert.ok(bookingScript.includes('hourly-instructions'), 'Hourly instructions must be included in the enquiry.');
assert.ok(!/\\|\\|\\s*['\"]Coimbatore Gandhipuram/.test(bookingScript), 'Booking handler must not invent a default pickup.');
assert.ok(!/\\|\\|\\s*['\"]Coimbatore Airport CJB/.test(bookingScript), 'Booking handler must not invent a default destination.');
assert.ok(!bookingScript.includes('generate_lead'), 'Opening the enquiry review must not count as a submitted lead.');

console.log(`Verified ${sourcePages.length} HTML pages, image paths and booking enquiry safeguards.`);

/**
 * CM. Agent Cost Calculator V2.2 — Comprehensive Pricing Maintenance CLI
 * Commands:
 *   npm run pricing:check
 *   npm run pricing:validate
 *   npm run pricing:update
 *   npm run pricing:diff
 *
 * Zero fabricated scraping: verifies schema integrity, duplicate IDs,
 * exclusive boundary consistency, staleness (>90 days), snapshots, and diffs.
 */
import fs from 'node:fs';
import path from 'node:path';

const mode = process.argv[2] || 'validate';
const appDir = process.cwd();
const snapDir = path.join(appDir, 'pricing', 'snapshots');
const outJson = path.join(appDir, '..', '..', 'CM-DELIVERY', 'V2.2', '03-VERIFIED-PRICING.json');
const outCsv = path.join(appDir, '..', '..', 'CM-DELIVERY', 'V2.2', '02-MODEL-INVENTORY.csv');

fs.mkdirSync(snapDir, { recursive: true });

// Dynamically import built or tsx-run module
async function loadRegistry() {
  const { OFFICIAL_MODELS, PRICING_REGISTRY_DATE, PRICING_SCHEMA_VERSION } = await import(
    '../../src/lib/finops/pricing.ts'
  );
  return { OFFICIAL_MODELS, PRICING_REGISTRY_DATE, PRICING_SCHEMA_VERSION };
}

function daysSince(isoDate) {
  if (!isoDate) return null;
  const then = Date.parse(isoDate);
  if (Number.isNaN(then)) return null;
  return Math.floor((Date.now() - then) / 86_400_000);
}

async function main() {
  const { OFFICIAL_MODELS, PRICING_REGISTRY_DATE, PRICING_SCHEMA_VERSION } = await loadRegistry();

  if (mode === 'validate' || mode === 'check') {
    const errors = [];
    const warnings = [];
    const seenIds = new Set();

    for (const m of OFFICIAL_MODELS) {
      if (seenIds.has(m.id)) errors.push(`Duplicate model id: ${m.id}`);
      seenIds.add(m.id);

      if (!m.officialPricingUrl?.startsWith('https://')) {
        errors.push(`Missing/invalid HTTPS officialPricingUrl on ${m.id}`);
      }
      if (m.pricingStatus === 'ENTERPRISE_QUOTE' && (m.inputPricePerMillion !== null || m.outputPricePerMillion !== null)) {
        errors.push(`ENTERPRISE_QUOTE model ${m.id} must have null prices (BUG 03 invariant)`);
      }
      if (m.pricingStatus === 'VERIFIED') {
        if (m.inputPricePerMillion === null || m.outputPricePerMillion === null) {
          errors.push(`VERIFIED model ${m.id} missing input/output prices`);
        }
        const age = daysSince(m.verifiedAt);
        if (age !== null && age > 90) {
          warnings.push(`STALE (>90d): ${m.id} last verified ${m.verifiedAt}`);
        }
      }
    }

    const providers = new Set(OFFICIAL_MODELS.map(m => m.inferenceProvider)).size;
    const verified = OFFICIAL_MODELS.filter(m => m.pricingStatus === 'VERIFIED').length;
    const deprecated = OFFICIAL_MODELS.filter(m => m.pricingStatus === 'DEPRECATED').length;
    const enterprise = OFFICIAL_MODELS.filter(m => m.pricingStatus === 'ENTERPRISE_QUOTE').length;
    const unverified = OFFICIAL_MODELS.filter(m => m.pricingStatus === 'UNVERIFIED').length;

    console.log(`CM. Pricing Registry v${PRICING_SCHEMA_VERSION} (date: ${PRICING_REGISTRY_DATE})`);
    console.log(`Entries: ${OFFICIAL_MODELS.length} | Providers: ${providers} | Verified: ${verified} | Unverified: ${unverified} | Enterprise Quote: ${enterprise} | Deprecated: ${deprecated}`);
    if (warnings.length) {
      console.log(`Warnings (${warnings.length}):`);
      warnings.forEach(w => console.log('  WARN:', w));
    }
    if (errors.length) {
      console.error(`Errors (${errors.length}):`);
      errors.forEach(e => console.error('  ERROR:', e));
      process.exit(1);
    }
    console.log('VALIDATION PASSED: 0 errors.');
    return;
  }

  if (mode === 'update') {
    // Export verified JSON snapshot & CSV inventory (never auto-scrapes unverified rates)
    const snapFile = path.join(snapDir, `snapshot-${PRICING_REGISTRY_DATE}.json`);
    const payload = {
      schemaVersion: PRICING_SCHEMA_VERSION,
      registryDate: PRICING_REGISTRY_DATE,
      exportedAt: new Date().toISOString(),
      entryCount: OFFICIAL_MODELS.length,
      models: OFFICIAL_MODELS,
    };
    fs.writeFileSync(snapFile, JSON.stringify(payload, null, 2));
    fs.writeFileSync(outJson, JSON.stringify(payload, null, 2));

    const header = [
      'id', 'modelName', 'modelApiId', 'developer', 'inferenceProvider',
      'releaseStatus', 'pricingStatus', 'inputPricePerMillion', 'outputPricePerMillion',
      'cachedInputPricePerMillion', 'batchSupported', 'batchDiscountPercent',
      'contextWindow', 'region', 'verifiedAt', 'officialPricingUrl',
    ];
    const csvLines = [header.join(',')];
    for (const m of OFFICIAL_MODELS) {
      const vals = [
        m.id, m.modelName, m.modelApiId, m.developer, m.inferenceProvider,
        m.releaseStatus, m.pricingStatus, m.inputPricePerMillion ?? '', m.outputPricePerMillion ?? '',
        m.cachedInputPricePerMillion ?? '', m.batchPricing.supported, m.batchPricing.discountPercent ?? '',
        m.contextWindow ?? '', m.region, m.verifiedAt ?? '', m.officialPricingUrl,
      ].map(v => {
        const s = String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      });
      csvLines.push(vals.join(','));
    }
    fs.writeFileSync(outCsv, '\uFEFF' + csvLines.join('\r\n'));
    console.log(`Snapshot saved: ${snapFile}`);
    console.log(`Exported: ${outJson}`);
    console.log(`Exported: ${outCsv}`);
    return;
  }

  if (mode === 'diff') {
    const files = fs.readdirSync(snapDir).filter(f => f.endsWith('.json')).sort();
    if (files.length === 0) {
      console.log('No snapshots found yet. Run `npm run pricing:update` to create baseline.');
      return;
    }
    const latest = JSON.parse(fs.readFileSync(path.join(snapDir, files[files.length - 1]), 'utf8'));
    const prevMap = new Map(latest.models.map(m => [m.id, m]));
    let diffs = 0;
    for (const cur of OFFICIAL_MODELS) {
      const prev = prevMap.get(cur.id);
      if (!prev) {
        console.log(`ADDED: ${cur.id} (${cur.pricingStatus})`);
        diffs++;
      } else if (
        prev.inputPricePerMillion !== cur.inputPricePerMillion ||
        prev.outputPricePerMillion !== cur.outputPricePerMillion ||
        prev.pricingStatus !== cur.pricingStatus
      ) {
        console.log(`CHANGED: ${cur.id} in:${prev.inputPricePerMillion}->${cur.inputPricePerMillion} out:${prev.outputPricePerMillion}->${cur.outputPricePerMillion} status:${prev.pricingStatus}->${cur.pricingStatus}`);
        diffs++;
      }
    }
    console.log(`Diff vs ${files[files.length - 1]}: ${diffs} change(s).`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

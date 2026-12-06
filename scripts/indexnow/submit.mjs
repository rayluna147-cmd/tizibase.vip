#!/usr/bin/env node
/**
 * TIZI BASE (https://tizibase.vip) — IndexNow URL Submission Script
 * Usage:
 *   node scripts/indexnow/submit.mjs https://tizibase.vip/airport/recommend/
 *   node scripts/indexnow/submit.mjs --from-sitemap
 *
 * Key resolution:
 *   1. process.env.INDEXNOW_KEY (if set)
 *   2. Auto-detect public/<32-hex>.txt (public IndexNow verification file)
 */

import fs from 'node:fs';
import path from 'node:path';

const host = process.env.INDEXNOW_HOST || 'tizibase.vip';

function resolveKey() {
  const envKey = (process.env.INDEXNOW_KEY || '').trim();
  if (envKey && envKey !== 'YOUR_REAL_INDEXNOW_KEY') return envKey;
  const publicDir = path.resolve(process.cwd(), 'public');
  if (fs.existsSync(publicDir)) {
    const match = fs.readdirSync(publicDir).find((f) => /^[a-f0-9]{32}\.txt$/i.test(f));
    if (match) {
      return fs.readFileSync(path.join(publicDir, match), 'utf-8').trim();
    }
  }
  return '';
}

const key = resolveKey();
const dryRun = process.argv.includes('--dry-run');
const fromSitemap = process.argv.includes('--from-sitemap');

if (!key) {
  console.error('[IndexNow] Missing IndexNow key. Set INDEXNOW_KEY or place a 32-hex key file in public/<key>.txt.');
  process.exit(1);
}

let urlList = process.argv.slice(2).filter((arg) => arg.startsWith('https://'));

if (fromSitemap) {
  const sitemapPath = path.resolve(process.cwd(), 'dist/sitemap-0.xml');
  if (!fs.existsSync(sitemapPath)) {
    console.error(`[IndexNow] Sitemap not found at ${sitemapPath}. Run \`npm run build\` first.`);
    process.exit(1);
  }
  const xml = fs.readFileSync(sitemapPath, 'utf-8');
  const matches = [...xml.matchAll(/<loc>(https:\/\/tizibase\.vip[^<]+)<\/loc>/g)].map((m) => m[1]);
  urlList = Array.from(new Set(matches));
}

if (urlList.length === 0) {
  console.error('[IndexNow] No URLs provided. Pass URLs as arguments or use --from-sitemap.');
  process.exit(1);
}

const payload = {
  host,
  key,
  keyLocation: `https://${host}/${key}.txt`,
  urlList,
};

if (dryRun) {
  console.log('[IndexNow] Dry run payload:', JSON.stringify(payload, null, 2));
  process.exit(0);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});

console.log(`[IndexNow] Submitted ${urlList.length} URL(s). HTTP Status: ${res.status}`);
if (!res.ok) {
  const text = await res.text();
  console.error('[IndexNow] Response body:', text);
  process.exit(1);
}

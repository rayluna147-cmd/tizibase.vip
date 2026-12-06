#!/usr/bin/env node
/**
 * TIZI BASE (https://tizibase.vip) — Automated Build, SEO, Link & Content Audit
 */

import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');

if (!fs.existsSync(distDir)) {
  console.error('[Audit] dist/ does not exist. Run `npm run build` first.');
  process.exit(1);
}

function walkHtml(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'pagefind' || entry.name === '_astro') continue;
      walkHtml(full, acc);
    } else if (entry.name.endsWith('.html')) {
      acc.push(full);
    }
  }
  return acc;
}

const htmlFiles = walkHtml(distDir);
const errors = [];
const warnings = [];
const titles = new Map();
const descriptions = new Map();
const validRoutes = new Set();

for (const file of htmlFiles) {
  const rel = path.relative(distDir, file).replace(/\\/g, '/');
  let route = '/' + rel.replace(/index\.html$/, '');
  if (route === '/404.html') route = '/404.html';
  validRoutes.add(route);
}

let legacyDomainHits = 0;
let totalInternalLinks = 0;
let brokenInternalLinks = 0;
let missingAltCount = 0;

for (const file of htmlFiles) {
  const rel = path.relative(distDir, file).replace(/\\/g, '/');
  const html = fs.readFileSync(file, 'utf-8');

  if (html.includes('tizibase.top')) {
    legacyDomainHits++;
    errors.push(`[Domain] Legacy domain tizibase.top found in ${rel}`);
  }

  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
  const h1Matches = html.match(/<h1[\s>]/gi) || [];

  if (!titleMatch) errors.push(`[SEO] Missing <title> in ${rel}`);
  else {
    const t = titleMatch[1].trim();
    if (titles.has(t)) warnings.push(`[SEO] Duplicate <title> "${t}" in ${rel} & ${titles.get(t)}`);
    titles.set(t, rel);
  }

  if (!descMatch || !descMatch[1].trim()) {
    errors.push(`[SEO] Missing meta description in ${rel}`);
  } else {
    const d = descMatch[1].trim();
    if (descriptions.has(d)) warnings.push(`[SEO] Duplicate description in ${rel} & ${descriptions.get(d)}`);
    descriptions.set(d, rel);
  }

  if (!canonicalMatch || !canonicalMatch[1].startsWith('https://tizibase.vip/')) {
    errors.push(`[SEO] Missing or non-tizibase.vip canonical in ${rel}`);
  }

  if (h1Matches.length !== 1) {
    errors.push(`[SEO] Expected exactly 1 <h1> in ${rel}, found ${h1Matches.length}`);
  }

  // Image alt check
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)];
  for (const img of imgs) {
    if (!/\balt="[^"]+"/i.test(img[0])) {
      missingAltCount++;
      errors.push(`[A11y/SEO] Image missing non-empty alt in ${rel}`);
    }
  }

  // Internal link check (strip inline scripts first so JS template strings are not treated as static HTML links)
  const htmlNoScripts = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const hrefs = [...htmlNoScripts.matchAll(/href="(\/[^"#?]*)"/gi)].map((m) => m[1]);
  for (const href of hrefs) {
    totalInternalLinks++;
    if (
      href.startsWith('/_astro/') ||
      href.startsWith('/images/') ||
      href.startsWith('/icons/') ||
      href.startsWith('/pagefind/') ||
      href === '/favicon.svg' ||
      href === '/rss.xml' ||
      href === '/sitemap-index.xml' ||
      href === '/robots.txt'
    ) {
      continue;
    }
    const normalized = href.endsWith('/') ? href : `${href}/`;
    if (!validRoutes.has(normalized) && !validRoutes.has(href)) {
      brokenInternalLinks++;
      errors.push(`[Link] Broken internal link "${href}" in ${rel}`);
    }
  }
}

// Check sitemap, robots, pagefind, rss
const requiredArtifacts = [
  'sitemap-index.xml',
  'sitemap-0.xml',
  'robots.txt',
  'rss.xml',
  '_redirects',
  '_headers',
  'search-index.json',
  'pagefind/pagefind.js',
];

for (const art of requiredArtifacts) {
  if (!fs.existsSync(path.join(distDir, art))) {
    errors.push(`[Build] Missing required output file: dist/${art}`);
  }
}

// Verify draft brand pages are not in sitemap-0.xml (unless published)
const sitemapXmlPath = path.join(distDir, 'sitemap-0.xml');
let sitemapUrlCount = 0;
let draftInSitemap = 0;
if (fs.existsSync(sitemapXmlPath)) {
  const sm = fs.readFileSync(sitemapXmlPath, 'utf-8');
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  sitemapUrlCount = locs.length;
  for (const loc of locs) {
    if (!loc.startsWith('https://tizibase.vip/')) {
      errors.push(`[Sitemap] Invalid domain in sitemap: ${loc}`);
    }
    if (/\/brands\/brand-0[1-6]\/$/.test(loc)) {
      draftInSitemap++;
    }
  }
}

console.log('=== TIZI BASE BUILD & SEO AUDIT SUMMARY ===');
console.log(`Total HTML pages generated : ${htmlFiles.length}`);
console.log(`Sitemap public URLs        : ${sitemapUrlCount}`);
console.log(`Internal links checked     : ${totalInternalLinks} (broken: ${brokenInternalLinks})`);
console.log(`Images missing alt         : ${missingAltCount}`);
console.log(`Legacy domain hits         : ${legacyDomainHits}`);
console.log(`Draft brand URLs in sitemap: ${draftInSitemap}`);
console.log(`Warnings                   : ${warnings.length}`);
console.log(`Errors                     : ${errors.length}`);

if (warnings.length) {
  console.log('\n--- Warnings ---');
  warnings.forEach((w) => console.log(w));
}
if (errors.length) {
  console.log('\n--- Errors ---');
  errors.forEach((e) => console.log(e));
  process.exit(1);
}
console.log('\n[PASS] All automated engineering & SEO checks passed.');

import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

function getDraftBrandPaths() {
  const dir = path.resolve(process.cwd(), 'src/data/brands/records');
  if (!fs.existsSync(dir)) return new Set();
  const excluded = new Set();
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.json')) continue;
    try {
      const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
      if (data.verificationStatus !== 'published' && data.slug) {
        excluded.add(`/brands/${data.slug}/`);
      }
    } catch {
      // ignore invalid json
    }
  }
  return excluded;
}

const draftBrandPaths = getDraftBrandPaths();

export default defineConfig({
  site: 'https://tizibase.vip',
  trailingSlash: 'always',
  output: 'static',
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => {
        if (page.includes('/draft/') || page.includes('/404') || page.includes('/search/')) {
          return false;
        }
        for (const p of draftBrandPaths) {
          if (page.endsWith(p)) return false;
        }
        return true;
      },
      changefreq: 'weekly',
      priority: 0.7,
      lastmod: new Date('2026-12-06'),
    }),
  ],
  markdown: {
    shikiConfig: {
      theme: 'github-light',
      wrap: true,
    },
  },
  build: {
    format: 'directory',
  },
});

import type { AirportBrand } from './schema';

const brandModules = import.meta.glob<{ default: AirportBrand }>('./records/*.json', {
  eager: true,
});

const allLoadedBrands: AirportBrand[] = Object.values(brandModules)
  .map((mod) => mod.default)
  .sort((a, b) => a.brandId.localeCompare(b.brandId));

/**
 * Returns every brand record in src/data/brands/records/*.json (published + draft).
 * Adding a new JSON file automatically registers it without changing any page component.
 */
export function getAllBrands(): AirportBrand[] {
  return allLoadedBrands;
}

/**
 * Returns only verified/published brands eligible for public rankings and sitemap.
 */
export function getPublishedBrands(): AirportBrand[] {
  return allLoadedBrands
    .filter((b) => b.verificationStatus === 'published')
    .sort((a, b) => {
      const pa = a.commercialPriority ?? 9999;
      const pb = b.commercialPriority ?? 9999;
      if (pa !== pb) return pa - pb;
      return a.brandId.localeCompare(b.brandId);
    });
}

/**
 * Returns draft / pending brand slots awaiting real operator data.
 */
export function getDraftBrands(): AirportBrand[] {
  return allLoadedBrands.filter((b) => b.verificationStatus !== 'published');
}

export function getBrandBySlug(slug: string): AirportBrand | undefined {
  return allLoadedBrands.find((b) => b.slug === slug);
}

export function getDistinctValues(field: 'routes' | 'protocols' | 'ipTypes' | 'platforms'): string[] {
  const set = new Set<string>();
  for (const b of allLoadedBrands) {
    for (const item of b[field]) {
      if (item && item !== '待核实') set.add(item);
    }
  }
  return Array.from(set).sort();
}

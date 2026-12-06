import { SITE } from '@data/site';

export interface BreadcrumbItem {
  name: string;
  href: string;
}

export function buildCanonical(pathname: string): string {
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const withSlash = clean.endsWith('/') || clean.includes('.') ? clean : `${clean}/`;
  return `${SITE.url}${withSlash}`;
}

export function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: `${SITE.brandZh} (${SITE.brandEn})`,
    alternateName: [SITE.brandEn, SITE.brandZh, 'tizibase.vip'],
    url: SITE.url,
    logo: `${SITE.url}/favicon.svg`,
    description: SITE.descriptionDefault,
  };
}

export function buildWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: `${SITE.brandZh}｜${SITE.brandEn}`,
    url: SITE.url,
    inLanguage: SITE.language,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE.url}/search/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildCanonical(item.href),
    })),
  };
}

export function buildArticleJsonLd(opts: {
  type: 'Article' | 'TechArticle' | 'BlogPosting';
  title: string;
  description: string;
  canonicalUrl: string;
  publishedAt: string;
  updatedAt: string;
  keywords?: string[];
}) {
  return {
    '@context': 'https://schema.org',
    '@type': opts.type,
    headline: opts.title,
    description: opts.description,
    url: opts.canonicalUrl,
    mainEntityOfPage: opts.canonicalUrl,
    inLanguage: SITE.language,
    datePublished: opts.publishedAt,
    dateModified: opts.updatedAt,
    keywords: opts.keywords?.join(', '),
    publisher: {
      '@type': 'Organization',
      name: `${SITE.brandZh} (${SITE.brandEn})`,
      url: SITE.url,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE.url}/favicon.svg`,
      },
    },
    author: {
      '@type': 'Organization',
      name: 'TIZI BASE 编辑部',
      url: `${SITE.url}/editorial-policy/`,
    },
  };
}

export function buildFaqJsonLd(faqs: Array<{ q: string; a: string }>) {
  if (!faqs.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}

export function buildCollectionPageJsonLd(opts: {
  name: string;
  description: string;
  canonicalUrl: string;
  items: Array<{ name: string; href: string }>;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: opts.name,
    description: opts.description,
    url: opts.canonicalUrl,
    inLanguage: SITE.language,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: opts.items.length,
      itemListElement: opts.items.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        url: buildCanonical(item.href),
      })),
    },
  };
}

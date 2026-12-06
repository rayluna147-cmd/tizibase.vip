import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const faqSchema = z.object({
  q: z.string(),
  a: z.string(),
});

const sourceSchema = z.object({
  name: z.string(),
  url: z.string().optional(),
  type: z.enum([
    'official',
    'user_provided',
    'third_party',
    'historical_test',
    'independent_test',
    'unverified',
  ]),
  date: z.string(),
});

const baseArticleSchema = z.object({
  title: z.string(),
  description: z.string(),
  slug: z.string().optional(),
  routePath: z.string(), // Canonical path, e.g. /airport/recommend/
  category: z.string(),
  sectionLabel: z.string(),
  primaryKeyword: z.string(),
  supportingKeywords: z.array(z.string()).default([]),
  directAnswer: z.string(),
  publishedAt: z.string(),
  updatedAt: z.string(),
  evidenceStatus: z.enum(['verified', 'partially_verified', 'historical', 'unverified']).default('verified'),
  articleType: z.enum(['Article', 'TechArticle', 'BlogPosting']).default('Article'),
  diagram: z
    .object({
      src: z.string(),
      alt: z.string(),
      caption: z.string(),
    })
    .optional(),
  faqs: z.array(faqSchema).default([]),
  sources: z.array(sourceSchema).default([]),
  relatedLinks: z
    .array(
      z.object({
        title: z.string(),
        href: z.string(),
        tag: z.string().optional(),
      }),
    )
    .default([]),
  draft: z.boolean().default(false),
});

const articles = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/articles' }),
  schema: baseArticleSchema,
});

export const collections = {
  articles,
};

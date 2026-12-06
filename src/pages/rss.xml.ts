import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '@data/site';

export async function GET(context: APIContext) {
  const articles = (await getCollection('articles', ({ data }) => !data.draft)).sort((a, b) =>
    b.data.updatedAt.localeCompare(a.data.updatedAt),
  );

  return rss({
    title: `${SITE.brandZh}｜${SITE.brandEn}`,
    description: SITE.descriptionDefault,
    site: context.site ?? SITE.url,
    items: articles.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: new Date(post.data.updatedAt),
      link: post.data.routePath,
    })),
    customData: `<language>zh-cn</language>`,
  });
}

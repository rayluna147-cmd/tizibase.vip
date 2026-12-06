import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getPublishedBrands } from '@data/brands';

export const GET: APIRoute = async () => {
  const articles = await getCollection('articles', ({ data }) => !data.draft);
  const brands = getPublishedBrands();

  const items = [
    ...articles.map((a) => ({
      title: a.data.title,
      url: a.data.routePath,
      desc: a.data.description,
      keywords: [a.data.primaryKeyword, ...a.data.supportingKeywords, a.data.sectionLabel].join(' '),
    })),
    ...brands.map((b) => ({
      title: `${b.brandName} 品牌档案`,
      url: `/brands/${b.slug}/`,
      desc: b.description,
      keywords: [...b.aliases, ...b.routes, ...b.protocols].join(' '),
    })),
    {
      title: '机场品牌数据库',
      url: '/brands/',
      desc: '支持线路筛选、协议筛选与排序的无限扩展机场品牌数据库。',
      keywords: '品牌数据库 机场品牌 套餐价格 筛选',
    },
    {
      title: '机场对比工具',
      url: '/airport/compare/',
      desc: '多品牌并排对比套餐、价格、线路类型与协议支持。',
      keywords: '机场对比 机场横评 套餐比较',
    },
    {
      title: '代理客户端百科',
      url: '/clients/',
      desc: 'Clash Verge、Mihomo、Shadowrocket、Quantumult X、Stash、V2RayN、v2rayNG 与 sing-box 总览。',
      keywords: '客户端 Clash 小火箭 V2RayN v2rayNG sing-box',
    },
  ];

  return new Response(JSON.stringify(items), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};

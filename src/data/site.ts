export const SITE = {
  domain: 'tizibase.vip',
  url: 'https://tizibase.vip',
  brandZh: '梯子基地',
  brandEn: 'TIZI BASE',
  taglineEn: 'CURATED NETWORK INDEX',
  titleDefault: '机场推荐｜2026稳定机场、性价比机场与选择指南 - 梯子基地',
  descriptionDefault:
    '2026机场推荐指南，梯子基地整理机场品牌评测、套餐价格、线路类型、流量规则与客户端兼容信息，涵盖稳定机场与性价比机场筛选，支持Clash、小火箭、Windows、Mac、Android及Linux客户端，帮助用户按真实场景做出选择。',
  language: 'zh-CN',
  lastUpdated: '2026-12-06',
  ogImage: '/images/og-default.svg',
} as const;

export interface NavSubItem {
  label: string;
  href: string;
  desc?: string;
}

export interface NavItem {
  label: string;
  href: string;
  subItems?: NavSubItem[];
}

/**
 * 6 Primary Navigation Items + Secondary Keyword Navigation (Section 05)
 */
export const PRIMARY_NAV: NavItem[] = [
  { label: '首页', href: '/' },
  {
    label: '机场推荐',
    href: '/airport/',
    subItems: [
      { label: '机场推荐', href: '/airport/recommend/', desc: '综合选购与核心推荐指南' },
      { label: '梯子推荐', href: '/ladder/recommend/', desc: '面向不同场景的梯子选择' },
      { label: '机场排行榜', href: '/airport/ranking/', desc: '公开核实品牌索引与评分框架' },
      { label: '机场对比', href: '/airport/compare/', desc: '多品牌套餐、线路与协议横评' },
      { label: '机场评测', href: '/reviews/', desc: '独立评测方法与实测档案' },
      { label: '性价比机场', href: '/airport/value/', desc: '流量单价与稳定性平衡分析' },
      { label: '便宜机场', href: '/airport/cheap/', desc: '低价套餐风险与筛选标准' },
      { label: '稳定机场', href: '/airport/stable/', desc: '晚高峰稳定性与冗余架构' },
      { label: '机场选购指南', href: '/airport/selection-guide/', desc: '从需求到套餐的决策清单' },
    ],
  },
  {
    label: '品牌数据库',
    href: '/brands/',
    subItems: [
      { label: '全部品牌', href: '/brands/', desc: '无限扩展机场品牌总库' },
      { label: '品牌对比工具', href: '/airport/compare/', desc: '并排比对套餐、线路与协议' },
      { label: '评测方法与证据标准', href: '/lab/', desc: '六类资料来源与实测规范' },
      { label: '机场评测中心', href: '/reviews/', desc: '品牌深度档案与历史变更' },
    ],
  },
  {
    label: '线路与协议',
    href: '/routes/relay/',
    subItems: [
      { label: '中转机场', href: '/routes/relay/' },
      { label: 'BGP 机场', href: '/routes/bgp/' },
      { label: '直连机场', href: '/routes/direct/' },
      { label: 'IPLC 专线', href: '/routes/iplc/' },
      { label: 'IEPL 专线', href: '/routes/iepl/' },
      { label: '三网优化', href: '/routes/three-network/' },
      { label: '晚高峰分析', href: '/routes/peak-hours/' },
      { label: '原生 IP', href: '/ip/native/' },
      { label: '家宽 IP', href: '/ip/home/' },
      { label: '住宅 IP', href: '/ip/residential/' },
      { label: '静态 IP', href: '/ip/static/' },
      { label: 'SS 协议', href: '/protocol/ss/' },
      { label: 'SSR 协议', href: '/protocol/ssr/' },
      { label: 'V2Ray 协议', href: '/protocol/v2ray/' },
      { label: 'Trojan 协议', href: '/protocol/trojan/' },
      { label: 'sing-box', href: '/protocol/sing-box/' },
      { label: '协议综合比较', href: '/protocol/compare/' },
    ],
  },
  {
    label: '客户端百科',
    href: '/clients/',
    subItems: [
      { label: '全部客户端', href: '/clients/' },
      { label: 'Clash', href: '/clients/clash/' },
      { label: 'Clash Verge', href: '/clients/clash-verge/' },
      { label: 'Clash Meta / Mihomo', href: '/clients/clash-meta/' },
      { label: 'Clash for Windows', href: '/clients/clash-for-windows/' },
      { label: 'Shadowrocket (小火箭)', href: '/clients/shadowrocket/' },
      { label: 'Quantumult X', href: '/clients/quantumult-x/' },
      { label: 'Stash', href: '/clients/stash/' },
      { label: 'V2RayN', href: '/clients/v2rayn/' },
      { label: 'v2rayNG', href: '/clients/v2rayng/' },
      { label: 'sing-box 客户端', href: '/clients/sing-box/' },
    ],
  },
  {
    label: '网络教程',
    href: '/guides/',
    subItems: [
      { label: 'Windows 教程', href: '/platform/windows/' },
      { label: 'Mac 教程', href: '/platform/mac/' },
      { label: 'Android 教程', href: '/platform/android/' },
      { label: 'iOS 教程', href: '/platform/ios/' },
      { label: 'Linux 教程', href: '/platform/linux/' },
      { label: 'AI 应用访问', href: '/use-cases/ai/' },
      { label: '流媒体解锁', href: '/use-cases/streaming/' },
      { label: '网络知识库', href: '/knowledge/' },
      { label: '故障排查', href: '/troubleshooting/' },
      { label: '常见问题 FAQ', href: '/faq/' },
    ],
  },
];

export const HOT_KEYWORDS = [
  { label: '机场推荐', href: '/airport/recommend/' },
  { label: 'Clash Verge', href: '/clients/clash-verge/' },
  { label: 'Shadowrocket 小火箭', href: '/clients/shadowrocket/' },
  { label: 'IPLC / IEPL 专线', href: '/routes/iepl/' },
  { label: '原生 IP 与住宅 IP', href: '/ip/native/' },
  { label: 'V2RayN 教程', href: '/clients/v2rayn/' },
  { label: 'AI 应用访问', href: '/use-cases/ai/' },
  { label: '晚高峰稳定性', href: '/routes/peak-hours/' },
];

export const FOOTER_LINKS = {
  about: [
    { label: '关于本站', href: '/about/' },
    { label: '编辑原则', href: '/editorial-policy/' },
    { label: '评测方法与实验室', href: '/lab/' },
    { label: '数据来源与证据体系', href: '/lab/#evidence-system' },
    { label: '商业推广披露', href: '/disclosure/' },
    { label: '联系方式', href: '/contact/' },
    { label: 'HTML 网站地图', href: '/sitemap/' },
  ],
  indexes: [
    { label: '机场推荐中心', href: '/airport/' },
    { label: '机场品牌数据库', href: '/brands/' },
    { label: '线路与 IP 百科', href: '/routes/relay/' },
    { label: '代理协议百科', href: '/protocol/compare/' },
    { label: '客户端资料库', href: '/clients/' },
    { label: '网络故障诊断', href: '/troubleshooting/' },
  ],
};

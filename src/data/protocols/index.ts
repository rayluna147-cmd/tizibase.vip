export interface ProtocolCatalogItem {
  id: string;
  name: string;
  fullName: string;
  href: string;
  status: string;
  transport: string;
  encryption: string;
  strengths: string;
  limitations: string;
}

export const PROTOCOL_CATALOG: ProtocolCatalogItem[] = [
  {
    id: 'ss',
    name: 'SS',
    fullName: 'Shadowsocks (AEAD / 2022)',
    href: '/protocol/ss/',
    status: '主流维护中（配合专线/中转）',
    transport: 'TCP / UDP',
    encryption: 'AEAD / AES-GCM / ChaCha20 / SS-2022',
    strengths: '协议开销极小、加解密效率高、客户端覆盖最广',
    limitations: '直连公网抗特征识别弱于现代 TLS 伪装协议，通常需配合专线或中转使用',
  },
  {
    id: 'ssr',
    name: 'SSR',
    fullName: 'ShadowsocksR',
    href: '/protocol/ssr/',
    status: '历史遗留（上游已长期停止维护）',
    transport: 'TCP / UDP',
    encryption: '旧版流加密与混淆插件',
    strengths: '早期兼容性广泛',
    limitations: '安全性与维护状态落后，现代新机场与新客户端已逐步淘汰',
  },
  {
    id: 'v2ray',
    name: 'V2Ray',
    fullName: 'VMess / VLESS (V2Ray / Xray)',
    href: '/protocol/v2ray/',
    status: '主流活跃（Xray-core 持续演进）',
    transport: 'TCP / WS / gRPC / Reality / XHTTP',
    encryption: 'TLS 1.3 / Reality / AEAD',
    strengths: '传输层组合丰富、可复用 CDN、VLESS+Reality 抗探测能力突出',
    limitations: '配置参数较多，VMess 对系统时间同步敏感',
  },
  {
    id: 'trojan',
    name: 'Trojan',
    fullName: 'Trojan / Trojan-Go',
    href: '/protocol/trojan/',
    status: '稳定成熟（内核广泛内置）',
    transport: 'TCP over TLS 1.3 (可配 WS/gRPC)',
    encryption: '标准 HTTPS/TLS 加密',
    strengths: '特征接近标准 HTTPS 流量、结构简洁、主流客户端开箱即用',
    limitations: '依赖有效域名与证书配置，服务端部署门槛略高于 SS',
  },
  {
    id: 'sing-box',
    name: 'sing-box',
    fullName: 'sing-box 通用代理平台与协议生态',
    href: '/protocol/sing-box/',
    status: '高速活跃演进中',
    transport: 'TCP / UDP / QUIC (Hysteria2 / TUIC)',
    encryption: '全协议原生支持（含 Reality / QUIC TLS）',
    strengths: '统一现代多协议核心、内存占用低、原生态支持规则集与 TUN',
    limitations: 'JSON 配置语法对纯新手有一定学习门槛，版本迭代较快',
  },
];

export interface PlatformCatalogItem {
  id: string;
  name: string;
  zhName: string;
  href: string;
  recommendedClients: string[];
  proxyModes: string[];
  summary: string;
}

export const PLATFORM_CATALOG: PlatformCatalogItem[] = [
  {
    id: 'windows',
    name: 'Windows',
    zhName: 'Windows 系统',
    href: '/platform/windows/',
    recommendedClients: ['Clash Verge Rev', 'V2RayN', 'sing-box'],
    proxyModes: ['系统代理 (WinINET)', 'TUN 虚拟网卡模式'],
    summary: '覆盖 Windows 10/11 桌面端客户端选型、订阅导入、TUN 权限与 UWP/终端代理配置。',
  },
  {
    id: 'mac',
    name: 'macOS',
    zhName: 'Mac 系统',
    href: '/platform/mac/',
    recommendedClients: ['Clash Verge Rev', 'Stash', 'sing-box (SFM)'],
    proxyModes: ['系统代理', '增强模式 (TUN / utun)'],
    summary: '针对 Apple Silicon 与 Intel Mac 的客户端适配、Homebrew/Git 终端代理及系统授权说明。',
  },
  {
    id: 'android',
    name: 'Android',
    zhName: 'Android 安卓',
    href: '/platform/android/',
    recommendedClients: ['v2rayNG', 'Clash Meta for Android', 'sing-box (SFA)'],
    proxyModes: ['Android VPNService', '分应用代理 (Per-App)'],
    summary: '解析安卓端 APK 校验、VPNService 常驻保活、电池优化白名单与分应用分流。',
  },
  {
    id: 'ios',
    name: 'iOS',
    zhName: 'iOS / iPadOS',
    href: '/platform/ios/',
    recommendedClients: ['Shadowrocket (小火箭)', 'Stash', 'Quantumult X', 'sing-box (SFI)'],
    proxyModes: ['NEPacketTunnelProvider (VPN 配置)', '按需连接'],
    summary: '梳理外区 App Store 客户端选购差异、订阅更新机制与 iOS 后台网络规则配置。',
  },
  {
    id: 'linux',
    name: 'Linux',
    zhName: 'Linux 系统',
    href: '/platform/linux/',
    recommendedClients: ['sing-box', 'Mihomo (CLI)', 'Clash Verge Rev'],
    proxyModes: ['环境变量 HTTP_PROXY', 'TUN / TProxy 透明代理'],
    summary: '面向桌面发行版与无头服务器的 systemd 守护进程部署、TUN 路由与 CLI 代理配置。',
  },
];

---
title: "sing-box 客户端百科（SFI / SFA / SFM）：全平台官方图形端与命令行实战指南"
description: "全面介绍 SagerNet 官方维护的 sing-box 图形客户端家族（iOS SFI、Android SFA、macOS SFM）以及 Linux/Windows 命令行部署、SRS 规则集与版本迁移避坑。"
routePath: "/clients/sing-box/"
category: "clients"
sectionLabel: "客户端百科"
primaryKeyword: "sing-box客户端"
supportingKeywords: ["sing-box客户端怎么用", "sing-box Linux", "SFI", "SFA", "SFM", "sing-box配置文件"]
directAnswer: "sing-box 不仅是一个高性能全协议代理内核，还提供由官方直接维护的全平台免费开源图形客户端：iOS/tvOS 端的 SFI（App Store 应用名 sing-box VT）、Android 端的 SFA 以及 macOS 端的 SFM，同时在 Linux 与 Windows 上提供极简命令行守护进程，以极低内存占用、原生 SRS 二进制规则集和全协议覆盖著称。"
publishedAt: "2026-12-06"
updatedAt: "2026-12-06"
evidenceStatus: "verified"
articleType: "TechArticle"
faqs:
  - q: "SFI、SFA、SFM 分别对应哪个系统？收费吗？"
    a: "SFI 对应 iOS/iPadOS/tvOS（外区 App Store 免费下载，应用名 sing-box VT）；SFA 对应 Android（GitHub Releases 与 Google Play 免费）；SFM 对应 macOS（App Store 与 GitHub Releases 免费）。官方图形端全部免费开源无广告。"
  - q: "机场只提供 Clash YAML 订阅，能直接导入官方 sing-box 客户端吗？"
    a: "不能直接导入。官方 sing-box 客户端只识别标准 sing-box JSON 格式配置。使用前应先确认机场后台是否提供 sing-box 专用订阅；如果未提供，建议使用原生兼容 Clash 的 Clash Verge Rev / Stash，或在本地受控环境转换，不要把个人订阅提交给来路不明的在线转换站。"
  - q: "为什么升级 sing-box 后旧配置直接报错起不来了？"
    a: "sing-box 迭代非常激进，从 1.8 到 1.11/1.12 陆续废弃了内置 geoip/geosite 数据库（全面转向 SRS 二进制 rule_set）以及部分旧版入站/出站字段。大版本升级前务必查看官方 Migration 公告，或用 sing-box check 命令提前校验。"
  - q: "macOS 上的 SFM 选 App Store 版还是 GitHub 独立版？"
    a: "App Store 版（sing-box VT）自带系统网络扩展权限，安装和开启 TUN 最省心，但受沙盒限制无法直接调用部分外部进程；GitHub 独立版权限更自由但需要手动配置网络扩展。普通 macOS 用户优先用外区 App Store 版。"
sources:
  - name: "SagerNet/sing-box GitHub 官方仓库与文档"
    url: "https://github.com/SagerNet/sing-box"
    type: "official"
    date: "2026-12-06"
relatedLinks:
  - title: "sing-box 协议生态（Hysteria2 / TUIC）百科"
    href: "/protocol/sing-box/"
    tag: "协议百科"
  - title: "Linux 代理客户端与 systemd 部署教程"
    href: "/platform/linux/"
    tag: "Linux"
  - title: "全部代理客户端横向索引"
    href: "/clients/"
    tag: "客户端总览"
---

如果说几年前的代理工具圈还是 Xray-core 和 Clash 两分天下，那最近两年最明显的变化，就是 **sing-box 几乎成了新一代代理生态的共同底座**。不论是 v2rayN 的多内核调度、Hiddify、NekoBox，还是不少软路由插件，背后跑的核心都是 sing-box。

更有意思的是，SagerNet 官方不仅写内核，还亲自下场给苹果和安卓做了免费开源的官方图形客户端——圈内习惯按首字母叫它们 **SFI**（iOS/iPadOS/tvOS）、**SFA**（Android）和 **SFM**（macOS），再加上 Linux 和 Windows 上的原生命令行（CLI），直接组成了一套横跨全平台的纯血家族。

不过，sing-box 是一把锋利但绝不惯着新手的手术刀。它省内存、性能猛、协议新、完全免费，可一旦遇到订阅格式不匹配或大版本配置字段废弃，报错也极其硬核。这篇指南把官方全家桶的真实体验、现代 JSON 配置结构、版本踩坑和 Linux 守护进程实战一次拆明白。

---

## 一、为什么越来越多人切到 sing-box 生态？

在聊具体怎么装之前，先看清楚 sing-box 到底解决了老一代内核的哪三个老大难问题：

1. **终结“一个协议换一个内核”的割裂**：过去想跑 VLESS Reality 得用 Xray，想跑 Hysteria2 或 TUIC v5 得另拉二进制，想组 WireGuard 还得折腾系统驱动。sing-box 用 Go 语言从头重写了统一架构，把 Shadowsocks(2022)、VMess、VLESS(Reality/Vision)、Trojan、Hysteria2、TUIC、WireGuard、AnyTLS、Tailscale 节点联动全部塞进一个单文件二进制里。
2. **SRS 二进制规则集彻底治好了 iOS 内存焦虑**：前面提过，iOS 对 VPN 扩展进程卡死了约 50MB 的内存红线。老式客户端加载几万条文本域名规则或庞大的 `geosite.dat`，光解析规则就能吃掉二三十兆内存，稍微跑会儿高并发就 OOM 闪退。sing-box 引入了编译好的 **`.srs`（sing-box rule-set）二进制规则集**，内存占用压到极低，在 iPhone 后台挂一整周都稳如老狗。
3. **原生 TUN 性能与跨平台一致性**：无论你在手机、Mac、Linux 服务器还是软路由上，底层路由引擎、DNS 分流和 TUN 栈完全同源，一份调顺手的 JSON 配置稍改 `inbounds` 就能全平台复用。

---

## 二、官方全平台客户端矩阵（SFI / SFA / SFM / CLI）

| 平台 | 官方客户端简称 | 商店名称 / 获取渠道 | 授权与特点 |
| :--- | :--- | :--- | :--- |
| **iOS / iPadOS / tvOS** | **SFI** | 外区 App Store 搜索 `sing-box VT` | **完全免费开源**，内存极省，原生支持 Apple TV 4K |
| **Android** | **SFA** | GitHub Releases (`SFA-x.x.x-universal.apk`) / Google Play | 免费开源，支持分应用代理、SRS 规则与高速 TUN |
| **macOS** | **SFM** | 外区 App Store (`sing-box VT`) / GitHub 独立版 | 原生 Apple Network Extension，后台资源占用极低 |
| **Linux / Windows** | **sing-box CLI** | 官方 Releases / APT / RPM / Homebrew / Scoop | 无图形界面，适合服务器、WSL2、软路由与 systemd 长期驻留 |

### 各端安装时容易搞混的细节

* **iOS / tvOS（SFI）**：在美区、港区或日区 App Store 搜索 **sing-box VT**（开发者为 `SagerNet` / `Nekohasekai`）。不要花钱去买商店里那些蹭名字的第三方收费套壳 App。正版 SFI 免费、无内购、无广告。Apple TV 上安装后同样可以通过局域网导入或 iCloud 同步 Profile。
* **Android（SFA）**：去 `https://github.com/SagerNet/sing-box/releases` 下载文件名带 `SFA` 的 APK（如 `SFA-1.11.x-arm64-v8a.apk` 或 `universal.apk`）。注意看清文件名，别把给服务器用的 `sing-box-linux-arm64.tar.gz` 下到手机里。
* **macOS（SFM）**：外区 Mac App Store 搜 `sing-box VT` 安装最省心，系统扩展（System Extension）权限引导最顺畅；只有当你需要在配置里调用本地外部脚本或非沙盒路径时，才需要换 GitHub 发布的独立 DMG 版。

---

## 三、图形端（SFI / SFA / SFM）三分钟导入与日常操作

官方图形端的界面风格非常极简，甚至带点“开发者自用工具”的冷淡感，但逻辑其实异常清晰：

1. **先拿对订阅**：去机场后台找 **「sing-box 订阅」** 或 **「sing-box JSON 订阅」**。如果你只看到 Clash 订阅或通用 V2Ray 订阅，直接粘贴进 SFI/SFA 是会报 JSON 解析失败的。
2. **添加远程配置**：打开 SFI / SFA / SFM → 进入底部 **Profiles** → 点击 **New Profile**：
   * `Name`：填机场名字；
   * `Type`：改为 **Remote（远程）**；
   * `URL`：粘贴机场的 sing-box 订阅链接；
   * `Auto Update`：建议打开，间隔设为 `1440` 分钟（24 小时）。
   * 点击右上角 **Create**，等待拉取并自动校验通过。
3. **启动与切换节点**：切回 **Dashboard**，在 Profiles 列表选中刚刚建好的配置，打开顶部的总开关（首次开启需同意系统 VPN / 网络扩展授权）。启动后，Dashboard 下方会出现 **Groups**（策略组）和 **Connections**（实时连接），点进 Groups 就能切换地区节点、触发 URL 测速。

### 机场不提供 sing-box 订阅怎么办？

这里有一条安全红线必须强调：**绝对不要为了图省事，把你花钱买的机场订阅链接粘贴到搜索引擎里随便找的“免费在线订阅转换网站”！** 陌生转换站的后端日志可以完整截获你的订阅 URL、节点密码甚至 UUID，轻则盗刷你的流量，重则劫持分流规则做中间人攻击。

正确的解法只有三种：
* **优先选原生提供 sing-box 订阅的机场**（2025–2026 年主流机场大多已经补齐）；
* **在手机/电脑上换用直接吃原订阅的客户端**：机场给 Clash 订阅，iOS 就用 [Stash](/clients/stash/)、Windows/Mac 就用 [Clash Verge Rev](/clients/clash-verge/)；给通用订阅就用 [v2rayN](/clients/v2rayn/) 或 [v2rayNG](/clients/v2rayng/)；
* **极客自建转换**：在自己的本地电脑或私有 VPS 上跑开源转换工具（如 `sub-store` 或开源模板脚本），确保订阅链接不经过任何陌生第三方服务器。

---

## 四、读懂一份现代 sing-box 1.11+ 配置文件骨架

不管你是自己写配置、排查机场订阅报错，还是准备在 Linux 服务器上跑 CLI，都绕不开看懂 sing-box 的 JSON 结构。一份规范的现代配置由四大核心块组成：`dns`、`inbounds`、`outbounds`、`route`。

下面给出一段精简、可直接对照阅读的现代配置骨架（采用 SRS 二进制规则集，适配 1.11+ 语法思路）：

```json
{
  "log": {"level": "info", "timestamp": true},
  "dns": {
    "servers": [
      {"tag": "dns-remote", "address": "https://1.1.1.1/dns-query", "detour": "proxy"},
      {"tag": "dns-local", "address": "https://223.5.5.5/dns-query", "detour": "direct"},
      {"tag": "dns-fakeip", "address": "fakeip"}
    ],
    "rules": [
      {"outbound": "any", "server": "dns-local"},
      {"rule_set": "geosite-cn", "server": "dns-local"},
      {"query_type": ["A", "AAAA"], "server": "dns-fakeip"}
    ],
    "fakeip": {"enabled": true, "inet4_range": "198.18.0.0/15"},
    "independent_cache": true
  },
  "inbounds": [
    {"type": "tun", "tag": "tun-in", "address": ["172.19.0.1/30"], "auto_route": true, "strict_route": true},
    {"type": "mixed", "tag": "mixed-in", "listen": "127.0.0.1", "listen_port": 7890}
  ],
  "outbounds": [
    {"type": "selector", "tag": "proxy", "outbounds": ["auto", "hk-01", "jp-01", "direct"]},
    {"type": "urltest", "tag": "auto", "outbounds": ["hk-01", "jp-01"], "url": "https://www.gstatic.com/generate_204", "interval": "5m"},
    {"type": "vless", "tag": "hk-01", "server": "hk.example.com", "server_port": 443, "uuid": "YOUR-UUID"},
    {"type": "hysteria2", "tag": "jp-01", "server": "jp.example.com", "server_port": 443, "password": "YOUR-PASSWORD"},
    {"type": "direct", "tag": "direct"}
  ],
  "route": {
    "auto_detect_interface": true,
    "final": "proxy",
    "rules": [
      {"action": "sniff"},
      {"protocol": "dns", "action": "hijack-dns"},
      {"ip_is_private": true, "outbound": "direct"},
      {"rule_set": ["geosite-cn", "geoip-cn"], "outbound": "direct"}
    ],
    "rule_set": [
      {"tag": "geosite-cn", "type": "remote", "format": "binary", "url": "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-cn.srs", "download_detour": "proxy"},
      {"tag": "geoip-cn", "type": "remote", "format": "binary", "url": "https://raw.githubusercontent.com/SagerNet/sing-geoip/rule-set/geoip-cn.srs", "download_detour": "proxy"}
    ]
  },
  "experimental": {
    "cache_file": {"enabled": true, "store_fakeip": true},
    "clash_api": {"external_controller": "127.0.0.1:9090", "secret": "your-strong-secret"}
  }
}
```

### 看懂这五个关键设计，排错快十倍

1. **`action: "sniff"` 与 `action: "hijack-dns"`**：这是 1.11+ 版本引入的**规则动作（Rule Actions）**写法，取代了老版本里写在 `inbounds` 里的 `sniff: true` 和单独的 `dns` 出站标签。看到报错提示 `inbound sniff is deprecated` 时，指的就是这个迁移。
2. **`rule_set` 与 `.srs` 二进制文件**：注意里面的 `"download_detour": "proxy"`。很多新手在服务器或手机上首次启动时卡死，是因为规则集托管在 GitHub，直连拉不下来。加上 `download_detour` 让它通过代理节点拉取 SRS 文件，同时配合底部的 `experimental.cache_file`，把规则集缓存到 `cache.db`，下次离线重启也能秒开。
3. **`experimental.cache_file` 与 `clash_api`**：开启 `cache_file` 后，sing-box 不仅缓存远程 SRS 文件，还会持久化记住你在策略组里上次选中的节点和 Fake-IP 映射表，服务重启后不会重置回默认节点。而在 Linux 无界面服务器或软路由上开启 `clash_api`（务必设置 `secret` 密钥并优先绑定 `127.0.0.1` 或内网 IP，绝不要暴露在公网无密码端口上），就能通过浏览器打开 Metacubexd / Zashboard 面板可视化切节点、测速和看实时连接。
4. **`dns.rules` 第一条 `outbound: "any"`**：专门用来防止“先有鸡还是先有蛋”的死循环——解析代理节点本身域名（如 `hk.example.com`）时必须强制走国内本地 DNS `dns-local`，否则节点域名也试图走代理去解析，整条链路瞬间死锁。
5. **`strict_route: true`**：在 TUN 模式下强制接管所有非直连路由，防止系统把流量悄悄绕开虚拟网卡泄漏出去。但在多网卡服务器或 Docker 宿主机上，开启 `strict_route` 可能导致外部 SSH 进来的回包被错误路由到 TUN 网卡从而直接失联，此时应配置 `route_exclude_address` 排除宿主机管理网段，或者干脆在服务器上只开 `mixed` 端口代理、不开 TUN。

---

## 五、大版本升级避坑：为什么老配置一升级就炸？

sing-box 社区有一句调侃：“别的软件升级加功能，sing-box 升级改语法。”这并非黑它，而是开发者坚持清理历史包袱、拒绝让代码库臃肿的工程风格。每次大版本（1.8 → 1.10 → 1.11 → 1.12）升级，最常撞到的四颗雷如下：

* **雷区 1：老旧的 `geoip` / `geosite` 字段彻底移除**。1.12 起如果配置里还直接写 `"geosite": ["cn"]` 而不走 `rule_set` 引用 `.srs`，启动直接报错退出。如果你的机场后台半年没更新模板，升级 SFI/SFA 到最新版本后可能直接起不来——此时要么去机场工单催更模板，要么在 GitHub Releases 暂时回退一个兼容的小版本。
* **雷区 2：`block` 和 `dns` 特殊出站废弃**。新版用路由动作 `"action": "reject"` 替代指向 `block` 出站，用 `"action": "hijack-dns"` 替代指向 `dns` 出站。
* **雷区 3：TUN 入站的 `inet4_address` 改为统一的 `address` 数组**。如果日志里出现 `unknown field "inet4_address"`，把字段名改成 `"address": ["172.19.0.1/30"]` 即可。
* **雷区 4：DNS 新版写法演进**。1.12 开始 DNS 服务器对象也逐步向更规范的 `type`（如 `https`、`udp`、`fakeip`）字段迁移。

**黄金防翻车习惯**：在 App Store 或 Linux 上升级 sing-box 之前，先扫一眼 GitHub Release Note 里的 **Migration / Deprecation** 小节；Linux/Windows 命令行用户升级二进制后，务必先跑一条 `sing-box check -c /etc/sing-box/config.json`，零报错再重启服务。

---

## 六、Linux / Windows 命令行（CLI）与 systemd 实战

在无桌面的 Linux 服务器、开发机、树莓派或者旁路由上，sing-box CLI 是最优雅的常驻方案。

### 6.1 Debian / Ubuntu 快速安装与配置校验

官方提供了标准仓库和一键安装源（也可以直接从 GitHub Releases 下载对应架构的 `.deb` / `.rpm` / `.tar.gz`）：

```bash
# 1. 下载官方 deb 包安装（版本号与架构按 Releases 页面替换）
curl -LO https://github.com/SagerNet/sing-box/releases/download/v1.11.4/sing-box_1.11.4_linux_amd64.deb
sudo dpkg -i sing-box_1.11.4_linux_amd64.deb

# 2. 查看版本号确认安装成功
sing-box version

# 3. 校验配置文件语法（每次改完配置必跑！）
sing-box check -c /etc/sing-box/config.json
```

如果 `sing-box check` 什么都没输出（退出码为 0），说明配置完全合法；如果有字段拼错或废弃，它会精确告诉你行号和原因。

### 6.2 用 systemd 设为开机自启并查实时日志

通过 `.deb` / `.rpm` 包安装后，系统会自动创建好 `/lib/systemd/system/sing-box.service` 服务文件，默认读取 `/etc/sing-box/config.json`：

```bash
# 开启开机自启并立即拉起服务
sudo systemctl enable --now sing-box

# 检查运行状态（确认是 active (running)）
sudo systemctl status sing-box

# 实时追踪代理与分流日志（排错核心命令）
sudo journalctl -u sing-box -f --no-pager
```

如果在终端里只想让 `git`、`curl`、`pip`、`docker` 临时走代理而不想动整台服务器的路由表，把配置里的 `tun` 入站删掉，只留 `mixed-in`（监听 `127.0.0.1:7890`），再在 Shell 里 export 环境变量：

```bash
export http_proxy="http://127.0.0.1:7890"
export https_proxy="http://127.0.0.1:7890"
export all_proxy="socks5://127.0.0.1:7890"
```

这样既绝对不会把远程 SSH 连接搞断，又能让服务器拉取 GitHub 源码和 Docker 镜像丝滑跑满带宽。

### 6.3 Windows 命令行与无界面后台常驻玩法

在 Windows 上，如果你讨厌各种 GUI 客户端常驻托盘、只想极简跑一个核心，可以用包管理器 Scoop 一行装好 `sing-box`：

```powershell
scoop install main/sing-box
sing-box check -c D:\Tools\sing-box\config.json
sing-box run -c D:\Tools\sing-box\config.json
```

如果想让它像 Linux 的 systemd 一样开机静默驻留后台、不弹黑框窗口，可以配合开源的 `WinSW` 或 `NSSM` 把 `sing-box.exe run -c ...` 注册成标准 Windows 系统服务，或者在 Windows 任务计划程序里创建一个“开机启动、最高权限运行”的隐藏任务。日常切换节点则直接通过浏览器访问前面配置好的 `clash_api` 面板，整套方案内存占用往往不到 30MB。

---

## 七、官方客户端 vs 壳客户端：什么人该直接用 sing-box？

把话说透，官方 SFI / SFA / SFM 虽然免费又省内存，但并不是所有人的最优解：

* **强烈推荐直接用官方 SFI / SFA / SFM / CLI 的人群**：
  * 预算有限、想在 iPhone / iPad / Apple TV 上用**完全免费开源正版**客户端，且主力机场原生提供更新及时的 sing-box JSON 订阅；
  * 自己折腾 VPS 搭建了 VLESS Reality / Hysteria2 / TUIC 节点，习惯自己维护一份干净的 JSON 配置全平台通吃；
  * Linux 开发机、软路由、服务器运维，需要轻量无依赖的 systemd 守护进程。
* **更建议用壳客户端（Clash Verge Rev / Stash / v2rayN）的人群**：
  * 机场只给 Clash YAML 或通用 V2Ray 订阅，不想自己折腾格式转换；
  * 需要经常在图形界面里点点鼠标加自定义分流规则、做覆写（Override）、看可视化流量图表或抓包重写；
  * 讨厌因为大版本语法变更导致某天突然断网去翻 Changelog 改 JSON。

### 给首次入坑 sing-box 用户的三条保命 Checklist

1. **升级前留一份旧版本备份**：无论是 Linux 上的二进制文件、Android 上的旧版 SFA 安装包，还是手头跑通的 `config.json`，大版本升级前随手备一份。遇到机场模板没跟上新语法，两分钟就能无缝退回正常状态。
2. **远程 SRS 规则集务必配好 `download_detour` 与 `cache_file`**：没有 `download_detour` 很容易卡死在首次拉取 GitHub 规则集，没有 `cache_file` 则每次重启都要重新下载规则并丢失上次手动选中的节点状态。
3. **排查问题永远先看日志和 `Connections` 面板**：在 SFI/SFA/SFM 里点开 Dashboard 的 Logs 与 Connections，在 Linux 上跑 `journalctl -u sing-box -f`，看清楚某条域名到底命中了哪个 `rule_set`、分给了哪个 `outbound`、DNS 返回了真实 IP 还是 Fake-IP，比到处换订阅管用得多。
4. **注意区分规则集源站与本地内存边界**：引用第三方维护的远程`.srs`规则集时，优先选择SagerNet官方仓库或社区长期活跃维护的精简规则源，避免同时挂载十几个重叠的巨型广告过滤列表，既能防规则冲突，也能让iPhone后台常驻稳稳压在系统内存红线之下，彻底告别锁屏后OOM闪退。

说到底，sing-box既是幕后最强的核心引擎，也是极简派手里最趁手的直连代理工具。摸清它的SRS规则逻辑、本地缓存机制和版本升级节奏后，不管是手机省电长挂、Apple TV大屏流媒体解锁还是Linux服务器后台常驻，它都能给你最干净可控的网络体验。

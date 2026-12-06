---
title: "DNS 解析、Fake-IP、系统代理与 TUN 模式原理解析"
description: "深入浅出解释代理客户端中系统代理与 TUN 虚拟网卡的区别，剖析 DNS 污染、DNS 泄漏以及 Mihomo 中 Fake-IP 与 Redir-Host 的工作机制。"
routePath: "/knowledge/dns-and-proxy-routing/"
category: "knowledge"
sectionLabel: "网络知识"
primaryKeyword: "DNS问题"
supportingKeywords: ["TUN模式", "系统代理", "Fake-IP和Redir-Host区别", "如何检查DNS是否泄漏"]
directAnswer: "系统代理仅向操作系统注册一个本地 HTTP/SOCKS5 代理端口，只有主动遵循系统设置的浏览器和部分应用才会生效；TUN 模式则在系统层创建一张虚拟网卡接管三层 IP 流量，能够无缝覆盖终端、游戏与桌面 AI 客户端。而在 DNS 层，合理启用 Fake-IP 与加密上游 DNS（DoH/DoT）可有效避免本地 DNS 污染与地区识别泄漏。"
publishedAt: "2026-12-06"
updatedAt: "2026-12-06"
evidenceStatus: "verified"
articleType: "TechArticle"
faqs:
  - q: "Fake-IP 和 Redir-Host 两种 DNS 模式有什么区别？"
    a: "Fake-IP 在本机收到域名解析请求时立即返回一个保留私网段假 IP（如 198.18.x.x）并在内核中记录映射，无需等待远程 DNS 返回，响应极快且彻底杜绝本地 DNS 污染；Redir-Host 则先执行真实 DNS 解析再做分流，适合个别需要直接看到真实目标 IP 的特殊网络工具。"
  - q: "如何自查当前代理是否存在 DNS 泄漏？"
    a: "开启代理后，在浏览器无痕窗口访问公开的 DNS 泄漏检测页面（如 browserleaks.com/dns）。若检测出的 DNS 服务器归属地全为国内本地运营商，说明域名解析未通过代理或未走远程解析，存在 DNS 泄漏风险。"
  - q: "开启 TUN 模式后，公司内网 OA、局域网打印机或 NAS 打不开了怎么办？"
    a: "这是因为虚拟网卡的默认路由接管了部分本应直连的内网网段或企业 VPN 路由。解决方法是在客户端配置中确保私有 IP 段（10.0.0.0/8、172.16.0.0/12、192.168.0.0/16）走 DIRECT，并在 fake-ip-filter 中加入公司内网域名后缀（如 *.corp.local）。"
  - q: "为什么浏览器能正常打开 GitHub，命令行执行 git clone 或 curl 却一直超时？"
    a: "因为你只开启了“系统代理”，没有开启 TUN 模式。Chrome/Edge 会主动读取操作系统的 HTTP 代理设置，而 Windows Terminal、PowerShell、Git、Python SDK 等命令行工具默认忽略系统代理，直接尝试直连海外 IP 导致超时。"
sources:
  - name: "Mihomo 官方 DNS 与 TUN 技术文档"
    url: "https://wiki.metacubex.one/config/dns/"
    type: "official"
    date: "2026-12-06"
  - name: "TIZI BASE 网络故障五层排错法"
    url: "https://tizibase.vip/troubleshooting/"
    type: "official"
    date: "2026-12-06"
relatedLinks:
  - title: "网络故障排查中心（五层排错法）"
    href: "/troubleshooting/"
    tag: "故障排查"
  - title: "Clash Verge Rev 服务模式与 TUN 教程"
    href: "/clients/clash-verge/"
    tag: "实操教程"
  - title: "AI 应用桌面端与 CLI 代理配置专题"
    href: "/use-cases/ai/"
    tag: "AI 实战"
---

## 一、从最折磨人的经典怪象说起：浏览器秒开，终端却永远超时

如果你平时不仅刷网页，还会写点代码、跑点脚本、或者用桌面版 AI 工具，下面这个场景你肯定经历过不止一次：

电脑右下角的 Clash Verge Rev 或 V2RayN 稳稳亮着，Chrome 浏览器打开 Google、GitHub、ChatGPT 全都丝滑秒开；可你刚切回 PowerShell 或 macOS Terminal 敲下一行 `git clone https://github.com/...`、`pip install` 或者 `curl -I https://api.openai.com`，光标就在那儿干闪三十秒，最后冷冰冰甩出一句 `Connection timed out`。

还有一种更隐蔽的怪象：你明明连着日本节点，IP 查询网站也显示你在东京，可打开 ChatGPT 或某个海外流媒体网站，对方还是把你拦在门外，甚至弹窗提示“当前所在地区不受支持”。

这两类问题，十有八九不是机场节点坏了，而是你还没把代理客户端里最核心的两根支柱捋顺：**流量接管层（系统代理 vs TUN 模式）**，以及**域名解析层（DNS 污染、DNS 泄漏、Fake-IP 与 Redir-Host）**。

这篇文章不堆晦涩的 RFC 协议原文，直接顺着一个数据包从你敲下回车到离开电脑网卡的完整路径，把这些每天都在客户端里开关、却很少有人真正讲透的底层机制拆干净。

---

## 二、系统代理 vs TUN 虚拟网卡：到底谁能管住你电脑上的流量？

当你在本地启动 Clash Verge Rev、Mihomo Party、V2RayN 或 sing-box 时，代理内核其实只是在你本机监听了一个本地回环端口（最常见的是 `127.0.0.1:7897` 或 `127.0.0.1:10808`）。内核启动后，它本身并不会自动拦截电脑上任何软件的网络请求——必须有人把流量“送”到这个本地端口里，代理才能开始工作。

把流量送进代理内核，目前主流客户端只有两条路：**系统代理（System Proxy）** 和 **TUN 虚拟网卡模式**。

### 1. 系统代理：礼貌的“告示牌”机制
当你打开「系统代理」开关时，客户端只干了一件非常轻量的事：去修改操作系统的注册表（Windows 的 `Internet Settings`）或网络偏好设置（macOS 的 `scutil --proxy`），在系统里贴出一张告示牌，写着：“各位程序请注意，现在本机 `127.0.0.1:7897` 有一个 HTTP/SOCKS5 代理，你们上网记得把请求发到这里来。”

注意，这张告示牌没有任何强制执行力，全靠各个应用程序“自觉遵守”：
* **自觉的好学生**：Chrome、Edge、Safari、Firefox（设为使用系统代理时）、Telegram（可手动配置）、大部分遵循系统 API 的常规办公软件，启动时会去读这张告示牌，乖乖把 HTTP/HTTPS 请求发给 `127.0.0.1:7897`。
* **根本不看告示牌的“叛逆分子”**：Windows CMD / PowerShell、macOS/Linux Terminal、Git、Curl、Docker、Node.js（`undici`/`fetch`）、Python `requests`/`httpx`（部分版本或异步库）、Steam/暴雪等游戏客户端、大量 Electron 打包的桌面应用（如早期版本的部分 AI 桌面端）、以及几乎所有基于 UDP 通信的软件。它们压根不去查操作系统的代理注册表，直接拿着目标 IP 往物理网卡外面硬冲，结果自然一头撞在墙上超时。

此外，系统代理工作在应用层，主要处理 HTTP/HTTPS 和少量支持 SOCKS5 的 TCP 连接，对 UDP 流量和 ICMP 几乎束手无策。

### 2. TUN 模式：直接改写路由表的“总闸门”
为了解决系统代理管不住所有软件的痛点，现代代理内核（Mihomo、sing-box）引入了 **TUN（Network Tunnel）虚拟网卡模式**。

开启 TUN 模式后，客户端会借助系统管理员权限（在 Windows 上表现为安装 `Service Mode` 服务并加载 `wintun.dll` 驱动，在 macOS 上创建 `utun` 虚拟接口），在你的操作系统里凭空“插”进一张虚拟网卡，同时修改系统的默认路由表，把绝大部分发往公网的 IP 数据包全部劫持引流到这张虚拟网卡上。

这一步发生在操作系统的**网络层（L3）**，应用程序对此完全无感：
* 终端里的 `git`、`curl`、`ssh`、`npm`、`pip`、`claude` CLI 根本不需要配置任何环境变量，发出的包刚离开进程就被操作系统内核直接拐进了 TUN 网卡；
* 代理内核从 TUN 网卡把原始 IP 包捞出来，通过内置的网络协议栈（如 gVisor 或 System Stack）重新组装还原出 TCP/UDP 会话，再对照分流规则决定是走海外代理节点，还是通过真实物理网卡直连出去。

| 对比维度 | 系统代理（System Proxy） | TUN 虚拟网卡模式 |
| :--- | :--- | :--- |
| **工作层级** | 应用层（L7，HTTP / SOCKS5 端口转发） | 网络层（L3，接管全系统 IP / TCP / UDP 包） |
| **权限需求** | 普通用户权限即可开关 | 需要管理员权限或提前安装后台 Service 服务 |
| **生效范围** | 仅对主动读取系统设置的浏览器和部分软件有效 | 几乎覆盖全部进程：浏览器、终端、游戏、UWP、桌面 AI 客户端 |
| **UDP 与游戏支持** | 极弱（HTTP 代理不支持 UDP） | 完整支持 TCP 与 UDP 转发 |
| **CPU 与内存开销** | 极低，几乎可忽略 | 略高（需在用户态/内核态做一次协议栈拆包与重组，现代电脑依然极轻） |
| **常见冲突风险** | 几乎无路由冲突，对公司内网最友好 | 可能与企业 VPN（Cisco AnyConnect/GlobalProtect）、WSL2、Docker 桥接网段发生路由抢占 |

### 3. 开启 TUN 后踩坑最多的四个冲突场景与解法
TUN 模式虽然爽，但在复杂办公环境下很容易触发四个经典坑，提前知道怎么绕开能省下几小时排错时间：

1. **公司内网 VPN（如 Cisco AnyConnect、WireGuard、OpenVPN）连不上或断网**：原因很简单，公司 VPN 也要创建虚拟网卡、改写默认路由表，两张虚拟网卡打架争抢 `0.0.0.0/0` 路由。**解法**：连接公司 VPN 时临时关闭代理客户端的 TUN 模式，切回轻量「系统代理」；或者把代理客户端配置为仅接管特定路由，并在分流规则顶部把公司内网 IP 段与域名强制设为 `DIRECT`。
2. **Windows WSL2 虚拟机无法联网**：WSL2 默认采用虚拟交换机 NAT，老版本配置下和主机的 WinTun 容易互相隔离。**解法**：在 Windows 11 上给 WSL2 开启 `networkingMode=mirrored`（镜像网络模式）和 `autoProxy=true`，或者在 Mihomo 的 TUN 配置中确认已开启 `auto-route: true` 与正确的 `auto-detect-interface: true`。
3. **局域网打印机、群晖 NAS、路由器后台 `192.168.x.x` 打不开**：多半是误开了全局模式或者规则里漏掉了私有 IP 段直连。**解法**：检查规则列表最顶部是否有 `IP-CIDR,192.168.0.0/16,DIRECT`、`IP-CIDR,10.0.0.0/8,DIRECT`、`IP-CIDR,172.16.0.0/12,DIRECT`（或者开启 `GEOIP,PRIVATE,DIRECT`）。
4. **开启了系统代理又同时开启了 TUN 模式**：在 Clash Verge Rev 等客户端里，其实可以同时开，但在部分旧版客户端或特定配置下容易造成浏览器请求先走一遍 HTTP 代理再被兜底逻辑干扰，反而拖慢速度。**日常最干净的做法是二选一**：纯浏览器轻办公只开「系统代理」；开发者和重度桌面用户只开「TUN 模式」（把系统代理关掉，除非某个软件需要显式读代理变量）。

---

## 三、DNS 污染、DNS 劫持与 DNS 泄漏：别再把三件不同的事混为一谈

把流量送进代理内核只是第一步。在电脑真正发出业务数据包之前，还有一个永远冲在最前面的先遣兵——**DNS（域名系统）**。

你在浏览器敲下 `chatgpt.com`，操作系统根本不认识这串英文字母，它必须先向 DNS 服务器发问：“`chatgpt.com` 对应的 IP 地址是多少？”只有拿到 IP，TCP 连接才能开始建立。

跨境网络里 80% 的疑难杂症（页面打不开、图片加载不全、代理开了却被目标网站识破真实地区、国内网站突然绕到美国变卡），根源全都出在 DNS 环节。先分清三个经常被混用的专业词：

### 1. DNS 污染（DNS Poisoning）
当你使用传统的明文 **UDP 53 端口** 向海外 DNS（比如 `8.8.8.8`）查询敏感域名时，由于查询包和返回包没有任何加密，中间网络节点会在真正的 `8.8.8.8` 回包抵达之前，抢先给你塞回来一个伪造的虚假 IP（常常是 Facebook、Twitter 的废弃段或者根本不通的海外随机 IP）。你的操作系统拿到第一个返回的包就当真了，后面自然连不上。

### 2. DNS 劫持（DNS Hijacking）
某些宽带运营商、公共 Wi-Fi 或老旧路由器，会强行拦截所有发往外部 `53` 端口的 UDP DNS 请求，不管你电脑网卡里手工填的是 `8.8.8.8` 还是 `1.1.1.1`，它都偷偷重定向到运营商自己的本地 DNS 服务器上，轻则返回广告纠错页，重则把你引导到错误节点。

### 3. DNS 泄漏（DNS Leak）
这是用 ChatGPT、Claude、Netflix、PayPal 等强风控服务时最要命的问题。

什么叫 DNS 泄漏？打个比方：你穿着一身日本东京的伪装服（海外代理节点 IP）去敲目标网站的门，按理说对方应该以为你是东京本地人；可就在敲门前一秒，你竟然站在门外用中文大喊了一声本地运营商的名字去问路——你的**业务流量走了日本节点，但你的 DNS 域名解析请求却直接发给了国内的电信/联通/移动 DNS 服务器**！

哪怕你的业务连接最后还是从日本出口发出去的，现代风控系统和流媒体 CDN 依然能通过两种方式瞬间看穿你：
* 目标网站给每个访问会话生成一个唯一的随机子域名（例如 `a9f3k2.check.example.com`），只要你的浏览器去解析这个子域名，目标网站的权威 DNS 服务器就能立刻记录下“是哪台递归 DNS 来替你查的”。一看来源是 `中国电信广东 DNS`，而随后连上来的业务 IP 却是日本机房，直接判定高风险代理或跨区异常！
* 就算不触发封禁，国内 DNS 解析出来的国外大型网站 IP 往往也未必最优，或者直接给你返回了被污染的假 IP，导致代理节点拿到假 IP 后根本连不上真实服务器。

**核心铁律**：只要涉及到海外受限或强风控域名，**绝对不能让国内本地运营商 DNS 碰它的解析请求**，必须交由海外代理节点远程解析，或者通过加密通道（DoH/DoT）经代理送往海外纯净 DNS。

---

## 四、Fake-IP vs Redir-Host：Mihomo 内核里的两种分流哲学

搞懂了 DNS 污染和泄漏，再来看 Clash / Mihomo / sing-box 配置文件里那个让无数人一头雾水的选项：`enhanced-mode: fake-ip` 还是 `redir-host`。

在代理客户端的演进历史上，这两种模式代表了两套完全不同的工作思路。

### 1. Redir-Host（重定向主机模式）：先问真实 IP，再做分流
在早期的 Redir-Host 模式下，当你访问 `www.google.com` 时，流程是这样走的：
1. 浏览器向本地代理内核内置的 DNS 模块查询 `www.google.com`；
2. 代理内核必须先去上游 DNS 服务器（往往是海外加密 DNS）把 `www.google.com` 的**真实公网 IP** 查回来，同时在内存里记下一条映射表（`真实 IP <-> www.google.com`），再把这个真实 IP 交给浏览器；
3. 浏览器拿着这个真实 IP 发起连接，流量进入代理内核后，内核再根据映射表反查出原来的域名，匹配分流规则，最后交给海外节点转发。

**Redir-Host 的优点**：本机操作系统和应用程序看到的都是实打实的真实公网 IP，所以一些极度挑剔的网络诊断工具（比如 `ping`、`tracert`、个别强校验真实 IP 的银行安全控件或局域网穿透工具）完全不会水土不服。

**Redir-Host 的三大硬伤**：
* **额外多了一次远程 DNS 等待耗时**：浏览器必须干等代理内核把真实 DNS 查完返回后，才能开始发 TCP 握手包，打开包含几十个第三方域名的复杂网页时，首屏延迟明显拖慢；
* **如果上游配置不当，极易触发本地 DNS 污染或泄漏**：只要查询阶段走错通道，拿到假 IP，后面全盘皆输；
* **多域名共享同一 CDN IP 时容易反查错乱**：现代互联网成千上万个网站都挂在 Cloudflare 或 CloudFront 的同一个边缘 IP 上，Redir-Host 通过 IP 反推域名时，在并发访问场景下偶尔会出现映射覆盖，导致规则误判。

### 2. Fake-IP（虚拟假 IP 模式）：先发个“取餐号”，后面再查真地址
Fake-IP 的设计极其聪明，彻底换了一种玩法。它从 RFC 2544 保留的基准测试网段里划出一块本机私用的虚拟地址池（默认是 **`198.18.0.1/16`**）：

1. 当浏览器向代理内核询问 `www.google.com` 的 IP 时，内核**根本不去问任何外部 DNS 服务器**，而是在 1 毫秒内直接从 `198.18.x.x` 池子里随手抓一个空闲假 IP（比如 `198.18.0.42`）丢给浏览器，同时在本地内存里记下：`198.18.0.42 = www.google.com`；
2. 浏览器以为这就是目标地址，立刻朝 `198.18.0.42` 发起 TCP 连接，数据瞬间进入 TUN 虚拟网卡，被代理内核精准截获；
3. 代理内核一看目标地址是 `198.18.0.42`，立刻查内存表还原出真实域名 `www.google.com`，直接套用域名分流规则：
   * 如果命中 **PROXY（走代理）**：代理内核直接把**域名本身（`www.google.com`）**封装在协议里发给海外落地节点，让海外落地机在当地完成真实 DNS 解析并连接目标网站！**本机全程零远程 DNS 等待，且从物理上彻底杜绝了本地 DNS 污染与泄漏**；
   * 如果命中 **DIRECT（走直连，比如 `www.baidu.com`）**：代理内核此时再用国内高速 DNS 查出真实 IP，直接通过物理网卡直连出去，既不绕路也不影响国内 CDN 调度。

### 3. 为什么开了 Fake-IP，偶尔会遇到软件抽风？如何用 `fake-ip-filter` 完美收尾？
Fake-IP 几乎在速度和防泄漏上完胜 Redir-Host，但它有一个天然副作用：**如果你在终端里执行 `ping google.com`，你会看到它返回 `198.18.0.42`，延迟 `0.5ms`**。因为你 Ping 的其实是本机 TUN 网卡分配的假 IP，压根没发出去！

同样，极少数依赖真实 DNS 解析结果才能正常工作的协议或服务，遇到 `198.18.x.x` 也会懵圈：
* **Windows / macOS 网络连通性检测（NCSI）**：系统通过解析 `dns.msftncsi.com` 等域名来判断“右下角小地球图标”是不是断网了，如果返回假 IP，系统可能误报“无 Internet 访问”；
* **局域网设备发现与内网域名**：比如 `*.lan`、`*.local`、路由器管理域名 `router.asus.com`、`miwifi.com`；
* **部分语音、游戏联机与 STUN/NTP 服务**：如 `time.*.com`（时间同步）、`stun.*.*`（WebRTC 穿透）、Nintendo Switch / Xbox / PlayStation 联机校验域名。

解决办法非常成熟——在 Mihomo 配置的 `dns.fake-ip-filter` 白名单里把这些特殊域名放进去即可。凡是命中 `fake-ip-filter` 的域名，内核会自动退回真实 DNS 解析，不发假 IP；而其余 99% 的日常网页、AI 和流媒体域名继续享受 Fake-IP 的秒级响应与零泄漏保护。这也是目前桌面端和软路由最省心的黄金组合。

---

## 五、一套不坑人的国内外分流 DNS 配置逻辑怎么搭？

很多人从网上抄来一大段几十行的 Mihomo `dns:` 配置，结果越改越慢，要么国内视频打开要转五秒圈，要么国外网站全部解析超时。其实把分工想明白，一套健康的国内外分流 DNS 架构只需要盯紧四个角色：

### 1. Bootstrap DNS（引导解析器：`default-nameserver`）
当你准备使用加密的 DoH（`https://dns.alidns.com/dns-query`）或 DoT（`tls://dns.pub`）时，系统面临一个“先有鸡还是先有蛋”的问题：`dns.alidns.com` 本身也是个域名，谁来先把它的 IP 查出来？

这就是 `default-nameserver` 的唯一职责——**必须填纯 IP 地址**（例如国内的 `223.5.5.5`、`119.29.29.29`），只用来解析其他加密 DNS 服务器的域名，以及解析你机场订阅里节点的域名。

### 2. 国内主解析器（`nameserver` / `direct-nameserver`）
专门负责国内直连域名（淘宝、B 站、微信、网银、国内 CDN）的解析。**一定要用国内低延迟且支持加密的公共 DNS**，例如阿里 DoH（`https://dns.alidns.com/dns-query`）或腾讯 DNSPod DoH（`https://doh.pub/dns-query`）。

切记不要把国内直连域名扔给 `8.8.8.8` 或 `1.1.1.1` 去查！否则海外 DNS 给你返回一个新加坡或美国的边缘 IP，你刷个国内视频网站都要先出国兜一圈再回来，不仅卡顿，还可能白白消耗代理流量。

### 3. 节点域名专用解析器（`proxy-server-nameserver`）
这是很多新手容易漏掉的防死循环开关。你机场节点列表里的服务器地址通常是域名（如 `hk1.example-airport.com`）。如果内核试图把节点域名送去走代理查询，而此时代理还没连上，就会陷入“等代理连上才能查节点 IP、等查到节点 IP 才能连上代理”的死锁。把 `proxy-server-nameserver` 明确指定为国内高速加密 DNS（如 `https://dns.alidns.com/dns-query`），就能彻底避免节点连不上的死循环。

### 4. 海外解析与防污染兜底（`fallback` 或 `nameserver-policy`）
在 Fake-IP 模式下，绝大部分命中代理规则的海外域名根本不会在本机解析，而是直接交给远程落地节点去查，这是最干净的方式。但对于少量需要本机解析的海外域名（或者使用 Redir-Host 模式时），可以通过 `nameserver-policy` 按分流规则集（如 `geosite:cn` 走国内 DoH，其余走海外 DoH/DoT 并强制指定代理出站），确保海外域名永远通过加密协议、经由代理发往 `https://1.1.1.1/dns-query` 或 `https://dns.google/dns-query`，彻底绕开国内 UDP 53 端口的污染与劫持。

### 5. 别忘了关掉浏览器的“安全 DNS（DoH）”
Chrome、Edge、Firefox 都在隐私设置里自带“使用安全 DNS”开关。如果手动开启并指向了国内 DoH，浏览器会绕过系统 DNS 和代理内核的 Fake-IP 模块，自己先查完再发 IP 请求，直接导致基于域名的分流规则失效。用上 Mihomo/sing-box 的 Fake-IP 后，建议关闭浏览器自带 DoH，把解析权统一收归代理内核管理。

---

## 六、五分钟排错实战：手把手自查 DNS 泄漏与分流异常

纸上谈兵不如亲手测一遍。无论你现在用的是 Windows、macOS、iOS 还是安卓，怀疑自己的网络有 DNS 泄漏或者规则没生效时，按下面四个步骤逐一核对，五分钟内必出结果。

### 第一步：无痕窗口测 DNS 泄漏（最直观）
1. 确认代理客户端已开启（规则模式），并切到你常用的日本、新加坡或美国节点；
2. 打开浏览器**无痕/隐私窗口**（排除插件和缓存干扰），访问 **`browserleaks.com/dns`** 或 **`ipleak.net`**；
3. 盯着页面里的 **DNS Servers（检测到的 DNS 服务器列表）** 看：
   * **完全健康**：列表里只出现海外 DNS（如 Google、Cloudflare、或与你当前节点同地区的机房/ISP DNS），没有任何中国大陆运营商（China Telecom / China Unicom / China Mobile / Alibaba / Tencent）；
   * **存在 DNS 泄漏**：页面最上方显示你的出口 IP 在日本，但下面的 DNS 服务器列表里赫然挂着 `China Telecom`、`DNSPod` 或 `Alibaba Cloud`。这说明你的海外测试域名在本地被国内 DNS 查过了，请立刻检查是否开启了 Fake-IP、浏览器是否私自开了国内 DoH、或者规则里是否漏掉了相应域名。

### 第二步：顺手查一眼 WebRTC 与 IPv6 泄漏
停留在 `browserleaks.com` 页面，顺便点开 **WebRTC Leak Test** 和主页面的 **IPv6** 检测栏：
* 如果你的本地宽带有公网 IPv6，而你的机场节点不支持 IPv6 转发、客户端又没把 IPv6 接管或禁用，浏览器访问双栈海外网站（如 Google、Cloudflare、YouTube）时，可能会走代理 IPv4 失败后直接用本地直连 IPv6 裸奔出去，不仅暴露真实国内 IP，还会导致部分网站直接报错。
* **应对法**：如果机场不明确支持全链路 IPv6，建议在代理客户端内核设置里将 `ipv6: false`，或在分流规则中屏蔽/妥善处理非直连 IPv6 解析。

### 第三步：用 `nslookup` 验证 Fake-IP 是否接管本机解析
在终端执行 `nslookup www.google.com`。若开启了 TUN + Fake-IP，返回的 `Address` 会落在 `198.18.x.x` 网段，说明 DNS 已交给代理内核；若返回明显异常的海外随机 IP 且 `Server` 为路由器或运营商 IP，说明 TUN 接管未生效并触发了本地 DNS 污染。

### 第四步：看客户端「日志」与「连接」，揪出规则误判
当某个特定网站死活打不开，或者明明应该走日本节点却被分到了香港，打开客户端的 **「连接（Connections）」** 界面，在搜索框输入该网站域名，盯住三列数据：
* **Host**：显示的是完整域名还是纯 IP？如果只显示纯 IP 而没有域名，说明前面走了浏览器私有 DoH 或 Redir-Host 反查失败，建议开启内核的 **域名嗅探（Sniffer）** 功能（嗅探 TLS SNI 和 HTTP Host），让内核即使只收到纯 IP 也能把真实域名还原出来重新匹配规则；
* **Rule**：看它到底命中了哪条规则（是 `DOMAIN-SUFFIX`、`GEOSITE` 还是最后兜底的 `MATCH`）；
* **Chains**：看它最终走向了哪个出站节点。

把“系统代理 vs TUN 接管”和“Fake-IP + 加密上游 DNS”这两套底层机制吃透之后，你以后遇到任何“浏览器能开终端报错”“换了节点依然锁区”“国内网站变慢”的毛病，都不会再像无头苍蝇一样到处重装客户端，而是能直接顺着网络层、解析层和规则层，一针见血把病根揪出来。

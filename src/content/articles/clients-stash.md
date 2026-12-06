---
title: "Stash 客户端百科：Apple 全生态原生 Clash YAML 代理工具详解"
description: "详解 Stash 在 iOS、iPadOS、macOS 与 tvOS 上对 Clash/Mihomo 配置文件的原生兼容优势、覆写机制、Apple 全家桶 iCloud 同步及与小火箭的实测对比。"
routePath: "/clients/stash/"
category: "clients"
sectionLabel: "客户端百科"
primaryKeyword: "Stash机场"
supportingKeywords: ["Stash配置", "iOS Clash客户端", "小火箭和Stash哪个好", "Stash覆写教程"]
directAnswer: "Stash 是专为 Apple 全家桶（iOS / iPadOS / macOS / tvOS）设计的现代规则代理客户端，最大优势在于原生无缝兼容 Clash / Mihomo YAML 配置文件。如果你在电脑端习惯使用 Clash Verge Rev，在 iPhone/iPad 上使用 Stash 可以直接复用同一套订阅与策略组逻辑，零学习成本。"
publishedAt: "2026-12-06"
updatedAt: "2026-12-06"
evidenceStatus: "verified"
articleType: "TechArticle"
faqs:
  - q: "Stash 和 Shadowrocket（小火箭）应该怎么选？"
    a: "如果你追求性价比与全协议覆盖，选小火箭（2.99 美元买断）；如果你重视 Clash YAML 原生策略组体验、希望电脑端（Clash Verge Rev）和手机端保持一致的分流逻辑，且需要覆写机制与 Apple TV 支持，Stash 的界面与规则体验更现代化。"
  - q: "Stash 支持通过覆写（Override）给机场订阅追加自定义规则吗？"
    a: "支持。Stash 提供独立的覆写系统，允许用户在不修改原机场订阅文件的前提下，为特定域名追加分流、自定义 DNS 或重写规则，机场订阅更新时不会被覆盖丢失。"
  - q: "iOS 买完 Stash 后，macOS 和 Apple TV 还需要重新付费吗？"
    a: "iOS、iPadOS、Apple TV（tvOS）以及 Apple Silicon（M 系列芯片）Mac 共享 App Store 买断授权；独立的 macOS 原生版本（Stash for Mac）则需单独购买授权，具体以官网与 App Store 页面标注为准。"
  - q: "为什么导入 Clash 订阅后，某些 Mihomo 新协议或规则集在 Stash 里报错？"
    a: "Stash 兼容绝大多数主流 Clash 与 Mihomo 语法，但内核并非直接套壳开源 Mihomo，而是团队自研实现。遇到极个别实验性字段或非标准 YAML 缩进时，需核对 Stash 官方文档支持列表或用覆写修正对应字段。"
sources:
  - name: "Stash 官方文档与功能说明"
    url: "https://stash.ws/"
    type: "official"
    date: "2026-12-06"
relatedLinks:
  - title: "iOS / iPhone 机场客户端选型对比"
    href: "/platform/ios/"
    tag: "iOS 专题"
  - title: "Clash Verge Rev 桌面端教程"
    href: "/clients/clash-verge/"
    tag: "桌面联动"
  - title: "Shadowrocket（小火箭）教程"
    href: "/clients/shadowrocket/"
    tag: "对比阅读"
---

如果你平时在 Windows 或 Mac 上主力用的是 Clash Verge Rev，回到手机上换用 Shadowrocket（小火箭），大概率经历过一种很别扭的割裂感：电脑上机场给你的策略组整整齐齐——“流媒体解锁”“AI 专用”“香港低倍率”“日本高速”一目了然；切到手机上，小火箭默认拉回来的是一长串扁平节点列表，想让 ChatGPT 走美国节点、Netflix 走新加坡节点、国内银行 App 直连，还得重新找一套 `.conf` 分流配置自己折腾一遍。

**Stash 就是冲着解决这个痛点来的。** 它是专门给 Apple 全生态（iOS、iPadOS、macOS、tvOS）打造的规则代理工具，最核心的卖点只有一句话：**原生吃进标准的 Clash / Mihomo YAML 配置文件，不用任何订阅转换，原封不动还原电脑上的策略组、图标和分流逻辑。**

下面结合长期在 iPhone、iPad、MacBook 和 Apple TV 上交叉使用 Stash 的实战经验，把从购买授权、零改造导入、覆写（Override）高阶玩法、iCloud 同步边界到真实排错的全流程一次摊开讲透。

---

## 一、Stash 的定位与硬件授权账本

在掏钱之前，先搞清楚 Stash 卖的是什么、各端怎么收费，避免花冤枉钱。

### 1.1 基本规格与协议支持边界

| 项目 | 详细规格 |
| :--- | :--- |
| **官网与文档** | `https://stash.ws/`（文档 `https://stash.wiki/`） |
| **覆盖平台** | iOS / iPadOS / tvOS / visionOS / macOS |
| **原生格式** | Clash / Clash Meta (Mihomo) YAML |
| **主流协议** | SS(2022)、VMess、VLESS(Reality/Vision)、Trojan、Hysteria2、TUIC v5、WireGuard、Snell |
| **扩展能力** | 覆写（Override）、HTTP 重写、MITM 解密、JS 脚本、Tile 磁贴、GeoIP/GeoSite 规则集 |
| **定价模式** | 外区 App Store 买断（iOS 约 $3.99；macOS 独立版另计） |

Stash 在国区 App Store 搜不到，必须用美区、港区或日区等外区 Apple ID 下载。作为付费买断软件，千万别图省事借共享 ID 下载，否则后续更新或重装极易遇上账号锁定与二次验证，用自己掌控邮箱的个人外区 ID 最省心。

### 1.2 Apple 全家桶的授权边界（别买重了）

很多刚入坑 Apple 生态的用户会被 Stash 的跨端授权绕晕，实际情况其实很清楚：

* **iPhone + iPad + Apple TV (tvOS)**：只要你在外区 App Store 买过一次 Stash iOS 版，同一 Apple ID 登录的 iPad 和 Apple TV 可以直接免费下载安装，属于通用购买（Universal Purchase）。
* **Apple Silicon（M1/M2/M3/M4）Mac**：可以直接在 Mac App Store 的“已购项目”里切到“iPhone 与 iPad App”标签下载 iPad 版 Stash 运行，不过交互方式偏触控，也没有专门为桌面端优化的增强模式（Enhanced Mode）和菜单栏快捷操作。
* **Stash for Mac 独立桌面版**：如果你在 Mac 上想要完整的系统代理接管、TUN 虚拟网卡、菜单栏流量监控和原生 macOS 窗口，需要单独购买 Mac 版授权。但说句实在话，Mac 端本身有完全免费且极其成熟的 [Clash Verge Rev](/clients/clash-verge/)，如果你不是重度依赖 Stash 的 iCloud 覆写同步与脚本调试，Mac 上用 Clash Verge Rev + 手机和平板用 Stash，是性价比最高、规则也能 100% 互通的组合。

---

## 二、原生 Clash YAML 导入：从零到跑通的三分钟实战

拿到机场提供的 **Clash 订阅链接** 后，在 Stash 里跑通代理几乎没有门槛，但有几个小细节决定了你后面用起来舒不舒服。

### 2.1 标准导入与自动更新设置

1. 打开机场用户后台，点击「一键订阅」或「复制 Clash 订阅链接」（如果后台同时有 Clash 和 Clash Meta / Mihomo 两个选项，**优先选 Clash Meta / Mihomo 订阅**，因为新版协议如 VLESS Reality、Hysteria2 都在里面）。
2. 打开 Stash，点击底部导航栏的 **「设置」→「配置文件」**。
3. 点击右上角 `+` 号，选择 **「从 URL 下载」**，把刚才复制的订阅链接粘贴进去，顺手在名称栏起一个好认的名字（比如 `主力机场-2026`），点击右上角「下载」。
4. 下载完成后，在配置文件列表里**点击选中**刚刚拉下来的配置（左侧出现勾选标记才算激活）。
5. **关键一步：开启自动更新。** 左滑刚导入的配置文件，或者点右侧信息图标进入编辑页，把「自动更新间隔」设为 `24 小时`（或者 `12 小时`）。很多机场节点 IP 会动态轮换，开了自动更新就不用每次断连了才想起来手动点刷新。

### 2.2 首页面板与出站模式怎么选

切回底部 **「首页」**，你会看到三个最核心的区域：

* **出站模式（Outbound Mode）**：提供「规则模式」「全局代理」「全局直连」三种。日常使用**永远停留在「规则模式」**。只有极少数情况——比如你怀疑某家网站因为分流规则漏网走了直连导致打不开——才临时切到「全局代理」做对照测试。
* **策略组（Proxy Groups）**：这里直接原样展示机场 YAML 里写好的所有策略组。一般会有 `🚀 节点选择`、`🤖 OpenAI / AI`、`🎬 流媒体`、`🍎 苹果服务`、`🎯 全球直连` 等。
  * 点进 `🚀 节点选择`，里面通常会嵌套 `♻️ 自动选择`（按延迟测速自动切换）和具体的地区节点。日常刷网页、看视频，挂在 `♻️ 自动选择` 或者手动挑一个延迟 40–80ms 的香港/新加坡/日本节点就行。
  * **特别提醒**：如果你要登录 ChatGPT、Claude、PayPal、美区银行或处理跨境电商后台，**千万不要把对应的策略组挂在 `自动选择`（url-test）上**。自动测速每隔几分钟就可能因为微小波动把你从美国西海岸切到日本再切到新加坡，风控系统瞬间就会判定账号异常。给 AI 或金融类策略组**手动锁死一个固定的美国/日本低负载节点**，稳得多。
* **启动开关**：点击首页右上角或中央的启动按钮，首次启动 iOS 会弹出“Stash 想要添加 VPN 配置”，点击允许并验证 Face ID / 锁屏密码，状态栏出现 VPN 图标即连接成功。

### 2.3 测速小技巧：别迷信绿色数字

在策略组页面点右上角的闪电图标可以批量测速。Stash 默认使用的是 `url-test` 方式的 HTTP 真实延迟测试（默认测试地址一般为 `http://www.gstatic.com/generate_204` 或订阅内指定的 URL），这个数字比单纯的 TCP Ping 靠谱得多，因为它真实走完了“本地 → 节点 → 目标服务器 → 返回 204 状态码”的完整握手。

即便如此，也别只看最低延迟。晚高峰（20:00–23:30）时，某些香港节点测出来 45ms，但实际拉 4K 视频卡成 PPT，因为 ICMP/小包优先级高、大流量带宽已经被挤爆；反倒是旁边 90ms 的新加坡或日本节点一路丝滑。真遇到看视频卡顿，直接进首页的「请求」日志或者测一下 Speedtest，比死盯测速数字管用。

---

## 三、覆写（Override）才是 Stash 的灵魂：不改原订阅实现精细控制

用过一段时间机场订阅的人都会撞上一堵墙：机场维护者不可能满足每个人的个性化需求。比如：

* 你公司内网有个自建域名 `git.internal.example.com`，结果被机场的兜底规则（`MATCH`）送进了代理，直接打不开；
* 新出了某个小众 AI 工具域名，机场规则库还没来得及收录，默认走了直连导致被墙；
* 你想把机场默认的公共 DNS 换成自己信任的 DoH，或者开启 Fake-IP 过滤防止局域网打印机、NAS 失联；
* 你只想把特定几个节点筛选出来，或者干脆给机场订阅加一条去广告规则集。

如果直接去编辑下载下来的配置文件，**下一次订阅自动更新时，你辛苦改的所有内容会被瞬间冲掉，全部白干。**

Stash 给出的解法是 **覆写（Override）**。你可以把它理解成给主配置文件打“热补丁”：每次 Stash 启动或更新订阅时，都会先读取机场的原始 YAML，再按顺序把你开启的覆写文件合并（Merge）上去。原订阅随便更新，你的私人规则纹丝不动。

### 3.1 覆写的合并逻辑：prepend 与 append

在 Stash 的覆写语法里，针对列表类型字段（最常见的是 `rules` 分流规则和 `dns.fake-ip-filter`），最常用的是 `+` 前置追加语法，或者是直接覆盖特定键值。在编写覆写时，最容易踩的坑是**规则匹配顺序**——Clash/Stash 的规则是从上往下逐条匹配的，第一条命中就直接放行，后面的全不看。

因此，你想让自己的自定义分流规则**优先于**机场的内置规则生效，就必须把自定义规则插到 `rules` 列表的最前面。

### 3.2 一份可直接照抄的实战覆写模板

打开 Stash → **「设置」→「覆写」→ 右上角 `+` →「新建空白覆写」**，命名为 `个人增强补丁`，把下面这段 YAML 贴进去，按自己需求微调后保存并打开开关：

```yaml
name: 个人增强补丁
desc: 自定义分流、局域网 Fake-IP 放行与 DNS 调优

rules:
  - DOMAIN-SUFFIX,internal.company.com,DIRECT
  - DOMAIN-SUFFIX,my-nas.local,DIRECT
  - IP-CIDR,192.168.10.0/24,DIRECT,no-resolve
  - DOMAIN-SUFFIX,claude.ai,🤖 OpenAI
  - DOMAIN-SUFFIX,anthropic.com,🤖 OpenAI
  - DOMAIN-SUFFIX,perplexity.ai,🤖 OpenAI
  - DOMAIN-SUFFIX,cursor.sh,🤖 OpenAI
  - DOMAIN-SUFFIX,cmbchina.com,DIRECT
  - DOMAIN-SUFFIX,12306.cn,DIRECT

dns:
  default-nameserver:
    - 223.5.5.5
    - 119.29.29.29
  nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query
  fake-ip-filter:
    - "+.lan"
    - "+.local"
    - "+.home.arpa"
    - "time.*.com"
    - "ntp.*.com"
    - "+.msftconnecttest.com"
    - "localhost.ptlogin2.qq.com"
    - "+.srv.nintendo.net"
    - "+.stun.playstation.net"
    - "swscan.apple.com"
    - "mesu.apple.com"
```

> **老用户提醒**：上面写的策略组名 `🤖 OpenAI`，**必须一字不差（包括 Emoji 和空格）**匹配当前机场订阅里的策略组名，否则合并时会报 `proxy group not found`。不确定就直接点首页看全称，或改用主选择组名。

### 3.3 进阶玩法：用 `script` 在覆写里筛选节点

如果想动态把机场里所有包含“倍率3x”“实验性”字样的节点从 `♻️ 自动选择` 里踢出去，单纯靠静态 YAML 合并搞不定，Stash 支持在覆写里加一段 JavaScript（`script` 字段）对解析后的 `config` 对象做二次加工。但日常使用越简单越稳，把“私密直连”“强制代理”“Fake-IP 放行”收拢在 1–2 个覆写里已经能覆盖 95% 的需求，排查也清爽。

---

## 四、iCloud 全家桶同步：哪些会同步，哪些不会？

开启路径在每台设备的「设置 → iCloud 同步」，同时确认系统设置里已允许 Stash 访问 iCloud Drive。摸清它的同步边界能省下不少排查时间：

* **会同步**：本地配置文件（YAML）、覆写文件（Override）、脚本文件及规则集引用。
* **不会同步**：当前策略组选中的具体节点（方便 iPhone 在外连香港、家里 iPad 挂美国看剧，互不干扰），以及 MITM 根证书信任状态（每台设备必须各自独立生成并在系统“证书信任设置”里手动打开）。
* **同步卡死急救**：弱网下 iCloud 偶发延迟时，打开苹果自带「文件」App，进 `iCloud 云盘 → Stash` 手动下拉刷新，通常立刻触发同步。

---

## 五、Apple TV (tvOS) 客厅实战：大屏看流媒体的正确姿势

把 Stash 装到 Apple TV 4K 上，是很多苹果全家桶用户最满意的场景之一——不用再折腾旁路由，不用给家里路由器刷 OpenWrt，电视盒子插上网线或连上 Wi-Fi，单独接管电视自己的流量，完全不影响家里老人孩子手机连 Wi-Fi 刷抖音、看微信。

### 5.1 怎么把订阅传进 Apple TV？

Apple TV 没有浏览器，也不方便拿遥控器一个个字母敲 100 位长的订阅链接。Stash tvOS 版提供了两种非常顺手的同步方式：

* **方式一：iCloud 自动拉取（最省心）**。只要你的 Apple TV 和 iPhone 登录的是同一个外区 Apple ID，并且 iPhone 端开启了 iCloud 同步，打开 Apple TV 上的 Stash，你的配置文件和覆写就会自动出现在列表里，遥控器点一下激活、点一下启动，全程十秒钟。
* **方式二：局域网扫码 / 网页推送**。如果 Apple TV 登录的是另一个账号，打开 tvOS 版 Stash 的配置文件页面，选择添加配置，屏幕上会给出一个局域网 URL 或二维码。用同一 Wi-Fi 下的手机或电脑浏览器打开这个地址，直接把 Clash 订阅链接粘贴推送进去即可。

### 5.2 客厅场景的三个实用细节

* **把 Apple TV 设为局域网网关（谨慎使用）**：tvOS 17 以后苹果开放了 VPN 能力，部分用户喜欢把 Apple TV 当作家里其它设备（如 Nintendo Switch、PS5）的 HTTP 代理出口。在 Stash tvOS 里开启「允许局域网连接」并记下局域网 IP 和端口（默认常见为 `7890` 或配置里 `mixed-port` 指定端口），游戏机手动填 HTTP 代理即可加速商店下载。不过日常只看 Netflix / Disney+ / YouTube 4K 时，保持默认关闭更安全。
* **流媒体解锁策略组单独锁死**：电视看 4K 视频最怕中途切节点导致画质掉回 480P 甚至触发版权地区报错。在 Apple TV 的 Stash 策略组里，把 `Netflix`、`Disney+`、`YouTube` 分别固定到机场明确标注支持解锁的原生落地节点（比如台湾原生、新加坡原生或日本原生），不要挂在自动测速组里。
* **别忘了关掉 Apple TV 的 IPv6 干扰**：部分家庭宽带下发了公网 IPv6，如果机场节点不支持 IPv6 出口而流媒体 App 尝试直连 IPv6，容易出现“Netflix 提示使用了代理工具”或加载转圈。在 Stash 覆写里显式把 `ipv6: false` 加上，往往立竿见影。

---

## 六、HTTP 重写、MITM 与脚本：克制使用，别把手机拖慢

Stash 除了做常规代理，还提供了接近 Surge / Quantumult X 的抓包调试、HTTP 重写（Rewrite）、MITM（中间人解密）和 JavaScript 脚本能力。

### 6.1 它们能用来干什么？

* **请求抓包与分流排查**：这是我日常用得最多的功能。遇到某个 App 打不开、图片裂开、或者莫名其妙走了代理，打开 Stash 底部「请求」标签，切回那个 App 刷新一下，再回 Stash 看实时请求列表——哪个域名走了 `DIRECT`、哪个走了 `PROXY`、哪个直接 `REJECT` 或报错 `Timeout`，一目了然。排错效率比盲猜高十倍。
* **轻量级广告屏蔽与 URL 重定向**：配合社区维护的覆写（例如去开屏广告、YouTube 去广告重写、重定向旧域名等），可以在系统底层直接拦截部分广告请求。
* **Tile 磁贴面板**：在 Stash 首页顶部可以添加自定义磁贴，用来一键查询当前落地 IP 归属地、检测 Netflix/ChatGPT 解锁状态、或者直接显示机场剩余流量和到期时间。

### 6.2 为什么不建议盲目开一堆 MITM 脚本？

iOS 系统对 VPN 扩展进程（Network Extension）卡着大约 **50MB 的内存硬红线**。一旦后台占用超标，系统会直接杀掉进程（OOM Crash），表现就是状态栏 VPN 图标突然消失、网络闪断后重连。如果同时挂载十几万条域名的巨型去广告规则集、开启全局 MITM 解密几十个高流量 App，内存很快撞墙，手机还会明显发烫掉电。实战建议只开真正需要的 MITM 主机名，规则集选精简版，机场自带的几千条核心规则对绝大多数人已经足够。

---

## 七、横向实测：Stash vs Shadowrocket vs Loon vs sing-box VT

在 iOS 代理客户端的十字路口，把四款主力工具放在同一张表里比一下，各自适合谁一眼就能看清：

| 对比维度 | Stash | Shadowrocket（小火箭） | Loon | sing-box VT (SFI) |
| :--- | :--- | :--- | :--- | :--- |
| **价格** | 约 $3.99 买断 | 约 $2.99 买断 | 约 $7.99 买断 | **免费开源** |
| **Clash YAML 兼容** | **原生无缝** | 需转换/策略组体验弱 | 需转插件体系 | 仅认 sing-box JSON |
| **协议跟进** | 快（Reality/Hy2/TUIC） | **极快** | 快 | **最快** |
| **扩展能力** | 覆写+重写+MITM+磁贴 | 重写/调试偏基础 | **插件生态最强** | 纯转发，无脚本 |
| **后台内存** | 良好 | 优秀 | 良好 | **极省（SRS）** |
| **Apple TV** | **免费共享** | 支持 | 支持 | **免费支持** |

选型其实很简单：电脑用 Clash Verge Rev、手机想零折腾复刻同套策略组选 **Stash**；预算紧、要全协议和临时扫码选 [Shadowrocket（小火箭）](/clients/shadowrocket/)；重度去广告插件玩家选 **Loon**；不想花钱且机场原生提供 sing-box JSON 订阅选 [sing-box VT (SFI)](/clients/sing-box/)。

---

## 八、高频翻车现场与老用户排错清单

最后整理六个在 Stash 使用中最常撞到的坑，按症状对号入座就能自己搞定。

### 1. 订阅更新失败，提示 YAML 解析错误或超时
先别急着骂客户端，按顺序查三件事：
* **是不是挂着代理更新的？** 如果你当前选中的节点已经挂了，开着代理去拉订阅必然超时。先把 Stash 断开连接，用纯直连拉一次；如果机场主域名本身被墙，换一个机场的备用订阅域名，或者先切到一个还能通的节点再更新。
* **机场下发的不是 Clash YAML**：有些新手不小心复制了“通用订阅（Base64）”或者“sing-box 订阅”粘进 Stash，一定会报 YAML 格式错误。把订阅链接粘贴到浏览器里看一眼开头，标准 Clash 配置前几行一定能看到 `port:`、`proxies:` 或 `proxy-groups:`。
* **订阅里混进了非标准缩进或新内核实验字段**：少数机场会在 Clash Meta 订阅里塞进极偏门的实验参数。点开 Stash 的报错弹窗，通常会明确写出哪一行字段不被识别，反馈给机场工单，或者用覆写把该字段置空。

### 2. 开启 Stash 后，微信发图转圈、Apple Pay 刷不过或国内 App 变慢
90% 是 **DNS 解析漂移或 Fake-IP 冲突** 导致的：
* 进入「请求」日志，搜一下刚才打开的国内 App 域名，看看它是不是被误判走了 `PROXY`。如果走了代理，在你的个人覆写里给它加一条 `DOMAIN-SUFFIX,xxx.com,DIRECT`。
* 检查覆写或原配置里的 `dns.nameserver`：国内域名解析尽量保证有靠谱的国内 DoH（如 `https://dns.alidns.com/dns-query`），并且把苹果推送、微信登录、局域网相关域名加进 `fake-ip-filter`（参考本文第三节的模板）。
* 极少数国内银行 App 或政府政务 App 会检测系统 VPN 隧道接口，就算规则走了 `DIRECT`，只要手机状态栏挂着 VPN 图标它们就拒绝联网。遇到这种 App，没有捷径，临时关掉 Stash 办完业务再开。

### 3. 连接家里 Wi-Fi 时，找不到打印机、连不上 NAS、AirPlay 投屏失灵
这是典型的 **局域网流量被 Fake-IP 或规则误劫持**。排查两处：
1. 在 Stash 「设置 → 通用 / 高级」中确认开启了 **「跳过局域网流量」** 或确保配置文件的 `rules` 顶部存在 `IP-CIDR,192.168.0.0/16,DIRECT,no-resolve`、`IP-CIDR,10.0.0.0/8,DIRECT,no-resolve`、`IP-CIDR,172.16.0.0/12,DIRECT,no-resolve`。
2. 在覆写的 `dns.fake-ip-filter` 中补上 `"+.local"`、`"+.lan"` 以及你路由器或 NAS 的自定义内网域名。改完后重启一次 Stash 隧道，局域网投屏和 SMB 文件共享立刻恢复。

### 4. 锁屏放一晚上，早上起来状态栏 VPN 图标没了
这是触发了前面说过的 **iOS 50MB 内存红线** 或系统省电策略。
* 先检查自己是不是挂载了体积超过 5MB 的巨型规则集或开了一堆去广告覆写，先全部关掉，只留机场原生配置跑一晚做对照。
* 进入 Stash 「设置 → 通用」，检查是否开启了 **「按需连接（On Demand）」**。开启后，哪怕后台偶尔被系统回收，一旦有新的网络请求，iOS 会自动把 Stash 隧道重新拉起来，基本做到无感断连恢复。
* 如果你的机场节点数量特别夸张（比如塞了 300 多个节点），测速和内存开销都会上升，建议在机场后台过滤掉不用的地区，或者用精简订阅分组。

### 5. 明明开着 Stash，Safari 还是打不开某些网站（但 Chrome 能开）
大概率是开了苹果自带的 **「iCloud 专用代理（Private Relay）」** 或 Safari 的「隐藏 IP 地址」，与第三方代理存在 DNS 和路由冲突。进系统「设置 → Apple ID → iCloud → 专用代理」关闭，同时关闭 Safari 的「隐藏 IP 地址」即可恢复。

### 6. 换了新机场订阅，但旧覆写导致启动直接报错
不同机场的策略组命名各异（如 `Proxy`、`🚀 节点选择`、`Select`）。每次更换主力机场时，顺手点进「覆写」把自定义规则里的目标策略组名改成新机场对应名称，一分钟就能排查完毕。

---

## 九、长期省心使用的四个习惯

1. **只留 1–2 个干净覆写**：把私人分流和 DNS 放行收拢一起，别开一堆第三方覆写。
2. **订阅自动更新设为 24 小时**：每小时拉一次浪费流量还易触发限流，一天一次刚好。
3. **跨端统一用 Clash Meta 订阅**：电脑用 Clash Verge Rev，手机和电视用 Stash，换机场十分钟全部切完。
4. **遇事看「请求」日志，别盲目切全局**：看一眼域名命中了哪条规则、走了哪个节点，十秒钟就能自己定位。

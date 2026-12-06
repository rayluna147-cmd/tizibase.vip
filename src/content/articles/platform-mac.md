---
title: "Mac (macOS) 机场客户端教程：Apple Silicon 适配、增强模式与终端代理"
description: "面向 macOS（M1/M2/M3/M4 与 Intel）用户的代理客户端指南，对比 Clash Verge Rev、Stash 与 sing-box，详解 Gatekeeper 隔离处理与终端代理。"
routePath: "/platform/mac/"
category: "platform"
sectionLabel: "系统教程"
primaryKeyword: "Mac机场"
supportingKeywords: ["机场Mac客户端", "macOS客户端", "Mac机场客户端教程", "macOS提示已损坏无法打开客户端", "Git和终端怎么走代理"]
directAnswer: "macOS 用户首选免费开源的 Clash Verge Rev（原生支持 Apple Silicon 与 Intel，界面清爽且内置 Mihomo 内核）；若已有 iOS 端 Stash 或 sing-box 生态同步需求，也可选用 Stash for macOS 或官方 SFM。开发者在 macOS 终端中使用 Git、Homebrew、npm 或 pip 时，既可开启增强模式（utun），也可在 zsh 中快捷导出 HTTP_PROXY 环境变量。"
publishedAt: "2026-12-06"
updatedAt: "2026-12-06"
evidenceStatus: "verified"
articleType: "TechArticle"
faqs:
  - q: "从 GitHub 下载的开源 Mac 客户端双击提示“已损坏，无法打开”怎么办？"
    a: "这是因为未通过 Apple 付费公证的开源应用被 macOS Gatekeeper 附加了隔离属性（quarantine）。确认安装包确为官方 GitHub Releases 下载后，可在终端执行：sudo xattr -r -d com.apple.quarantine /Applications/Clash\\ Verge.app 即可正常打开。"
  - q: "Mac 终端（iTerm2 / Terminal）怎么一键开关代理？"
    a: "可以在 ~/.zshrc 中添加别名或函数，例如导出 https_proxy、http_proxy 与 all_proxy 指向本地混合端口（如 127.0.0.1:7897），并配合 unproxy 一键清除变量；若不想逐个工具配置，也可以直接开启客户端的 TUN 增强模式。"
  - q: "退出 Mac 客户端后浏览器突然完全打不开网页怎么回事？"
    a: "通常是客户端异常闪退或被强制结束进程，导致 macOS 网络设置里的 HTTP/HTTPS/SOCKS 系统代理没有自动清空。可以重新打开客户端再正常退出，或在系统设置→网络→Wi-Fi→详细信息→代理中手动全部关闭。"
sources:
  - name: "Clash Verge Rev macOS 发行与架构说明"
    url: "https://github.com/clash-verge-rev/clash-verge-rev"
    type: "official"
    date: "2026-12-06"
  - name: "Apple Support — macOS Gatekeeper 与应用安全性说明"
    url: "https://support.apple.com/zh-cn/guide/mac-help/mh40616/mac"
    type: "official"
    date: "2026-12-06"
relatedLinks:
  - title: "Clash Verge Rev 安装与配置教程"
    href: "/clients/clash-verge/"
    tag: "免费首选"
  - title: "Stash Apple 全生态客户端百科"
    href: "/clients/stash/"
    tag: "商业精品"
  - title: "DNS、系统代理与 TUN 模式原理"
    href: "/knowledge/dns-and-proxy-routing/"
    tag: "原理指南"
---

刚从 Windows 换到 MacBook，或者手里同时留着一台老款 Intel Mac mini 和新款 M 系列芯片笔记本的人，在折腾 macOS 代理客户端时，踩到的坑往往跟 Windows 完全不在一个频道上。

Windows 端常见的问题多半是杀毒软件误报、端口冲突或者驱动装不上；到了 macOS 上，你会先撞上芯片架构选错包、Gatekeeper 弹窗报“应用已损坏”、打开系统代理后浏览器能上但终端 `git clone` 纹丝不动、开启 TUN 增强模式之后隔空投送（AirDrop）或者公司内网连不上，甚至合上电脑盖子睡一觉起来全线超时。

这篇文章就按一台干净的 macOS 从零装客户端、跑到全链路（浏览器 + 终端 + 开发工具 + 局域网协作）稳定运行的真实顺序，把能避开的坑和背后的原理一次性摊开讲清楚。

## 一、先认清芯片架构：Apple Silicon 与 Intel 别下错包

打开任何开源客户端的 GitHub Releases 页面（比如 Clash Verge Rev、Mihomo Party 或 FlClash），macOS 安装包通常会挂出两个后缀都是 `.dmg` 的文件，名字里分别带着 `aarch64`（有时写成 `arm64`）和 `x64`（有时写成 `x86_64` 或 `intel`）。

怎么快速确认自己电脑该下哪个？点击屏幕左上角苹果图标 →「关于本机」：

* 只要“芯片”那一栏写着 **Apple M1 / M2 / M3 / M4**（含 Pro、Max、Ultra），无脑选 **`aarch64.dmg`** 或 **`arm64.dmg`**。
* 只有“处理器”写着 **Intel Core i5 / i7 / i9** 或 Xeon 的老款机型，才选 **`x64.dmg`**。

有人可能会问：M 系列 Mac 装了 Rosetta 2，下错 `x64` 包好像也能双击打开，凑合用不行吗？真不建议凑合。代理客户端是 24 小时挂在后台常驻转发每一个网络数据包的底层进程，尤其是跑在高吞吐量（看 4K 视频、拉取大体积 Docker 镜像、多线程下载）或开启 TUN 虚拟网卡加解密流量时，走 Rosetta 2 指令转译会让 CPU 占用凭空多出一大截。放在插电的 Mac mini 上可能感知不强，放在不插电的 MacBook Air / Pro 上，明显会发现风扇更容易转、合盖待机电量掉得快，且高并发连接下的延迟抖动也比原生 `arm64` 版本大。

如果你已经装过某个客户端，不确定自己当初是不是手滑下成了转译版，打开「活动监视器」切到「CPU」标签页，看最右侧的「种类」列：原生运行显示 **Apple**，如果核心进程（如 `verge-mihomo` 或 `sing-box`）显示 **Intel**，尽快换成 `aarch64` 原生包。

## 二、绕过第一道坎：Gatekeeper“已损坏，无法打开”与 `xattr` 解除隔离

把官方 GitHub 下载的 `.dmg` 拖进「应用程序」文件夹后，首次双击启动常会弹出警告：“Clash Verge.app”已损坏，无法打开。你应该将它移到废纸篓。

别被这句话唬住，这并不是文件下坏了。绝大多数开源代理客户端没有购买 Apple 付费开发者账号并走公证（Notarization）流程。只要软件经浏览器从互联网下载，macOS 就会给它打上 `com.apple.quarantine` 隔离属性，Gatekeeper 检测到隔离标记且无公证签名时就会拦下。

### 正确的单应用放行操作

前提是你**绝对确认**安装包来自官方 GitHub Releases，而不是搜索引擎里的第三方下载站。打开「终端」，剥离隔离属性：

```bash
sudo xattr -r -d com.apple.quarantine "/Applications/Clash Verge.app"
```

回车后盲打 Mac 开机密码（终端不会显示星号），无报错即解除成功。若要放行其他客户端，可先敲 `sudo xattr -r -d com.apple.quarantine `（末尾留空格），再直接把「应用程序」里的 App 图标拖进终端自动补全路径。

### 为什么不建议关闭全局 Gatekeeper

不少老教程教人敲 `sudo spctl --master-disable` 打开“允许任何来源”，这等于为了一个开源工具把整台电脑的安全门常年敞开，得不偿失。用 `xattr -r -d` 精准放行单个可信应用最稳妥。若遇到的是“无法验证开发者”而非“已损坏”，甚至不用开终端，直接去「系统设置 → 隐私与安全性」底部点「仍要打开」即可。

## 三、macOS 主流客户端实测对比：该选哪一款？

macOS 上的代理软件生态比 Windows 更讲究“原生感”和“系统集成度”，选错工具不仅界面割裂，还容易跟苹果自己的网络机制起冲突。目前最值得长期作为主力的其实就三类，按需对号入座就行。

| 客户端 | 授权模式 | 底层内核 | 核心优势 | 明显短板 | 适合人群 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Clash Verge Rev** | 免费开源 | Mihomo | 社区活跃、跨平台统一、一键装 Helper 启 TUN、支持覆写 | WebView 界面，偏爱原生视觉的用户可能嫌不够“果味” | 绝大多数 macOS 用户与开发者 |
| **Stash for macOS** | 一次性付费 | 兼容 Clash 引擎 | 原生 Swift、低内存、与 iPhone/iPad 通过 iCloud 同步 | 付费门槛较高，极新实验协议跟进略慢 | 重度苹果生态、iOS 已用 Stash |
| **sing-box (SFM)** | 免费开源 | sing-box | 走系统 Network Extension、SRS 二进制规则省内存 | 界面硬核朴素，原生吃 sing-box JSON | 技术极客、支持 sing-box 订阅 |
| **FlClash / Mihomo Party** | 免费开源 | Mihomo | 界面现代，内置快捷覆写面板 | 生态沉淀时间相对较短 | 喜欢轻量视觉或移动端同源体验 |

### 1. 日常首选：Clash Verge Rev

如果你平时不仅用 Mac，公司电脑还是 Windows 或者 Linux，**Clash Verge Rev** 几乎是闭眼选的答案。它基于 Rust + Tauri 构建，在 Apple Silicon 上常驻内存通常压在几十到一百兆出头，比早年动辄吃掉五六百兆内存的 Electron 套壳客户端省心太多。

它在 macOS 上最好用的地方在于把 TUN 模式的提权做得很顺滑：在设置里点一下安装系统服务（Service Mode / Helper），输一次管理员密码后，以后开关 TUN 增强模式就再也不用反复弹窗输密码了。完整安装和覆写配置可以参考站内的 [Clash Verge Rev 安装与配置教程](/clients/clash-verge/)。

### 2. 苹果全家桶无缝同步：Stash for macOS

如果你手机上是 iPhone，主力客户端刚好买了 Stash，那 macOS 端配一个 Stash 会非常舒服。它不像跨平台框架那样需要单独维护配置，你在 iPhone 上改好的策略组、自定义规则、覆写（Override），几秒钟就会通过 iCloud 同步到 Mac 上。而且它接入了 macOS 原生的 Network Extension（网络扩展），不会像传统脚本修改系统代理那样在异常崩溃后把网络设置弄乱。具体特性可以对照 [Stash Apple 全生态客户端百科](/clients/stash/)。

### 3. 轻量硬核路线：sing-box (SFM)

sing-box 官方为 macOS 提供了 **SFM (sing-box for macOS)**，可在非国区 Mac App Store 免费下载，也能在 GitHub 获取独立签名版。它使用二进制 `.srs` 规则集，挂载完整国内外分流规则时内存依然极低。唯一门槛是原生只认 `sing-box JSON` 配置，若机场仅给传统 Clash YAML 订阅，还得额外转换。

## 四、系统代理 vs `utun` 增强模式（TUN）：原理与取舍

把机场订阅导入客户端、选好节点并测通延迟后，摆在眼前的两个核心开关就是**系统代理（System Proxy）**和 **TUN 模式（在 Stash/Surge 体系里常叫增强模式）**。搞不清这两者的差别，后面用终端和各类桌面软件时一定会抓瞎。

### 系统代理：省心但只管“听话”的软件

打开「系统代理」时，客户端实际上是在后台调用了 macOS 的网络配置接口，给当前活动的网卡（比如 Wi-Fi 或雷雳以太网）写入了本地的 HTTP、HTTPS 和 SOCKS5 代理地址（Clash Verge Rev 默认混合端口通常是 `127.0.0.1:7897`）。

你可以打开「系统设置 → 网络 → Wi-Fi → 详细信息 → 代理」亲眼看到这几个开关被自动勾上了。

它的优点是对系统侵入极小，不改路由表，局域网设备访问完全不受干扰，耗电也最低。缺点同样明显：它属于“君子协定”——只有主动去读取 macOS 系统代理设置的软件（Safari、Chrome、Edge、Telegram、Slack、部分 Electron 应用）才会走代理；而大量**命令行工具（curl、git、brew、ssh）、终端里的 Python/Node 脚本、游戏客户端、甚至部分老旧桌面软件**根本不看系统代理设置，直接尝试直连公网，结果就是“浏览器刷 YouTube 飞快，终端里 `brew update` 卡死半小时”。

### TUN 增强模式（`utun` 虚拟网卡）：从内核层全面接管

当你开启 TUN 模式时，客户端会借助管理员权限（或提前装好的 Helper 守护进程）在 macOS 内核里创建一张虚拟网卡，终端里敲 `ifconfig` 可以看到一个新冒出来的 `utunX`（比如 `utun4` 或 `utun5`）接口，同时修改系统路由表，把本机发往公网的 IP 数据包直接拐进这张虚拟网卡里，再交由 Mihomo 或 sing-box 内核按规则分流。

开启 TUN 模式后，哪怕某个软件完全不支持代理协议，甚至底层走的是 UDP 流量，只要它在发网络包，都会被乖乖接管。关于 DNS 劫持、Fake-IP 与虚拟网卡路由的底层机制，可以延伸阅读 [DNS、系统代理与 TUN 模式原理](/knowledge/dns-and-proxy-routing/)。

### macOS 上开 TUN 的三个真实注意事项

1. **Fake-IP 与内网开发/局域网设备**：TUN 模式为了提速并防止 DNS 泄露，默认常开启 `Fake-IP`（它会先返回一个 `198.18.0.0/15` 网段的假 IP 给应用）。如果你平时需要连公司内网域名、家里 NAS 的局域网 `.local` 域名、或者在终端里 `ping` 真实服务器 IP 排错，记得把公司内网域名后缀和 `*.local`、`*.lan` 加进客户端的 `fake-ip-filter` 跳过列表里。
2. **AirDrop（隔空投送）与接力（Handoff）**：AirDrop 依赖局域网 mDNS 广播和点对点 Wi-Fi Direct，正常情况下直连网段（`192.168.0.0/16`、`10.0.0.0/8`、`172.16.0.0/12`、`224.0.0.0/4`）必须处于 TUN 排除路由中。如果开了 TUN 发现隔空投送搜不到 iPhone，检查一下客户端设置里的 `auto-route` 是否把局域网多播段误接管了。
3. **公司 VPN 冲突**：如果你需要连公司的 Cisco AnyConnect、GlobalProtect 或 WireGuard 办公，它们同样会创建 `utun` 虚拟网卡并抢占默认路由。两个 TUN 同时开必然打架导致全网断联，连公司 VPN 前务必先关掉代理客户端的 TUN 模式（仅保留系统代理通常问题不大）。

## 五、开发者实战：zsh 终端、Homebrew、Git 与容器代理全套配置

对于写代码的 Mac 用户，很多时候并不想全天候开着 TUN 模式（比如要连公司内网或跑本地测试服务），只希望日常开着「系统代理」，在终端需要拉包或推代码的时候，能一秒切进代理、用完一秒切回。这套“环境变量按需开关”的方案是我自己用了好几年最顺手的一套。

### 1. 在 `~/.zshrc` 里写入 `proxy` / `unproxy` 快捷函数

macOS 自 Catalina 起默认 Shell 已经换成了 `zsh`。先确认你客户端的本地混合端口（Clash Verge Rev 默认是 `7897`，老版本 ClashX 或部分配置是 `7890`，Stash 默认 `7890`，下面以 `7897` 为例，请按你客户端界面显示的端口修改）。

用任意编辑器打开 `~/.zshrc`（例如 `nano ~/.zshrc` 或 `code ~/.zshrc`），把下面这段贴到文件末尾：

```bash
# 终端代理快捷开关（端口号按客户端实际混合端口修改）
PROXY_PORT=7897
proxy() {
  export http_proxy="http://127.0.0.1:${PROXY_PORT}" https_proxy="http://127.0.0.1:${PROXY_PORT}" all_proxy="socks5://127.0.0.1:${PROXY_PORT}"
  export HTTP_PROXY="$http_proxy" HTTPS_PROXY="$https_proxy" ALL_PROXY="$all_proxy"
  export no_proxy="localhost,127.0.0.1,::1,.local,192.168.0.0/16,10.0.0.0/8" NO_PROXY="$no_proxy"
  echo "终端代理已开启 -> 127.0.0.1:${PROXY_PORT}"
}
unproxy() { unset http_proxy https_proxy all_proxy HTTP_PROXY HTTPS_PROXY ALL_PROXY no_proxy NO_PROXY; echo "终端代理已关闭"; }
checkproxy() { echo "当前代理: ${https_proxy:-未设置}"; curl -sI --connect-timeout 5 https://www.google.com | head -n 1; }
```

保存后执行 `source ~/.zshrc` 让配置立刻生效。以后在任何终端标签页里：
* 敲 `proxy`，当前窗口下的 `curl`、`brew`、`pip`、`uv`、`npm`、`go get`、`git`（HTTPS 协议）全部立刻走代理；
* 敲 `checkproxy`，看到 `HTTP/2 200` 就说明链路通畅；
* 敲 `unproxy`，立刻恢复直连，且只影响当前标签页，不会污染其他窗口。

**细节提醒**：为什么大小写 `http_proxy` 和 `HTTP_PROXY` 都要写？因为不同语言写的命令行工具习惯不统一——`curl` 和 `git` 认小写，部分 Python/Go 工具和老旧脚本偏偏只读大写，两套一起导出能省去一大堆莫名其妙的排查时间。另外 `no_proxy` 非常重要，漏了它的话，你在本地访问 `127.0.0.1:3000` 调试前端接口时，请求也会绕一圈代理，极易报 502。

### 2. Git 走代理：HTTPS 与 SSH 协议分开处理

很多人配完上面的 `proxy` 函数后，发现 `git clone https://github.com/...` 飞快，但一用 `git@github.com:user/repo.git` 这种 SSH 地址拉代码还是超时。原因很简单：**SSH 协议压根不读 `http_proxy` 或 `all_proxy` 环境变量**。

针对 Git 有两种最干净的解法：

**方案 A（只针对 GitHub HTTPS 仓库单独配置，不影响公司内网 GitLab）：**

```bash
git config --global http.https://github.com.proxy http://127.0.0.1:7897
```

这样设置后，哪怕终端里没敲 `proxy`，只有访问 `github.com` 会走代理，公司内网的 Git 仓库依然直连。哪天换端口或不想用了，执行 `git config --global --unset http.https://github.com.proxy` 即可撤销。

**方案 B（让 `git@github.com` 的 SSH 连接通过本地代理转发）：**

编辑 `~/.ssh/config`（没有就新建一个），写入以下内容（利用 macOS 自带的 `nc` 工具通过 HTTP CONNECT 或 SOCKS5 转发）：

```sshconfig
Host github.com
  HostName github.com
  User git
  # 如果机场节点支持 443 端口直连稳定，也可用 ssh.github.com 配合 Port 443
  ProxyCommand nc -X 5 -x 127.0.0.1:7897 %h %p
```

说明一下参数：`-X 5` 表示走 SOCKS5 协议，`-x` 后面跟代理地址和端口。如果你的客户端只开了 HTTP 代理端口，把 `-X 5` 改成 `-X connect` 即可。配完后运行 `ssh -T git@github.com`，看到 `Hi xxx! You've successfully authenticated` 就大功告成了。

### 3. Homebrew、npm、pip 与容器引擎的小脾气

* **Homebrew**：完全遵守终端的代理变量。敲完 `proxy` 再跑 `brew install` 或 `brew upgrade` 速度直接拉满；若之前换过国内镜像源，走代理时反倒可能被限速，建议直连走镜像、代理走官方源，不要混用。
* **npm / pnpm / yarn**：新版会自动读取终端环境变量。如果还是慢或报 `ECONNREFUSED`，检查 `~/.npmrc` 里是否残留了旧端口的 `proxy` 配置。
* **Python (`pip` / `uv`)**：`uv` 对环境变量支持极佳；老版 `pip` 遇到 `all_proxy="socks5://..."` 时偶尔报缺少 `PySocks`，临时 `unset all_proxy ALL_PROXY` 只保留 HTTP/HTTPS 代理即可。
* **OrbStack 与 Docker Desktop**：容器跑在独立虚拟机里，读不到宿主机的 `~/.zshrc`。**OrbStack** 会自动继承 macOS 系统代理，基本开箱即用；**Docker Desktop** 则需在 `Settings → Resources → Proxies` 手动填入 `http://127.0.0.1:7897`（同时打开客户端的「允许局域网连接」或直接开 TUN）。

## 六、macOS 独有疑难杂症排错清单

就算前面全配顺了，长期在 macOS 上用代理，下面这五个诡异场景你迟早会碰上其中一两个，直接按清单对照解决就行。

### 1. 合盖休眠唤醒后，所有网页和终端全部超时

MacBook 合盖进入睡眠（Sleep）时，macOS 会冻结后台网络套接字，而很多代理节点长连接在服务器端已经被超时回收。唤醒瞬间客户端里的旧连接池还没来得及清理，或者 TUN 虚拟网卡的路由表在 Wi-Fi 重连时没触发刷新，就会出现“Wi-Fi 图标满格，但网页一直转圈”。

**解决思路**：
* 在客户端里先尝试切换一下节点或点击“关闭所有连接（Close All Connections）”，通常 2 秒内恢复；
* 如果频繁复现，检查客户端的 **TCP 并发 / Keep-Alive** 设置，或者在 Clash Verge Rev 里给核心配置开启 `unified-delay` 并适当调低健康检查间隔；
* 实在卡死时，开关一次 TUN 模式或重启核心即可，不需要重启电脑。

### 2. 退出客户端后，Safari 和 Chrome 彻底上不了网

有时候系统更新、客户端闪退，或者你直接 `kill -9` 强杀了进程，客户端没来得及把 macOS 网络设置里的系统代理勾掉。这时候端口 `127.0.0.1:7897` 已经没人监听了，浏览器还傻傻地往里发请求，直接报错 `ERR_PROXY_CONNECTION_FAILED`。

除了进系统设置逐项关闭，直接记住终端救急命令，两秒清干净（以 Wi-Fi 为例）：

```bash
networksetup -setwebproxystate "Wi-Fi" off && networksetup -setsecurewebproxystate "Wi-Fi" off && networksetup -setsocksfirewallproxystate "Wi-Fi" off
```

接扩展坞有线网的话，先跑 `networksetup -listallnetworkservices` 查一下网卡确切名称，替换掉 `"Wi-Fi"` 即可。

### 3. 开着 iCloud 专用代理（Private Relay）导致流量打架

开了 iCloud+ 订阅的用户，macOS 系统设置 → Apple 账户 → iCloud 里的「专用代理」默认可能是开着的。Safari 会优先把流量封装进苹果的专用代理通道，这和本地 Clash/sing-box 的分流规则会互相抢路由，轻则 Safari 刷不出图、代理规则完全失效，重则频繁弹出“专用代理不可用”。

**建议**：只要你在 Mac 上长期使用第三方机场客户端，直接把系统里的「iCloud 专用代理」关掉，或者至少在当前 Wi-Fi 的详细信息里取消勾选「限制 IP 地址跟踪」，把分流权完全交给客户端。

### 4. DNS 缓存作怪：规则改好了但网站还是走老路线

刚把某个域名从直连改成走代理（或者刚关掉 Fake-IP），浏览器里刷了十遍还是打不开，大概率是 macOS 自己的系统级 DNS 缓存还记着刚才的旧结果。打开终端敲下面这行组合拳强制清一次缓存：

```bash
sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder
```

同时别忘了 Chrome/Edge 自己内部还有一层独立 DNS 缓存，可以在地址栏输入 `chrome://net-internals/#dns` 点一下 **Clear host cache**，顺手把「安全 DNS（DoH）」关掉或设为随系统，避免浏览器绕过客户端的 DNS 分流引擎。

### 5. 升级 macOS 大版本后，TUN 模式突然点不开

每年苹果推 macOS 大版本更新（比如从 Sonoma 升到 Sequoia），系统权限和 Helper 守护进程签名机制常会微调，导致原来的 TUN 服务掉授权。表现是打开 TUN 开关秒弹回关闭状态。

处理起来很简单：在 Clash Verge Rev 的设置里找到「服务模式（Service Mode）」，先点**卸载**，重启一下客户端，再重新点击**安装**并输入开机密码重新授权即可。如果是 Stash 或 SFM 这类走 Network Extension 的应用，去「系统设置 → 通用 → 登录项与扩展 → 网络扩展」里确认对应的扩展开关处于开启状态。如果仍报错，顺手在「隐私与安全性 → 本地网络」里确认已允许客户端访问局域网，macOS 新版对本地网络权限收得越来越严，漏勾也会影响端口监听与局域网设备互通。

---

macOS 的网络底座其实比想象中规整得多：选对原生 `aarch64` 包、用 `xattr` 精准解隔离、日常把系统代理和 `~/.zshrc` 终端函数配合起来，遇到全接管需求再顺手拨开 `utun` 增强模式，整套流程跑顺之后几乎可以做到半年不用再去碰设置界面。如果你手里还有 iPhone 或 Android 设备需要同步部署，可以接着看对应的 [iOS 客户端选型指南](/platform/ios/) 或 [订阅格式与维护说明](/knowledge/subscription-guide/)。

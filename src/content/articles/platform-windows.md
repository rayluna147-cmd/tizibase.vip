---
title: "Windows 机场客户端与系统代理终极指南：选型、断网急救、UWP 环回与终端配置"
description: "面向 Windows 10/11 用户的完整代理配置与排障手册：对比 Clash Verge Rev 与 V2RayN，详解系统代理残留断网急救、TUN 虚拟网卡、UWP 环回豁免以及 PowerShell、Git、WSL2 代理设置。"
routePath: "/platform/windows/"
category: "platform"
sectionLabel: "系统教程"
primaryKeyword: "Windows机场"
supportingKeywords: ["机场Windows客户端", "Windows客户端教程", "Windows机场推荐", "Windows UWP应用不走代理怎么办", "Windows关闭代理后无法上网"]
directAnswer: "在 Windows 10/11 上，当前最推荐的两款活跃维护免费开源客户端是 Clash Verge Rev（适合原生 Clash/Mihomo 订阅，开箱即用）与 V2RayN（适合通用订阅及 Xray/sing-box 多内核调度）。已停止维护的 Clash for Windows 不应再继续新装。日常网页浏览开系统代理即可；遇到 PowerShell、Git、游戏或 Microsoft Store UWP 应用无法走代理时，开启 TUN 虚拟网卡模式即可一劳永逸解决。"
publishedAt: "2026-12-06"
updatedAt: "2026-12-06"
evidenceStatus: "verified"
articleType: "TechArticle"
faqs:
  - q: "Windows 11 开启代理后，Microsoft Store 或某些 UWP 应用依然连不上？"
    a: "Windows 默认禁止 UWP 沙盒应用访问本机环回地址（127.0.0.1），导致它们无法连接本地代理端口。解决方法有两种：一是直接在 Clash Verge Rev / V2RayN 中启用 TUN 虚拟网卡模式（最省心）；二是在客户端内置工具中为该 UWP 应用启用环回豁免（EnableLoopback）或执行 CheckNetIsolation 命令。"
  - q: "电脑异常关机或关闭代理软件后，浏览器彻底打不开任何网页怎么办？"
    a: "这是典型的系统代理注册表残留。打开 Windows「设置 → 网络和 Internet → 代理」，把「使用代理服务器」开关关闭即可；若设置页打不开，可在 PowerShell 中运行注册表清理命令将 ProxyEnable 设为 0。"
  - q: "Windows 下终端（PowerShell / Git）如何临时走代理？"
    a: "如果不想开启全局 TUN，可在 PowerShell 中执行：$env:HTTP_PROXY='http://127.0.0.1:7897'; $env:HTTPS_PROXY='http://127.0.0.1:7897'（端口号以客户端实际混合端口为准）；Git 可通过 git config --global http.proxy 单独指定。"
  - q: "Windows Defender 报毒拦截了代理核心（mihomo.exe / sing-box.exe），应该关掉杀毒软件吗？"
    a: "千万不要关闭整个 Windows Defender。先核对安装包是否来自官方 GitHub Releases 并校验 SHA256 哈希，确认无误后，仅将客户端所在的纯英文目录添加到 Defender 排除项即可。"
sources:
  - name: "TIZI BASE Windows 客户端生态核查"
    url: "https://tizibase.vip/clients/clash-verge/"
    type: "official"
    date: "2026-12-06"
relatedLinks:
  - title: "Clash Verge Rev 详细安装与配置教程"
    href: "/clients/clash-verge/"
    tag: "首选客户端"
  - title: "V2RayN Windows 多内核教程"
    href: "/clients/v2rayn/"
    tag: "经典客户端"
  - title: "Clash for Windows 停更说明"
    href: "/clients/clash-for-windows/"
    tag: "安全提醒"
---

在 Windows 10 和 Windows 11 上配置代理，真正让人头疼的往往不是“怎么把订阅链接粘贴进去”，而是装完之后接踵而来的系统级怪现象：

* 浏览器刷 YouTube 飞快，切到 PowerShell 跑 `git clone` 却直接 `Connection timed out`；
* 开了代理想在 Microsoft Store 下个应用，或者打开 Copilot、Xbox 应用，屏幕一直转圈报无网络；
* 晚上直接按机箱电源关机，第二天开机不开代理软件，结果连百度、微信网页版都彻底打不开；
* 装了 WSL2 或 Docker Desktop 后，原本好好的代理客户端突然报错端口绑定失败。

这些坑全都是 Windows 底层网络栈机制（WinINET、UWP 环回隔离、注册表代理键、Hyper-V 保留端口）造成的，跟机场节点好坏半毛钱关系都没有。这篇指南直接站在 Windows 系统架构的视角，把客户端选型、两套代理机制边界、断网急救、UWP 破局、命令行/Git/WSL2 代理以及高频排错一次讲透。

---

## 一、Windows 10/11 客户端选型：该用谁，该卸载谁？

2026 年的 Windows 代理客户端市场已经高度收敛，别再去各种老教程里翻过时软件了，直接看这张对照表做决定：

| 客户端 | 维护状态 | 底层内核 | 推荐订阅格式 | 核心优势 | 适合人群 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Clash Verge Rev** | 活跃维护（开源） | Mihomo (Clash Meta) | Clash / Mihomo YAML | Tauri 架构省内存、内置 Service 服务模式、一键 TUN、策略组直观 | **绝大多数 Windows 新手与主力办公/娱乐用户** |
| **V2RayN** | 活跃维护（开源） | Xray-core + sing-box + Mihomo | 通用 Base64 / 多协议链接 | 多内核按协议自动调度、单节点调试极快、日志透明、纯绿色免安装 | 开发者、自建节点玩家、习惯通用订阅的老用户 |
| **FlClash** | 活跃维护（开源） | Mihomo | Clash / Mihomo YAML | Flutter 跨平台界面清爽、与移动端体验统一 | 追求极简跨端 UI 的 Clash 订阅用户 |
| **Clash for Windows** | **已彻底停更删库** | 旧版 Clash 内核 | 旧版 Clash YAML | 仅剩历史习惯，不支持新协议且存在已知安全风险 | **严禁新装，老用户请尽快迁移至 Clash Verge Rev** |

### 为什么必须彻底卸载 Clash for Windows？

如果你电脑里现在还躺着几年前装的黄色小猫图标 Clash for Windows（CFW），建议今天就把订阅导出来迁移走：
1. **协议彻底掉队**：主流机场已经全面切到 VLESS Reality、Hysteria2、TUIC v5、Shadowsocks-2022，老版 CFW 根本不认，拉回来的订阅不是报错就是节点全灰。
2. **安全隐患与假包泛滥**：官方仓库停更删库后，搜索引擎上打着“CFW 汉化破解版”“CFW 2026 复活版”旗号的站点几乎全是投毒包，且旧版 Electron 架构存在历史漏洞，没有任何继续留着的理由。

**一句话选型**：机场给 Clash YAML 订阅选 [Clash Verge Rev](/clients/clash-verge/)；机场给通用 V2Ray 订阅或你需要自建节点调试选 [v2rayN](/clients/v2rayn/)。装一个主力、留一个备用，Windows 上就彻底毕业了。

---

## 二、搞懂 Windows 的两套代理机制：系统代理 vs TUN 虚拟网卡

很多 Windows 用户搞不清“系统代理”和“TUN 模式”有什么区别，结果要么该开 TUN 时不开导致命令行全超时，要么不该开 TUN 时乱开把内网和游戏折腾断线。其实两者的工作原理天差地别：

### 2.1 系统代理（WinINET / 应用层代理）

当你打开客户端的「系统代理」开关时，软件其实只是去改了 Windows 注册表里的两个键值（`ProxyEnable=1` 和 `ProxyServer=127.0.0.1:7897`），告诉系统：“各位应用请注意，本机 `7897` 端口有个代理门卫，愿意走代理的请把 HTTP/HTTPS 请求发给它。”

* **谁听话？** Chrome、Edge、Firefox（需设为使用系统代理）、部分 Electron 桌面软件、系统自带的部分组件。
* **谁根本不理这套？** PowerShell、CMD、Git、Python (`pip`/`uv`)、Node (`npm`)、Steam 游戏内联机、绝大多数 UDP 流量、以及被沙盒隔离的 Microsoft Store UWP 应用。
* **优点**：不需要管理员权限、几乎零额外 CPU 开销、不会干扰局域网路由表和国内网游延迟。

### 2.2 TUN 模式（虚拟网卡 / 网络层全局接管）

开启 TUN 模式后，客户端会在 Windows 的「网络连接」里新建一张虚拟网卡（例如 `Meta` 或 `sing-tun`），并把系统默认路由指向这张虚拟网卡。这样一来，**不管某个程序自己支不支持代理、走的是 TCP 还是 UDP，只要数据包从 Windows 网卡发出去，都会被强制截获进代理内核，再由内核按规则决定直连还是走节点。**

* **优点**：一劳永逸解决终端、Git、游戏加速器替代、UWP 商店、Docker/WSL、语音软件不走代理的所有问题。
* **代价与注意事项**：
  * 必须具备管理员权限（在 Clash Verge Rev 里建议安装内置的「服务模式 Service Mode」，装好后以后无需每次右键管理员启动；v2rayN 需以管理员身份运行）。
  * 尽量不要把系统代理和 TUN 模式同时开启并混着乱改规则；在 Clash Verge Rev 中开启 TUN 后，通常关闭系统代理即可（部分老软件依赖系统代理探测，也可保留系统代理但注意避免回环）。
  * 玩国服高敏感反作弊网游或连公司 Cisco/Pulse/FortiClient VPN 时，**务必先关掉 TUN 模式**，否则双虚拟网卡抢路由表必然断线。

---

## 三、头号高频灾难急救：关掉代理后浏览器彻底断网

这是 Windows 用户每天都在发生的经典事故：昨天晚上直接强关电脑，或者在任务管理器里把代理软件进程杀掉了，今天开机打开 Chrome / Edge，不管访问百度还是知乎，全都报错 `ERR_PROXY_CONNECTION_FAILED` 或“无法访问此网站”，可右下角 Wi-Fi 图标显示已连接，微信和 QQ 也能正常收发消息。

**原因极其简单**：代理软件非正常退出，没来得及把 Windows 注册表里的系统代理开关改回 `0`。微信不吃系统代理所以没事，浏览器乖乖把请求发往早已关闭的 `127.0.0.1:7897`，自然全部撞墙。

### 三种急救办法（十秒恢复）

* **方法一：图形界面关闭（最简单）**
  按 `Win + I` 打开 Windows 设置 → 进入 **「网络和 Internet」→「代理」** → 找到「手动设置代理」→ 点击「编辑」→ 把 **「使用代理服务器」** 开关拨到 **关**，点击保存。刷新浏览器，瞬间恢复。
* **方法二：PowerShell 一键清理注册表（设置页卡死时用）**
  右键开始菜单打开 **终端（PowerShell）**，复制粘贴下面两行命令回车：
  ```powershell
  Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' -Name ProxyEnable -Value 0
  netsh winhttp reset proxy
  ```
  第一行清除浏览器和系统使用的 WinINET 代理开关，第二行顺手重置系统底层服务（如 Windows Update）使用的 WinHTTP 代理残留。
* **方法三：治本习惯**
  以后退出 Clash Verge Rev 或 v2rayN 时，**永远通过右下角系统托盘图标右键 → 退出**，或者先手动关掉软件里的「系统代理」开关再关机，不要直接杀进程。

---

## 四、UWP 与 Microsoft Store 环回隔离破局

在 Windows 10/11 上，你明明开着系统代理、Edge 浏览器上 Google 飞快，可一打开 **Microsoft Store、Xbox、Copilot、邮件、甚至某些从商店装的桌面 App**，却提示“检查你的网络连接”或代码 `0x80072EFD`。

这不是你的代理坏了，而是微软给 UWP（Universal Windows Platform）沙盒应用加了一道安全锁——**默认禁止 UWP 应用访问本机环回地址（`127.0.0.1` / `localhost`）**。你的代理端口偏偏监听在 `127.0.0.1:7897` 上，UWP 应用按系统代理去找它，结果被 Windows 防火墙半路拦死。

### 两种彻底解法

1. **最省心解法：直接开 TUN 模式**。流量走虚拟网卡三层路由，不碰 `127.0.0.1` 环回口，所有 UWP 应用和 Microsoft Store 直接秒连，不用挨个配置。
2. **不开 TUN 时的精准豁免（EnableLoopback）**：
   * 在 **Clash Verge Rev** 里，直接进「设置 → 杂项 / UWP 工具」，点击打开 UWP 环回豁免工具，勾选 `Microsoft Store` 等需要的商店应用并保存；
   * 在 **v2rayN** 里，也有内置的「启用 UWP 环回」工具；
   * 也可以用管理员身份打开 PowerShell，手动放行特定包，或者一键查看当前已豁免列表：
     ```powershell
     # 查看当前已获得环回豁免的 UWP 应用列表
     CheckNetIsolation LoopbackExempt -s

     # 为 Microsoft Store 单独开启环回豁免
     CheckNetIsolation LoopbackExempt -a -n="Microsoft.WindowsStore_8wekyb3d8bbwe"
     ```
   执行完立刻重启 Microsoft Store，下载速度直接起飞。

---

## 五、开发者刚需：PowerShell、Git、包管理器与 WSL2 代理实战

很多程序员并不喜欢全天开着 TUN（担心干扰公司内网或本地抓包），只想在写代码、拉仓库、装依赖时精准让终端走代理。把下面这几套命令收进笔记，一辈子够用（以下示例端口以 Clash Verge Rev 默认的 `7897` 为例；如果你用 v2rayN 请把 `7897` 换成 `10808`）。

### 5.1 PowerShell 与 CMD 临时/永久环境变量

* **PowerShell 当前窗口临时生效（关窗口即恢复，最干净）**：
  ```powershell
  $env:HTTP_PROXY="http://127.0.0.1:7897"
  $env:HTTPS_PROXY="http://127.0.0.1:7897"
  $env:ALL_PROXY="socks5://127.0.0.1:7897"
  ```
  如果不想每次手打，可以在 PowerShell 配置文件（执行 `notepad $PROFILE` 打开）里写两个快捷函数 `proxy` 和 `unproxy`，敲六个字母秒切开关：
  ```powershell
  function proxy {
    $env:HTTP_PROXY="http://127.0.0.1:7897"
    $env:HTTPS_PROXY="http://127.0.0.1:7897"
    Write-Host "终端代理已开启" -ForegroundColor Green
  }
  function unproxy {
    Remove-Item Env:HTTP_PROXY -ErrorAction SilentlyContinue
    Remove-Item Env:HTTPS_PROXY -ErrorAction SilentlyContinue
    Write-Host "终端代理已关闭" -ForegroundColor Yellow
  }
  ```
* **老式 CMD 窗口临时生效**：
  ```cmd
  set http_proxy=http://127.0.0.1:7897
  set https_proxy=http://127.0.0.1:7897
  ```
* **千万别轻易在“系统属性 → 全局环境变量”里永久写死 `HTTP_PROXY`**：一旦你某天没开代理软件，本机所有读取这个变量的命令行工具（包括本地开发的脚本）都会报错连不上，折腾起来极其隐蔽。用上面的快捷函数随用随开最稳。

### 5.2 Git 代理：HTTPS 与 SSH 端口 22/443 双路通吃

* **仅针对 GitHub 的 HTTPS 仓库走代理（不影响公司内网 GitLab！）**：
  这是老司机最爱的写法——不要用无脑全局 `http.proxy`，而是只限定 `github.com` 域名，这样拉公司内网代码完全不会绕路：
  ```powershell
  git config --global http.https://github.com.proxy http://127.0.0.1:7897
  git config --global https.https://github.com.proxy http://127.0.0.1:7897

  # 日后如需取消：
  git config --global --unset http.https://github.com.proxy
  git config --global --unset https.https://github.com.proxy
  ```
* **SSH 方式（`git@github.com:...`）走代理**：
  Git 的 `http.proxy` 对 SSH 协议完全无效！打开 `C:\Users\<你的用户名>\.ssh\config`（没有就新建），写入下面几行，利用 Git 自带的 `connect.exe` 走 SOCKS5 或 HTTP 代理，顺便把端口切到 `443` 躲开运营商对 `22` 端口的干扰：
  ```sshconfig
  Host github.com
    HostName ssh.github.com
    User git
    Port 443
    ProxyCommand "C:\Program Files\Git\mingw64\bin\connect.exe" -S 127.0.0.1:7897 %h %p
  ```
  保存后在 PowerShell 运行 `ssh -T git@github.com`，看到 `Hi xxx! You've successfully authenticated` 就彻底通了。

### 5.3 WSL2（Windows Subsystem for Linux）共享宿主机代理

早年给 WSL2 配代理得写一堆脚本抓 `/etc/resolv.conf` 的宿主机 IP、还得放行 Windows 防火墙，极其折磨人。**Windows 11 22H2+ 更新 WSL 后，官方已经原生支持 `mirrored`（镜像网络模式）和 `autoProxy`**，三行配置直接终结历史难题：

在 Windows 用户目录 `C:\Users\<你的用户名>\.wslconfig` 中写入：

```ini
[wsl2]
networkingMode=mirrored
dnsTunneling=true
autoProxy=true
```

保存后在 PowerShell 里执行 `wsl --shutdown` 重启一次 WSL2。再次进入 Ubuntu 终端你会发现：
1. WSL2 直接共享了宿主机的 `127.0.0.1` 回环地址，且自动继承 Windows 的系统代理配置；
2. 如果你在 Windows 开了 Clash Verge Rev 或 v2rayN 的 TUN 模式，镜像模式下 WSL2 里的 `apt`、`curl`、`docker pull` 也会丝滑透明地走代理，再也不用手动改 IP。

### 5.4 包管理器（npm / pip / uv）与 Docker Desktop 代理速查

前端和 Python 开发者在 Windows 上装依赖时，最容易遇到“开了系统代理，浏览器正常，但 `npm install` 或 `uv sync` 卡死”的状况：

* **Python `pip` 与 `uv`**：这两者都会乖乖读取当前终端的 `HTTP_PROXY` / `HTTPS_PROXY` 环境变量。只要在当前 PowerShell 窗口执行了前面写的 `proxy` 函数，直接跑 `pip install` 或 `uv pip install` 就会走代理；如果只想单次指定代理，`pip install --proxy http://127.0.0.1:7897 <包名>` 即可。
* **Node.js `npm` / `pnpm` / `yarn`**：除了吃环境变量，也可以给 npm 单独写入配置（不想用时记得 `delete`）：
  ```powershell
  npm config set proxy http://127.0.0.1:7897
  npm config set https-proxy http://127.0.0.1:7897
  # 取消命令：npm config delete proxy && npm config delete https-proxy
  ```
* **Docker Desktop**：Docker 拉镜像是由后台守护进程发起的，不吃你当前 PowerShell 里的临时环境变量。打开 Docker Desktop → 右上角齿轮 **Settings → Resources → Proxies**，打开 **Manual proxy configuration**，在 Web Server (HTTP) 和 Secure Web Server (HTTPS) 两栏都填入 `http://127.0.0.1:7897`（注意：需要代理客户端开启“允许局域网连接”，或者直接配合 WSL2 镜像模式），点 Apply & Restart 后 `docker pull` 立刻飞起。

---

## 六、从旧版 Clash for Windows 迁移与多客户端共存清理

如果你电脑里之前装过已经停更的 Clash for Windows，或者同时装过好几款代理软件，直接装新客户端很容易遇到端口打架、虚拟网卡残留和系统服务冲突。按下面四步清理干净，后面能少踩一半坑：

1. **导出订阅链接，不要硬搬旧配置**：登录机场官网直接复制最新的 **Clash Meta / Mihomo 订阅链接** 导入 Clash Verge Rev。旧版 CFW 本地缓存的配置文件里往往缺少新协议字段，直接拷过去意义不大。
2. **先卸载旧版 Service Mode 服务**：在卸载 CFW 之前，先打开 CFW 的 `General → Service Mode → Manage`，点击 **Uninstall** 把旧版后台服务卸掉；如果已经直接把 CFW 删了，可以以管理员身份打开 PowerShell，用 `sc.exe delete "Clash Core Service"` 清理残留服务。
3. **清理残留虚拟网卡**：打开 Windows「控制面板 → 网络和共享中心 → 更改适配器设置」，如果看到旧软件留下的 `TAP-Windows Adapter` 或灰色断开的旧 `Clash` 虚拟网卡，确认不再使用后右键卸载设备。
4. **多客户端共存铁律**：电脑里可以同时保留 Clash Verge Rev 和 v2rayN 互为备用，但**绝对不要同时开启两者的系统代理，更不要同时开启两者的 TUN 模式**，并且把两者的本地混合监听端口错开（Clash Verge Rev 默认 `7897`，v2rayN 默认 `10808`，天然不冲突）。

---

## 七、Windows Defender 误报与安全防火墙的正确处理姿势

开源代理内核（`mihomo.exe`、`xray.exe`、`sing-box.exe`）因为采用 Go 语言编译、带有网络隧道与加解密特征，偶尔会被 Windows Defender 或第三方杀毒软件误报成 `Trojan:Win32/...` 并直接静默删除，导致客户端突然提示“找不到内核文件”。

**正确处理流程（严禁直接关闭整个 Defender 裸奔）**：

1. **先验明正身**：确认安装包是从官方 GitHub Releases（如 `clash-verge-rev/clash-verge-rev`、`2dust/v2rayN`）下载的，在 PowerShell 用 `Get-FileHash .\安装包名.zip -Algorithm SHA256` 核对一下哈希值。
2. **只把软件目录加进白名单**：打开「Windows 安全中心 → 病毒和威胁防护 → 管理设置 → 排除项 → 添加或删除排除项」，把你的纯英文安装目录（比如 `D:\Tools\v2rayN\` 或 Clash Verge Rev 安装目录）加进去即可。
3. **第三方杀软冲突提醒**：如果你同时装了 360 安全卫士、火绒、腾讯电脑管家或迈克菲，它们经常会静默拦截 TUN 虚拟网卡的驱动安装或篡改系统代理设置。遇到“规则全对但死活不通”，第一时间打开安全软件的拦截日志看一眼。

---

## 八、Windows 底层四大隐形杀手与网络重置终极急救

排除了客户端和机场节点问题后，如果 Windows 依然出现莫名其妙的断流、分流失效或延迟飙升，按下面四条逐一核查：

1. **系统时间偏差（VMess 全军覆没）**：Windows + Linux 双系统切换时最常把主板硬件时钟搞偏 8 小时。进「设置 → 时间和语言 → 日期和时间」，开启自动设置时间并点一次「立即同步」。
2. **运营商下发 IPv6 导致分流绕路或打不开流媒体**：国内家庭宽带普及 IPv6 后，Windows 默认优先级是 IPv6 高于 IPv4。如果代理客户端或机场节点未正确接管 IPv6，浏览器请求海外站点可能直接走本地 IPv6 撞墙超时。排查方法：在客户端配置里关闭 IPv6，或在 Windows 网卡属性里临时取消勾选 `Internet 协议版本 6 (TCP/IPv6)` 做对照测试。
3. **Hyper-V / WSL2 抢占本地监听端口**：Windows 开启虚拟化组件后，系统会随机把一些高位端口划为动态保留区间，导致客户端监听 `7890`、`7897` 或 `10808` 时报 `forbidden`。用 `netsh interface ipv4 show excludedportrange protocol=tcp` 就能看到哪些端口被系统占了，去代理客户端设置里把混合端口改到未冲突区间（例如 `27897`）即可。
4. **网卡跃点数（Metric）与协议栈彻底紊乱时的核弹级急救**：如果你折腾过多个代理软件、游戏加速器、公司 VPN，把 Windows 路由表和 Winsock 搞得一团糟，以管理员身份打开 PowerShell 执行下面三条命令后重启电脑，能让 Windows 网络栈干干净净回到出厂状态：
```powershell
netsh winsock reset; netsh int ip reset; ipconfig /flushdns
```
5. **浏览器安全 DNS（DoH）与客户端分流打架**：Chrome 和 Edge 默认可能开启了内置的“安全 DNS”，如果浏览器绕开系统 DNS 直接用 QUIC/DoH 向外部解析，客户端看不到真实域名，会导致基于域名的分流规则部分失效。遇到单个浏览器分流异常而其他软件正常时，进浏览器设置搜“安全 DNS”，将其切为“使用当前服务提供商”或关闭后重启浏览器测试。

把 Windows 上这套网络底层逻辑摸透之后，不管以后换什么新客户端、装什么开发工具，遇到断网或连不上再也不用盲目重装系统，三分钟内自己就能精准定位并解决。

---
title: "Linux 机场客户端与代理配置指南：桌面端、无头服务器 systemd 与 TUN 方案"
description: "面向 Ubuntu、Debian、Arch、Fedora 桌面用户与无头 Linux 服务器的完整代理配置教程，覆盖 Clash Verge Rev、sing-box、Mihomo CLI 与透明路由。"
routePath: "/platform/linux/"
category: "platform"
sectionLabel: "系统教程"
primaryKeyword: "Linux机场"
supportingKeywords: ["Linux机场客户端", "Linux代理客户端", "Linux配置教程", "Linux无头服务器怎么配代理"]
directAnswer: "Linux 桌面用户（Ubuntu/Debian/Fedora/Arch）可直接安装 Clash Verge Rev 图形端（提供 deb/rpm/AppImage）获得与 Windows/macOS 一致的体验；无头服务器或命令行开发者则推荐使用 sing-box 或 Mihomo 二进制核心配合 systemd 服务托管，按需选择环境变量代理或 TUN 虚拟网卡接管。"
publishedAt: "2026-12-06"
updatedAt: "2026-12-06"
evidenceStatus: "verified"
articleType: "TechArticle"
faqs:
  - q: "为什么本页规范地址是 /platform/linux/ 而不是 /platform/liunx/？"
    a: "liunx 是中文检索中常见的拼写变体。本站遵循规范术语原则统一使用 Linux，同时已在服务器端配置 /platform/liunx/ → /platform/linux/ 的 301 永久重定向，避免重复低质量页面。"
  - q: "Linux 服务器上开启 TUN 模式后，会不会导致原有 SSH 连接断开？"
    a: "如果路由表配置不当将公网 SSH 回包也路由进了 TUN 接口，确实会导致 SSH 失联。服务器环境建议优先使用显式本地端口代理（HTTP_PROXY/SOCKS5），若必须启用 TUN，务必先配置好排除服务器入口 IP 与 SSH 端口的策略路由。"
  - q: "Ubuntu 或 Debian 服务器里终端设置了 HTTP_PROXY，为什么 docker pull 依然连不上 Docker Hub？"
    a: "因为 docker pull 实际是由后台的 dockerd 守护进程发起的，它不读取当前登录用户的 Shell 环境变量。必须通过 /etc/systemd/system/docker.service.d/http-proxy.conf 为 docker 服务单独注入环境变量并重启 dockerd。"
sources:
  - name: "SagerNet sing-box Linux systemd 部署文档"
    url: "https://sing-box.sagernet.org/installation/package-manager/"
    type: "official"
    date: "2026-12-06"
  - name: "Clash Verge Rev Linux 发行包说明"
    url: "https://github.com/clash-verge-rev/clash-verge-rev"
    type: "official"
    date: "2026-12-06"
relatedLinks:
  - title: "sing-box 全平台客户端与 CLI 百科"
    href: "/clients/sing-box/"
    tag: "CLI 首选"
  - title: "Clash Meta (Mihomo) 内核百科"
    href: "/clients/clash-meta/"
    tag: "内核参考"
  - title: "Clash Verge Rev 桌面端教程"
    href: "/clients/clash-verge/"
    tag: "桌面 GUI"
---

Linux 上的代理配置，最忌讳把“带图形界面的个人电脑”和“只有 SSH 黑框的无头服务器”混为一谈。

如果你用的是一台装了 Ubuntu Desktop、Fedora Workstation 或 Arch Linux + KDE/GNOME 的主力开发机，直接装个开源 GUI 客户端点点鼠标就能跑通；但如果你面对的是一台跑在机房里的 Debian/Ubuntu 无头服务器、实验室 GPU 算力机或者家里的 Proxmox/ESXi 虚拟机，随便照着桌面端教程一键打开全局 TUN 虚拟网卡，下一秒你的 SSH 终端就会彻底卡死、再也连不上去，只能硬着头皮去云厂商控制台找 VNC 救援。

顺带提一句很多中文读者经常问的细节：你在搜索引擎里搜教程时可能见过不少把 Linux 拼成 `liunx` 的页面。本站遵循规范术语统一使用 `/platform/linux/` 作为唯一正式地址，同时已经在服务端做好了 `/platform/liunx/` 到 `/platform/linux/` 的 **301 永久重定向**——无论你手滑敲成了哪种拼写，最终都会稳稳落到同一份持续维护的文档里，不会出现东拼西凑的重复页。

下面我们直接按“Linux 桌面端”与“无头服务器 CLI”两条线彻底拆开讲，顺带把 APT、Docker、Git 代理和服务器开 TUN 防 SSH 失联的保命技巧一次讲透。

## 一、选型分水岭：桌面端 GUI 与无头服务器 CLI 怎么挑

Linux 发行版五花八门，先根据你的机器形态和订阅格式定下方案，别走弯路：

| 使用场景 | 推荐工具 | 安装形态 | 流量接管方式 | 核心注意点 |
| :--- | :--- | :--- | :--- | :--- |
| **Linux 桌面开发机**（Ubuntu / Fedora / Arch / Mint） | **Clash Verge Rev** / **FlClash** | `.deb` / `.rpm` / `.AppImage` / AUR | 图形化系统代理 + 一键 TUN 服务 | Wayland 托盘图标兼容、FUSE 依赖 |
| **无头服务器 / 算力机**（Debian / Ubuntu Server / Rocky） | **sing-box**（首选）或 **Mihomo** | 官方软件源 / 单二进制 + `systemd` | 优先显式本地端口代理，谨慎开 TUN | 严防非对称路由踢断 SSH |
| **轻量容器 / 软路由网关**（Alpine / OpenWrt / Debian） | **sing-box** / **Mihomo** | 二进制 + `nftables` TProxy / TUN | 透明网关路由 | 内核转发、`systemd-resolved` 53 端口冲突 |

**一条经验之谈**：在无头服务器上，如果你只需要让 `git`、`pip`、`conda`、`huggingface-cli`、`docker pull`、`apt` 顺畅下载海外资源，**绝对优先采用“本地混合端口 + 显式环境变量/服务配置”**，不要一上来就开全局 TUN。只有当你确定服务器上跑了大量根本不认代理环境变量的闭源程序、或者你想把这台 Linux 当作局域网透明旁路由时，才去碰 TUN 和策略路由。

## 二、Linux 桌面端实战：Clash Verge Rev 安装与 Wayland 避坑

对于日常在 Ubuntu、Fedora、Arch Linux 上办公写代码的桌面用户，**Clash Verge Rev** 是目前体验最统一的选择。它底层内置 Mihomo 内核，界面交互和 Windows、macOS 版本完全一致，换系统零学习成本。

### 1. 各主流发行版安装方式

前往 Clash Verge Rev 的 GitHub Releases，按 CPU 架构挑包（常规电脑选 `amd64` / `x86_64`，树莓派或 ARM 开发板选 `arm64` / `aarch64`）：

* **Ubuntu / Debian / Mint**：用 `apt install ./Clash.Verge_*.deb` 安装，比 `dpkg -i` 更省心，会自动补齐 WebKitGTK 等依赖；
* **Fedora / RHEL / openSUSE**：下载 `.rpm` 包执行 `sudo dnf install ./Clash.Verge-*.rpm`；
* **Arch / Manjaro / EndeavourOS**：直接通过 AUR 助手装预编译包 `yay -S clash-verge-rev-bin`；
* **通用 `.AppImage`**：`chmod +x` 赋权运行；若 Ubuntu 22.04/24.04 启动报 `libfuse.so.2` 缺失，补装 `libfuse2t64`（22.04 为 `libfuse2`）即可。

### 2. Linux 桌面端最常见的三个小脾气

1. **GNOME / Wayland 右上角找不到托盘图标**：新版 Ubuntu、Fedora 默认使用 GNOME + Wayland，原生隐藏了传统系统托盘（AppIndicator）。你点关闭窗口后客户端缩进后台，却找不到图标切回界面。解决办法是在 GNOME 扩展商店里装一个 **AppIndicator and KStatusNotifierItem Support** 扩展（Ubuntu 默认已带，去「扩展管理器」确认开启即可），托盘图标立刻回来。
2. **开了「系统代理」但 Chrome 或 Firefox 不走代理**：GNOME 下客户端是通过 `gsettings` 写入代理配置的，KDE 下则是写进 `kioslaverc`。Firefox 默认有时候勾选了“不使用代理”，去 Firefox 设置里搜“网络设置”，确认改为「使用系统代理设置」。如果是 Flatpak 或 Snap 打包的浏览器，偶尔会因为沙盒隔离读不到桌面代理，切回 `.deb`/官方源版浏览器或直接开启 TUN 模式最省心。
3. **开启 TUN 模式提示权限不足**：Linux 上创建虚拟网卡和修改系统路由表需要 `root` 权限或 `CAP_NET_ADMIN` 能力。Clash Verge Rev 在设置里提供了安装 `clash-verge-service`（systemd 服务模式）的按钮，输入一次 `sudo` 密码装好后，以后开关 TUN 就不用每次以 root 身份启动整个图形界面了。记住，**千万别养成 `sudo clash-verge` 直接用 root 跑整个桌面 GUI 应用的习惯**，不仅容易把 `~/.config` 目录权限搞乱，还会带来不必要的安全隐患。

## 三、无头服务器核心方案：`sing-box` / `Mihomo` + `systemd` 守护进程

登录到一台没有显示器的 Linux 服务器（比如阿里云/腾讯云测试机、实验室 Ubuntu 算力卡、家里 NAS 里的 Debian 虚拟机），命令行下最干净、最稳定、最容易排错的部署方式就是：**官方二进制内核 + 独立配置文件目录 + `systemd` 托管**。

下面以目前最推荐的 **sing-box** 为例走一遍完整部署流程（如果你手里只有 Clash YAML 订阅，把命令里的 `sing-box` 换成 `mihomo` 二进制即可，托管思路完全一致）。

### 1. 安装 sing-box 官方二进制

Debian / Ubuntu 系可以直接添加官方源安装，也可以直接去 GitHub Releases 拉对应架构的 `tar.gz` 压缩包放到 `/usr/local/bin/`。对于内网或下载受限的服务器，本地电脑下好压缩包通过 `scp` 传上去解压往往最快：

```bash
# 假设已将 sing-box-*-linux-amd64.tar.gz 传至当前目录
tar -xzf sing-box-*-linux-amd64.tar.gz
sudo install -m 755 sing-box-*-linux-amd64/sing-box /usr/local/bin/sing-box
sing-box version
```

看到版本号输出，说明二进制本身没有任何架构或 glibc 依赖问题。

### 2. 准备配置目录与语法预检

建议统一把配置放在 `/etc/sing-box/config.json`（Mihomo 习惯放在 `/etc/mihomo/config.yaml`）。如果你是从机场订阅拉取配置文件，用 `curl -fsSL "你的订阅链接" -o /etc/sing-box/config.json` 下载后，**养成上线前先跑一次语法校验的习惯**：

```bash
sudo mkdir -p /etc/sing-box
# 校验配置文件是否有 JSON 语法错误或过期字段
sudo sing-box check -c /etc/sing-box/config.json
```

这一步非常救命——很多新手直接改完配置就 `systemctl restart`，结果服务反复崩溃重启，半天才发现少了个逗号或者机场下发的配置里带有新内核已废弃的字段。先 `check` 通过再启动，能省下大量盲猜时间。

如果你用的是 **Mihomo** 内核跑 Clash YAML 订阅，对应的预检命令是：
```bash
sudo mihomo -t -d /etc/mihomo
```
确认输出 `configuration file ... test is successful` 即可。另外在无头服务器上用 Mihomo 时，可以在配置里顺手把 `external-controller: 127.0.0.1:9090` 打开，配合自己电脑的 SSH 端口转发（`ssh -L 9090:127.0.0.1:9090 user@server`），就能在本地浏览器里安全地打开 Metacubexd 面板切节点、看日志，完全不用把控制端口暴露到公网上。

### 3. 编写标准 `systemd` 服务文件

新建 `/etc/systemd/system/sing-box.service`：

```ini
[Unit]
Description=sing-box proxy service
Documentation=https://sing-box.sagernet.org
After=network-online.target nss-lookup.target
Wants=network-online.target

[Service]
Type=simple
CapabilityBoundingSet=CAP_NET_ADMIN CAP_NET_BIND_SERVICE CAP_NET_RAW
AmbientCapabilities=CAP_NET_ADMIN CAP_NET_BIND_SERVICE CAP_NET_RAW
ExecStart=/usr/local/bin/sing-box run -c /etc/sing-box/config.json
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5s
LimitNOFILE=infinity

[Install]
WantedBy=multi-user.target
```

这里有几个老运维才会在意的细节：
* `After=network-online.target` 确保开机重启后等网卡路由就绪再拉起代理；
* `LimitNOFILE=infinity` 放开文件句柄限制，防止高并发下载或爬虫报 `too many open files`；
* `AmbientCapabilities` 精准授权网络能力，方便日后降权以非 root 账号运行。

保存后启动服务并检查实时日志：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now sing-box
sudo systemctl status sing-box
# 排查报错或查看流量分流日志的终极命令
sudo journalctl -u sing-box -f --no-pager
```

只要 `status` 显示 `active (running)`，并且 `ss -tulnp | grep 7890`（换成你配置里 `inbounds` 的实际监听端口，如 `7890` 或 `2080`）能看到 `127.0.0.1:7890` 正在监听，底层的代理引擎就已经稳稳跑起来了。

## 四、服务器命令行显式代理矩阵：按需接管，不碰路由表

在无头服务器上，把代理引擎监听在 `127.0.0.1:7890` 之后，最安全优雅的用法是**谁需要出海，就给谁配显式代理**，彻底远离整机断联风险。不同工具读取代理的方式各不相同，千万别以为设了 `export http_proxy` 就万事大吉。

### 1. Shell 交互式会话（curl / wget / pip / conda / uv / git HTTPS）

在 `~/.bashrc` 或 `~/.zshrc` 里加一对按需开关函数（不要直接写死全局 `export` 在 `/etc/profile` 里，否则万一哪天你停了代理服务，整个服务器所有脚本全都会报连接被拒绝）：

```bash
proxy_on() {
  export http_proxy="http://127.0.0.1:7890" https_proxy="http://127.0.0.1:7890" all_proxy="socks5://127.0.0.1:7890"
  export HTTP_PROXY="$http_proxy" HTTPS_PROXY="$https_proxy" ALL_PROXY="$all_proxy"
  export no_proxy="localhost,127.0.0.1,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16" NO_PROXY="$no_proxy"
}
proxy_off() { unset http_proxy https_proxy all_proxy HTTP_PROXY HTTPS_PROXY ALL_PROXY no_proxy NO_PROXY; }
```

**特别提醒 `sudo` 陷阱**：`sudo` 默认出于安全策略会清空当前 Shell 的环境变量，运行 `sudo apt` 或 `sudo curl` 时若想继承代理，记得加 `-E`（如 `sudo -E curl -I https://www.google.com`）。

### 2. APT 软件包管理器（Ubuntu / Debian）

给 APT 写独立配置 `/etc/apt/apt.conf.d/99proxy`，填入 `Acquire::http::Proxy "http://127.0.0.1:7890/";` 与 `Acquire::https::Proxy "http://127.0.0.1:7890/";`；如果只是临时拉一次海外源，直接用 `sudo apt -o Acquire::http::Proxy="http://127.0.0.1:7890" update` 更干净，不留残留。

### 3. Docker Daemon 拉取镜像（最容易踩坑的地方）

无数人在服务器上敲完 `export https_proxy=...` 后兴冲冲执行 `docker pull nginx`，结果依然卡死超时。原因在于 `docker` 命令只是一个客户端壳子，真正联网拉镜像的是后台由 `systemd` 托管的 **`dockerd` 守护进程**，它压根看不见你当前 Shell 里的环境变量。

正确做法是给 Docker 服务创建一个 `systemd drop-in` 覆盖文件：

```bash
sudo mkdir -p /etc/systemd/system/docker.service.d
sudo tee /etc/systemd/system/docker.service.d/http-proxy.conf <<'EOF'
[Service]
Environment="HTTP_PROXY=http://127.0.0.1:7890"
Environment="HTTPS_PROXY=http://127.0.0.1:7890"
Environment="NO_PROXY=localhost,127.0.0.1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16"
EOF
sudo systemctl daemon-reload
sudo systemctl restart docker
```

执行 `systemctl show --property=Environment docker` 确认变量已经注入，再去 `docker pull` 就会发现瞬间跑满带宽。**注意区分**：上面配置的是**宿主机拉取镜像（`docker pull`）**的代理；如果你想让**容器内部运行的程序**也能走宿主机的代理，则需要把代理客户端监听地址改为 `0.0.0.0`（或 `docker0` 网桥 IP 如 `172.17.0.1`），并在 `docker run` 时传入 `-e https_proxy=http://172.17.0.1:7890` 或使用 `--network host`。

### 4. Git（HTTPS 与 SSH 双通道）

* HTTPS 克隆：`git config --global http.https://github.com.proxy http://127.0.0.1:7890`（只针对 GitHub 生效，不影响内网 Git 服务器）。
* SSH 克隆：确保服务器装了 `netcat-openbsd` 或 `socat`，在 `~/.ssh/config` 里为 `github.com` 加上 `ProxyCommand nc -X 5 -x 127.0.0.1:7890 %h %p`。

## 五、高危警戒区：无头服务器开 TUN 模式如何防止 SSH 失联

尽管我们强烈建议服务器优先用上面的显式端口代理，但总有些时候你避不开 TUN 模式——比如服务器上跑了一个闭源二进制程序、或者你要做全机 UDP/ICMP 透明代理。

### 为什么一开 TUN，你的公网 SSH 就秒断？

把网络包画出来就秒懂了，这叫**非对称路由（Asymmetric Routing）**：

1. 你坐在家里电脑上通过公网 IP 连接服务器的 22 端口，你的 SSH 请求包正常从服务器的物理网卡（如 `eth0`）进来；
2. 此时你在服务器上开启了代理的 TUN 模式，代理程序自动往系统里写入了高优先级的默认路由（把所有公网流量都拐进虚拟网卡 `tun0`）；
3. 服务器内核准备给你发 SSH 回包，一查路由表，发现你的家庭宽带 IP 属于公网地址，于是把回包直接塞进了 `tun0` 虚拟网卡，经过海外机场节点绕了一大圈再发回给你；
4. 你电脑上的 SSH 客户端发给服务器 A 的请求，收到的却是从奇怪路径绕回来的半截包（甚至中途就被状态防火墙直接丢弃），TCP 连接瞬间卡死断联！

### 服务器安全开启 TUN 的三条保命铁律

如果真要在远程服务器上测试 TUN，操作前务必落实下面三步：

1. **先给自己留一颗“定时回滚救命丸”**：在启用 TUN 配置之前，用系统自带的 `at` 或后台 `sleep` 埋一个 3 分钟后自动停止代理服务的定时任务：
   ```bash
   # 在另一个 tmux/screen 会话或后台执行：180 秒后自动停掉 sing-box 恢复网络
   nohup sh -c 'sleep 180 && systemctl stop sing-box' >/dev/null 2>&1 &
   ```
   然后你再启动 TUN。如果 SSH 没断、新开一个终端也能连上，立刻把上面那个 `sleep` 进程 `kill` 掉；如果真的失联了，喝口水等三分钟，代理自动停止，你的 SSH 就自己活过来了，完全不用去云厂商面板重启机器。
2. **明确排除本地网段与 SSH 回包策略路由**：
   * 在 sing-box 的 `tun` 入站配置里，开启 `auto_route: true` 与 `strict_route: true` 时，务必把服务器自身的公网网卡网段、管理跳板机 IP（如果你有固定公网 IP）加进 `route_exclude_address`；
   * 更彻底的工业级做法是在开启 TUN 前，先用 `ip rule` 和 `ip route` 为物理网卡 `eth0` 的原路返回建一张独立路由表（确保从 `eth0` 进来的流量或者源端口为 `22` 的 SSH 响应包强制走原物理网关返回，绝不进 `tun0`）。
3. **云主机注意内网元数据地址**：阿里云、AWS、GCP 等的 `169.254.169.254` 和 `100.64.0.0/10`（内网监控与镜像源）必须放进直连与路由排除列表，否则开 TUN 后云端组件会失灵。

## 六、Linux 底层网络排错清单：容器、DNS 与防火墙

在 Linux 上折腾代理，报错信息往往藏在内核和系统服务里，下面四个问题出现频率最高：

### 1. `/dev/net/tun` 不存在，TUN 启动直接报错

在 LXC 容器（比如 Proxmox 里开的非特权 CT 容器）、Docker 容器或者极老的 OpenVZ VPS 上，默认宿主机没有把虚拟网卡设备节点映射进来，运行 `ls -l /dev/net/tun` 会提示 `No such file or directory`。
* **Docker 场景**：启动容器时必须加上 `--cap-add=NET_ADMIN --device /dev/net/tun`。
* **Proxmox LXC 场景**：需要在宿主机对应容器的 `/etc/pve/lxc/<CTID>.conf` 里手动挂载 `/dev/net/tun` 设备并重启容器。

### 2. `systemd-resolved` 霸占 53 端口导致代理 DNS 监听失败

当你在配置里打开了内置 DNS 服务监听 `53` 端口，启动时日志里直接甩出一句 `bind: address already in use`。用 `sudo ss -tulnp | grep :53` 一查，罪魁祸首几乎都是 Ubuntu/Debian 自带的 `systemd-resolved` 正在监听 `127.0.0.53:53`。

**不要粗暴卸载它**。如果你只是在服务器上用显式代理，根本不需要代理去占 53 端口，把配置里的 DNS 监听端口改成非特权端口（如 `1053`）或直接关闭本地 DNS 监听即可；只有做局域网透明网关时，才去 `/etc/systemd/resolved.conf` 里把 `DNSStubListener=no` 打开并重启 `systemd-resolved`。

### 3. 防火墙（`ufw` / `firewalld` / `nftables`）拦截局域网共享

想把 Linux 主机上的代理端口（如 `7890`）共享给局域网其他设备，除在配置里把监听改为 `0.0.0.0`（或 `allow-lan: true`），还需放行系统防火墙——但**严禁对公网开放无认证代理端口**，仅放行内网网段：

```bash
sudo ufw allow from 192.168.1.0/24 to any port 7890 proto tcp
```

暴露在公网的云服务器若放开 `0.0.0.0:7890`，极易被扫描器扫到当成免费肉鸡刷爆流量，务必死守 `127.0.0.1` 监听原则。

### 4. 系统时间漂移导致 VMess / Reality / TLS 全部握手失败

虚拟机快照恢复或无电池树莓派重启后，系统时钟常停在几天前。VMess 要求两端误差在 90 秒内，TLS 证书校验也强依赖准确时间。若唯独这台 Linux 全线报错，用 `timedatectl` 核对时钟，执行 `sudo timedatectl set-ntp true` 同步即可恢复。

---

Linux 玩代理的精髓在于“克制与可控”：桌面端用 Clash Verge Rev 开箱即用；无头服务器用 `sing-box` 或 `Mihomo` 配 `systemd`，日常靠显式变量与 Docker/APT 独立配置精准走代理，上 TUN 前先埋自动回滚任务。订阅格式与私有转换可接着看 [机场订阅链接格式与转换指南](/knowledge/subscription-guide/)。

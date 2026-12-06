# TIZI BASE（https://tizibase.vip）搜索引擎配置与收录工程记录

> 基准日期：2026-12-06  
> 唯一正式域名：`https://tizibase.vip`（禁止使用 `tizibase.top` 作为 Canonical 或 Sitemap 域名）

## 1. 当前配置状态总览

| 平台 / 工程项 | 配置目标 | 当前状态 | 备注 |
| :--- | :--- | :--- | :--- |
| Canonical 规范域名 | `https://tizibase.vip/` | 已在代码层完成 | 全站统一末尾斜杠与 HTTPS |
| XML Sitemap | `https://tizibase.vip/sitemap-index.xml` | 已自动生成 | 自动排除草稿品牌页、404 与站内搜索页 |
| Robots.txt | `https://tizibase.vip/robots.txt` | 已生成 | 正式环境允许抓取；预览环境通过 `_headers` 对 `*.pages.dev` 添加 `X-Robots-Tag: noindex` |
| Google Search Console (GSC) | 域名资源验证 + Sitemap 提交 | **待用户账号授权完成** | 需登录 Google 账号在 Cloudflare DNS 添加 TXT 记录 |
| Bing Webmaster Tools | 站点验证 + Sitemap 提交 | **待用户账号授权完成** | 支持从 GSC 导入或 DNS TXT 验证 |
| IndexNow 主动推送 | API Key 文件 + 推送脚本 | **脚本已就绪，密钥待用户生成** | 严禁使用示例占位符作为生产密钥 |

## 2. Google Search Console (GSC) 配置步骤

1. 访问 [Google Search Console](https://search.google.com/search-console/)，选择 **「网域（Domain）」** 属性并输入 `tizibase.vip`。
2. 复制 GSC 提供的 `google-site-verification=...` TXT 记录，添加到 Cloudflare DNS 解析面板并完成验证。
3. 在左侧 **「站点地图（Sitemaps）」** 中提交：`https://tizibase.vip/sitemap-index.xml`。
4. 使用 **「网址检查（URL Inspection）」** 抽查首页、`/airport/recommend/`、`/brands/` 与 `/clients/clash-verge/` 的抓取与结构化数据状态。

## 3. Microsoft Bing Webmaster Tools & IndexNow 配置步骤

1. 访问 [Bing Webmaster Tools](https://www.bing.com/webmasters/)，添加 `https://tizibase.vip`（可直接通过 GSC 一键导入或使用 DNS TXT 验证）。
2. 在 Bing 后台 **Sitemaps** 中提交：`https://tizibase.vip/sitemap-index.xml`。
3. 配置 **IndexNow**：
   - 本地生成一个真实的 32 位十六进制随机密钥，例如：
     ```bash
     node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
     ```
   - 在 `public/<你的真实密钥>.txt` 中写入完全相同的密钥字符串（无多余换行），重新构建并部署上线，确保 `https://tizibase.vip/<你的真实密钥>.txt` 返回 `200 OK`。
   - 新增或修改正式公开页面后，执行推送：
     ```powershell
     $env:INDEXNOW_KEY="<你的真实密钥>"
     node scripts/indexnow/submit.mjs --from-sitemap
     ```
   - **注意**：IndexNow 返回 `200/202` 仅代表搜索引擎已接收变更通知，不代表页面已立即收录。

## 4. 索引策略说明

* 所有处于 `draft` 状态的待配置品牌页（`brand-01` 至 `brand-06`）均注入 `<meta name="robots" content="noindex, nofollow">` 且不进入 XML Sitemap。
* 当运营方填入真实核实资料并将 `verificationStatus` 设为 `published` 后，重新构建即可自动进入公开索引与 Sitemap。

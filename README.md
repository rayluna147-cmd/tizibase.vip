# TIZI BASE｜梯子基地（https://tizibase.vip）

专业网络服务目录、无限扩展机场品牌数据库、线路与 IP 技术百科、代理协议参考及全平台客户端手册。

- **技术栈**：Astro 5 + TypeScript + Markdown + Native CSS + Pagefind
- **视觉体系**：Cool Technical Index（`#F1F3F4` / `#20272D` / `#D6DCE0` / `#617A8A`）
- **正式域名**：`https://tizibase.vip`

---

## 1. 环境安装

确保本机已安装 Node.js 20+（推荐 Node 22/24 LTS）与 npm：

```bash
node -v
npm -v
npm install
```

## 2. 本地运行（开发模式）

```bash
npm run dev
```

默认运行在 `http://localhost:4321/`。

## 3. 构建命令（含 Pagefind 中文搜索索引）

```bash
npm run build
```

构建产物输出至 `dist/`，并自动运行 `pagefind --site dist --force-language zh` 生成离线中文全文搜索索引。

## 4. 本地预览（验证生产产物与 Pagefind 搜索）

```bash
npm run preview
```

执行类型检查与自动化 SEO/链接/产物审计：

```bash
npm run check
npm run audit:all
```

---

## 5. 品牌数据库管理与无限扩展

所有品牌记录位于 `src/data/brands/records/*.json`：

- 首批 6 家名额为 `brand-01.json` 至 `brand-06.json`，当前默认 `verificationStatus: "draft"`，不进入公开排行榜与 Sitemap。
- **启用真实品牌**：编辑对应 JSON，填入真实品牌名称、套餐价格、线路、协议、推广链接与来源记录，并将 `verificationStatus` 改为 `"published"`。
- **无限新增品牌**：直接在 `src/data/brands/records/` 新建 `brand-07.json`（或任意英文 slug，如 `example-airport.json`），重新运行 `npm run build` 即可自动出现在首页、品牌数据库、筛选器、品牌对比工具和详情页，**无需修改任何页面组件代码**。

---

## 6. GitHub 仓库上传步骤

```bash
git init
git branch -M main
git add .
git commit -m "feat: initial build of TIZI BASE (tizibase.vip)"
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

## 7. Cloudflare Pages 连接与构建配置

1. 登录 Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**。
2. 选择刚刚推送的 GitHub 仓库，填写以下构建参数：
   - **Production branch**：`main`
   - **Framework preset**：`Astro`
   - **Build command**：`npm run build`
   - **Build output directory**：`dist`
   - **Environment variable**：建议设置 `NODE_VERSION = 22`（或 `24`）。
3. 点击 **Save and Deploy** 完成首次构建。

## 8. 自定义域名绑定（tizibase.vip）

1. 在 Cloudflare Pages 项目详情页进入 **Custom domains → Set up a custom domain**。
2. 输入 `tizibase.vip` 并按指引自动添加 CNAME 记录。
3. 建议将 `www.tizibase.vip` 通过 Cloudflare Redirect Rules 301 跳转至 `https://tizibase.vip`。

## 9. HTTPS 配置

1. 在 Cloudflare 域名控制台 **SSL/TLS** 中将加密模式设为 **Full (strict)**。
2. 在 **Edge Certificates** 中开启 **Always Use HTTPS** 与 **Automatic HTTPS Rewrites**。

## 10. Google Search Console (GSC) 验证

详见 [`docs/seo/search-engine-setup.md`](./docs/seo/search-engine-setup.md)：在 GSC 添加 `tizibase.vip` 网域属性，通过 Cloudflare DNS TXT 记录完成验证。

## 11. Bing Webmaster Tools 验证与 Sitemap 提交

1. 登录 Bing Webmaster Tools 导入或验证 `https://tizibase.vip`。
2. 在 GSC 与 Bing 后台同时提交 Sitemap 地址：
   `https://tizibase.vip/sitemap-index.xml`

## 12. IndexNow 配置与主动推送

1. 生成真实随机 32 位十六进制密钥，创建 `public/<你的真实密钥>.txt` 并写入该密钥。
2. 部署上线确认 `https://tizibase.vip/<你的真实密钥>.txt` 可访问后，运行：
   ```powershell
   $env:INDEXNOW_KEY="<你的真实密钥>"
   node scripts/indexnow/submit.mjs --from-sitemap
   ```

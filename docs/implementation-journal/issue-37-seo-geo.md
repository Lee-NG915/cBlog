# Issue #37 复盘：cBlog 前后端全栈 SEO & GEO 体系升级

- **关联 Issue**: [#37](https://github.com/Lee-NG915/cBlog/issues/37)
- **开发分支**: `feat/issue-37-seo-geo-fullstack`
- **配套可视化审计报告**: `docs/implementation-journal/issue-37-cblog-seo-audit.html`
- **共享上下文**: `.agents/seo-context.md`

---

## 1. 背景与审计发现（Evidence Ledger）

使用 `dtc-seo-skill`（`dtc-seo-audit`、`dtc-seo-geo-schema`、`dtc-seo-content`）对线上站点 `https://lee-ng915.github.io/cBlog` 与本地全栈代码进行基线审计，定位以下核心问题：

1. **[Observed · P1] 根 Layout Canonical 继承污染**：`apps/web/app/layout.tsx` 设置了全局 `alternates: { canonical: "/" }`，导致未显式声明 `canonical` 的动态路由（`/[collection]` 与 `/[collection]/[slug]`）继承首页 Canonical，且 `noindex` 专栏出现“同时标记 `noindex` 又把 Canonical 指向首页”的冲突信号。
2. **[Observed · P1] `dateModified < datePublished` 时间倒挂**：部分历史迁移文章（如 `observability-platform-harness` 发布日期 `2026-03-23`、`updatedAt` 为 `2023-06-24`；`edge-middleware-auth-design` 发布日期 `2025-01-20`、`updatedAt` 为 `2024-01-30`）在 OpenGraph、`BlogPosting` JSON-LD、`sitemap.xml` 及正文底部输出早于发布时间的修改时间。
3. **[Observed · P2] Knowledge Workbench 缺少自定义 SEO 搜索摘要（`excerpt`）链路**：D1 `notes` 表、工作台设置面板与 `snapshot-build.mjs` 仅支持从正文截取前 160 字作为描述，无法由作者针对高意图词手写 SERP 摘要；同时 `apps/admin` 与 `apps/knowledge` 缺少标题（60 字）与摘要（160 字）长度提示。
4. **[Observed · P2] 结构化数据缺口与隐私泄露**：`/about/` 页 `ProfilePage` JSON-LD 暴露 `mailto:` 个人邮箱，`sameAs` 未统一串联 `E-pig` 演示站、Storybook、小红书、抖音与 GitHub；全站缺少 `WebSite` 与 `BreadcrumbList` 图谱。
5. **[Observed · P2] GEO / AI 搜索与订阅发现层缺失**：`robots.txt` 未显式声明 `OAI-SearchBot`、`PerplexityBot`、`Claude-SearchBot`；`sitemap.xml` 使用运行时 `new Date()` 且遗漏 `/brand/`、混入空分类；缺少 `/llms.txt` 与 `/feed.xml`；站内搜索页 `/search/` 未配置 `noindex, follow`。

---

## 2. 全栈改动清单（前后端同步）

### A. 后端与后台工作台（`apps/api` + `apps/knowledge` + `apps/admin` + `scripts/knowledge`）
- **D1 数据库迁移**：新增 `apps/api/migrations/0009_note_excerpt.sql`（并在 `scripts/knowledge/local-db.mjs` 注册），为 `notes` 表增加可选 `excerpt TEXT` 字段，同步更新 `note_insert` / `note_update` 历史版本快照触发器。
- **API 与发布链路**：更新 `apps/api/src/types.ts`、`corpus.ts`、`index.ts`、`publishing.ts`、`automation.ts`，支持 `excerpt` 的校验（上限 300 字符）、读写、自动草稿写入、单篇/批量发布 `manifest` 序列化及 `contentHash` 变更检测。
- **静态快照构建**：更新 `scripts/knowledge/snapshot-build.mjs` `prepareSnapshot()`，优先读取手写 `excerpt`，为空时回退至去除代码块/表格后的正文摘要。
- **双后台编辑体验**：
  - `apps/knowledge/src/Editor.tsx` & `useEditor.ts`：在文章设置抽屉新增「搜索摘要（可选）」输入框，以及标题 `x/60`、摘要 `x/160` 实时字数提示。
  - `apps/admin/app/posts/[id]/page.tsx`：新增标题/摘要字数统计提示，并在 `updatedAt < date` 时给出修改时间早于发布时间的显式告警。

### B. Web 前端 SEO、Schema 与 GEO 发现端点（`apps/web`）
- **Canonical 继承解耦与 RSS 发现**：移除 `apps/web/app/layout.tsx` 根级 `canonical: "/"`，改在 `<head>` 输出全站统一的 `<link rel="alternate" type="application/rss+xml">`，并在首页 `app/page.tsx`、公开专栏 `app/[collection]/page.tsx` 及专栏文章 `app/[collection]/[slug]/page.tsx` 显式声明各自 Canonical；`/search/` 增加 `robots: { index: false, follow: true }`。
- **确定性时间校验**：在 `apps/web/lib/publication-date.ts` 新增 `resolveExplicitEditedDate` 与 `resolveValidModifiedDate`，从渲染层与元数据层根治 `dateModified < datePublished`（无需触碰 `content/` 或 `data/blog.db`，保持双数据源构建等价）。
- **JSON-LD 实体图谱升级**：新增 `apps/web/lib/seo-jsonld.ts`，在首页注入 `WebSite` + `Blog`，在文章页/专栏笔记页注入 `BlogPosting`/`Article` + `BreadcrumbList`，在分类页/品牌页/关于页注入 `BreadcrumbList`，在关于页清理 `ProfilePage` JSON-LD 中的邮箱字段并去重绑定全部个人公开平台与独立站项目链接。
- **GEO 与订阅发现端点**：
  - `apps/web/app/robots.ts`：显式放行 `Googlebot`、`Bingbot`、`OAI-SearchBot`、`ChatGPT-User`、`PerplexityBot`、`Claude-SearchBot`、`ClaudeBot`。
  - `apps/web/app/sitemap.ts`：纳入 `/brand/` 与公开非 `noindex` 专栏，剔除 0 篇文章的空主题，并全部采用内容驱动的确定性 `lastModified`。
  - `apps/web/app/llms.txt/route.ts` & `apps/web/lib/seo-feeds.ts`：静态导出 `/cBlog/llms.txt`，按品牌语调规范（零禁用热词）索引核心页面、分类、23 篇公开文章与外部账号。
  - `apps/web/app/feed.xml/route.ts`：静态导出标准 RSS 2.0 订阅源 `/cBlog/feed.xml`。

---

## 3. 验证记录

- `pnpm --filter @cblog/knowledge-api typecheck && pnpm --filter @cblog/knowledge-api test`：70/70 通过（含自定义 `excerpt` 全链路测试与 `prepareSnapshot` 哈希测试）。
- `pnpm --filter @cblog/knowledge build`：TypeScript + Vite 生产构建通过。
- `pnpm --filter @cblog/admin typecheck && pnpm --filter @cblog/admin test`：33/33 单元测试通过。
- `pnpm --filter @cblog/web typecheck && pnpm --filter @cblog/web lint && pnpm --filter @cblog/web test`：0 lint 告警，47/47 单元测试通过（含禁用热词守卫测试）。
- `pnpm test && BASE_PATH=/cBlog NEXT_PUBLIC_BASE_PATH=/cBlog pnpm build`：`@cblog/core` 50/50 单元测试通过，`content:check` 零漂移，Next 静态导出 105 页并成功生成 `out/robots.txt`、`out/sitemap.xml`、`out/llms.txt`、`out/feed.xml`。
- `check_schema.py` 结构化数据校验：首页（`WebSite` + `Blog`）、关于页（`ProfilePage` + `BreadcrumbList`）、文章页（`BlogPosting` + `BreadcrumbList`）全部 `status: pass`，零语法与字段缺失错误。

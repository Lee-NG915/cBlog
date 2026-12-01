# SEO & GEO Project Context (`cBlog` · Color 手记)

## 1. Site Identity & Architecture
- **Site Mode**: `content-blog` (Personal Engineering & DTC Storefront Practice Blog)
- **Site Name**: `Color 手记` (`Color Blog`)
- **Canonical Production URL**: `https://lee-ng915.github.io/cBlog` (GitHub Pages subpath `/cBlog`, `trailingSlash: true`)
- **Primary Language / Locale**: `zh-CN` (`UTC+8` editorial dates)
- **Tech Stack**:
  - `apps/web`: Next.js 14 App Router (`output: "export"` static export default + `runtime-isr` profile), dual content adapters (`filesystem` via `@cblog/core` SQLite/frontmatter + `api` via Content API).
  - `apps/admin`: Local/Postgres Next.js CMS (`ADMIN_STORAGE=filesystem` default).
  - `apps/api` & `apps/knowledge`: Cloudflare Worker + D1 + R2/KV Knowledge Workbench (`migrations/0001..0009`) + `scripts/knowledge/snapshot-build.mjs` static snapshot publisher.

## 2. Author Entity & Verified `sameAs` Graph
- **Author**: `Color` (`独立站全栈开发 · 前端工程与 AI 工作流`)
- **Entity `@id`**: `https://lee-ng915.github.io/cBlog/about/#person` (zero email/real-name PII in machine-readable JSON-LD)
- **Verified External Profiles & Projects**:
  - 小红书 (`@color`): `https://xhslink.cn/o/AsugcfKUtfw`
  - 抖音 (`@color`): `https://v.douyin.com/L7FuIx5n0Kw/`
  - GitHub (`@Lee-NG915`): `https://github.com/Lee-NG915`
  - E-pig 多市场独立站示例: `https://e-pig-au-sandbox.netlify.app/au`
  - 独立站组件与 Token 样例库 (Storybook): `https://6aaa5dc4ac6ac788331d9f01-xmjdptqoqe.chromatic.com/`
  - 日常工具与开源收藏夹: `https://nb-github.pages.dev/`

## 3. Content Pillars & Brand Guardrails
- **Pillars**:
  1. `technical` (`工程札记`): 独立站开发、Next.js/Shopify 架构、缓存与部署实践
  2. `learning` (`学习记录`): 电商产品、提问方法与读书笔记
  3. `notes` (`专题整理`): DTC 团队拆解、阶段性问题清单与复盘
  4. `life` (`生活手记`): 日常随手记录
- **Editorial Voice Guardrails (`apps/web/lib/brand.ts`)**:
  - Preferred calm phrasing: `记`, `翻`, `回看`, `慢慢`, `随手`, `这一篇`, `记录于`
  - **Strictly Forbidden Buzzwords**: `精选`, `交付`, `洞察`, `本期`, `赋能`, `闭环`
- **Repository Red Lines (`CONTRIBUTING.md`)**:
  - Never mix `content/` or `data/blog.db` edits into code PRs.
  - Keep `.env` defaults (`filesystem` + `static-export`) unchanged.
  - Preserve `filesystem` vs `api` HTML/sitemap parity (`scripts/parity-snapshot.mjs`).

## 4. Discovery & Structured Data Endpoints
- **Robots**: `/cBlog/robots.txt` (`apps/web/app/robots.ts`) — explicitly allows `Googlebot`, `Bingbot`, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Claude-SearchBot`, `ClaudeBot`.
- **Sitemap**: `/cBlog/sitemap.xml` (`apps/web/app/sitemap.ts`) — deterministic `lastModified` (`resolveValidModifiedDate`), includes `/`, `/categories/`, `/about/`, `/brand/`, active categories (`count > 0`), published posts, and public indexable collections (`!noindex && visibility !== "unlisted"`).
- **AI Search Index**: `/cBlog/llms.txt` (`apps/web/app/llms.txt/route.ts`) — structured Markdown catalog of core routes, active categories, published engineering articles, and verified external profiles.
- **RSS Feed**: `/cBlog/feed.xml` (`apps/web/app/feed.xml/route.ts`) + `<head>` `<link rel="alternate" type="application/rss+xml">`.

## 5. Search Console & Analytics Telemetry
- **Google Search Console Ownership**: Dual-verified via `<meta name="google-site-verification" content="N6p-ilSJU6bjKepasAPXfFvMN8NH1HGH8eTOoHRUZHM" />` (`layout.tsx`) and static file `/cBlog/google9d9c0f3ba8b26448.html` (`apps/web/public/google9d9c0f3ba8b26448.html`).
- **Google Tag Manager**: Container `GTM-TH4RX3TT` injected asynchronously in `<head>` during `NODE_ENV=production` builds (skipped by default in local `development` unless `NEXT_PUBLIC_GTM_ID` is explicitly set).

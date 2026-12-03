---
name: cblog-seo-review
description: >-
  对 Color 手记（cBlog）单篇文章或全站路由执行确定性 SEO & GEO 评分（0–100 分）与优化建议生成。
  在发布文章前、导入后台草稿前自动触发，或在编辑文章过程中由用户手动触发（如“审查这篇 SEO”“给文章打分提建议”）。
  不用于推断小红书推荐算法。
---

# cBlog 文章与站点 SEO & GEO 审查（`cblog-seo-review`）

结合项目统一审查规范 [docs/seo-editorial-spec.md](../../../docs/seo-editorial-spec.md)、共享上下文 [.agents/seo-context.md](../../seo-context.md) 与品牌语调配置 `apps/web/lib/brand.ts` 执行审查。

---

## 一、触发时机

1. **发布前 / 导入草稿前自动触发**：
   - 当用户准备将文章状态改为 `published`、推送 `content/` 上线、或调用 `cblog-draft-publish` 导入后台草稿前，必须先执行本审查。
2. **编辑过程中手动触发**：
   - 当用户要求“检查这篇文章的 SEO”“给标题/摘要提建议”“看看内链够不够”或“盘点哪些老文章需要优化 SEO”时立即运行。

---

## 二、单篇文章审查标准流程（必跑确定性脚本 + 语义改写建议）

### 第 1 步：运行确定性评分 CLI（严禁凭感觉盲猜字数或链接数）

在仓库根目录优先运行 `pnpm seo:check` 获取 8 维百分制得分与同主题内链候选：

```bash
# 审查当前 Git 修改中的文章
pnpm seo:check --json

# 审查指定 slug 文章
pnpm seo:check --slug <article-slug> --json

# 审查任意本地 Markdown 草稿文件（导入后台前必跑）
pnpm seo:check --file <path/to/article.md> --json

# 全量扫描站内文章找出低分待翻新项
pnpm seo:check --all
```

### 第 2 步：输出结构化「SEO 审查报告卡 + 可直接粘贴的改写方案」

拿到脚本 JSON 结果后，禁止只复述干巴巴的扣分项，必须结合正文语义直接给出**拿来即用的替换文本**：

1. **总分与状态结论**：
   - 展示 **`得分 / 100`**（`≥85 优秀 · 发布就绪` / `70–84 良好` / `<70 待优化`）及 8 维得分简表。
   - 若分类为 `life`（生活手记），尊重松弛随笔定位，不强加技术痛点词或代码块要求。
2. **标题优化候选（当标题 < 18/20 分或含个人编号时）**：
   - 给出 **2–3 个** 符合「具体技术栈/独立站场景 + 解决的具体问题」的标题候选（16–55 字，零禁用套话词）。
3. **搜索摘要草拟（当未写 Excerpt 或 < 13/15 分时）**：
   - 直接代写一段 **70–145 字**、平实有信息密度的 `excerpt` 供作者直接粘贴进 frontmatter 或后台设置面板。
4. **站内内链嵌入建议（当站内内链 < 2 条时）**：
   - 基于 CLI 返回的 `suggestedInternalLinks`（真实存在的站内文章），指出正文中**具体哪一节**适合自然挂载哪篇关联文章，并写出完整的 Markdown 内链句子（Knowledge 后台草稿使用 `/#note=<id>` 或发布路由 `/posts/<slug>/`）。
5. **结构、GEO 可引用度与红线修复**：
   - 若正文误用 `# ` 一级标题，提示降级为 `## `；
   - 若缺少表格/语言标记代码块/图片语义 Alt，指出具体行号与补全方式；
   - 若命中 `brandCore.voice.avoid` 禁用词（`精选`、`交付`、`洞察`、`本期`、`赋能`、`闭环`）或本机隐私路径，给出平实替换词。

---

## 三、全站路由与技术 SEO 审查（改 `apps/web` 代码时）

当审查范围涉及 `apps/web` 页面模板、Canonical、JSON-LD 或构建配置时：
1. 按顺序核对：`robots.ts` → `sitemap.ts` → 页面 `alternates.canonical` → `lib/seo-jsonld.ts` → `llms.txt` / `feed.xml` → `filesystem` 与 `api` 双构建源一致性。
2. 严守仓库红线（`CONTRIBUTING.md`）：不在代码 PR 中混改 `content/` 或 `data/blog.db`，不篡改生产默认环境变量。
3. 跑通 `pnpm --filter @cblog/web test` 与 `BASE_PATH=/cBlog NEXT_PUBLIC_BASE_PATH=/cBlog pnpm build` 验证真实静态产物。

## 成果同步收尾
本任务产出本地审阅通过的调研、梳理或交付文档及配套图片时，按 [cblog-notion-sync](../cblog-notion-sync/SKILL.md) 同步到 Notion 并核验；未通过的草稿保持待审。

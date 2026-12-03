import { describe, expect, it } from "vitest";
import { evaluateArticleSeo } from "@cblog/ui/seo-review";

describe("evaluateArticleSeo", () => {
  it("gives an excellent score (>= 85) to a well-structured engineering post with excerpt, tables, code, and internal links", () => {
    const body = [
      "在多实例容器部署 Next.js 独立站时，默认内存级 ISR 缓存会导致不同节点返回新旧不一致的页面版本。本文记录如何用 Redis 共享缓存与本地降级兜底解决该问题。",
      "",
      "## 一、为什么单机 ISR 在多副本下会串版本",
      "具体现象与复现过程记录，结合网关分流与缓存命中分析。" + "详细的排查背景与请求链路拆解。".repeat(35),
      "",
      "| 方案 | 跨副本一致性 | 故障降级能力 |",
      "| --- | --- | --- |",
      "| 默认文件缓存 | 差 | 无外部依赖 |",
      "| Redis + 本地 LRU | 强 | 自动回退本机内存 |",
      "",
      "## 二、CacheHandler 读写与超时兜底实现",
      "核心读写逻辑如下，延伸背景可参考 [多区域电商时区管理](/posts/ecommerce-timezone-management/) 与 [电商前端 HTTP 错误处理](/posts/http-error-handling-strategy/)。" +
        "补充缓存键设计与序列化压缩细节。".repeat(35),
      "",
      "```ts",
      "export async function readSharedCache(key: string) { return key; }",
      "```",
      "",
      "![Redis 共享缓存多副本读写架构图](./assets/redis-isr-flow.png)",
      "",
      "## 三、上线验证与回滚边界",
      "上线后通过响应头与监控指标核对命中率。" + "持续观察长尾路由的冷启动表现与内存水位。".repeat(30),
    ].join("\n");

    const report = evaluateArticleSeo({
      title: "Next.js ISR + Redis 共享缓存：多实例部署下的页面加速方案",
      slug: "nextjs-isr-redis-shared-cache",
      excerpt:
        "记录多实例部署下 Next.js ISR 缓存不一致的排查过程，给出基于 Redis 共享缓存与本地 LRU 超时降级的落地代码与对比表。",
      body,
      categorySlug: "technical",
      tags: ["Next.js", "Redis", "缓存"],
      date: "2026-08-01",
      updatedAt: "2026-08-05",
    });

    expect(report.score).toBeGreaterThanOrEqual(90);
    expect(report.grade).toBe("excellent");
    expect(report.priorityActions).toHaveLength(0);
  });

  it("flags diary-style titles, missing excerpts, duplicate H1s, zero internal links, generic image alt, and banned buzzwords", () => {
    const report = evaluateArticleSeo({
      title: "学习笔记1",
      slug: "01",
      excerpt: "",
      body: "# 重复一级标题\n\n赋能业务闭环。\n\n![](cover.png)\n\n```\nplain code\n```\n",
      categorySlug: "technical",
      date: "2026-08-10",
      updatedAt: "2025-01-01",
      peerPosts: [
        {
          slug: "storefront-monorepo-architecture",
          title: "多品牌独立站主题工程拆分实践",
          categorySlug: "technical",
          tags: ["Shopify"],
        },
      ],
    });

    expect(report.score).toBeLessThan(50);
    expect(report.grade).toBe("needs_work");
    expect(report.metrics.h1InBodyCount).toBe(1);
    expect(report.metrics.internalLinkCount).toBe(0);
    expect(report.metrics.unlabeledCodeBlockCount).toBe(1);
    expect(report.metrics.missingAltImageCount).toBe(1);
    expect(
      report.dimensions.find((d) => d.id === "voice_privacy")?.summary,
    ).toContain("赋能");
    expect(report.suggestedInternalLinks).toHaveLength(1);
    expect(report.suggestedInternalLinks[0].markdownSnippet).toBe(
      "[多品牌独立站主题工程拆分实践](/posts/storefront-monorepo-architecture/)",
    );
  });

  it("switches to relaxed lifestyle mode for life category posts without penalizing missing code or tables", () => {
    const report = evaluateArticleSeo({
      title: "周末在公园散步与半本旧书的随手记录",
      slug: "weekend-walk-and-reading",
      excerpt: "记一次秋日下午在附近公园散步、晒太阳与重读旧书的片段，留作日后翻看的日常记录。",
      body: "秋日下午阳光很好，带着半本没读完的书去走了走。\n\n## 路过湖边的半小时\n" + "安静坐在长椅上看风吹过水面，记下当时的几句想法。".repeat(20),
      categorySlug: "life",
    });

    expect(report.mode).toBe("lifestyle");
    expect(report.score).toBeGreaterThanOrEqual(85);
  });

  it("supports custom peer hrefs (such as Knowledge Workbench /#note=<id>) and dedupes already linked notes", () => {
    const report = evaluateArticleSeo({
      title: "Shopify 多市场结算页性能优化实践",
      slug: "shopify-checkout-perf",
      excerpt: "梳理多市场结算页脚本瘦身与埋点异步化方案，降低首屏阻塞耗时。",
      body: "首段直接给出核心优化结论与适用边界。\n\n## 脚本加载治理\n已关联 [主题合并实践](/#note=note_existing)。",
      categorySlug: "technical",
      tags: ["Shopify", "性能"],
      peerPosts: [
        {
          slug: "theme-merge-practice",
          title: "主题合并实践",
          href: "/#note=note_existing",
          categorySlug: "technical",
          tags: ["Shopify"],
        },
        {
          slug: "gtm-ga4-setup",
          title: "独立站 GTM 与 GA4 埋点治理",
          href: "/#note=note_gtm",
          categorySlug: "technical",
          tags: ["Shopify"],
        },
      ],
    });

    expect(report.metrics.internalLinkCount).toBe(1);
    expect(report.suggestedInternalLinks).toHaveLength(1);
    expect(report.suggestedInternalLinks[0].markdownSnippet).toBe(
      "[独立站 GTM 与 GA4 埋点治理](/#note=note_gtm)",
    );
  });
});

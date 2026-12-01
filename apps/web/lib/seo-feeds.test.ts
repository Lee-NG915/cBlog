import { describe, expect, it } from "vitest";
import { brandCore } from "./brand";
import type { Category, Post } from "./posts";
import { buildLlmsTxt, buildRssFeedXml } from "./seo-feeds";

const samplePost: Post = {
  slug: "storefront-monorepo-architecture",
  title: "多市场独立站 Monorepo 拆分记录",
  date: "2026-03-10T08:00:00.000Z",
  updatedAt: "2026-03-15T10:00:00.000Z",
  categorySlug: "technical",
  category: "工程札记",
  tags: ["Next.js", "Shopify & Liquid"],
  excerpt: "梳理多品牌主题与中间层缓存边界的实操记录。",
  content: "## 背景\n正文内容",
  status: "published",
  readingTime: 8,
  filePath: "posts/storefront-monorepo-architecture.md",
};

const sampleCategories: Category[] = [
  {
    slug: "technical",
    name: "工程札记",
    count: 1,
    description: "写代码与上线部署时的真实取舍。",
  },
  {
    slug: "empty-topic",
    name: "空主题",
    count: 0,
    description: "暂未发布文章。",
  },
];

describe("seo-feeds builders", () => {
  it("builds llms.txt with active categories, posts, external profiles, and zero banned buzzwords", () => {
    const text = buildLlmsTxt({
      posts: [samplePost],
      categories: sampleCategories,
    });

    expect(text).toContain("# Color 手记");
    expect(text).toContain(
      "https://lee-ng915.github.io/cBlog/posts/storefront-monorepo-architecture/",
    );
    expect(text).toContain(
      "https://lee-ng915.github.io/cBlog/categories/technical/",
    );
    expect(text).not.toContain("empty-topic");
    expect(text).toContain("https://e-pig-au-sandbox.netlify.app/au");
    expect(text).toContain("https://xhslink.cn/o/AsugcfKUtfw");

    for (const banned of brandCore.voice.avoid) {
      expect(text).not.toContain(banned);
    }
  });

  it("builds valid escaped RSS 2.0 XML", () => {
    const xml = buildRssFeedXml([samplePost]);

    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain("<rss version=\"2.0\"");
    expect(xml).toContain(
      "<guid isPermaLink=\"true\">https://lee-ng915.github.io/cBlog/posts/storefront-monorepo-architecture/</guid>",
    );
    expect(xml).toContain("<category>Shopify &amp; Liquid</category>");
  });
});

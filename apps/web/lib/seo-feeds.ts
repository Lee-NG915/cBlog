import type { Category, CollectionMeta, CollectionNote, Post } from "@/lib/content";
import { resolveValidModifiedDate } from "@/lib/publication-date";
import {
  getSiteUrl,
  profile,
  siteConfig,
  socialPlatformLinks,
} from "@/lib/site";

export interface IndexedCollectionGroup {
  collection: CollectionMeta;
  notes: CollectionNote[];
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function toRfc822Date(isoDate?: string | null): string {
  if (!isoDate) return new Date("2026-01-01T00:00:00.000Z").toUTCString();
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return new Date("2026-01-01T00:00:00.000Z").toUTCString();
  }
  return parsed.toUTCString();
}

export function buildLlmsTxt(input: {
  posts: Post[];
  categories: Category[];
  collections?: IndexedCollectionGroup[];
}): string {
  const activeCategories = input.categories.filter((c) => c.count > 0);
  const lines: string[] = [
    `# ${siteConfig.title}`,
    "",
    `> ${siteConfig.description}`,
    "",
    `作者：${profile.name}（${profile.role}）`,
    `重点方向：${profile.focusAreas.map((area) => `${area.title}（${area.note}）`).join("、")}`,
    "",
    "## 核心页面",
    "",
    `- [首页](${getSiteUrl("/")}): 最新公开文章与主题导航`,
    `- [主题与专栏](${getSiteUrl("/categories/")}): 按主题分类翻看全部记录`,
    `- [关于 Color](${getSiteUrl("/about/")}): 独立站开发经历、公开项目与交流方向`,
    `- [品牌与设计手记](${getSiteUrl("/brand/")}): 站点排版取舍与写作初衷`,
    `- [RSS 订阅源](${getSiteUrl("/feed.xml")}): RSS 2.0 文章更新订阅`,
    `- [Sitemap](${getSiteUrl("/sitemap.xml")}): 全站可索引页面清单`,
    "",
  ];

  if (activeCategories.length > 0) {
    lines.push("## 主题分类", "");
    for (const category of activeCategories) {
      lines.push(
        `- [${category.name}](${getSiteUrl(`/categories/${category.slug}/`)}): ${category.description}（${category.count} 篇）`,
      );
    }
    lines.push("");
  }

  if (input.posts.length > 0) {
    lines.push("## 公开手记", "");
    for (const post of input.posts) {
      const summary = (post.excerpt || "").replace(/\s+/g, " ").trim();
      lines.push(
        `- [${post.title}](${getSiteUrl(`/posts/${post.slug}/`)})${summary ? `: ${summary}` : ""}`,
      );
    }
    lines.push("");
  }

  if (input.collections && input.collections.length > 0) {
    lines.push("## 公开专栏", "");
    for (const { collection, notes } of input.collections) {
      lines.push(
        `- [${collection.name}](${getSiteUrl(`/${collection.slug}/`)}): ${collection.description}（${notes.length} 篇）`,
      );
    }
    lines.push("");
  }

  lines.push("## 相关站点与公开账号", "");
  for (const site of profile.sites) {
    lines.push(`- [${site.name}](${site.url}): ${site.detail}`);
  }
  for (const social of socialPlatformLinks) {
    if (profile.sites.some((site) => site.url === social.href)) continue;
    lines.push(
      `- [${social.label} ${social.handle}](${social.href}): ${social.description}`,
    );
  }
  lines.push("");

  return lines.join("\n");
}

export function buildRssFeedXml(posts: Post[]): string {
  const latestModified = posts
    .map((post) => resolveValidModifiedDate(post.date, post.updatedAt))
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1);

  const feedUrl = getSiteUrl("/feed.xml");
  const homeUrl = getSiteUrl("/");

  const itemsXml = posts
    .map((post) => {
      const postUrl = getSiteUrl(`/posts/${post.slug}/`);
      const summary = (post.excerpt || siteConfig.description)
        .replace(/\s+/g, " ")
        .trim();
      const categoriesXml = [post.category, ...post.tags]
        .filter(Boolean)
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join("\n");

      return [
        "    <item>",
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(postUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>`,
        `      <pubDate>${escapeXml(toRfc822Date(post.date))}</pubDate>`,
        `      <description>${escapeXml(summary)}</description>`,
        ...(categoriesXml ? [categoriesXml] : []),
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(siteConfig.title)}</title>`,
    `    <link>${escapeXml(homeUrl)}</link>`,
    `    <description>${escapeXml(siteConfig.description)}</description>`,
    "    <language>zh-CN</language>",
    `    <lastBuildDate>${escapeXml(toRfc822Date(latestModified))}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    ...(itemsXml ? [itemsXml] : []),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

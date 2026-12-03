/**
 * Color 手记（cBlog）文章发布前 SEO & GEO 确定性审查与评分引擎。
 * 零 Node/DOM 运行时依赖，供 Knowledge Workbench、本地 Admin CMS、Web 测试与 CLI 共用。
 */

export type SeoReviewMode = "editorial" | "lifestyle";
export type SeoDimensionStatus = "pass" | "warn" | "fail";
export type SeoGrade = "excellent" | "good" | "needs_work";

export interface PeerArticleCandidate {
  slug: string;
  title: string;
  route?: string;
  href?: string;
  categorySlug?: string | null;
  tags?: string[];
}

export interface ArticleSeoInput {
  title: string;
  slug?: string | null;
  excerpt?: string | null;
  body: string;
  categorySlug?: string | null;
  categoryName?: string | null;
  tags?: string[];
  date?: string | null;
  updatedAt?: string | null;
  coverImage?: string | null;
  peerPosts?: PeerArticleCandidate[];
}

export interface SeoDimensionScore {
  id:
    | "title"
    | "excerpt"
    | "slug"
    | "structure"
    | "depth_geo"
    | "internal_links"
    | "media_dates"
    | "voice_privacy";
  label: string;
  score: number;
  maxScore: number;
  status: SeoDimensionStatus;
  summary: string;
  suggestion?: string;
}

export interface SeoActionItem {
  priority: "high" | "medium" | "low";
  dimensionId: SeoDimensionScore["id"];
  title: string;
  detail: string;
}

export interface SuggestedInternalLink {
  slug: string;
  title: string;
  href: string;
  reason: string;
  markdownSnippet: string;
}

export interface ArticleSeoMetrics {
  titleLength: number;
  excerptLength: number;
  proseChars: number;
  leadParagraphChars: number;
  h1InBodyCount: number;
  h2Count: number;
  h3Count: number;
  internalLinkCount: number;
  externalLinkCount: number;
  weakAnchorCount: number;
  tableCount: number;
  codeBlockCount: number;
  unlabeledCodeBlockCount: number;
  mermaidCount: number;
  imageCount: number;
  missingAltImageCount: number;
}

export interface ArticleSeoReport {
  score: number;
  grade: SeoGrade;
  gradeLabel: string;
  mode: SeoReviewMode;
  metrics: ArticleSeoMetrics;
  dimensions: SeoDimensionScore[];
  priorityActions: SeoActionItem[];
  suggestedInternalLinks: SuggestedInternalLink[];
}

export const BANNED_VOICE_WORDS = [
  "精选",
  "交付",
  "洞察",
  "本期",
  "赋能",
  "闭环",
] as const;

const DIARY_SERIAL_TITLE_RE =
  /(?:学习笔记|读书笔记|阅读心得|学习记录|周记|随笔|学习)\s*[-—_#（(]?\s*(?:[0-9一二三四五六七八九十]+)\b/i;

const INTENT_CUE_RE =
  /(?:如何|怎么|为什么|排查|实践|架构|设计|迁移|优化|对比|拆解|指南|方案|避坑|治理|策略|实现|复盘|配置|缓存|时区|埋点|多市场|独立站|Shopify|Next\.js|React|TypeScript|SQLite|Postgres|Cloudflare|SEO|GEO|GTM|GA4|Liquid|Tailwind|Monorepo)/i;

const WEAK_ANCHOR_RE =
  /^(?:点击这里|点此|这里|链接|查看详情|详情|了解更多|原文|click\s*here|here|read\s*more|link)$/i;

const LOCAL_PATH_LEAK_RE =
  /(?:\/Users\/[A-Za-z0-9._-]+\/|\/home\/[A-Za-z0-9._-]+\/|[A-Za-z]:\\Users\\[A-Za-z0-9._-]+\\|https?:\/\/[a-z0-9.-]+\.local\b)/;

const DEFAULT_GENERIC_IMAGE_ALT_RE =
  /^(?:image|img|photo|screenshot|screen\s*shot|untitled|图片|截图|屏幕截图|未命名)(?:\.\w+)?$/i;

function resolveMode(
  categorySlug?: string | null,
  categoryName?: string | null,
): SeoReviewMode {
  const slug = (categorySlug ?? "").trim().toLowerCase();
  const name = (categoryName ?? "").trim();
  if (slug === "life" || name.includes("生活")) {
    return "lifestyle";
  }
  return "editorial";
}

function stripFencedCodeBlocks(markdown: string): {
  stripped: string;
  codeBlockCount: number;
  unlabeledCodeBlockCount: number;
  mermaidCount: number;
} {
  let codeBlockCount = 0;
  let unlabeledCodeBlockCount = 0;
  let mermaidCount = 0;

  const stripped = markdown.replace(
    /^```([^\r\n`]*)\r?\n[\s\S]*?^```\s*$/gm,
    (_match, infoString: string) => {
      const lang = (infoString || "").trim().split(/\s+/)[0] || "";
      codeBlockCount += 1;
      if (!lang) {
        unlabeledCodeBlockCount += 1;
      } else if (lang.toLowerCase() === "mermaid") {
        mermaidCount += 1;
      }
      return "\n";
    },
  );

  return {
    stripped,
    codeBlockCount,
    unlabeledCodeBlockCount,
    mermaidCount,
  };
}

function countMarkdownTables(proseMarkdown: string): number {
  const matches = proseMarkdown.match(
    /^\|[^\n]+\|\r?\n\|[\s:-]+(?:\|[\s:-]+)+\|/gm,
  );
  return matches ? matches.length : 0;
}

function extractLeadParagraphChars(proseMarkdown: string): number {
  const lines = proseMarkdown.split(/\r?\n/);
  const paragraphLines: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (paragraphLines.length > 0) break;
      continue;
    }
    if (/^(?:#{1,6}\s|\||!\[|>\s|[-*+]\s|\d+\.\s|---+$)/.test(line)) {
      if (paragraphLines.length > 0) break;
      continue;
    }
    paragraphLines.push(line);
  }

  return paragraphLines
    .join(" ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*`_~]/g, "")
    .trim().length;
}

function extractLinksAndImages(proseMarkdown: string): {
  internalLinks: Array<{ anchor: string; url: string }>;
  externalLinkCount: number;
  weakAnchorCount: number;
  imageCount: number;
  missingAltImageCount: number;
} {
  let imageCount = 0;
  let missingAltImageCount = 0;

  const withoutImages = proseMarkdown.replace(
    /!\[([^\]]*)\]\(([^)]+)\)/g,
    (_m, alt: string) => {
      imageCount += 1;
      const cleanAlt = alt.trim();
      if (!cleanAlt || DEFAULT_GENERIC_IMAGE_ALT_RE.test(cleanAlt)) {
        missingAltImageCount += 1;
      }
      return "";
    },
  );

  const withoutInlineCode = withoutImages.replace(/`[^`\n]+`/g, "");
  const internalLinks: Array<{ anchor: string; url: string }> = [];
  let externalLinkCount = 0;
  let weakAnchorCount = 0;

  for (const match of withoutInlineCode.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
    const anchor = match[1].trim();
    const rawTarget = match[2].trim().split(/\s+/)[0] || "";
    if (!rawTarget || rawTarget.startsWith("#")) continue;

    if (WEAK_ANCHOR_RE.test(anchor)) {
      weakAnchorCount += 1;
    }

    const isInternal =
      rawTarget.startsWith("/posts/") ||
      rawTarget.startsWith("/categories/") ||
      rawTarget.startsWith("/cBlog/posts/") ||
      rawTarget.startsWith("/cBlog/categories/") ||
      rawTarget.startsWith("/#note=") ||
      rawTarget.startsWith("https://lee-ng915.github.io/cBlog/") ||
      /^\.\.?\/(?!assets\/)/.test(rawTarget);

    if (isInternal) {
      internalLinks.push({ anchor, url: rawTarget });
    } else if (/^https?:\/\//i.test(rawTarget)) {
      externalLinkCount += 1;
    }
  }

  return {
    internalLinks,
    externalLinkCount,
    weakAnchorCount,
    imageCount,
    missingAltImageCount,
  };
}

function recommendInternalLinks(
  input: ArticleSeoInput,
  existingUrls: Set<string>,
): SuggestedInternalLink[] {
  const peers = input.peerPosts ?? [];
  if (peers.length === 0) return [];

  const selfSlug = (input.slug ?? "").trim();
  const selfTags = new Set(
    (input.tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean),
  );
  const titleTokens = input.title
    .toLowerCase()
    .split(/[\s·：:—\-/,，、()（）]+/)
    .filter((token) => token.length >= 2);

  const scored = peers
    .filter((peer) => {
      if (!peer.slug || peer.slug === selfSlug) return false;
      for (const url of existingUrls) {
        if (url.includes(peer.slug)) return false;
        if (peer.href && url.includes(peer.href)) return false;
      }
      return true;
    })
    .map((peer) => {
      let relevance = 0;
      const reasons: string[] = [];

      if (
        input.categorySlug &&
        peer.categorySlug &&
        input.categorySlug === peer.categorySlug
      ) {
        relevance += 4;
        reasons.push("同主题分类");
      }

      const sharedTags = (peer.tags ?? []).filter((tag) =>
        selfTags.has(tag.trim().toLowerCase()),
      );
      if (sharedTags.length > 0) {
        relevance += sharedTags.length * 3;
        reasons.push(`共享标签：${sharedTags.slice(0, 2).join("、")}`);
      }

      const peerTitleLower = peer.title.toLowerCase();
      const matchedTokens = titleTokens.filter((tok) =>
        peerTitleLower.includes(tok),
      );
      if (matchedTokens.length > 0) {
        relevance += matchedTokens.length * 2;
        if (reasons.length === 0) {
          reasons.push(`标题关联词：${matchedTokens[0]}`);
        }
      }

      const href =
        peer.href ||
        (peer.route
          ? `/${peer.route.replace(/^\/+/, "")}`
          : `/posts/${peer.slug}/`);
      return {
        peer,
        relevance,
        href,
        reason: reasons.join(" · ") || "站内相关手记",
      };
    })
    .filter((entry) => entry.relevance > 0)
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, 3);

  return scored.map(({ peer, href, reason }) => ({
    slug: peer.slug,
    title: peer.title,
    href,
    reason,
    markdownSnippet: `[${peer.title}](${href})`,
  }));
}

export function evaluateArticleSeo(input: ArticleSeoInput): ArticleSeoReport {
  const mode = resolveMode(input.categorySlug, input.categoryName);
  const title = (input.title ?? "").trim();
  const excerpt = (input.excerpt ?? "").trim();
  const slug = (input.slug ?? "").trim();
  const body = input.body ?? "";

  const {
    stripped: proseBody,
    codeBlockCount,
    unlabeledCodeBlockCount,
    mermaidCount,
  } = stripFencedCodeBlocks(body);

  const h1InBodyCount = (proseBody.match(/^#\s+\S+/gm) || []).length;
  const h2Count = (proseBody.match(/^##\s+\S+/gm) || []).length;
  const h3Count = (proseBody.match(/^###\s+\S+/gm) || []).length;
  const tableCount = countMarkdownTables(proseBody);
  const leadParagraphChars = extractLeadParagraphChars(proseBody);

  const plainProse = proseBody
    .replace(/^#{1,6}\s+.*$/gm, "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*`_>|~-]/g, "")
    .replace(/\s+/g, "");
  const proseChars = plainProse.length;

  const {
    internalLinks,
    externalLinkCount,
    weakAnchorCount,
    imageCount,
    missingAltImageCount,
  } = extractLinksAndImages(proseBody);

  const dimensions: SeoDimensionScore[] = [];
  const actions: SeoActionItem[] = [];

  // 1. 标题检索意图与长度（20 分）
  let titleScore = 20;
  const titleIssues: string[] = [];
  if (!title) {
    titleScore = 0;
    titleIssues.push("尚未填写文章标题");
  } else {
    if (title.length < 10) {
      titleScore -= 8;
      titleIssues.push(`标题仅 ${title.length} 字，过短难以覆盖具体长尾检索词`);
    } else if (title.length > 60) {
      titleScore -= 5;
      titleIssues.push(`标题 ${title.length} 字（超过 60 字），搜索结果可能被截断`);
    }

    if (mode === "editorial") {
      if (DIARY_SERIAL_TITLE_RE.test(title)) {
        titleScore -= 7;
        titleIssues.push("标题含“学习笔记1 / 心得”等个人编号视角，缺少读者检索词");
      }
      if (!INTENT_CUE_RE.test(title) && title.length < 18) {
        titleScore -= 5;
        titleIssues.push("标题缺少具体技术栈或业务场景痛点词");
      }
    }
  }
  titleScore = Math.max(0, titleScore);
  const titleSuggestion =
    titleScore < 20
      ? mode === "editorial"
        ? "建议采用「技术栈/独立站场景 + 解决的具体问题」句式（控制在 16–55 字，避免使用个人学习序号）。"
        : "建议将标题控制在 12–55 字，清晰传达这一篇记录的主题。"
      : undefined;
  dimensions.push({
    id: "title",
    label: "标题意图与长度",
    score: titleScore,
    maxScore: 20,
    status: titleScore >= 18 ? "pass" : titleScore >= 12 ? "warn" : "fail",
    summary:
      titleIssues[0] || `标题 ${title.length} 字，检索意图清晰`,
    suggestion: titleSuggestion,
  });
  if (titleSuggestion) {
    actions.push({
      priority: titleScore <= 10 ? "high" : "medium",
      dimensionId: "title",
      title: titleIssues[0] || "优化标题检索词",
      detail: titleSuggestion,
    });
  }

  // 2. 搜索摘要 Excerpt（15 分）
  let excerptScore = 15;
  let excerptSummary = `已填写 ${excerpt.length} 字搜索摘要`;
  let excerptSuggestion: string | undefined;
  if (!excerpt) {
    excerptScore = 3;
    excerptSummary = "未填写搜索摘要（发布时将回退截取正文首段）";
    excerptSuggestion =
      "建议在文章设置中手写 60–155 字搜索摘要，用 1–2 句话点明“解决什么实际问题 + 提供了什么方案/对比表”。";
  } else if (excerpt.length < 40) {
    excerptScore = 9;
    excerptSummary = `搜索摘要偏短（${excerpt.length} 字，建议 60–155 字）`;
    excerptSuggestion =
      "建议把摘要扩充到 60–155 字，补充适用场景或核心结论，提高 Google 搜索摘要点击率（CTR）。";
  } else if (excerpt.length > 160) {
    excerptScore = 11;
    excerptSummary = `搜索摘要偏长（${excerpt.length} 字，超过 160 字易被截断）`;
    excerptSuggestion =
      "建议精简搜索摘要至 155 字以内，把核心结论放在前半句。";
  }
  dimensions.push({
    id: "excerpt",
    label: "搜索摘要 Excerpt",
    score: excerptScore,
    maxScore: 15,
    status: excerptScore >= 13 ? "pass" : excerptScore >= 8 ? "warn" : "fail",
    summary: excerptSummary,
    suggestion: excerptSuggestion,
  });
  if (excerptSuggestion) {
    actions.push({
      priority: excerptScore <= 5 ? "high" : "medium",
      dimensionId: "excerpt",
      title: excerptSummary,
      detail: excerptSuggestion,
    });
  }

  // 3. URL Slug 规范（10 分）
  let slugScore = 10;
  let slugSummary = slug ? `Slug「${slug}」语义清晰` : "Slug 将由系统生成";
  let slugSuggestion: string | undefined;
  if (!slug) {
    slugScore = 7;
    slugSummary = "当前未显式指定 URL Slug";
  } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    slugScore = 3;
    slugSummary = `Slug「${slug}」含大写、中文或特殊字符`;
    slugSuggestion =
      "URL Slug 建议使用纯小写英文单词加连字符（如 nextjs-isr-redis-cache），创建发布后尽量不再改动。";
  } else if (/^(?:\d+|draft|test|untitled|post-\d+|note-\d+)$/.test(slug)) {
    slugScore = 4;
    slugSummary = `Slug「${slug}」缺少主题语义词`;
    slugSuggestion =
      "避免使用纯数字或临时占位词作为 Slug，建议用 3–6 个英文关键词概括核心主题。";
  } else if (slug.length > 68) {
    slugScore = 8;
    slugSummary = `Slug 偏长（${slug.length} 字符）`;
    slugSuggestion = "建议将 Slug 精简为 3–6 个核心英文词。";
  }
  dimensions.push({
    id: "slug",
    label: "URL Slug 规范",
    score: slugScore,
    maxScore: 10,
    status: slugScore >= 9 ? "pass" : slugScore >= 6 ? "warn" : "fail",
    summary: slugSummary,
    suggestion: slugSuggestion,
  });
  if (slugSuggestion) {
    actions.push({
      priority: slugScore <= 4 ? "high" : "low",
      dimensionId: "slug",
      title: slugSummary,
      detail: slugSuggestion,
    });
  }

  // 4. 标题层级与首屏导语结构（15 分）
  let structureScore = 15;
  const structureIssues: string[] = [];
  if (h1InBodyCount > 0) {
    structureScore -= 6;
    structureIssues.push(`正文出现了 ${h1InBodyCount} 个一级标题（# ），会与页面标题产生双 H1 冲突`);
  }
  const minH2 = mode === "lifestyle" ? 1 : 3;
  if (h2Count === 0) {
    structureScore -= mode === "lifestyle" ? 4 : 7;
    structureIssues.push("正文缺少二级标题（## ），无法生成文章目录与段落锚点");
  } else if (h2Count < minH2) {
    structureScore -= 3;
    structureIssues.push(`二级标题仅 ${h2Count} 个（技术/专题长文建议 >= 3 节）`);
  }
  if (leadParagraphChars < 35) {
    structureScore -= 3;
    structureIssues.push("首屏缺少开门见山的结论导语段");
  }
  structureScore = Math.max(0, structureScore);
  const structureSuggestion =
    structureScore < 15
      ? "正文请从二级标题（## ）开始分段（避免使用 # 一级标题），并在首屏前 150 字直接写出本文解决的问题与核心结论。"
      : undefined;
  dimensions.push({
    id: "structure",
    label: "目录层级与首屏结论",
    score: structureScore,
    maxScore: 15,
    status:
      structureScore >= 13 ? "pass" : structureScore >= 9 ? "warn" : "fail",
    summary:
      structureIssues[0] ||
      `${h2Count} 个二级标题${h3Count ? ` / ${h3Count} 个三级标题` : ""}，层级规范`,
    suggestion: structureSuggestion,
  });
  if (structureSuggestion) {
    actions.push({
      priority: h1InBodyCount > 0 || h2Count === 0 ? "high" : "medium",
      dimensionId: "structure",
      title: structureIssues[0] || "优化文章标题层级",
      detail: structureSuggestion,
    });
  }

  // 5. 一手深度与 GEO 可引用结构（15 分）
  let depthScore = 15;
  const depthIssues: string[] = [];
  if (mode === "lifestyle") {
    if (proseChars < 300) {
      depthScore = 9;
      depthIssues.push(`正文约 ${proseChars} 字，篇幅较短`);
    }
  } else {
    if (proseChars < 500) {
      depthScore -= 9;
      depthIssues.push(`去代码净正文仅 ${proseChars} 字，存在薄内容风险（建议 >= 1200 字）`);
    } else if (proseChars < 1200) {
      depthScore -= 4;
      depthIssues.push(`去代码净正文 ${proseChars} 字（深度技术文建议 >= 1200 字）`);
    }

    const structuredAssets = tableCount + codeBlockCount + mermaidCount;
    if (structuredAssets === 0) {
      depthScore -= 4;
      depthIssues.push("缺少对比表格、代码示例或 Mermaid 图等高可引用证据块");
    }
    if (unlabeledCodeBlockCount > 0) {
      depthScore -= 2;
      depthIssues.push(`有 ${unlabeledCodeBlockCount} 处代码块未标注语言（\`\`\`后建议注明 ts/bash 等）`);
    }
  }
  depthScore = Math.max(0, depthScore);
  const depthSuggestion =
    depthScore < 15
      ? mode === "lifestyle"
        ? "生活随笔可按自然节奏记录，适当补充具体场景细节即可。"
        : "建议补充真实排查背景、方案对比表格（Markdown Table）或标明语言的关键代码片段，提升 Google 精选摘要与 AI 搜索引用率。"
      : undefined;
  dimensions.push({
    id: "depth_geo",
    label: "内容深度与 GEO 可引用块",
    score: depthScore,
    maxScore: 15,
    status: depthScore >= 13 ? "pass" : depthScore >= 9 ? "warn" : "fail",
    summary:
      depthIssues[0] ||
      `净正文 ${proseChars} 字 · 表格 ${tableCount} / 代码 ${codeBlockCount} / 图表 ${mermaidCount}`,
    suggestion: depthSuggestion,
  });
  if (depthSuggestion && mode === "editorial") {
    actions.push({
      priority: depthScore <= 8 ? "high" : "medium",
      dimensionId: "depth_geo",
      title: depthIssues[0] || "增强一手证据与结构化对比表",
      detail: depthSuggestion,
    });
  }

  // 6. 站内主题内链网络（15 分）
  const internalLinkCount = internalLinks.length;
  let linkScore = 15;
  let linkSummary = `包含 ${internalLinkCount} 条站内关联内链`;
  let linkSuggestion: string | undefined;
  if (mode === "lifestyle") {
    if (internalLinkCount === 0) {
      linkScore = 12;
      linkSummary = "当前无站内内链（生活随笔可选）";
    }
  } else if (internalLinkCount === 0) {
    linkScore = 3;
    linkSummary = "正文站内内链为 0（孤岛文章，不利于爬虫串联抓取与权重传递）";
    linkSuggestion =
      "建议在正文中自然嵌入 2–3 条指向同主题历史文章或分类页的链接（使用描述性锚文本，避免写“点击这里”）。";
  } else if (internalLinkCount === 1) {
    linkScore = 10;
    linkSummary = "正文仅 1 条站内内链（建议补充至 2–3 条形成主题簇）";
    linkSuggestion =
      "建议再补充 1–2 条同主题上下游文章链接，增强专题聚合权重。";
  }
  if (weakAnchorCount > 0) {
    linkScore = Math.max(0, linkScore - 3);
    linkSummary += ` · 含 ${weakAnchorCount} 处弱锚文本`;
    linkSuggestion =
      (linkSuggestion ? `${linkSuggestion} ` : "") +
      "请将“点击这里 / 查看详情”替换为包含目标文章主题的语义化文字链接。";
  }
  dimensions.push({
    id: "internal_links",
    label: "站内内链与锚文本",
    score: linkScore,
    maxScore: 15,
    status: linkScore >= 13 ? "pass" : linkScore >= 9 ? "warn" : "fail",
    summary: linkSummary,
    suggestion: linkSuggestion,
  });
  if (linkSuggestion) {
    actions.push({
      priority: internalLinkCount === 0 && mode === "editorial" ? "high" : "medium",
      dimensionId: "internal_links",
      title: internalLinkCount === 0 ? "补充 2–3 条站内相关文章内链" : "优化内链数量与锚文本",
      detail: linkSuggestion,
    });
  }

  // 7. 图片 Alt 与发布时间一致性（5 分）
  let mediaScore = 5;
  const mediaIssues: string[] = [];
  if (missingAltImageCount > 0) {
    mediaScore -= 3;
    mediaIssues.push(`${missingAltImageCount}/${imageCount} 张图片缺少语义化 Alt 描述（如空白或默认“截图”）`);
  }
  if (input.date && input.updatedAt) {
    const pubMs = Date.parse(input.date);
    const updMs = Date.parse(input.updatedAt);
    if (Number.isFinite(pubMs) && Number.isFinite(updMs) && updMs < pubMs) {
      mediaScore -= 2;
      mediaIssues.push("更新时间早于发布日期（时间倒挂）");
    }
  }
  mediaScore = Math.max(0, mediaScore);
  const mediaSuggestion =
    mediaScore < 5
      ? "请为每张正文插图填写描述画面内容的 Alt 文本（如 ![多实例 Redis ISR 缓存读写流程](...)），并确保更新时间不早于发布日期。"
      : undefined;
  dimensions.push({
    id: "media_dates",
    label: "图片 Alt 与时间信号",
    score: mediaScore,
    maxScore: 5,
    status: mediaScore === 5 ? "pass" : mediaScore >= 3 ? "warn" : "fail",
    summary:
      mediaIssues[0] ||
      (imageCount > 0 ? `${imageCount} 张插图 Alt 均完整` : "时间信号正常"),
    suggestion: mediaSuggestion,
  });
  if (mediaSuggestion) {
    actions.push({
      priority: "low",
      dimensionId: "media_dates",
      title: mediaIssues[0] || "补齐图片 Alt 或修正时间",
      detail: mediaSuggestion,
    });
  }

  // 8. 品牌语调与隐私红线守卫（5 分）
  let voiceScore = 5;
  const voiceIssues: string[] = [];
  const combinedText = `${title}\n${excerpt}\n${proseBody}`;
  const hitBuzzwords = BANNED_VOICE_WORDS.filter((word) =>
    combinedText.includes(word),
  );
  if (hitBuzzwords.length > 0) {
    voiceScore -= 2;
    voiceIssues.push(`命中品牌禁用套话词：${hitBuzzwords.join("、")}`);
  }
  if (LOCAL_PATH_LEAK_RE.test(body)) {
    voiceScore -= 3;
    voiceIssues.push("检测到本机绝对路径或 .local 内部域名泄露风险");
  }
  voiceScore = Math.max(0, voiceScore);
  const voiceSuggestion =
    voiceScore < 5
      ? `${hitBuzzwords.length > 0 ? `请将套话词（${hitBuzzwords.join("、")}）替换为克制自然的平实表达（如“记录 / 整理 / 上线 / 跑通”）。` : ""}${LOCAL_PATH_LEAK_RE.test(body) ? "请将正文或代码中的本机绝对路径替换为相对路径或占位符。" : ""}`
      : undefined;
  dimensions.push({
    id: "voice_privacy",
    label: "品牌语调与隐私守卫",
    score: voiceScore,
    maxScore: 5,
    status: voiceScore === 5 ? "pass" : voiceScore >= 3 ? "warn" : "fail",
    summary: voiceIssues[0] || "符合克制书房语调且无隐私路径泄露",
    suggestion: voiceSuggestion,
  });
  if (voiceSuggestion) {
    actions.push({
      priority: LOCAL_PATH_LEAK_RE.test(body) ? "high" : "low",
      dimensionId: "voice_privacy",
      title: voiceIssues[0] || "修正品牌语调或隐私路径",
      detail: voiceSuggestion,
    });
  }

  const totalScore = dimensions.reduce((sum, item) => sum + item.score, 0);
  const grade: SeoGrade =
    totalScore >= 85 ? "excellent" : totalScore >= 70 ? "good" : "needs_work";
  const gradeLabel =
    grade === "excellent"
      ? "优秀 · 发布就绪"
      : grade === "good"
        ? "良好 · 可发布（有提升空间）"
        : "待优化 · 建议完善关键项后再发";

  const priorityRank = { high: 0, medium: 1, low: 2 } as const;
  actions.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  const suggestedInternalLinks =
    internalLinkCount < 3
      ? recommendInternalLinks(
          input,
          new Set(internalLinks.map((item) => item.url)),
        )
      : [];

  return {
    score: totalScore,
    grade,
    gradeLabel,
    mode,
    metrics: {
      titleLength: title.length,
      excerptLength: excerpt.length,
      proseChars,
      leadParagraphChars,
      h1InBodyCount,
      h2Count,
      h3Count,
      internalLinkCount,
      externalLinkCount,
      weakAnchorCount,
      tableCount,
      codeBlockCount,
      unlabeledCodeBlockCount,
      mermaidCount,
      imageCount,
      missingAltImageCount,
    },
    dimensions,
    priorityActions: actions,
    suggestedInternalLinks,
  };
}

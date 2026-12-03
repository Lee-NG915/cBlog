#!/usr/bin/env tsx
/**
 * Color 手记（cBlog）文章发布前 SEO & GEO 自动/手动审查 CLI。
 *
 * 用法：
 *   pnpm seo:check                          # 自动检测 Git 工作区新增/修改的文章；若无变更则审查最新 5 篇已发布文章
 *   pnpm seo:check --slug <article-slug>    # 指定文章 slug 审查
 *   pnpm seo:check --file <path/to/md>      # 审查任意本地 Markdown 草稿文件
 *   pnpm seo:check --all                    # 扫描全部已发布文章并按得分升序排列
 *   pnpm seo:check --json                   # 输出结构化 JSON（供 Agent Skill 调用）
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import {
  evaluateArticleSeo,
  type ArticleSeoReport,
  type PeerArticleCandidate,
} from "../packages/ui/src/seo-review";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const postsRoot = path.join(repoRoot, "content", "posts");

interface ParsedLocalPost {
  filePath: string;
  relPath: string;
  slug: string;
  title: string;
  excerpt: string;
  categorySlug: string;
  tags: string[];
  date?: string;
  updatedAt?: string;
  status: string;
  body: string;
}

function walkMarkdownFiles(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkMarkdownFiles(full, acc);
    } else if (entry.name === "index.md") {
      acc.push(full);
    }
  }
  return acc;
}

function parseMarkdownPost(fullPath: string): ParsedLocalPost {
  const raw = fs.readFileSync(fullPath, "utf8");
  const parsed = matter(raw);
  const data = parsed.data as Record<string, unknown>;
  const relPath = path.relative(repoRoot, fullPath).split(path.sep).join("/");
  const fallbackSlug = path.basename(path.dirname(fullPath));

  const tags = Array.isArray(data.tags)
    ? data.tags.map((item) => String(item).trim()).filter(Boolean)
    : [];

  return {
    filePath: fullPath,
    relPath,
    slug: typeof data.slug === "string" && data.slug.trim() ? data.slug.trim() : fallbackSlug,
    title: typeof data.title === "string" ? data.title.trim() : fallbackSlug,
    excerpt: typeof data.excerpt === "string" ? data.excerpt.trim() : "",
    categorySlug:
      typeof data.category === "string" && data.category.trim()
        ? data.category.trim()
        : relPath.split("/")[2] || "technical",
    tags,
    date: data.date ? String(data.date) : undefined,
    updatedAt: data.updatedAt ? String(data.updatedAt) : undefined,
    status: typeof data.status === "string" ? data.status.trim() : "published",
    body: parsed.content || "",
  };
}

function detectChangedPostFiles(): string[] {
  try {
    const out = execFileSync(
      "git",
      ["-C", repoRoot, "status", "--porcelain", "--", "content/posts"],
      { encoding: "utf8" },
    );
    const files = new Set<string>();
    for (const line of out.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const status = line.slice(0, 2);
      if (status.includes("D")) continue;
      const rawPath = line.slice(3).trim().replace(/^"|"$/g, "");
      const abs = path.join(repoRoot, rawPath);
      if (abs.endsWith("index.md") && fs.existsSync(abs)) {
        files.add(abs);
      } else if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) {
        for (const md of walkMarkdownFiles(abs)) files.add(md);
      }
    }
    return Array.from(files);
  } catch {
    return [];
  }
}

function parseArgs(argv: string[]) {
  let slug = "";
  let file = "";
  let all = false;
  let json = false;
  let strict = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--slug" && argv[i + 1]) {
      slug = argv[++i];
    } else if (arg === "--file" && argv[i + 1]) {
      file = argv[++i];
    } else if (arg === "--all") {
      all = true;
    } else if (arg === "--json") {
      json = true;
    } else if (arg === "--strict") {
      strict = true;
    }
  }
  return { slug, file, all, json, strict };
}

function formatStatusIcon(status: "pass" | "warn" | "fail"): string {
  if (status === "pass") return "✓";
  if (status === "warn") return "△";
  return "✗";
}

function printHumanReport(
  post: ParsedLocalPost,
  report: ArticleSeoReport,
): void {
  const badge =
    report.grade === "excellent"
      ? "🟢"
      : report.grade === "good"
        ? "🟡"
        : "🔴";

  console.log(
    `\n${badge} [${report.score}/100] ${post.title} (${post.slug}) — ${report.gradeLabel}`,
  );
  console.log(
    `   路径: ${post.relPath} · 分类: ${post.categorySlug} · 状态: ${post.status}`,
  );
  for (const dim of report.dimensions) {
    console.log(
      `   ${formatStatusIcon(dim.status)} ${dim.label.padEnd(12, " ")} ${String(dim.score).padStart(2, " ")}/${dim.maxScore}  ${dim.summary}`,
    );
  }
  if (report.priorityActions.length > 0) {
    console.log("   优先优化建议：");
    for (const action of report.priorityActions.slice(0, 4)) {
      const pLabel =
        action.priority === "high"
          ? "[高优]"
          : action.priority === "medium"
            ? "[建议]"
            : "[细节]";
      console.log(`     - ${pLabel} ${action.title}：${action.detail}`);
    }
  }
  if (report.suggestedInternalLinks.length > 0) {
    console.log("   推荐挂载的站内关联内链：");
    for (const link of report.suggestedInternalLinks) {
      console.log(`     - ${link.markdownSnippet} （${link.reason}）`);
    }
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const allPostFiles = walkMarkdownFiles(postsRoot);
  const allPosts = allPostFiles.map(parseMarkdownPost);
  const publishedPeers: PeerArticleCandidate[] = allPosts
    .filter((item) => item.status === "published")
    .map((item) => ({
      slug: item.slug,
      title: item.title,
      categorySlug: item.categorySlug,
      tags: item.tags,
    }));

  let targets: ParsedLocalPost[] = [];
  let triggerSource = "changed";

  if (args.file) {
    const absFile = path.resolve(process.cwd(), args.file);
    if (!fs.existsSync(absFile)) {
      console.error(`未找到指定文件: ${args.file}`);
      process.exit(1);
    }
    targets = [parseMarkdownPost(absFile)];
    triggerSource = "file";
  } else if (args.slug) {
    const matched = allPosts.find((item) => item.slug === args.slug);
    if (!matched) {
      console.error(`未找到 slug="${args.slug}" 的文章`);
      process.exit(1);
    }
    targets = [matched];
    triggerSource = "slug";
  } else if (args.all) {
    targets = allPosts.filter((item) => item.status !== "archived");
    triggerSource = "all";
  } else {
    const changedFiles = detectChangedPostFiles();
    if (changedFiles.length > 0) {
      targets = changedFiles.map(parseMarkdownPost);
      triggerSource = "git-changed";
    } else {
      targets = allPosts
        .filter((item) => item.status === "published")
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
        .slice(0, 5);
      triggerSource = "recent-5";
    }
  }

  const evaluated = targets.map((post) => ({
    post,
    report: evaluateArticleSeo({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      body: post.body,
      categorySlug: post.categorySlug,
      tags: post.tags,
      date: post.date,
      updatedAt: post.updatedAt,
      peerPosts: publishedPeers,
    }),
  }));

  if (args.all) {
    evaluated.sort((a, b) => a.report.score - b.report.score);
  }

  if (args.json) {
    console.log(
      JSON.stringify(
        {
          triggerSource,
          count: evaluated.length,
          averageScore: evaluated.length
            ? Math.round(
                evaluated.reduce((s, x) => s + x.report.score, 0) /
                  evaluated.length,
              )
            : 0,
          items: evaluated.map(({ post, report }) => ({
            slug: post.slug,
            title: post.title,
            path: post.relPath,
            category: post.categorySlug,
            status: post.status,
            ...report,
          })),
        },
        null,
        2,
      ),
    );
  } else {
    console.log(
      `=== Color 手记 · 文章 SEO & GEO 审查（模式：${triggerSource}，共 ${evaluated.length} 篇）===`,
    );
    for (const { post, report } of evaluated) {
      printHumanReport(post, report);
    }
    if (evaluated.length > 1) {
      const avg = Math.round(
        evaluated.reduce((s, x) => s + x.report.score, 0) / evaluated.length,
      );
      console.log(`\n平均得分：${avg}/100`);
    }
  }

  if (args.strict && evaluated.some((item) => item.report.score < 70)) {
    process.exit(2);
  }
}

main();

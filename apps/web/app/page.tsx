import type { Metadata } from "next";
import Link from "next/link";
import FeaturedPost from "@/components/FeaturedPost";
import InfinitePostList from "@/components/InfinitePostList";
import {
  publicationDate,
  resolveValidModifiedDate,
} from "@/lib/publication-date";
import {
  getAllCategories,
  getAllPosts,
  getPostStats,
  toPostSummary,
  type Post,
} from "@/lib/content";
import {
  buildAuthorPersonJsonLd,
  buildWebSiteJsonLd,
  getWebsiteEntityId,
  serializeJsonLd,
} from "@/lib/seo-jsonld";
import {
  getSiteUrl,
  profile,
  siteConfig,
} from "@/lib/site";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const FALLBACK_FEATURED_SLUGS = [
  "storefront-monorepo-architecture",
  "nextjs-isr-redis-shared-cache",
  "design-system-cdd-practice",
  "observability-platform-harness",
  "ecommerce-architecture-redesign",
  "edge-middleware-auth-design",
];

function selectFeaturedPosts(posts: Post[]): Post[] {
  if (posts.length === 0) return [];
  const chosen: Post[] = [];
  const seen = new Set<string>();

  for (const post of posts) {
    if (post.featured && !seen.has(post.slug)) {
      chosen.push(post);
      seen.add(post.slug);
      if (chosen.length >= 3) return chosen;
    }
  }

  for (const slug of FALLBACK_FEATURED_SLUGS) {
    const match = posts.find((p) => p.slug === slug);
    if (match && !seen.has(match.slug)) {
      chosen.push(match);
      seen.add(match.slug);
      if (chosen.length >= 3) return chosen;
    }
  }

  for (const post of posts) {
    if (!seen.has(post.slug)) {
      chosen.push(post);
      seen.add(post.slug);
      if (chosen.length >= 3) return chosen;
    }
  }

  return chosen;
}

export default async function Home() {
  const posts = await getAllPosts();
  const categories = await getAllCategories();
  const activeCategories = categories.filter((category) => category.count > 0);
  const stats = await getPostStats();

  const featuredSelection = selectFeaturedPosts(posts);
  const primaryFeatured = featuredSelection[0];
  const secondaryFeatured = featuredSelection.slice(1, 3);
  const listPosts = posts
    .filter((post) => post.slug !== primaryFeatured?.slug)
    .map(toPostSummary);

  const websiteJsonLd = buildWebSiteJsonLd();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${getSiteUrl("/")}#blog`,
    name: siteConfig.title,
    description: siteConfig.description,
    url: getSiteUrl("/"),
    inLanguage: "zh-CN",
    isPartOf: {
      "@id": getWebsiteEntityId(),
    },
    author: buildAuthorPersonJsonLd(),
    blogPost: posts.slice(0, 10).map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt || siteConfig.description,
      url: getSiteUrl(`/posts/${post.slug}/`),
      datePublished: post.date || undefined,
      dateModified: resolveValidModifiedDate(post.date, post.updatedAt),
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(websiteJsonLd),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />
      <div className="space-y-12 sm:space-y-16">
        <section className="grid gap-6 pt-2 lg:grid-cols-[minmax(0,1fr)_330px]">
          <div className="home-hero editorial-card relative overflow-hidden p-7 sm:p-10 lg:p-12">
            <div
              aria-hidden="true"
              className="home-hero-paper pointer-events-none absolute -right-20 -top-16 h-56 w-56 rotate-12 border border-line-light opacity-60 dark:border-line-dark"
            />
            <p className="home-hero-label editorial-label">
              独立站开发 · 页面体验 · AI 工作流
            </p>
            <h1 className="home-hero-title mt-7 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-normal text-ink dark:text-gray-50 sm:text-5xl lg:text-6xl">
              {siteConfig.title}
            </h1>
            <p className="home-hero-description mt-5 max-w-2xl font-sans text-base leading-8 text-ink-muted dark:text-gray-300 sm:text-lg">
              你好，我是 Color。这里记录平时做 Shopify 定制、站点重构和 AI 工具提效时留下的实操笔记，偶尔也记一点日常学习与生活。
            </p>
            <div className="home-hero-actions mt-8 flex flex-wrap gap-3">
              <Link
                href={
                  primaryFeatured
                    ? `/posts/${primaryFeatured.slug}`
                    : "/categories"
                }
                className="rounded-full bg-primary-700 px-5 py-2.5 font-sans text-sm font-semibold text-white shadow-editorial-sm transition hover:bg-primary-800 dark:bg-primary-200 dark:text-gray-950 dark:hover:bg-primary-100"
              >
                先读这一篇
              </Link>
              <Link
                href="/about"
                className="rounded-full border border-line-light bg-surface-light px-5 py-2.5 font-sans text-sm font-semibold text-ink transition hover:border-primary-300 hover:text-primary-800 dark:border-line-dark dark:bg-surface-dark dark:text-gray-200 dark:hover:border-primary-700 dark:hover:text-primary-200"
              >
                关于 Color
              </Link>
            </div>
          </div>

          <aside className="home-hero-overview editorial-card flex flex-col justify-between p-5 sm:p-6 lg:p-7">
            <div>
              <p className="editorial-label">小站概览</p>
              <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4 lg:mt-5 lg:grid-cols-2 lg:gap-y-5">
                <div>
                  <p className="font-sans text-xs text-ink-soft dark:text-gray-400">
                    公开文章
                  </p>
                  <p className="mt-1.5 font-sans text-2xl font-semibold tabular-nums text-ink dark:text-gray-100 lg:text-3xl">
                    {stats.published}
                  </p>
                </div>
                <div>
                  <p className="font-sans text-xs text-ink-soft dark:text-gray-400">
                    文章主题
                  </p>
                  <p className="mt-1.5 font-sans text-2xl font-semibold tabular-nums text-ink dark:text-gray-100 lg:text-3xl">
                    {activeCategories.length}
                  </p>
                </div>
                <div>
                  <p className="font-sans text-xs text-ink-soft dark:text-gray-400">
                    标签
                  </p>
                  <p className="mt-1.5 font-sans text-2xl font-semibold tabular-nums text-ink dark:text-gray-100 lg:text-3xl">
                    {stats.tags.length}
                  </p>
                </div>
                <div>
                  <p className="font-sans text-xs text-ink-soft dark:text-gray-400">
                    阅读分钟
                  </p>
                  <p className="mt-1.5 font-sans text-2xl font-semibold tabular-nums text-ink dark:text-gray-100 lg:text-3xl">
                    {stats.readingMinutes}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2 border-t border-line-light pt-5 dark:border-line-dark">
              <p className="font-sans text-xs font-medium text-ink-soft dark:text-gray-400">
                顺手做的项目
              </p>
              <div className="flex flex-col gap-1.5">
                {profile.sites.slice(0, 2).map((site) => (
                  <a
                    key={site.url}
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between rounded-md px-2.5 py-1.5 font-sans text-xs font-medium text-ink-muted transition hover:bg-primary-50 hover:text-primary-800 dark:text-gray-300 dark:hover:bg-primary-900/30 dark:hover:text-primary-200"
                  >
                    <span className="truncate">{site.name}</span>
                    <span aria-hidden="true" className="shrink-0 pl-2">
                      ↗
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </aside>
        </section>

        {/* 常写的内容方向 */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="editorial-label">常写的话题</p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-normal text-ink dark:text-gray-50 sm:text-3xl">
                平时主要记录这三类事
              </h2>
            </div>
            <Link
              href="/about"
              className="font-sans text-sm font-semibold text-primary-700 transition hover:text-primary-800 dark:text-primary-300 dark:hover:text-primary-200"
            >
              关于我与过往项目 →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {profile.contentSeries.map((series) => (
              <div key={series.code} className="editorial-card flex flex-col p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-primary-50 px-2.5 py-0.5 font-sans text-xs font-semibold text-primary-800 dark:bg-primary-900/40 dark:text-primary-200">
                    {series.code}
                  </span>
                  <span className="font-sans text-xs text-ink-soft dark:text-gray-400">
                    {series.format}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-ink dark:text-gray-100">
                  {series.title}
                </h3>
                <p className="mt-2 font-sans text-sm leading-6 text-ink-muted dark:text-gray-300">
                  {series.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 置顶手记 */}
        {primaryFeatured && (
          <section className="space-y-6">
            <div className="flex items-end justify-between">
              <div>
                <p className="editorial-label">置顶手记</p>
                <h2 className="mt-2 font-display text-2xl font-semibold tracking-normal text-ink dark:text-gray-50 sm:text-3xl">
                  可以先翻翻这几篇
                </h2>
              </div>
            </div>
            <FeaturedPost post={primaryFeatured} />
            {secondaryFeatured.length > 0 && (
              <div className="grid gap-4 md:grid-cols-2">
                {secondaryFeatured.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/posts/${item.slug}`}
                    className="group editorial-card flex flex-col justify-between p-6 transition hover:border-primary-300 dark:hover:border-primary-700"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-xs">
                        <span className="rounded-full bg-primary-50 px-3 py-1 font-semibold text-primary-800 dark:bg-primary-900/40 dark:text-primary-200">
                          {item.category}
                        </span>
                        <time className="text-ink-soft dark:text-gray-400">
                          {item.date && publicationDate(item.date)}
                        </time>
                      </div>
                      <h3 className="mt-3 font-display text-xl font-semibold leading-snug text-ink transition group-hover:text-primary-800 dark:text-gray-100 dark:group-hover:text-primary-200">
                        {item.title}
                      </h3>
                      {item.excerpt && (
                        <p className="mt-2.5 line-clamp-2 font-sans text-sm leading-6 text-ink-muted dark:text-gray-300">
                          {item.excerpt}
                        </p>
                      )}
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-line-light pt-4 font-sans text-xs text-ink-soft dark:border-line-dark dark:text-gray-400">
                      <span>{item.readingTime || 1} 分钟阅读</span>
                      <span className="font-semibold text-primary-700 group-hover:text-primary-800 dark:text-primary-300">
                        阅读全文 →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 全部手记与主题筛选 */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="editorial-label">最近更新</p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-normal text-ink dark:text-gray-50 sm:text-3xl">
                全部手记
              </h2>
            </div>
            <Link
              href="/categories"
              className="font-sans text-sm font-semibold text-ink-muted transition hover:text-primary-800 dark:text-gray-400 dark:hover:text-primary-200"
            >
              按主题浏览 →
            </Link>
          </div>

          <nav aria-label="主题快捷入口" className="flex flex-wrap gap-2 font-sans">
            <Link
              href="/"
              className="rounded-full bg-primary-50 px-4 py-2 text-sm font-semibold text-primary-800 ring-1 ring-primary-100 dark:bg-primary-900/40 dark:text-primary-200 dark:ring-primary-800"
            >
              全部
            </Link>
            {activeCategories.map((category) => (
              <Link
                key={category.slug}
                href={`/categories/${category.slug}`}
                className="rounded-full border border-line-light bg-surface-light px-4 py-2 text-sm text-ink-muted transition hover:border-primary-300 hover:text-primary-800 dark:border-line-dark dark:bg-surface-dark dark:text-gray-300 dark:hover:border-primary-700 dark:hover:text-primary-200"
              >
                {category.name}
              </Link>
            ))}
          </nav>

          {posts.length === 0 ? (
            <div className="editorial-card py-16 text-center">
              <p className="font-sans text-lg text-ink-muted dark:text-gray-400">
                还没有公开文章。
              </p>
              <p className="mt-2 font-sans text-sm text-ink-soft dark:text-gray-400">
                新的记录还在整理中，欢迎稍后再来翻翻。
              </p>
            </div>
          ) : (
            <InfinitePostList posts={listPosts} />
          )}
        </section>
      </div>
    </>
  );
}

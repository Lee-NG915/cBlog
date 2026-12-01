import { distinctExcerpt, readingHtml } from "@/lib/content-display";
import type { Metadata } from "next";
import Link from "next/link";
import ArticleDate from "@/components/ArticleDate";
import ArticleEnhancer from "@/components/ArticleEnhancer";
import AuthorBioCard from "@/components/AuthorBioCard";
import BackButton from "@/components/BackButton";
import DraftBadge from "@/components/DraftBadge";
import KnowledgeGraphExplorer from "@/components/KnowledgeGraphExplorerLazy";
import MermaidEnhancer from "@/components/MermaidEnhancer";
import PostReadingProgress from "@/components/PostReadingProgress";
import PostTableOfContents from "@/components/PostTableOfContents";
import {
  docAssetBase,
  getAllCategories,
  getAllPosts,
  getPostBySlug,
  getAllPostSlugs,
  getPostHeadings,
  isDraftPreviewEnabled,
  markdownToHtml,
} from "@/lib/content";
import { notFound } from "next/navigation";
import { decodePathSegment } from "@/lib/utils";
import {
  resolveExplicitEditedDate,
  resolveValidModifiedDate,
} from "@/lib/publication-date";
import {
  buildAuthorPersonJsonLd,
  buildBreadcrumbJsonLd,
  getWebsiteEntityId,
  serializeJsonLd,
} from "@/lib/seo-jsonld";
import {
  getSeoImageUrl,
  getSiteUrl,
  siteConfig,
} from "@/lib/site";

interface PostPageProps {
  params: {
    slug: string;
  };
}

export async function generateStaticParams() {
  const slugs = await getAllPostSlugs();
  if (!slugs.length) return [{ slug: "__empty__" }];
  return slugs.map((slug) => ({
    slug: encodeURIComponent(slug),
  }));
}

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const slug = decodePathSegment(params.slug);
  const post = await getPostBySlug(slug);

  if (!post) {
    return {
      title: "文章不存在",
    };
  }

  const canonicalPath = `/posts/${post.slug}/`;
  const description = post.excerpt || siteConfig.description;
  const image = getSeoImageUrl(post.coverImage);

  return {
    title: post.status === "draft" ? `（草稿）${post.title}` : post.title,
    description,
    ...(post.status === "draft"
      ? { robots: { index: false, follow: false } }
      : {}),
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "article",
      url: canonicalPath,
      siteName: siteConfig.title,
      title: post.title,
      description,
      locale: "zh_CN",
      publishedTime: post.date || undefined,
      modifiedTime: resolveValidModifiedDate(post.date, post.updatedAt),
      authors: [siteConfig.author],
      tags: post.tags,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: [image],
    },
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const slug = decodePathSegment(params.slug);
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const excerpt = distinctExcerpt(post.content, post.excerpt);
  const headings = getPostHeadings(post.content);
  const content = await markdownToHtml(
    post.content,
    headings,
    docAssetBase(post.filePath),
  );
  const hasMermaidDiagrams = content.includes("mermaid-diagram");
  const showKnowledgeGraph = post.slug === "ecommerce-knowledge-map";
  const categories = await getAllCategories();
  const allPosts = await getAllPosts();
  const sameCategoryPosts = allPosts.filter(
    (item) => item.categorySlug === post.categorySlug,
  );
  const currentCategoryIndex = sameCategoryPosts.findIndex(
    (item) => item.slug === post.slug,
  );
  const neighbors = [
    {
      post:
        currentCategoryIndex > 0
          ? sameCategoryPosts[currentCategoryIndex - 1]
          : undefined,
      label: "同主题上一篇",
    },
    {
      post:
        currentCategoryIndex >= 0
          ? sameCategoryPosts[currentCategoryIndex + 1]
          : undefined,
      label: "同主题下一篇",
    },
  ];
  const sidebarCategories = categories
    .filter((category) => category.slug === post.categorySlug)
    .map((category) => ({
      ...category,
      posts: sameCategoryPosts
        .filter((categoryPost) => categoryPost.slug !== post.slug)
        .slice(0, 4),
    }));
  const canonicalUrl = getSiteUrl(`/posts/${post.slug}/`);
  const image = getSeoImageUrl(post.coverImage);
  const authorEntity = buildAuthorPersonJsonLd();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt || siteConfig.description,
    image: getSiteUrl(image),
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    inLanguage: "zh-CN",
    datePublished: post.date || undefined,
    dateModified: resolveValidModifiedDate(post.date, post.updatedAt),
    author: authorEntity,
    publisher: authorEntity,
    isPartOf: {
      "@id": getWebsiteEntityId(),
    },
    articleSection: post.category,
    keywords: post.tags.join(", "),
  };
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "首页", path: "/" },
    { name: post.category, path: `/categories/${post.categorySlug}/` },
    { name: post.title, path: `/posts/${post.slug}/` },
  ]);

  return (
    <>
      <PostReadingProgress />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbJsonLd),
        }}
      />
      <article className="min-w-0">
        <div>
          <BackButton href="/" label="返回首页" />
        </div>

        {post.status === "draft" && isDraftPreviewEnabled() && (
          <div className="mb-6 rounded-lg border border-amber-300/70 bg-amber-50/90 px-4 py-3 font-sans text-sm leading-7 text-amber-950 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-100">
            本地预览：此文为草稿，只会出现在开发环境，不会部署到线上。
          </div>
        )}

        <header className="mb-8 pb-2 sm:mb-10 sm:pb-4">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <Link
              href={`/categories/${post.categorySlug}`}
              className="shrink-0 whitespace-nowrap rounded-full bg-primary-50 px-4 py-2 font-sans text-sm font-semibold tabular-nums text-primary-800 transition hover:bg-primary-100 dark:bg-primary-900/40 dark:text-primary-200 dark:hover:bg-primary-900/60"
            >
              {post.category}
            </Link>
            {post.status === "draft" && <DraftBadge />}
            <span className="font-sans text-sm text-ink-muted dark:text-gray-400">
              {post.readingTime || 1} 分钟阅读
            </span>
          </div>

          <h1 className="article-title text-ink dark:text-gray-50">
            {post.title}
          </h1>

          {excerpt && (
            <p className="mt-6 max-w-4xl break-words font-sans text-base leading-8 text-ink-muted dark:text-gray-300 sm:text-lg">
              {excerpt}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <ArticleDate value={post.date} />
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-line-light bg-surface-light px-3 py-1 font-sans text-xs text-ink-muted dark:border-line-dark dark:bg-surface-dark dark:text-gray-400"
              >
                {tag}
              </span>
            ))}
          </div>
        </header>

        <div
          className={
            showKnowledgeGraph
              ? "min-w-0 space-y-10"
              : "grid min-w-0 gap-10 lg:grid-cols-[minmax(0,760px)_300px] xl:gap-12"
          }
        >
          <div className="min-w-0 space-y-6">
            {headings.length > 0 && (
              <details className="mobile-toc">
                <summary>文章目录 · {headings.length} 节</summary>
                <PostTableOfContents headings={headings} />
              </details>
            )}
            {showKnowledgeGraph && headings.length > 0 && (
              <div className="max-w-3xl">
                <PostTableOfContents headings={headings} title="阅读地图" />
              </div>
            )}

            {showKnowledgeGraph && (
              <div>
                <KnowledgeGraphExplorer />
              </div>
            )}
            <div
              className={`prose -mx-4 min-w-0 border-y border-line-light bg-surface-light px-4 py-6 shadow-none dark:border-line-dark dark:bg-surface-dark sm:mx-0 sm:rounded-lg sm:border sm:p-8 sm:shadow-editorial ${
                showKnowledgeGraph ? "lg:p-10" : "lg:p-9"
              }`}
              data-post-body
              dangerouslySetInnerHTML={{
                __html: readingHtml(content),
              }}
            />
            <ArticleDate
              value={resolveExplicitEditedDate(post.date, post.updatedAt)}
              edited
            />
            <ArticleEnhancer />
            {hasMermaidDiagrams && <MermaidEnhancer />}

            {neighbors.some((item) => item.post) && (
              <nav aria-label="同主题前后篇" className="grid gap-3 sm:grid-cols-2">
                {neighbors.map(
                  ({ post: neighbor, label }) =>
                    neighbor && (
                      <Link
                        key={label}
                        href={`/posts/${neighbor.slug}`}
                        className="editorial-card p-5 transition hover:border-primary-300 dark:hover:border-primary-700"
                      >
                        <span className="block font-sans text-xs text-ink-soft dark:text-gray-400">
                          {label}
                        </span>
                        <span className="mt-2 block font-display text-base font-semibold text-ink dark:text-gray-100">
                          {neighbor.title}
                        </span>
                      </Link>
                    ),
                )}
              </nav>
            )}

            <AuthorBioCard />
          </div>

          {!showKnowledgeGraph && (
            <aside className="hidden min-w-0 lg:block">
              <div className="sticky top-24 max-h-[calc(100vh-7rem)] space-y-6 overflow-y-auto pr-1">
                {headings.length > 0 && (
                  <PostTableOfContents headings={headings} title="文章目录" />
                )}

                <div className="rounded-lg border border-line-light bg-surface-light p-6 shadow-editorial dark:border-line-dark dark:bg-surface-dark">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-sans text-xs font-semibold tracking-normal text-primary-700 dark:text-primary-300">
                      同主题继续
                    </p>
                    <Link
                      href="/categories"
                      className="font-sans text-xs font-medium text-ink-soft transition hover:text-primary-800 dark:text-gray-400 dark:hover:text-primary-200"
                    >
                      全部
                    </Link>
                  </div>

                  <div className="mt-5 space-y-6">
                    {sidebarCategories.map((category) => (
                      <section
                        key={category.slug}
                        className="border-t border-line-light pt-5 first:border-t-0 first:pt-0 dark:border-line-dark"
                      >
                        <Link
                          href={`/categories/${category.slug}`}
                          className="group flex items-center justify-between gap-3"
                        >
                          <span className="font-sans text-sm font-semibold text-ink transition group-hover:text-primary-800 dark:text-gray-100 dark:group-hover:text-primary-200">
                            {category.name}
                          </span>
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-primary-50 px-2.5 py-1 font-sans text-xs font-medium tabular-nums text-primary-800 dark:bg-primary-900/40 dark:text-primary-200">
                            {category.count}
                          </span>
                        </Link>

                        <div className="mt-3 space-y-2">
                          {category.posts.length === 0 ? (
                            <p className="font-sans text-xs leading-5 text-ink-soft dark:text-gray-400">
                              暂无文章
                            </p>
                          ) : (
                            category.posts.map((categoryPost) => {
                              const isCurrentPost =
                                categoryPost.slug === post.slug;

                              return (
                                <Link
                                  key={categoryPost.slug}
                                  href={`/posts/${categoryPost.slug}`}
                                  aria-current={
                                    isCurrentPost ? "page" : undefined
                                  }
                                  className={`block rounded-md px-3 py-2 font-sans text-sm leading-5 transition ${
                                    isCurrentPost
                                      ? "bg-primary-50 font-medium text-primary-800 dark:bg-primary-900/40 dark:text-primary-200"
                                      : "text-ink-muted hover:bg-background-light hover:text-primary-800 dark:text-gray-400 dark:hover:bg-background-dark dark:hover:text-primary-200"
                                  }`}
                                >
                                  <span className="line-clamp-2">
                                    {categoryPost.title}
                                  </span>
                                </Link>
                              );
                            })
                          )}
                        </div>
                      </section>
                    ))}
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      </article>
    </>
  );
}

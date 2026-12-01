import type { Metadata } from "next";
import Link from "next/link";
import SocialLinks from "@/components/SocialLinks";
import { getAllCategories, getPostStats } from "@/lib/content";
import { getSiteUrl, profile, siteConfig } from "@/lib/site";

const description =
  "认识李东海（Color）：出海独立站全栈开发，专注多市场前端架构、品牌设计系统 1:1 落地、GA4/GTM 埋点治理与 AI 工程工作流。";

export const metadata: Metadata = {
  title: "关于",
  description,
  alternates: {
    canonical: "/about/",
  },
  openGraph: {
    type: "profile",
    url: "/about/",
    siteName: siteConfig.title,
    title: `关于 ${profile.penName} | ${siteConfig.title}`,
    description,
    locale: "zh-CN",
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: siteConfig.title,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `关于 ${profile.penName} | ${siteConfig.title}`,
    description,
    images: [siteConfig.ogImage],
  },
};

export default async function AboutPage() {
  const stats = await getPostStats();
  const categories = (await getAllCategories()).filter(
    (category) => category.count > 0,
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: getSiteUrl("/about/"),
    inLanguage: "zh-CN",
    mainEntity: {
      "@type": "Person",
      name: profile.name,
      alternateName: profile.penName,
      jobTitle: profile.role,
      description: profile.tagline,
      email: `mailto:${profile.email}`,
      url: getSiteUrl("/"),
      sameAs: [
        ...profile.socials.map((item) => item.href),
        ...profile.sites
          .map((site) => site.url)
          .filter((url) => !url.includes("github.com/Lee-NG915")),
      ],
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <div className="mx-auto max-w-4xl space-y-10 sm:space-y-12">
        <header className="space-y-3">
          <p className="editorial-label">关于作者与这间站</p>
          <h1 className="page-title text-ink dark:text-gray-50">关于</h1>
        </header>

        {/* 个人 IP 主卡片 */}
        <section className="editorial-card p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink font-sans text-2xl font-bold text-background-light shadow-editorial-sm dark:bg-gray-100 dark:text-gray-950">
              C
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <h2 className="font-display text-2xl font-semibold text-ink dark:text-gray-100">
                  {profile.name}
                </h2>
                <span className="font-sans text-sm font-medium text-ink-soft dark:text-gray-400">
                  全网同名 ID · {profile.penName}
                </span>
              </div>
              <p className="mt-1.5 font-sans text-sm font-semibold text-primary-800 dark:text-primary-200">
                {profile.role}
              </p>
              <p className="mt-3 font-sans text-sm leading-7 text-ink-muted dark:text-gray-300 sm:text-base sm:leading-8">
                {profile.tagline}
              </p>

              {/* 关键实战锚点 */}
              <dl className="mt-6 grid grid-cols-2 gap-3 border-y border-line-light py-4 dark:border-line-dark sm:grid-cols-4 sm:gap-4">
                {profile.metrics.map((metric) => (
                  <div key={metric.label} className="min-w-0">
                    <dd className="font-sans text-xl font-semibold tabular-nums text-ink dark:text-gray-100 sm:text-2xl">
                      {metric.value}
                    </dd>
                    <dt className="mt-1 font-sans text-xs text-ink-soft dark:text-gray-400">
                      {metric.label}
                    </dt>
                  </div>
                ))}
              </dl>

              {/* 社媒平台与直接联系 */}
              <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <SocialLinks variant="pill" />
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-sans text-sm text-ink-soft dark:text-gray-400">
                  <span>
                    微信：
                    <code className="rounded bg-surface-strong px-1.5 py-0.5 font-mono text-xs text-ink dark:bg-background-dark dark:text-gray-200">
                      {profile.wechat}
                    </code>
                  </span>
                  <span>
                    邮箱：
                    <a
                      href={`mailto:${profile.email}`}
                      className="font-medium text-accent-blue underline decoration-primary-200 underline-offset-4 transition hover:text-primary-700 dark:text-primary-300 dark:decoration-primary-800 dark:hover:text-primary-100"
                    >
                      {profile.email}
                    </a>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 四大实战亮点 */}
        <section className="space-y-4">
          <div>
            <p className="editorial-label">专业壁垒</p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink dark:text-gray-100">
              长期深耕的四件事
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {profile.highlights.map((item) => (
              <article
                key={item.index}
                className="editorial-card flex flex-col p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-primary-700 dark:text-primary-300">
                    {item.index}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-ink dark:text-gray-100">
                  {item.title}
                </h3>
                <p className="mt-2.5 flex-grow font-sans text-sm leading-7 text-ink-muted dark:text-gray-300">
                  {item.detail}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5 pt-2">
                  {item.tags.map((tag) => (
                    <span key={tag} className="editorial-pill">
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 个人 IP 三大固定内容系列 */}
        <section className="editorial-card p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="editorial-label">内容专栏</p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-ink dark:text-gray-100">
                全网持续更新的三个系列
              </h2>
            </div>
            <p className="font-sans text-xs text-ink-soft dark:text-gray-400">
              小红书 / 抖音看实测录屏 · 博客看完整证据链与代码
            </p>
          </div>
          <div className="mt-6 grid gap-5 border-t border-line-light pt-6 dark:border-line-dark md:grid-cols-3">
            {profile.contentSeries.map((series) => (
              <div key={series.code} className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-primary-50 px-2.5 py-0.5 font-sans text-xs font-semibold text-primary-800 dark:bg-primary-900/30 dark:text-primary-200">
                    {series.code}
                  </span>
                  <span className="font-sans text-xs text-ink-soft dark:text-gray-400">
                    {series.format}
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-ink dark:text-gray-100">
                  {series.title}
                </h3>
                <p className="font-sans text-sm leading-6 text-ink-muted dark:text-gray-400">
                  {series.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 代表作品与开源资产 */}
        <section className="space-y-4">
          <div>
            <p className="editorial-label">在线验货</p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink dark:text-gray-100">
              代表作品与公开资产
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {profile.sites.map((site) => (
              <a
                key={site.url}
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-lg border border-line-light bg-surface-light p-5 shadow-editorial-sm transition hover:border-primary-300 dark:border-line-dark dark:bg-surface-dark dark:hover:border-primary-700 sm:p-6"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-ink transition group-hover:text-primary-800 dark:text-gray-100 dark:group-hover:text-primary-200">
                    {site.name}
                  </h3>
                  <span
                    aria-hidden="true"
                    className="shrink-0 font-sans text-sm text-ink-soft transition group-hover:text-primary-700 dark:text-gray-400 dark:group-hover:text-primary-300"
                  >
                    ↗
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-ink-soft dark:text-gray-400">
                  {site.domain}
                </p>
                <p className="mt-2.5 font-sans text-sm leading-6 text-ink-muted dark:text-gray-300">
                  {site.detail}
                </p>
              </a>
            ))}
          </div>
        </section>

        {/* 匿名化实战履历 */}
        <section className="editorial-card p-6 sm:p-8">
          <p className="editorial-label">实战经历</p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-ink dark:text-gray-100">
            过往阶段与工程沉淀
          </h2>
          <ol className="mt-6 space-y-6 border-l border-line-light pl-5 dark:border-line-dark">
            {profile.experience.map((item) => (
              <li key={item.period} className="relative">
                <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-primary-300 bg-surface-light dark:border-primary-700 dark:bg-surface-dark" />
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="font-mono text-xs text-ink-soft dark:text-gray-400">
                    {item.period}
                  </span>
                  <span className="rounded-full border border-line-light px-2.5 py-0.5 font-sans text-xs text-ink-muted dark:border-line-dark dark:text-gray-300">
                    {item.scope}
                  </span>
                </div>
                <h3 className="mt-1 font-sans text-sm font-semibold text-ink dark:text-gray-100 sm:text-base">
                  {item.org} · {item.role}
                </h3>
                <p className="mt-1.5 font-sans text-sm leading-7 text-ink-muted dark:text-gray-300">
                  {item.note}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* 交流与合作方向 */}
        <section className="editorial-card p-6 sm:p-8">
          <p className="editorial-label">同行与业务连接</p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-ink dark:text-gray-100">
            如果你也在做独立站，可以聊这些
          </h2>
          <p className="mt-2 font-sans text-sm leading-7 text-ink-muted dark:text-gray-400">
            不接纯广告代投流，专注投流前后的技术基建、高保真设计落地与研发提效工作流：
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {profile.collaborations.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-line-light bg-background-light/60 p-4 dark:border-line-dark dark:bg-background-dark/50"
              >
                <h3 className="font-sans text-sm font-semibold text-ink dark:text-gray-100">
                  {item.title}
                </h3>
                <p className="mt-1.5 font-sans text-sm leading-6 text-ink-muted dark:text-gray-400">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-5 border-t border-line-light pt-4 font-sans text-sm leading-7 text-ink-muted dark:border-line-dark dark:text-gray-400">
            想了解这间站的排版取舍与写作初衷，可以翻看{" "}
            <Link
              href="/brand"
              className="font-medium text-accent-blue underline decoration-primary-200 underline-offset-4 transition hover:text-primary-700 dark:text-primary-300 dark:decoration-primary-800 dark:hover:text-primary-100"
            >
              品牌手记
            </Link>
            。
          </p>
        </section>

        {/* 分类入口 */}
        {categories.length > 0 && (
          <section className="space-y-4">
            <div>
              <p className="editorial-label">博客归档</p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-ink dark:text-gray-100">
                按主题翻阅文章
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {categories.map((category) => (
                <Link
                  key={category.slug}
                  href={`/categories/${category.slug}`}
                  className="group rounded-lg border border-line-light bg-surface-light p-6 shadow-editorial-sm transition hover:border-primary-300 dark:border-line-dark dark:bg-surface-dark dark:hover:border-primary-700"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-lg font-semibold text-ink transition group-hover:text-primary-800 dark:text-gray-100 dark:group-hover:text-primary-200">
                      {category.name}
                    </h3>
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-primary-50 px-2.5 py-1 font-sans text-xs font-medium tabular-nums text-primary-800 dark:bg-primary-900/30 dark:text-primary-200">
                      {category.count} 篇
                    </span>
                  </div>
                  <p className="mt-2 font-sans text-sm leading-6 text-ink-muted dark:text-gray-400">
                    {category.description}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 站点统计 */}
        <div className="flex flex-wrap items-center gap-x-10 gap-y-5 rounded-lg border border-line-light bg-surface-light p-6 shadow-editorial-sm dark:border-line-dark dark:bg-surface-dark sm:p-7">
          <div>
            <p className="font-sans text-xs text-ink-soft dark:text-gray-400">
              公开文章
            </p>
            <p className="mt-1.5 font-sans text-2xl font-semibold tabular-nums text-ink dark:text-gray-100">
              {stats.published}
            </p>
          </div>
          <div>
            <p className="font-sans text-xs text-ink-soft dark:text-gray-400">
              标签
            </p>
            <p className="mt-1.5 font-sans text-2xl font-semibold tabular-nums text-ink dark:text-gray-100">
              {stats.tags.length}
            </p>
          </div>
          <div>
            <p className="font-sans text-xs text-ink-soft dark:text-gray-400">
              阅读分钟
            </p>
            <p className="mt-1.5 font-sans text-2xl font-semibold tabular-nums text-ink dark:text-gray-100">
              {stats.readingMinutes}
            </p>
          </div>
          <Link
            href="/categories"
            className="ml-auto font-sans text-sm font-semibold text-primary-700 transition hover:text-primary-800 dark:text-primary-300 dark:hover:text-primary-200"
          >
            按路径开始读 →
          </Link>
        </div>
      </div>
    </>
  );
}

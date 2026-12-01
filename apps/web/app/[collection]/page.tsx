import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAllCollections,
  getCollection,
  getCollectionNotes,
} from "@/lib/content";
import { buildBreadcrumbJsonLd, serializeJsonLd } from "@/lib/seo-jsonld";
import { siteConfig } from "@/lib/site";
import { decodePathSegment } from "@/lib/utils";

interface CollectionPageProps {
  params: {
    collection: string;
  };
}

/**
 * dev 下 Next 以百分号编码后的请求路径比对参数，须返回编码值（中文 slug 时必需）；
 * 生产构建须返回原始值——编码值会改变导出目录名，破坏与基线一致的 URL（MIG-002）。
 * Phase 5：该 hack 的存在条件 = output:"export" + dev + 非 ASCII slug；
 * runtime-isr 无此检查（无 export 目录名问题），dev 也返回原始值。
 */
function toRouteParam(slug: string): string {
  return process.env.NODE_ENV === "development" &&
    process.env.WEB_RENDER_MODE !== "runtime-isr"
    ? encodeURIComponent(slug)
    : slug;
}

export async function generateStaticParams() {
  const collections = await getAllCollections();
  if (!collections.length) return [{ collection: "__empty__" }];
  return collections.map((collection) => ({
    collection: toRouteParam(collection.slug),
  }));
}

export async function generateMetadata({
  params,
}: CollectionPageProps): Promise<Metadata> {
  const collection = await getCollection(decodePathSegment(params.collection));

  if (!collection) {
    return { title: "专栏不存在" };
  }

  const canonicalPath = `/${collection.slug}/`;

  return {
    title: collection.name,
    ...(collection.noindex
      ? { robots: { index: false, follow: false } }
      : {
          description: collection.description,
          alternates: { canonical: canonicalPath },
          openGraph: {
            type: "website",
            url: canonicalPath,
            siteName: siteConfig.title,
            title: `${collection.name} | ${siteConfig.title}`,
            description: collection.description,
            locale: "zh_CN",
          },
        }),
  };
}

export default async function CollectionIndexPage({
  params,
}: CollectionPageProps) {
  const collection = await getCollection(decodePathSegment(params.collection));

  if (!collection) {
    notFound();
  }

  const notes = await getCollectionNotes(collection.slug);
  const breadcrumbJsonLd = !collection.noindex
    ? buildBreadcrumbJsonLd([
        { name: "首页", path: "/" },
        { name: "主题与专栏", path: "/categories/" },
        { name: collection.name, path: `/${collection.slug}/` },
      ])
    : null;

  return (
    <div className="space-y-8">
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(breadcrumbJsonLd),
          }}
        />
      )}
      <header>
        <p className="editorial-label">{collection.label}</p>
        <h1 className="mt-3 page-title text-ink dark:text-gray-50">
          {collection.name}
        </h1>
        {collection.description && (
          <p className="mt-4 max-w-2xl font-sans text-base leading-7 text-ink-muted dark:text-gray-300">
            {collection.description}
          </p>
        )}
      </header>

      {notes.length === 0 ? (
        <div className="editorial-card py-16 text-center">
          <p className="font-sans text-lg text-ink-muted dark:text-gray-400">
            还没有笔记。
          </p>
        </div>
      ) : (
        <ol className="space-y-4">
          {notes.map((note, index) => (
            <li
              key={note.slug}
            >
              <Link
                href={`/${collection.slug}/${note.slug}`}
                className="group block rounded-lg border border-line-light bg-surface-light p-6 shadow-editorial-sm transition hover:border-primary-200 hover:shadow-editorial dark:border-line-dark dark:bg-surface-dark dark:hover:border-primary-800"
              >
                <div className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 font-sans text-sm font-semibold text-primary-800 dark:bg-primary-900/30 dark:text-primary-200">
                    {String(note.order).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-2xl font-bold tracking-normal text-ink transition group-hover:text-primary-800 dark:text-gray-50 dark:group-hover:text-primary-200">
                      {note.title}
                    </h2>
                    {note.excerpt && (
                      <p className="mt-2 line-clamp-2 font-sans text-sm leading-6 text-ink-muted dark:text-gray-300">
                        {note.excerpt}
                      </p>
                    )}
                    <p className="mt-3 font-sans text-xs text-ink-soft dark:text-gray-400">
                      {note.readingTime} 分钟阅读
                    </p>
                  </div>
                  <svg
                    className="mt-1 h-5 w-5 shrink-0 text-ink-soft transition group-hover:translate-x-1 group-hover:text-primary-700 dark:text-gray-400 dark:group-hover:text-primary-300"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

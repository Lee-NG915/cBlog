import Link from "next/link";
import { publicationDate } from "@/lib/publication-date";
import DraftBadge from "@/components/DraftBadge";
import type { Post } from "@/lib/content";
import { getImagePath } from "@/lib/utils";

interface FeaturedPostProps {
  post: Post;
  revealDelay?: number;
}

export default function FeaturedPost({ post }: FeaturedPostProps) {
  return (
    <Link
      href={`/posts/${post.slug}`}
      className="group grid overflow-hidden rounded-lg border border-line-light bg-surface-light shadow-editorial transition hover:border-primary-300 dark:border-line-dark dark:bg-surface-dark dark:hover:border-primary-700 md:min-h-[320px] md:grid-cols-[0.95fr_1.05fr]"
    >
      <div className="relative min-h-[160px] overflow-hidden bg-primary-900 dark:bg-black sm:min-h-[240px] md:min-h-[320px]">
        {post.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={getImagePath(post.coverImage)}
            alt={post.title}
            width={960}
            height={640}
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-cover opacity-95"
          />
        ) : (
          <div className="absolute inset-0 p-8 text-background-light">
            <div className="grid h-full grid-cols-6 grid-rows-6 gap-2 opacity-80">
              {Array.from({ length: 36 }).map((_, index) => (
                <span
                  key={index}
                  className={`rounded border border-white/10 ${
                    index % 5 === 0
                      ? "bg-primary-300/45"
                      : index % 7 === 0
                        ? "bg-accent-gold/30"
                        : "bg-white/5"
                  }`}
                />
              ))}
            </div>
          </div>
        )}
        <div className="absolute bottom-6 left-6 rounded-full bg-background-light/95 px-4 py-2 font-sans text-sm font-semibold text-ink shadow-editorial-sm">
          {post.category}
        </div>
      </div>

      <div className="flex flex-col p-6 sm:p-8 md:p-9">
        <div className="mb-6 flex flex-wrap items-center gap-3 font-sans text-xs font-semibold text-primary-700 dark:text-primary-300">
          <span>{post.featured ? "精选代表作" : "推荐阅读"}</span>
          {post.status === "draft" && <DraftBadge />}
          <span className="h-px w-10 bg-primary-200 dark:bg-primary-800" />
          <time className="tracking-normal text-ink-muted dark:text-gray-300">
            {post.date && publicationDate(post.date)}
          </time>
        </div>

        <h2 className="max-w-2xl font-display text-2xl font-semibold leading-snug tracking-normal text-ink transition group-hover:text-primary-800 dark:text-gray-50 dark:group-hover:text-primary-200 sm:text-3xl">
          {post.title}
        </h2>

        {post.excerpt && (
          <p className="mt-5 line-clamp-4 max-w-2xl font-sans text-base leading-8 text-ink-muted dark:text-gray-200">
            {post.excerpt}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-8">
          {post.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-line-light px-3 py-1 font-sans text-xs text-ink-muted dark:border-line-dark dark:text-gray-300"
            >
              {tag}
            </span>
          ))}
        </div>
        <div className="mt-8 flex items-center justify-between border-t border-line-light pt-5 font-sans text-sm dark:border-line-dark">
          <span className="text-ink-muted dark:text-gray-300">
            {post.readingTime || 1} 分钟阅读
          </span>
          <span className="font-semibold text-primary-700 transition group-hover:text-primary-800 dark:text-primary-200">
            阅读全文 →
          </span>
        </div>
      </div>
    </Link>
  );
}

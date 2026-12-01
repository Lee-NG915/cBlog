import Link from "next/link";
import { publicationDate } from "@/lib/publication-date";
import DraftBadge from "@/components/DraftBadge";
import type { PostSummary } from "@/lib/content";
import { getImagePath } from "@/lib/utils";

interface PostCardProps {
  post: PostSummary;
  revealDelay?: number;
}

export default function PostCard({ post }: PostCardProps) {
  return (
    <article className="group flex min-h-[300px] flex-col overflow-hidden rounded-lg border border-line-light bg-surface-light shadow-editorial-sm transition-colors duration-200 hover:border-primary-300 dark:border-line-dark dark:bg-surface-dark dark:hover:border-primary-700 sm:min-h-[340px]">
      <Link href={`/posts/${post.slug}`} className="flex flex-grow flex-col">
        {post.coverImage && (
          <div className="relative h-44 w-full overflow-hidden bg-surface-strong dark:bg-primary-900/20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getImagePath(post.coverImage)}
              alt={post.title}
              width={640}
              height={360}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="flex flex-grow flex-col p-6">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block rounded-full bg-primary-50 px-3 py-1 font-sans text-xs font-semibold text-primary-800 dark:bg-primary-900/40 dark:text-primary-200">
                {post.category}
              </span>
              {post.featured && (
                <span className="inline-block rounded-full border border-primary-200 px-2.5 py-0.5 font-sans text-xs font-medium text-primary-700 dark:border-primary-700 dark:text-primary-200">
                  精选
                </span>
              )}
              {post.status === "draft" && <DraftBadge />}
            </div>
            <time className="font-sans text-sm text-ink-soft dark:text-gray-400">
              {post.date && publicationDate(post.date)}
            </time>
          </div>
          <h2 className="mb-3 font-display text-xl font-semibold leading-snug tracking-normal text-ink transition-colors group-hover:text-primary-800 dark:text-gray-100 dark:group-hover:text-primary-200">
            {post.title}
          </h2>
          {post.excerpt && (
            <p className="mb-4 line-clamp-3 flex-grow font-sans text-sm leading-6 text-ink-muted dark:text-gray-300">
              {post.excerpt}
            </p>
          )}
          {post.tags.length > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {post.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-line-light px-2.5 py-1 font-sans text-xs text-ink-muted dark:border-line-dark dark:text-gray-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
          <div className="mt-auto flex items-center justify-between font-sans text-sm text-ink-soft dark:text-gray-400">
            <span>{post.readingTime || 1} 分钟阅读</span>
            <span className="font-semibold text-primary-700 transition-colors group-hover:text-primary-800 dark:text-primary-300 dark:group-hover:text-primary-200">
              继续读 →
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}

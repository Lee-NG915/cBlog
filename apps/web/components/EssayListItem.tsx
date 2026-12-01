import Link from "next/link";
import { publicationDate } from "@/lib/publication-date";
import type { Post } from "@/lib/content";

interface EssayListItemProps {
  post: Post;
}

export default function EssayListItem({ post }: EssayListItemProps) {
  return (
    <Link
      href={`/posts/${post.slug}`}
      className="group grid grid-cols-1 items-start gap-3 border-t border-line-light py-6 transition sm:grid-cols-[160px_1fr_auto] sm:gap-6 dark:border-line-dark"
    >
      <div className="space-y-1 font-sans text-sm text-ink-muted sm:space-y-2 dark:text-gray-400">
        <p>{post.date && publicationDate(post.date)}</p>
        <p>{post.readingTime || 1} 分钟阅读</p>
      </div>

      <div className="min-w-0">
        <p className="mb-2 font-sans text-sm font-semibold text-primary-700 dark:text-primary-300">
          {post.category}
        </p>
        <h3 className="font-display text-xl font-semibold tracking-normal text-ink transition group-hover:text-primary-800 sm:text-2xl dark:text-gray-50 dark:group-hover:text-primary-200">
          {post.title}
        </h3>
        {post.excerpt && (
          <p className="mt-3 max-w-2xl font-sans text-sm leading-6 text-ink-muted dark:text-gray-300">
            {post.excerpt}
          </p>
        )}
      </div>

      <span className="hidden pt-9 text-primary-700 transition group-hover:text-primary-800 sm:inline dark:text-primary-300">
        →
      </span>
    </Link>
  );
}

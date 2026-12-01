import {
  socialPlatformLinks,
  type SocialPlatform,
  type SocialPlatformLink,
} from "@/lib/site";

export function SocialPlatformIcon({
  platform,
  className = "h-[19px] w-[19px]",
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  switch (platform) {
    case "xiaohongshu":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <rect
            x="2.5"
            y="2.5"
            width="19"
            height="19"
            rx="5"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M8.3 7.3L6.1 10.4H9.1M8.8 9.4L6.2 13.1H9.3M6 15.8L9.5 14.6M11.6 8.7H17.5M14.55 8.7V15.4M11 15.4H18.1"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "douyin":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298 0 .593.045.88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.1Z" />
        </svg>
      );
    case "github":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
          />
        </svg>
      );
  }
}

interface SocialLinksProps {
  items?: SocialPlatformLink[];
  variant?: "icon" | "pill";
  showTooltip?: boolean;
  className?: string;
}

export default function SocialLinks({
  items = socialPlatformLinks,
  variant = "icon",
  showTooltip = false,
  className = "",
}: SocialLinksProps) {
  if (variant === "pill") {
    return (
      <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
        {items.map((item) => (
          <a
            key={item.id}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${item.label}（新窗口打开）`}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-light bg-surface-light px-4 py-2 font-sans text-sm font-medium text-ink transition hover:border-primary-300 hover:text-primary-800 dark:border-line-dark dark:bg-surface-dark dark:text-gray-200 dark:hover:border-primary-700 dark:hover:text-primary-200"
          >
            <SocialPlatformIcon
              platform={item.id}
              className="h-4 w-4 shrink-0 text-ink-muted dark:text-gray-300"
            />
            <span>{item.label}</span>
            <span
              aria-hidden="true"
              className="text-xs text-ink-soft dark:text-gray-400"
            >
              ↗
            </span>
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {items.map((item) => (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`前往 ${item.label} 主页`}
          title={item.label}
          className="group relative flex h-11 w-11 items-center justify-center rounded-full font-sans text-ink-muted transition-colors duration-200 hover:bg-surface-strong hover:text-primary-800 dark:text-gray-300 dark:hover:bg-surface-dark dark:hover:text-primary-200"
        >
          <SocialPlatformIcon platform={item.id} />
          {showTooltip && (
            <span
              aria-hidden="true"
              className="pointer-events-none invisible absolute -bottom-8 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-md border border-line-light bg-surface-light px-2 py-0.5 font-sans text-xs font-medium text-ink opacity-0 shadow-editorial-sm transition duration-150 group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 dark:border-line-dark dark:bg-surface-dark dark:text-gray-100"
            >
              {item.label}
            </span>
          )}
        </a>
      ))}
    </div>
  );
}

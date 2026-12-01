"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import MobileNav from "./MobileNav";
import SocialLinks from "./SocialLinks";
import ThemeToggle from "./ThemeToggle";
import { mainNavItems } from "@/lib/navigation";
import { siteConfig } from "@/lib/site";

export default function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-line-light bg-background-light/88 backdrop-blur-md dark:border-line-dark dark:bg-background-dark/90">
      <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-3 px-5 sm:h-[72px] sm:px-7">
        <Link
          href="/"
          aria-label={`${siteConfig.title} 首页`}
          className="flex min-w-0 items-center gap-2 sm:gap-3"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink font-sans text-sm font-bold text-background-light shadow-editorial-sm dark:bg-gray-100 dark:text-gray-950">
            C
          </span>
          <span className="truncate font-sans text-sm font-semibold tracking-normal text-ink dark:text-gray-100">
            {siteConfig.author}
          </span>
        </Link>

        <nav aria-label="主导航" className="hidden items-center gap-8 md:flex">
          {mainNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={
                (
                  item.href === "/"
                    ? pathname === "/"
                    : pathname?.startsWith(item.href)
                )
                  ? "page"
                  : undefined
              }
              className="font-sans text-sm font-medium text-ink-muted transition aria-[current=page]:font-semibold aria-[current=page]:text-primary-700 hover:text-primary-700 dark:text-gray-400 dark:hover:text-primary-200"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <SocialLinks
            variant="icon"
            showTooltip
            className="hidden sm:flex"
          />
          <span
            aria-hidden="true"
            className="mx-0.5 hidden h-4 w-px bg-line-light dark:bg-line-dark sm:block"
          />
          <Link
            href="/categories"
            className="hidden rounded-full border border-line-light bg-surface-light px-4 py-2 font-sans text-xs font-semibold text-ink-muted transition hover:border-primary-300 hover:text-primary-800 dark:border-line-dark dark:bg-surface-dark dark:text-gray-300 dark:hover:border-primary-700 dark:hover:text-primary-200 lg:inline-block lg:px-5 lg:text-sm"
          >
            开始阅读
          </Link>
          <ThemeToggle />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}

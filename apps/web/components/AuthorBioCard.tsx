import Link from "next/link";
import SocialLinks from "./SocialLinks";
import { profile } from "@/lib/site";

export default function AuthorBioCard() {
  return (
    <section
      aria-label="作者简介"
      className="editorial-card p-6 sm:p-7"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-700 font-sans text-lg font-bold text-white shadow-editorial-sm dark:bg-primary-200 dark:text-gray-950">
          C
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="font-display text-lg font-semibold text-ink dark:text-gray-100">
                {profile.name}
              </p>
              <p className="mt-0.5 font-sans text-xs font-medium text-primary-700 dark:text-primary-300">
                {profile.role}
              </p>
            </div>
            <Link
              href="/about"
              className="font-sans text-xs font-semibold text-primary-700 transition hover:text-primary-800 dark:text-primary-300 dark:hover:text-primary-200"
            >
              关于我与过往项目 →
            </Link>
          </div>

          <p className="mt-2.5 font-sans text-sm leading-7 text-ink-muted dark:text-gray-300">
            平时做出海品牌独立站开发，常写 Shopify 定制、站点重构提速和 AI 工具提效笔记。小红书与抖音也会发一些真机走查录屏。
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line-light pt-4 dark:border-line-dark">
            <SocialLinks variant="pill" />
          </div>
        </div>
      </div>
    </section>
  );
}

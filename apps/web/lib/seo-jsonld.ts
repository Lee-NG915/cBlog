import {
  getSiteUrl,
  profile,
  siteConfig,
  socialPlatformLinks,
} from "@/lib/site";

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function getVerifiedSameAsUrls(): string[] {
  return Array.from(
    new Set([
      ...socialPlatformLinks.map((item) => item.href),
      ...profile.sites.map((site) => site.url),
    ]),
  );
}

export function getPersonEntityId(): string {
  return `${getSiteUrl("/about/")}#person`;
}

export function getWebsiteEntityId(): string {
  return `${getSiteUrl("/")}#website`;
}

export function buildAuthorPersonJsonLd(options?: { includeDescription?: boolean }) {
  return {
    "@type": "Person" as const,
    "@id": getPersonEntityId(),
    name: profile.name,
    jobTitle: profile.role,
    ...(options?.includeDescription ? { description: profile.tagline } : {}),
    url: getSiteUrl("/about/"),
    sameAs: getVerifiedSameAsUrls(),
  };
}

export function buildWebSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": getWebsiteEntityId(),
    name: siteConfig.title,
    alternateName: siteConfig.name,
    description: siteConfig.description,
    url: getSiteUrl("/"),
    inLanguage: "zh-CN",
    publisher: buildAuthorPersonJsonLd(),
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: getSiteUrl(item.path),
    })),
  };
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

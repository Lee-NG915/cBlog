import type { MetadataRoute } from "next";
import {
  getAllCategories,
  getAllCollections,
  getAllPosts,
  getCollectionNotes,
} from "@/lib/content";
import { resolveValidModifiedDate } from "@/lib/publication-date";
import { getSiteUrl } from "@/lib/site";

// Phase 5：runtime-isr 下 sitemap 有 TTL 兜底（配合 webhook revalidatePath 事件失效）；
// static-export 构建下该配置被忽略，out/sitemap.xml 照常产出（已在 Phase 5 实证）。
export const revalidate = 86400;

const FALLBACK_SITE_MODIFIED = new Date("2026-01-01T00:00:00.000Z");

function toValidDate(date?: string | null): Date | null {
  if (!date) return null;
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function maxDate(dates: Array<Date | null | undefined>, fallback: Date): Date {
  let latest: Date | null = null;
  for (const candidate of dates) {
    if (!candidate) continue;
    if (!latest || candidate.getTime() > latest.getTime()) {
      latest = candidate;
    }
  }
  return latest ?? fallback;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories, collections] = await Promise.all([
    getAllPosts(),
    getAllCategories(),
    getAllCollections(),
  ]);

  const activeCategories = categories.filter((category) => category.count > 0);
  const indexableCollections = collections.filter(
    (collection) => !collection.noindex && collection.visibility !== "unlisted",
  );

  const postModifiedMap = new Map<string, Date | null>();
  for (const post of posts) {
    postModifiedMap.set(
      post.slug,
      toValidDate(resolveValidModifiedDate(post.date, post.updatedAt)),
    );
  }

  const siteLastModified = maxDate(
    Array.from(postModifiedMap.values()),
    FALLBACK_SITE_MODIFIED,
  );

  const collectionEntries: MetadataRoute.Sitemap = [];
  for (const collection of indexableCollections) {
    const notes = await getCollectionNotes(collection.slug);
    const noteDates = notes.map((note) =>
      toValidDate(resolveValidModifiedDate(note.date, note.updatedAt)),
    );
    const collectionModified = maxDate(noteDates, siteLastModified);

    collectionEntries.push({
      url: getSiteUrl(`/${collection.slug}/`),
      lastModified: collectionModified,
      changeFrequency: "monthly",
      priority: 0.7,
    });

    for (let i = 0; i < notes.length; i++) {
      const note = notes[i];
      collectionEntries.push({
        url: getSiteUrl(`/${collection.slug}/${note.slug}/`),
        lastModified: noteDates[i] ?? collectionModified,
        changeFrequency: "monthly",
        priority: 0.8,
      });
    }
  }

  return [
    {
      url: getSiteUrl("/"),
      lastModified: siteLastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: getSiteUrl("/categories/"),
      lastModified: siteLastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: getSiteUrl("/about/"),
      lastModified: siteLastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: getSiteUrl("/brand/"),
      lastModified: siteLastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    ...activeCategories.map((category) => {
      const categoryDates = posts
        .filter((post) => post.categorySlug === category.slug)
        .map((post) => postModifiedMap.get(post.slug));
      return {
        url: getSiteUrl(`/categories/${category.slug}/`),
        lastModified: maxDate(categoryDates, siteLastModified),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      };
    }),
    ...posts.map((post) => ({
      url: getSiteUrl(`/posts/${post.slug}/`),
      lastModified: postModifiedMap.get(post.slug) ?? siteLastModified,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    ...collectionEntries,
  ];
}

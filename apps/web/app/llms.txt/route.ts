import {
  getAllCategories,
  getAllCollections,
  getAllPosts,
  getCollectionNotes,
} from "@/lib/content";
import { buildLlmsTxt, type IndexedCollectionGroup } from "@/lib/seo-feeds";

export const dynamic = "force-static";
export const revalidate = 86400;

export async function GET(): Promise<Response> {
  const [posts, categories, collections] = await Promise.all([
    getAllPosts(),
    getAllCategories(),
    getAllCollections(),
  ]);

  const indexableCollections = collections.filter(
    (collection) => !collection.noindex && collection.visibility !== "unlisted",
  );

  const collectionGroups: IndexedCollectionGroup[] = await Promise.all(
    indexableCollections.map(async (collection) => ({
      collection,
      notes: await getCollectionNotes(collection.slug),
    })),
  );

  const body = buildLlmsTxt({
    posts,
    categories,
    collections: collectionGroups,
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

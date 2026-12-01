import { getAllPosts } from "@/lib/content";
import { buildRssFeedXml } from "@/lib/seo-feeds";

export const dynamic = "force-static";
export const revalidate = 86400;

export async function GET(): Promise<Response> {
  const posts = await getAllPosts();
  const xml = buildRssFeedXml(posts);

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
}

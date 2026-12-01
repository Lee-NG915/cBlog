import type { Metadata } from "next";
import PostCard from "@/components/PostCard";
import BackButton from "@/components/BackButton";
import { getPostsByCategory, getAllCategories } from "@/lib/content";
import { notFound } from "next/navigation";
import { buildBreadcrumbJsonLd, serializeJsonLd } from "@/lib/seo-jsonld";
import { siteConfig } from "@/lib/site";

interface CategoryPageProps {
  params: {
    category: string;
  };
}

export async function generateStaticParams() {
  const categories = await getAllCategories();
  if (!categories.length) return [{ category: "__empty__" }];
  return categories.map((category) => ({
    category: category.slug,
  }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const allCategories = await getAllCategories();
  const currentCategory = allCategories.find((c) => c.slug === params.category);

  if (!currentCategory) {
    return {
      title: "主题与专栏不存在",
    };
  }

  const canonicalPath = `/categories/${currentCategory.slug}/`;
  const title = currentCategory.name;
  const description = currentCategory.description;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      url: canonicalPath,
      siteName: siteConfig.title,
      title: `${title} | ${siteConfig.title}`,
      description,
      locale: "zh_CN",
      images: [
        {
          url: siteConfig.ogImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${siteConfig.title}`,
      description,
      images: [siteConfig.ogImage],
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const category = params.category;
  const allCategories = await getAllCategories();
  const currentCategory = allCategories.find((c) => c.slug === category);

  if (!currentCategory) {
    notFound();
  }

  const posts = await getPostsByCategory(currentCategory.slug);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "首页", path: "/" },
    { name: "主题与专栏", path: "/categories/" },
    { name: currentCategory.name, path: `/categories/${currentCategory.slug}/` },
  ]);

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbJsonLd),
        }}
      />
      <div>
        <BackButton href="/categories" label="返回主题" />
      </div>
      <header>
        <p className="editorial-label">主题与专栏</p>
        <h1 className="mt-3 page-title text-ink dark:text-gray-50">
          {currentCategory.name}
        </h1>
        <p className="mt-4 font-sans text-ink-muted dark:text-gray-300">
          共 {posts.length} 篇手记
        </p>
      </header>

      {posts.length === 0 ? (
        <div className="editorial-card py-16 text-center">
          <p className="font-sans text-lg text-ink-muted dark:text-gray-400">
            这个主题的文章还在整理中。
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, index) => (
            <PostCard
              key={post.slug}
              post={post}
              revealDelay={(index % 3) * 90}
            />
          ))}
        </div>
      )}
    </div>
  );
}

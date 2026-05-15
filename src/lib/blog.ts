import { posts, categories, tags } from "@wix/blog";
import { media } from "@wix/sdk";

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl?: string;
  date: string;
  pubDate: Date;
  category?: string;
  richContent: unknown;
  tags: Array<{ label: string; slug: string }>;
}

function formatDate(d: Date): string {
  return d.toLocaleDateString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export async function queryBlogPosts(limit?: number): Promise<BlogPost[]> {
  let query = posts
    .queryPosts({ fieldsets: ["RICH_CONTENT", "CONTENT_TEXT"] })
    .descending("firstPublishedDate");

  if (limit) query = query.limit(limit);

  const { items } = await query.find();

  return Promise.all(
    items.map(async (item) => {
      const resolvedCategories = await Promise.all(
        (item.categoryIds || []).map(async (id) => {
          const { category } = await categories.getCategory(id);
          return category!;
        })
      );

      const resolvedTags = await Promise.all(
        (item.tagIds || []).map(async (id) => {
          const tag = await tags.getTag(id);
          return { label: tag.label!, slug: tag.slug! };
        })
      );

      const imageUrl = item.media?.wixMedia?.image
        ? media.getImageUrl(item.media.wixMedia.image).url
        : undefined;

      const pubDate = new Date(item.firstPublishedDate ?? "");

      return {
        slug: item.slug!,
        title: item.title!,
        excerpt: item.excerpt ?? "",
        coverImageUrl: imageUrl,
        date: formatDate(pubDate),
        pubDate,
        category: resolvedCategories[0]?.label,
        richContent: item.richContent,
        tags: resolvedTags,
      };
    })
  );
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  const { items } = await posts
    .queryPosts({ fieldsets: ["RICH_CONTENT", "CONTENT_TEXT"] })
    .eq("slug", slug)
    .find();

  const item = items[0];
  if (!item) return null;

  const resolvedCategories = await Promise.all(
    (item.categoryIds || []).map(async (id) => {
      const { category } = await categories.getCategory(id);
      return category!;
    })
  );

  const resolvedTags = await Promise.all(
    (item.tagIds || []).map(async (id) => {
      const tag = await tags.getTag(id);
      return { label: tag.label!, slug: tag.slug! };
    })
  );

  const imageUrl = item.media?.wixMedia?.image
    ? media.getImageUrl(item.media.wixMedia.image).url
    : undefined;

  const pubDate = new Date(item.firstPublishedDate ?? "");

  return {
    slug: item.slug!,
    title: item.title!,
    excerpt: item.excerpt ?? "",
    coverImageUrl: imageUrl,
    date: formatDate(pubDate),
    pubDate,
    category: resolvedCategories[0]?.label,
    richContent: item.richContent,
    tags: resolvedTags,
  };
}

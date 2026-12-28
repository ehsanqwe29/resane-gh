import { and, asc, desc, eq, gt, isNull, lte, or } from "drizzle-orm";
import { db } from "@/db";
import { announcements, featuredNews, news } from "@/db/schema";

export const publishedNews = () => and(eq(news.status, "published"), lte(news.publishedAt, new Date()));

export function getFeatured() {
  const now = new Date();
  return db
    .select({
      id: featuredNews.id,
      slug: news.slug,
      title: news.title,
      summary: news.summary,
      image: news.imageMediaId,
      publishedAt: news.publishedAt,
    })
    .from(featuredNews)
    .innerJoin(news, eq(news.id, featuredNews.newsId))
    .where(
      and(
        eq(featuredNews.isActive, true),
        or(isNull(featuredNews.startsAt), lte(featuredNews.startsAt, now)),
        or(isNull(featuredNews.endsAt), gt(featuredNews.endsAt, now)),
        publishedNews(),
      ),
    )
    .orderBy(asc(featuredNews.sortOrder), desc(news.publishedAt))
    .limit(10);
}

export function getAnnouncements(tickerOnly = false, limit = 50) {
  const now = new Date();
  return db
    .select()
    .from(announcements)
    .where(
      and(
        eq(announcements.isActive, true),
        tickerOnly ? eq(announcements.showInTicker, true) : undefined,
        or(isNull(announcements.startsAt), lte(announcements.startsAt, now)),
        or(isNull(announcements.endsAt), gt(announcements.endsAt, now)),
      ),
    )
    .orderBy(desc(announcements.priority), desc(announcements.createdAt))
    .limit(limit);
}

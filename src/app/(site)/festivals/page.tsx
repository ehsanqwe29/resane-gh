import { desc, ne } from "drizzle-orm";
import type { Metadata } from "next";
import { db } from "@/db";
import { festivals } from "@/db/schema";
import { FestivalCard } from "@/components/cards";
import { Empty, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "جشنواره‌ها" };

export default async function Festivals() {
  const items = await db.select().from(festivals).where(ne(festivals.status, "draft")).orderBy(desc(festivals.submissionEnd));
  return (
    <div className="container-x py-8">
      <PageTitle title="جشنواره‌ها و فراخوان‌ها" />
      {items.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((f) => <FestivalCard key={f.id} f={f} />)}</div>
      ) : (
        <Empty>هنوز جشنواره‌ای منتشر نشده است.</Empty>
      )}
    </div>
  );
}

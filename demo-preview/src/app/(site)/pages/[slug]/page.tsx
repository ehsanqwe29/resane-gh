import { notFound } from "next/navigation";
import { Paragraphs, PageTitle } from "@/components/ui";
import { pageBySlug } from "@/lib/fake-data";

export default async function SitePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = pageBySlug(decodeURIComponent(slug));
  if (!page) notFound();
  return (
    <div className="container-x max-w-3xl py-8">
      <PageTitle title={page.title} />
      <Paragraphs text={page.body} />
    </div>
  );
}

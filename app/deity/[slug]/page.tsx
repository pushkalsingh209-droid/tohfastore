// app/deity/[slug]/page.tsx
// Every piece for one deity, across categories -- something /collections can't
// show. force-dynamic over cached reads, same reasoning as /blog.
export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDeityProducts } from "@/app/utils/storeQueries";
import { DEITIES, getDeity } from "@/app/utils/shop";
import ProductGrid from "@/app/components/ProductGrid";
import Breadcrumbs from "@/app/components/Breadcrumbs";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const deity = getDeity((await params).slug);
  if (!deity) return { title: "Not Found | TOHFA" };
  return {
    title: `${deity.name} Idols, Frames & Gifts | TOHFA`,
    description: `Shop ${deity.name} idols, pocket temples and gift pieces from TOHFA, delivered across India.`,
    alternates: { canonical: `/deity/${deity.slug}` },
  };
}

export default async function DeityPage({ params }: { params: Promise<{ slug: string }> }) {
  const deity = getDeity((await params).slug);
  if (!deity) notFound();
  const products = await getDeityProducts(deity.slug);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: deity.name }]} />
      <h1 className="text-2xl sm:text-3xl font-serif text-fg my-4">{deity.name}</h1>

      <nav aria-label="Other deities" className="flex gap-2 overflow-x-auto pb-3 mb-6">
        {DEITIES.map((d) => (
          <Link
            key={d.slug}
            href={`/deity/${d.slug}`}
            aria-current={d.slug === deity.slug ? "page" : undefined}
            className={`shrink-0 text-xs font-semibold rounded-full px-4 py-2 shadow transition ${
              d.slug === deity.slug ? "bg-accent text-accent-fg" : "bg-surface text-muted hover:text-link"
            }`}
          >
            {d.name}
          </Link>
        ))}
      </nav>

      {products.length > 0 ? (
        <ProductGrid products={products} />
      ) : (
        <p className="text-sm text-muted">
          Nothing here just now. <Link href="/" className="text-link underline">See the full collection</Link>.
        </p>
      )}
    </div>
  );
}

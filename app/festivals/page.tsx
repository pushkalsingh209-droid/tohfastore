// app/festivals/page.tsx
// Festival calendar: the next festival with its countdown, pieces and stories,
// then any year to 2040. The year picker is a plain GET form, so it works
// without JavaScript and a year can be shared as a link.
export const dynamic = "force-dynamic";

import Link from "next/link";
import type { Metadata } from "next";
import { getApprovedBlogPosts, getShopCandidates, getProductsInOrder } from "@/app/utils/storeQueries";
import { CALENDAR_YEARS, festivalsInYear, nextFestival, todayInIndia, formatFestivalDate } from "@/app/utils/festivals";
import ProductGrid from "@/app/components/ProductGrid";

export const metadata: Metadata = {
  title: "Hindu Festival Calendar 2027-2040 | TOHFA",
  description: "Dates of Diwali, Navratri, Ganesh Chaturthi, Janmashtami and more, year by year, with stories and gift ideas.",
  alternates: { canonical: "/festivals" },
};

export default async function FestivalsPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const today = todayInIndia();
  const next = nextFestival(today);
  const requested = Number((await searchParams).year);
  const year = CALENDAR_YEARS.includes(requested) ? requested : Number(next?.date.slice(0, 4) ?? CALENDAR_YEARS.at(-1));

  const [candidates, posts] = await Promise.all([getShopCandidates(), getApprovedBlogPosts()]);
  const ids = next
    ? candidates.filter((p) => (p.inventory ?? 0) > 0 && next.products.test(`${p.name} ${p.category}`)).slice(0, 8).map((p) => p.id)
    : [];
  const products = await getProductsInOrder(ids);
  const stories = next ? posts.filter((p) => next.stories.test(`${p.title} ${(p.keywords ?? []).join(" ")}`)).slice(0, 3) : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <h1 className="text-2xl sm:text-3xl font-serif text-fg mb-6">Festival Calendar</h1>

      {next && (
        <section className="rounded-2xl bg-gradient-to-b from-surface to-accent-soft shadow-xl p-5 sm:p-8 mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-link">Next festival</p>
          <h2 className="text-2xl sm:text-3xl font-serif text-fg mt-2">{next.name}</h2>
          <p className="text-sm text-muted mt-1">{formatFestivalDate(next.date)}</p>
          <p className="text-4xl font-serif text-link mt-3">
            {next.daysLeft === 0 ? "Today" : `${next.daysLeft} day${next.daysLeft === 1 ? "" : "s"} to go`}
          </p>
          <p className="text-sm text-muted mt-3">{next.about}</p>
          {stories.length > 0 && (
            <ul className="mt-4 space-y-1">
              {stories.map((post) => (
                <li key={post.id}>
                  <Link href={`/blog/${post.slug}`} className="text-sm text-link underline">{post.title}</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="max-w-2xl mb-12">
        <form method="get" action="/festivals" className="flex items-end gap-3 mb-5">
          <label className="text-xs font-semibold text-muted">
            Year
            <select name="year" defaultValue={year} key={year} className="block mt-1 px-3 py-2 rounded-lg bg-surface text-fg shadow text-sm">
              {CALENDAR_YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="px-5 py-2 rounded-lg bg-accent text-accent-fg text-xs font-semibold uppercase tracking-wider shadow">Show</button>
        </form>

        <ul className="space-y-3">
          {festivalsInYear(year).map((f) => (
            <li key={f.key} className={`flex justify-between gap-4 rounded-xl bg-surface shadow p-4 ${f.date < today ? "opacity-60" : ""}`}>
              <span className="text-sm font-serif text-fg">{f.name}</span>
              <span className="text-sm text-muted text-right">{formatFestivalDate(f.date)}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-faint mt-4">
          Dates are calculated for Delhi and can differ by a day from your local panchang. Please confirm before planning a puja.
        </p>
      </section>

      {products.length > 0 && next && (
        <section className="mb-12">
          <h2 className="text-lg font-serif text-fg mb-5">Pieces for {next.name.replace(" begins", "")}</h2>
          <ProductGrid products={products} />
        </section>
      )}
    </div>
  );
}

// app/festivals/page.tsx
// Festival calendar: the next festival with its countdown, pieces and stories,
// then any year to 2040. The year picker is a plain GET form, so it works
// without JavaScript and a year can be shared as a link.
export const dynamic = "force-dynamic";

import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getApprovedBlogPosts, getShopCandidates, getProductsForIds } from "@/app/utils/storeQueries";
import { CALENDAR_YEARS, festivalsInYear, nextFestival, todayInIndia, formatFestivalDate, pickRandom, TAGS, isSolemn } from "@/app/utils/festivals";
import ProductGrid from "@/app/components/ProductGrid";
import PriceDisplay from "@/app/components/PriceDisplay";
import { productHref } from "@/app/utils/slug";

export const metadata: Metadata = {
  title: "Festival Calendar 2027-2040 | TOHFA",
  description: "Dates of Diwali, Eid, Christmas, Gurpurab, Buddha Purnima and more, year by year, with their stories and gift ideas.",
  alternates: { canonical: "/festivals" },
};

function Tags({ tags }: { tags: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5 mt-2">
      {tags.map((t) => (
        <li
          key={t}
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
            t.endsWith("Holiday") ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted"
          }`}
        >
          {t}
        </li>
      ))}
    </ul>
  );
}

export default async function FestivalsPage({ searchParams }: { searchParams: Promise<{ year?: string; tag?: string }> }) {
  const today = todayInIndia();
  const next = nextFestival(today);
  const query = await searchParams;
  const requested = Number(query.year);
  const tag = TAGS.includes(query.tag ?? "") ? query.tag! : "";
  const year = CALENDAR_YEARS.includes(requested) ? requested : Number(next?.date.slice(0, 4) ?? CALENDAR_YEARS.at(-1));

  const [candidates, posts] = await Promise.all([getShopCandidates(), getApprovedBlogPosts()]);
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  // Up to four in-stock pieces per festival. Where the catalogue has none, a
  // different handful of chess sets and board games appears on each visit.
  const inStock = candidates.filter((p) => (p.inventory ?? 0) > 0);
  const games = inStock.filter((p) => /chess|board game/i.test(`${p.name} ${p.category}`)).map((p) => p.id);
  const pick = ({ key, products: test }: { key: string; products: RegExp }, count: number) => {
    if (isSolemn(key)) return { ids: [], games: false };
    const ids = inStock.filter((p) => test.test(`${p.name} ${p.category}`)).slice(0, count).map((p) => p.id);
    return ids.length > 0 ? { ids, games: false } : { ids: pickRandom(games, count), games: true };
  };
  const storyFor = (slugs: string[]) => slugs.map((slug) => bySlug.get(slug)).find(Boolean);
  const list = festivalsInYear(year).filter((f) => !tag || f.tags.includes(tag)).map((f) => ({ ...f, post: storyFor(f.stories), ...pick(f, 4) }));
  const upcoming = next ? pick(next, 8) : null;
  // Fetch every game, not just the ones drawn, so the cached read stays the same.
  const loaded = await getProductsForIds([...games, ...list.flatMap((f) => f.ids), ...(upcoming?.ids ?? [])]);
  const byId = new Map(loaded.map((p) => [p.id, p]));
  const products = (upcoming?.ids ?? []).flatMap((id) => byId.get(id) ?? []);
  const nextPost = next ? storyFor(next.stories) : undefined;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <h1 className="text-2xl sm:text-3xl font-serif text-fg mb-6">Festivals &amp; Holidays</h1>

      {next && (
        <section className="rounded-2xl bg-gradient-to-b from-surface to-accent-soft shadow-xl p-5 sm:p-8 mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-link">Next festival</p>
          <h2 className="text-2xl sm:text-3xl font-serif text-fg mt-2">{next.name}</h2>
          <p className="text-sm text-muted mt-1">{formatFestivalDate(next.date)}</p>
          <p className="text-4xl font-serif text-link mt-3">
            {next.daysLeft === 0 ? "Today" : `${next.daysLeft} day${next.daysLeft === 1 ? "" : "s"} to go`}
          </p>
          <Tags tags={next.tags} />
          <p className="text-sm text-muted mt-3">{next.about}</p>
          {nextPost && (
            <Link href={`/blog/${nextPost.slug}`} className="inline-block mt-4 text-sm text-link underline">
              Read: {nextPost.title}
            </Link>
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
          <label className="text-xs font-semibold text-muted">
            Show
            <select name="tag" defaultValue={tag} key={tag} className="block mt-1 px-3 py-2 rounded-lg bg-surface text-fg shadow text-sm">
              <option value="">All</option>
              {TAGS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="px-5 py-2 rounded-lg bg-accent text-accent-fg text-xs font-semibold uppercase tracking-wider shadow">Show</button>
        </form>

        <ul className="space-y-4">
          {list.map((f) => (
            <li key={`${f.key}-${f.date}`} className="rounded-2xl bg-surface shadow-lg p-4">
              <div className={`flex justify-between gap-4 ${f.date < today ? "opacity-60" : ""}`}>
                <h3 className="text-base font-serif text-fg">{f.name}</h3>
                <span className="text-sm text-muted text-right">{formatFestivalDate(f.date)}</span>
              </div>
              <Tags tags={f.tags} />
              <p className="text-xs text-muted mt-1">{f.about}</p>
              {f.post && (
                <Link href={`/blog/${f.post.slug}`} className="inline-block py-2 text-sm text-link underline">
                  Read about {f.name.replace(" begins", "")}
                </Link>
              )}
              {f.ids.some((id) => byId.has(id)) && (
                <>
                  <p className="mt-1 mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-faint">{f.games ? "You may also like" : "Recommended to buy"}</p>
                  <ul className="flex gap-3 overflow-x-auto snap-x pb-2">
                    {f.ids.flatMap((id) => byId.get(id) ?? []).map((product) => (
                      <li key={product.id} className="snap-start shrink-0 w-32">
                        <Link href={productHref(product)} className="block">
                          <span className="relative block w-32 h-32 rounded-xl overflow-hidden bg-surface-2 shadow">
                            {(product.thumb_url || product.image_url) && (
                              <Image src={product.thumb_url || product.image_url || ""} alt="" fill sizes="128px" className="object-cover" />
                            )}
                          </span>
                          <span className="mt-2 text-xs text-fg line-clamp-2">{product.name}</span>
                          <PriceDisplay price={Number(product.price)} category={product.category} className="text-link font-bold font-mono text-sm" showBadge={false} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </li>
          ))}
        </ul>
        <p className="text-xs text-faint mt-4">
          Dates are calculated for India and can differ by a day. Islamic dates depend on the sighting of the moon. Please confirm with your local calendar.
        </p>
      </section>

      {products.length > 0 && next && (
        <section className="mb-12">
          <h2 className="text-lg font-serif text-fg mb-5">{upcoming?.games ? "You may also like" : `Pieces for ${next.name.replace(" begins", "")}`}</h2>
          <ProductGrid products={products} />
        </section>
      )}
    </div>
  );
}

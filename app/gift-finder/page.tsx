// app/gift-finder/page.tsx
// Three questions, then a shortlist. A plain GET form with radio "chips": no
// client JavaScript, the back button works, and a result can be shared.
export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { getShopCandidates, getProductsInOrder } from "@/app/utils/storeQueries";
import { findGifts, OCCASIONS, RECIPIENTS, BUDGETS } from "@/app/utils/giftFinder";
import ProductGrid from "@/app/components/ProductGrid";

export const metadata: Metadata = {
  title: "Gift Finder | TOHFA",
  description: "Choose the occasion, the person and your budget, and get a shortlist of gifts from TOHFA.",
  alternates: { canonical: "/gift-finder" },
};

function Question({ name, title, options, chosen }: { name: string; title: string; options: readonly { key: string; label: string }[]; chosen?: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-fg mb-3">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.key} className="cursor-pointer">
            <input type="radio" name={name} value={option.key} defaultChecked={option.key === chosen} required className="peer sr-only" />
            <span className="block rounded-full bg-surface shadow px-4 py-2.5 text-sm text-muted transition peer-checked:bg-accent peer-checked:text-accent-fg peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default async function GiftFinderPage({
  searchParams,
}: {
  searchParams: Promise<{ occasion?: string; recipient?: string; budget?: string }>;
}) {
  const choice = await searchParams;
  const asked = Boolean(choice.occasion && choice.recipient && choice.budget);
  const products = asked ? await getProductsInOrder(findGifts(await getShopCandidates(), choice)) : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <h1 className="text-2xl sm:text-3xl font-serif text-fg mb-2">Gift Finder</h1>
      <p className="text-sm text-muted mb-6">Three taps to a shortlist.</p>

      <form
        method="get"
        action="/gift-finder"
        key={JSON.stringify(choice)}
        className="max-w-2xl space-y-6 rounded-2xl bg-gradient-to-b from-surface to-accent-soft shadow-xl p-4 sm:p-6 mb-10"
      >
        <Question name="occasion" title="1. What's the occasion?" options={OCCASIONS} chosen={choice.occasion} />
        <Question name="recipient" title="2. Who is it for?" options={RECIPIENTS} chosen={choice.recipient} />
        <Question name="budget" title="3. Your budget" options={BUDGETS} chosen={choice.budget} />
        <button type="submit" className="w-full sm:w-auto px-8 py-3 rounded-lg bg-accent text-accent-fg text-xs font-semibold uppercase tracking-wider shadow-lg">
          Show gifts
        </button>
      </form>

      {asked &&
        (products.length > 0 ? (
          <ProductGrid products={products} />
        ) : (
          <p className="text-sm text-muted">Nothing in stock in that budget just now. Try the next budget up.</p>
        ))}
    </div>
  );
}

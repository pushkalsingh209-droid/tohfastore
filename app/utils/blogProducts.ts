// app/utils/blogProducts.ts
// Picks the "related" products that top a blog post's carousel up to a full
// batch. Pure, so the matching is unit-tested without a database.
//
// Ranked by closeness rather than sales: shared words with the post or its
// linked pieces, then the same category as those pieces. The batch is always
// filled, so anything else in stock comes last.

export interface MatchableProduct {
  id: number;
  name: string | null;
  category: string | null;
  inventory: number | null;
}

// Words that appear across the whole catalogue and most posts, so sharing one
// says nothing about what the article is about.
const GENERIC_WORDS = new Set(
  [
    "the", "and", "for", "with", "your", "our", "from", "this", "that", "how", "why", "what", "which", "when",
    "best", "top", "guide", "idea", "ideas", "buy", "online", "india", "indian", "tohfa",
    "gift", "gifting", "home", "house", "decor", "decoration", "brass", "metal", "handmade", "handcrafted",
    "handicraft", "idol", "statue", "murti", "piece", "set", "small", "large", "big", "mini", "antique",
    "premium", "beautiful", "traditional", "festival", "festive", "puja", "pooja", "diwali",
  ].map(stem),
);

// Trailing-s only: enough to make "diyas"/"diya" meet, without a real stemmer.
function stem(word: string): string {
  return word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word;
}

export function significantWords(text: string): Set<string> {
  const words = text.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
  return new Set(words.filter((w) => w.length >= 3).map(stem).filter((w) => !GENERIC_WORDS.has(w)));
}

export function pickRelatedProductIds(
  post: { title: string; category: string | null; keywords?: string[] },
  linked: { id: number; name: string | null; category?: string | null }[],
  products: MatchableProduct[],
  limit: number,
): number[] {
  const linkedIds = new Set(linked.map((p) => p.id));
  const linkedCategories = new Set(linked.map((p) => p.category).filter(Boolean));
  const titleWords = significantWords(post.title);
  const otherWords = significantWords(
    [post.category ?? "", ...(post.keywords ?? []), ...linked.map((p) => p.name ?? "")].join(" "),
  );

  return products
    .filter((p) => (p.inventory ?? 0) > 0 && !linkedIds.has(p.id))
    .map((p) => {
      let score = 0;
      // A word in the title is what the post is about; keywords and category
      // are supporting evidence.
      for (const word of significantWords(p.name ?? "")) {
        if (titleWords.has(word)) score += 3;
        else if (otherWords.has(word)) score += 1;
      }
      for (const word of significantWords(p.category ?? "")) {
        if (titleWords.has(word) || otherWords.has(word)) score += 1;
      }
      if (linkedCategories.has(p.category)) score += 2;
      return { id: p.id, score };
    })
    .sort((a, b) => b.score - a.score || a.id - b.id)
    .slice(0, limit)
    .map((p) => p.id);
}

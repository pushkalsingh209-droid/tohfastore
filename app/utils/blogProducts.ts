// app/utils/blogProducts.ts
// Picks products for a blog post that has none linked by an admin, so a reader
// of a Ganesha article still has a Ganesha piece to tap. Pure, so the matching
// is unit-tested without a database.
//
// Deliberately word matching rather than "show bestsellers": an unrelated
// product under an article reads as an advert, so a post that matches nothing
// shows nothing.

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

export function pickBlogProductIds(
  post: { title: string; category: string | null; keywords?: string[] },
  products: MatchableProduct[],
  limit = 4,
): number[] {
  const titleWords = significantWords(post.title);
  const otherWords = significantWords([post.category ?? "", ...(post.keywords ?? [])].join(" "));

  return products
    .filter((p) => (p.inventory ?? 0) > 0)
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
      return { id: p.id, score };
    })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score || a.id - b.id)
    .slice(0, limit)
    .map((p) => p.id);
}

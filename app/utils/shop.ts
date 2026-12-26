// app/utils/shop.ts
// "Shop by deity" matching. Products carry no deity field, so this reads the
// name -- including the spellings actually in the catalogue (Sarswati,
// Bhudha, Laxmi). Pure and unit-tested; a new product is picked up as soon as
// its name mentions the deity, with nothing to tag in admin.

export interface ShopCandidate {
  id: number;
  name: string | null;
  category: string | null;
  price: number | null;
  inventory: number | null;
}

export interface Deity {
  slug: string;
  name: string;
  pattern: RegExp;
}

export const DEITIES: Deity[] = [
  { slug: "ganesha", name: "Ganesha", pattern: /ganesh|ganpati|vinayak/i },
  { slug: "lakshmi", name: "Lakshmi", pattern: /lakshmi|laxmi/i },
  { slug: "krishna", name: "Krishna", pattern: /krishna|gopal/i },
  { slug: "shiva", name: "Shiva", pattern: /\bshiv|natraj|nataraj|ardhanari|mahadev/i },
  { slug: "durga", name: "Durga & Kali", pattern: /durga|\bambe\b|\bkali\b/i },
  { slug: "hanuman", name: "Hanuman", pattern: /hanuman|bajrang/i },
  { slug: "saraswati", name: "Saraswati", pattern: /saraswati|sarswati/i },
  { slug: "ram", name: "Shri Ram", pattern: /\bram\b/i },
  { slug: "buddha", name: "Buddha", pattern: /buddha|bhudha/i },
];

export function getDeity(slug: string): Deity | undefined {
  return DEITIES.find((d) => d.slug === slug);
}

// In-stock first, otherwise the order the catalogue gave.
export function deityProductIds(deity: Deity, products: ShopCandidate[]): number[] {
  return products
    .filter((p) => deity.pattern.test(p.name ?? ""))
    .sort((a, b) => Number((b.inventory ?? 0) > 0) - Number((a.inventory ?? 0) > 0))
    .map((p) => p.id);
}

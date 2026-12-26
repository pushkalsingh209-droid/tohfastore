// app/utils/sizeGuide.ts
// "How big is it?" on the product page. Height comes from the product's
// height_cm, else from "N inch" in its name (about a third of the catalogue
// writes it only there).

// Things nearly every shopper has held.
export const REFERENCES = [
  { name: "a bank card", cm: 8.6 },
  { name: "a smartphone", cm: 15 },
  { name: "a 1-litre bottle", cm: 27 },
  { name: "a dining chair seat", cm: 45 },
] as const;

// Height isn't what these are bought by (and "inch" there means board width).
const NOT_APPLICABLE = /earring|keychain|board game|chess/i;

export function productHeightCm(product: { name?: string | null; category?: string | null; height_cm?: number | null }): number | null {
  if (NOT_APPLICABLE.test(`${product.name} ${product.category}`)) return null;
  if (product.height_cm && product.height_cm > 0) return Math.round(Number(product.height_cm) * 10) / 10;
  // "4.5inch", "5 inch", "3-4inch" (midpoint), "11-12 inch".
  const match = /(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\s*-?\s*inch/i.exec(product.name ?? "");
  if (!match) return null;
  const inches = (Number(match[1]) + Number(match[2] ?? match[1])) / 2;
  return inches > 0 ? Math.round(inches * 2.54 * 10) / 10 : null;
}

// The reference nearest in proportion, so the two drawings stay comparable.
export function referenceFor(cm: number): (typeof REFERENCES)[number] {
  return REFERENCES.reduce((best, r) => (Math.abs(Math.log(r.cm / cm)) < Math.abs(Math.log(best.cm / cm)) ? r : best));
}

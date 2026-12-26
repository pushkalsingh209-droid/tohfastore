// app/utils/giftFinder.ts
// The three-question gift finder. Products aren't tagged by occasion or
// recipient, so each choice is a set of words matched against "name category".
// Budget and stock are strict; occasion and recipient only rank, so an honest
// answer within budget always comes back.
import type { ShopCandidate } from "@/app/utils/shop";

export const OCCASIONS = [
  { key: "festival", label: "Diwali & festivals", words: /lakshmi|laxmi|ganesh|diya|lamp|kuber/i },
  { key: "housewarming", label: "Housewarming", words: /ganesh|lakshmi|laxmi|buddha|elephant|wall hanging|lota/i },
  { key: "wedding", label: "Wedding or anniversary", words: /radha|couple|pair|lakshmi ganesha|peacock/i },
  { key: "birthday", label: "Birthday", words: /chess|board game|earring|krishna|ganesh|angel/i },
  { key: "return", label: "Return gifts", words: /pocket|pan |keychain|diya|frame/i },
] as const;

export const RECIPIENTS = [
  { key: "parents", label: "Parents or elders", words: /pocket temple|diya|lamp|lota|ram |krishna|shiv|lakshmi|hanuman/i },
  { key: "friend", label: "A friend", words: /earring|keychain|board game|buddha|ganesh/i },
  { key: "couple", label: "A couple", words: /radha|couple|pair|lakshmi ganesha|peacock/i },
  { key: "colleague", label: "Colleague or boss", words: /ganesh|buddha|chess|elephant|camel|decor/i },
] as const;

export const BUDGETS = [
  { key: "500", label: "Under ₹500", min: 0, max: 500 },
  { key: "1500", label: "₹500 – 1,500", min: 500, max: 1500 },
  { key: "5000", label: "₹1,500 – 5,000", min: 1500, max: 5000 },
  { key: "above", label: "Above ₹5,000", min: 5000, max: Infinity },
] as const;

export function findGifts(
  products: ShopCandidate[],
  choice: { occasion?: string; recipient?: string; budget?: string },
  limit = 12,
): number[] {
  const occasion = OCCASIONS.find((o) => o.key === choice.occasion);
  const recipient = RECIPIENTS.find((r) => r.key === choice.recipient);
  const budget = BUDGETS.find((b) => b.key === choice.budget);

  const inBudget = products.filter((p) => {
    const price = Number(p.price);
    // Bands include their upper edge: a ₹500 piece is "under ₹500".
    return (p.inventory ?? 0) > 0 && price > 0 && (!budget || (price <= budget.max && (budget.min === 0 || price > budget.min)));
  });
  const scored = inBudget.map((p) => {
    const text = `${p.name} ${p.category}`;
    return { id: p.id, score: (occasion?.words.test(text) ? 2 : 0) + (recipient?.words.test(text) ? 1 : 0) };
  });
  const matched = scored.filter((p) => p.score > 0);
  return (matched.length > 0 ? matched : scored)
    .sort((a, b) => b.score - a.score || a.id - b.id)
    .slice(0, limit)
    .map((p) => p.id);
}

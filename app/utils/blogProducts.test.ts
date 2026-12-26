import { describe, it, expect } from "vitest";
import { pickRelatedProductIds, significantWords, type MatchableProduct } from "./blogProducts";

const product = (id: number, name: string, category = "Decor", inventory = 5): MatchableProduct => ({
  id,
  name,
  category,
  inventory,
});

describe("significantWords", () => {
  it("drops generic words and folds plurals", () => {
    expect([...significantWords("Best Brass Diyas for Diwali Gifts")]).toEqual(["diya"]);
  });
});

describe("pickRelatedProductIds", () => {
  const post = { title: "Why Ganesha is worshipped first", category: null, keywords: ["brass diya"] };

  it("ranks a title match above a keyword match, and fills the rest", () => {
    const products = [product(1, "Wall Hanging"), product(2, "Brass Diya"), product(3, "Ganesha Idol")];
    expect(pickRelatedProductIds(post, [], products, 6)).toEqual([3, 2, 1]);
  });

  it("prefers the linked pieces' category and never repeats them", () => {
    const linked = [product(1, "Ganesha Idol", "Idols")];
    const products = [...linked, product(2, "Wall Hanging"), product(3, "Kuber Figure", "Idols")];
    expect(pickRelatedProductIds(post, linked, products, 5)).toEqual([3, 2]);
  });

  it("skips out-of-stock products and respects the limit", () => {
    const products = [product(1, "Ganesha A", "Decor", 0), product(2, "Ganesha B"), product(3, "Ganesha C")];
    expect(pickRelatedProductIds(post, [], products, 1)).toEqual([2]);
  });
});

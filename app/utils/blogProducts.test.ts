import { describe, it, expect } from "vitest";
import { pickBlogProductIds, significantWords, type MatchableProduct } from "./blogProducts";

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

describe("pickBlogProductIds", () => {
  const post = { title: "Why Ganesha is worshipped first", category: null, keywords: ["brass diya"] };

  it("ranks a title match above a keyword match", () => {
    const products = [product(1, "Brass Diya"), product(2, "Ganesha Idol")];
    expect(pickBlogProductIds(post, products)).toEqual([2, 1]);
  });

  it("returns nothing when only generic words are shared", () => {
    expect(pickBlogProductIds(post, [product(1, "Antique Brass Gift Set")])).toEqual([]);
  });

  it("matches on the product category", () => {
    const chess = { title: "Learning chess at home", category: null };
    expect(pickBlogProductIds(chess, [product(7, "Rosewood Board", "Chess Sets")])).toEqual([7]);
  });

  it("skips out-of-stock products and respects the limit", () => {
    const products = [product(1, "Ganesha A", "Decor", 0), product(2, "Ganesha B"), product(3, "Ganesha C")];
    expect(pickBlogProductIds(post, products, 1)).toEqual([2]);
  });
});

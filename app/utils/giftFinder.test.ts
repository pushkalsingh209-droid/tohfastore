import { describe, it, expect } from "vitest";
import { findGifts } from "./giftFinder";
import type { ShopCandidate } from "./shop";

const product = (id: number, name: string, price: number, inventory = 3): ShopCandidate => ({
  id,
  name,
  category: "Gifts",
  price,
  inventory,
});

describe("findGifts", () => {
  const products = [
    product(1, "Radha Krishna 5 inch", 2500),
    product(2, "Camel Brass", 2900),
    product(3, "Peacock Diya", 500),
    product(4, "Lakshmi Ganesha", 2200, 0),
  ];

  it("keeps to the budget, edges included, and skips sold-out pieces", () => {
    expect(findGifts(products, { budget: "500" })).toEqual([3]);
    expect(findGifts(products, { budget: "5000" })).toEqual([1, 2]);
  });

  it("ranks by occasion and recipient", () => {
    expect(findGifts(products, { budget: "5000", occasion: "wedding", recipient: "couple" })).toEqual([1]);
  });

  it("falls back to everything in budget when no words match", () => {
    expect(findGifts(products, { budget: "500", occasion: "birthday" })).toEqual([3]);
  });
});

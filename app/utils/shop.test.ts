import { describe, it, expect } from "vitest";
import { deityProductIds, getDeity, type ShopCandidate } from "./shop";

const product = (id: number, name: string, inventory = 5): ShopCandidate => ({
  id,
  name,
  category: "Idols",
  price: 1000,
  inventory,
});

describe("deityProductIds", () => {
  it("reads the catalogue's own spellings", () => {
    const products = [product(1, "Sarswati 4.5inch Pocket Temple"), product(2, "3D Ganesha Pocket Temple")];
    expect(deityProductIds(getDeity("saraswati")!, products)).toEqual([1]);
    expect(deityProductIds(getDeity("ganesha")!, products)).toEqual([2]);
  });

  it("matches short names only as whole words", () => {
    const products = [product(1, "Ram Darbaar Frame"), product(2, "Ceramic Lamp"), product(3, "Kalindi Vase")];
    expect(deityProductIds(getDeity("ram")!, products)).toEqual([1]);
    expect(deityProductIds(getDeity("durga")!, products)).toEqual([]);
  });

  it("puts sold-out pieces last", () => {
    const products = [product(1, "Ganesha A", 0), product(2, "Ganesha B")];
    expect(deityProductIds(getDeity("ganesha")!, products)).toEqual([2, 1]);
  });
});

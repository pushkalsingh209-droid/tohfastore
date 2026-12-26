import { describe, it, expect } from "vitest";
import { productHeightCm, referenceFor } from "./sizeGuide";

describe("productHeightCm", () => {
  it("prefers height_cm, else reads inches from the name", () => {
    expect(productHeightCm({ name: "Idol 5 inch", height_cm: 14 })).toBe(14);
    expect(productHeightCm({ name: "Radha Krishna 5 inch" })).toBe(12.7);
    expect(productHeightCm({ name: "Kali Ma 3-4inch 250gm" })).toBe(8.9);
  });

  it("returns nothing without a height, or where height is meaningless", () => {
    expect(productHeightCm({ name: "Kuber" })).toBeNull();
    expect(productHeightCm({ name: "Brass Chess Set 12 inch" })).toBeNull();
  });
});

describe("referenceFor", () => {
  it("picks the nearest familiar object", () => {
    expect(referenceFor(5).name).toBe("a bank card");
    expect(referenceFor(13).name).toBe("a smartphone");
    expect(referenceFor(30).name).toBe("a 1-litre bottle");
  });
});

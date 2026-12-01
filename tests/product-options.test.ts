import { describe, expect, it } from "vitest";
import {
  composeProductSize,
  defaultProductPrices,
  defaultProductSizes,
  normalizeProductSize,
  parseProductOptionPreferences,
} from "@/lib/product-options";
import { plateGrams } from "@/lib/payments/shipping-table";

describe("product sizes", () => {
  it("accepts length x width and length x width x height", () => {
    expect(normalizeProductSize("22x30")).toBe("22 x 30 cm");
    expect(normalizeProductSize(" 10 × 8,5 x 15 cm ")).toBe("10 x 8.5 x 15 cm");
    expect(normalizeProductSize("10 x 8 x")).toBeNull();
    expect(normalizeProductSize("10 x 8 x 0")).toBeNull();
    expect(normalizeProductSize("10 x 8 x 201")).toBeNull();
    expect(normalizeProductSize("10 x 8 x 15 x 2")).toBeNull();
  });

  it("builds the size from the three boxes, the height being optional", () => {
    expect(composeProductSize("20", "30", "")).toBe("20 x 30 cm");
    expect(composeProductSize("10", "8", "15")).toBe("10 x 8 x 15 cm");
    expect(composeProductSize("10", "", "15")).toBeNull();
    expect(composeProductSize("abc", "8", "")).toBeNull();
  });

  it("keeps estimating the weight from length and width", () => {
    expect(plateGrams("20 x 30 x 2 cm")).toBe(plateGrams("20 x 30 cm"));
  });
});

describe("parseProductOptionPreferences", () => {
  it("uses the two standard sizes and five-euro price by default", () => {
    expect(parseProductOptionPreferences(null)).toEqual({
      sizes: defaultProductSizes,
      prices: defaultProductPrices,
    });
  });

  it("keeps custom sizes and prices alongside the defaults", () => {
    expect(
      parseProductOptionPreferences(
        JSON.stringify({ sizes: [" 50 × 70 cm "], prices: [7.5, 5] }),
      ),
    ).toEqual({
      sizes: [...defaultProductSizes, "50 × 70 cm"],
      prices: [...defaultProductPrices, 7.5],
    });
  });

  it("ignores invalid and duplicate custom values", () => {
    expect(
      parseProductOptionPreferences(
        JSON.stringify({ sizes: ["20 x 30 cm", " ", 12], prices: [-1, "oops", 5, 10] }),
      ),
    ).toEqual({ sizes: defaultProductSizes, prices: defaultProductPrices });
  });

  it("falls back safely when stored JSON is malformed", () => {
    expect(parseProductOptionPreferences("{")).toEqual({
      sizes: defaultProductSizes,
      prices: defaultProductPrices,
    });
  });
});

import { describe, expect, it } from "vitest";
import { parseExtraCategoryIds, parseNewProductInput, productMaxExtraCategories } from "@/lib/validators/product";

const MAIN = "0a2b2920-9d0f-4536-8f29-6c7c08669243";
const MOTO = "1b3c4d5e-6f70-4a81-9b92-a3b4c5d6e7f8";
const ROUTE66 = "2c4d6e8f-1a2b-4c3d-8e4f-5a6b7c8d9e0f";

const baseProduct = {
  referenceCode: "PFD-30",
  name: "Plaque moto R66",
  categoryId: MAIN,
  size: "20 x 30 cm",
  price: "5",
  status: "PUBLISHED",
};

describe("second location of a product", () => {
  it("allows one place besides the main category", () => {
    expect(productMaxExtraCategories).toBe(1);
    expect(parseExtraCategoryIds([MOTO], MAIN)).toEqual({ ok: true, data: [MOTO] });
    expect(parseExtraCategoryIds([MOTO, ROUTE66], MAIN)).toEqual({ ok: false });
  });

  it("drops duplicates and the main category, and lowercases ids", () => {
    expect(parseExtraCategoryIds([MOTO.toUpperCase(), MOTO], MAIN)).toEqual({ ok: true, data: [MOTO] });
    expect(parseExtraCategoryIds([MAIN], MAIN)).toEqual({ ok: true, data: [] });
    expect(parseExtraCategoryIds([], MAIN)).toEqual({ ok: true, data: [] });
  });

  it("keeps the stored places when nothing is sent and rejects malformed values", () => {
    expect(parseExtraCategoryIds(undefined, MAIN)).toEqual({ ok: true, data: undefined });
    expect(parseExtraCategoryIds("moto", MAIN)).toEqual({ ok: false });
    expect(parseExtraCategoryIds(["not-an-id"], MAIN)).toEqual({ ok: false });
  });

  it("is part of the product input only when sent", () => {
    const withExtra = parseNewProductInput({ ...baseProduct, extraCategoryIds: [ROUTE66] });
    expect(withExtra).toMatchObject({ ok: true, data: { categoryId: MAIN, extraCategoryIds: [ROUTE66] } });
    const without = parseNewProductInput(baseProduct);
    expect(without.ok && "extraCategoryIds" in without.data).toBe(false);
    expect(parseNewProductInput({ ...baseProduct, extraCategoryIds: [ROUTE66, MOTO] }).ok).toBe(false);
  });
});

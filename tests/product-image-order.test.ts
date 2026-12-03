import { describe, expect, it } from "vitest";
import { parseImageOrder, parseNewProductInput, productMaxImages, resolveImageOrder } from "@/lib/validators/product";

const A = "/uploads/products/11111111-1111-4111-8111-111111111111.jpg";
const B = "/uploads/products/22222222-2222-4222-8222-222222222222.webp";
const OTHER = "/uploads/products/33333333-3333-4333-8333-333333333333.png";

describe("photo order of a product edit", () => {
  it("allows up to 8 photos", () => {
    expect(productMaxImages).toBe(8);
    const eight = ["keep:" + A, ...Array.from({ length: 7 }, (_, index) => `new:${index}`)];
    expect(parseImageOrder(eight).ok).toBe(true);
    expect(parseImageOrder([...eight, "new:7"]).ok).toBe(false);
  });

  it("reads kept and new photos and refuses anything else", () => {
    expect(parseImageOrder([`keep:${B}`, "new:0", `keep:${A}`])).toEqual({
      ok: true,
      data: [{ kind: "keep", url: B }, { kind: "new", index: 0 }, { kind: "keep", url: A }],
    });
    expect(parseImageOrder(undefined)).toEqual({ ok: true, data: undefined });
    expect(parseImageOrder([])).toEqual({ ok: true, data: [] });
    for (const bad of [["keep:/etc/passwd"], ["keep:https://example.com/a.jpg"], ["new:8"], ["new:x"], ["new:0", "new:0"], [42], "keep:" + A]) {
      expect(parseImageOrder(bad).ok, JSON.stringify(bad)).toBe(false);
    }
  });

  it("builds the final list: kept photos of the product and each new file once, in order", () => {
    const uploaded = ["/uploads/products/new-1.jpg", "/uploads/products/new-2.jpg"];
    expect(
      resolveImageOrder(
        [{ kind: "new", index: 1 }, { kind: "keep", url: B }, { kind: "new", index: 0 }],
        [A, B],
        uploaded,
      ),
    ).toEqual([uploaded[1], B, uploaded[0]]);
    // Removing every photo is allowed.
    expect(resolveImageOrder([], [A, B], [])).toEqual([]);
  });

  it("refuses photos of another product and files sent but not placed", () => {
    expect(resolveImageOrder([{ kind: "keep", url: OTHER }], [A, B], [])).toBeNull();
    expect(resolveImageOrder([{ kind: "keep", url: A }], [A], ["/uploads/products/unused.jpg"])).toBeNull();
    expect(resolveImageOrder([{ kind: "new", index: 1 }], [], ["/uploads/products/only.jpg"])).toBeNull();
  });

  it("is part of the product input only when sent", () => {
    const base = { referenceCode: "PFD-1", name: "Targa", categoryId: "0a2b2920-9d0f-4536-8f29-6c7c08669243", size: "20 x 30 cm", price: "5", status: "PUBLISHED" };
    expect(parseNewProductInput({ ...base, imageOrder: [`keep:${A}`] })).toMatchObject({ ok: true, data: { imageOrder: [{ kind: "keep", url: A }] } });
    const without = parseNewProductInput(base);
    expect(without.ok && "imageOrder" in without.data).toBe(false);
    expect(parseNewProductInput({ ...base, imageOrder: ["keep:nope"] }).ok).toBe(false);
  });
});

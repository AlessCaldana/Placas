import { describe, expect, it } from "vitest";
import { sortAdminProducts } from "@/components/admin/ProductSearchTable";
import type { AdminProduct } from "@/lib/demo-data";

const product = (reference: string, views?: number): AdminProduct => ({
  name: reference,
  reference,
  category: "—",
  price: 5,
  size: "20 x 30 cm",
  qty: null,
  views,
  state: "published",
});

// Server order: most recently created first, references not in sequence.
const products = [product("PFD-23", 4), product("PFD-9", 12), product("PFD-100"), product("PFD-22", 12)];
const references = (list: AdminProduct[]) => list.map((item) => item.reference);

describe("admin product list order", () => {
  it("sorts references by their number, not as text", () => {
    expect(references(sortAdminProducts(products, "referenceAsc", "fr"))).toEqual(["PFD-9", "PFD-22", "PFD-23", "PFD-100"]);
    expect(references(sortAdminProducts(products, "referenceDesc", "fr"))).toEqual(["PFD-100", "PFD-23", "PFD-22", "PFD-9"]);
  });

  it("puts the most viewed first, ties by reference, missing counts last", () => {
    expect(references(sortAdminProducts(products, "views", "fr"))).toEqual(["PFD-9", "PFD-22", "PFD-23", "PFD-100"]);
  });

  it("keeps the server order for the newest and does not change the input", () => {
    expect(references(sortAdminProducts(products, "newest", "fr"))).toEqual(["PFD-23", "PFD-9", "PFD-100", "PFD-22"]);
    sortAdminProducts(products, "referenceAsc", "fr");
    expect(references(products)).toEqual(["PFD-23", "PFD-9", "PFD-100", "PFD-22"]);
  });
});

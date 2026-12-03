import { describe, expect, it } from "vitest";
import { nextSort, sortAdminProducts } from "@/components/admin/ProductSearchTable";
import type { AdminProduct } from "@/lib/demo-data";

const product = (reference: string, extra: Partial<AdminProduct> = {}): AdminProduct => ({
  name: reference,
  reference,
  category: "—",
  price: 5,
  size: "20 x 30 cm",
  qty: null,
  state: "published",
  ...extra,
});

// Server order: most recently created first, references not in sequence.
const products = [
  product("PFD-23", { name: "Rosie's Diner", price: 6, qty: 2, views: 4, state: "draft" }),
  product("PFD-9", { name: "Apéro", price: 12, qty: null, views: 12 }),
  product("PFD-100", { name: "Moto", price: 0, qty: 7, state: "unavailable" }),
  product("PFD-22", { name: "London", price: 5, qty: 0, views: 12 }),
];
const references = (list: AdminProduct[]) => list.map((item) => item.reference);

describe("admin product list order", () => {
  it("sorts references by their number, not as text", () => {
    expect(references(sortAdminProducts(products, { key: "reference", dir: "asc" }, "fr"))).toEqual(["PFD-9", "PFD-22", "PFD-23", "PFD-100"]);
    expect(references(sortAdminProducts(products, { key: "reference", dir: "desc" }, "fr"))).toEqual(["PFD-100", "PFD-23", "PFD-22", "PFD-9"]);
  });

  it("sorts by price both ways, products without a price last", () => {
    expect(references(sortAdminProducts(products, { key: "price", dir: "asc" }, "fr"))).toEqual(["PFD-22", "PFD-23", "PFD-9", "PFD-100"]);
    expect(references(sortAdminProducts(products, { key: "price", dir: "desc" }, "fr"))).toEqual(["PFD-9", "PFD-23", "PFD-22", "PFD-100"]);
  });

  it("sorts by quantity and views, empty values last and ties by reference", () => {
    expect(references(sortAdminProducts(products, { key: "quantity", dir: "desc" }, "fr"))).toEqual(["PFD-100", "PFD-23", "PFD-22", "PFD-9"]);
    expect(references(sortAdminProducts(products, { key: "views", dir: "desc" }, "fr"))).toEqual(["PFD-9", "PFD-22", "PFD-23", "PFD-100"]);
  });

  it("sorts by name and by status (published, unavailable, draft)", () => {
    expect(references(sortAdminProducts(products, { key: "name", dir: "asc" }, "fr"))).toEqual(["PFD-9", "PFD-22", "PFD-100", "PFD-23"]);
    expect(references(sortAdminProducts(products, { key: "state", dir: "asc" }, "fr"))).toEqual(["PFD-9", "PFD-22", "PFD-100", "PFD-23"]);
  });

  it("keeps the server order for the newest and does not change the input", () => {
    expect(references(sortAdminProducts(products, { key: "newest", dir: "asc" }, "fr"))).toEqual(["PFD-23", "PFD-9", "PFD-100", "PFD-22"]);
    sortAdminProducts(products, { key: "price", dir: "asc" }, "fr");
    expect(references(products)).toEqual(["PFD-23", "PFD-9", "PFD-100", "PFD-22"]);
  });

  it("a click on a column sorts it, a second click reverses it", () => {
    expect(nextSort({ key: "reference", dir: "asc" }, "price")).toEqual({ key: "price", dir: "asc" });
    expect(nextSort({ key: "price", dir: "asc" }, "price")).toEqual({ key: "price", dir: "desc" });
    expect(nextSort({ key: "price", dir: "desc" }, "price")).toEqual({ key: "price", dir: "asc" });
    expect(nextSort({ key: "price", dir: "asc" }, "views")).toEqual({ key: "views", dir: "desc" });
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ product: { findMany: vi.fn() } }));
const tree = vi.hoisted(() => ({ rows: [] as unknown[] }));

vi.mock("@/lib/db", () => ({ getDb: () => db, isDatabaseConfigured: () => true }));
vi.mock("@/lib/services/categories", () => ({ loadCategoryTree: async () => tree.rows }));

import { listPublicProducts } from "@/lib/services/products";

const category = (id: string, name: string, parentId: string | null, active = true) => ({
  id,
  name,
  parentId,
  active,
  countsAsItems: false,
  translations: [{ locale: "FR", name: `${name} FR` }],
});

const plate = (extraCategoryIds: string[]) => ({
  id: "p1",
  name: "Targa moto R66",
  description: null,
  material: null,
  categoryId: "moto",
  size: "20 x 30 cm",
  price: { toFixed: () => "5.00" },
  referenceCode: "PFD-30",
  brand: null,
  model: null,
  status: "PUBLISHED",
  quantity: null,
  images: [],
  translations: [],
  extraCategories: extraCategoryIds.map((categoryId) => ({ categoryId })),
});

beforeEach(() => {
  tree.rows = [
    category("plates", "Targhe", null),
    category("moto", "Moto", "plates"),
    category("ideas", "Idee regalo", null),
    category("route66", "Route 66", "ideas"),
    category("hidden", "Nascosta", "ideas", false),
  ];
});

describe("public catalogue with a second location", () => {
  it("lists the product under both branches but keeps the main path", async () => {
    db.product.findMany.mockResolvedValue([plate(["route66"])]);
    const [product] = await listPublicProducts("fr");
    expect(product.categoryIds).toEqual(["moto", "plates", "route66", "ideas"]);
    expect(product.path).toBe("Targhe FR · Moto FR");
    expect(product.searchText).toContain("Route 66 FR");
  });

  it("ignores a second location whose branch is hidden", async () => {
    db.product.findMany.mockResolvedValue([plate(["hidden"])]);
    const [product] = await listPublicProducts("fr");
    expect(product.categoryIds).toEqual(["moto", "plates"]);
  });
});

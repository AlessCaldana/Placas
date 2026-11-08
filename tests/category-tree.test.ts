import { describe, expect, it } from "vitest";
import {
  categoryChain,
  categoryDescendantIds,
  categorySearchNames,
  categorySubtreeHeight,
  categoryTranslationsRecord,
  chainCountsAsItems,
  indexCategories,
  isCategoryChainActive,
  localizeCategoryName,
  uniqueCategorySlug,
  type CategoryTreeNode,
} from "@/lib/category-tree";
import {
  isCategoryId,
  parseCategoryUpdateInput,
  parseNewCategoryInput,
} from "@/lib/validators/category";

const node = (id: string, parentId: string | null, extra: Partial<CategoryTreeNode> = {}): CategoryTreeNode => ({
  id,
  name: id,
  parentId,
  active: true,
  countsAsItems: false,
  ...extra,
});

const rows: CategoryTreeNode[] = [
  node("plaques", null),
  node("p2030", "plaques"),
  node("voitures", "p2030", {
    name: "Voitures",
    translations: [
      { locale: "IT", name: "Auto" },
      { locale: "EN", name: "  " },
    ],
  }),
  node("cadeaux", null, { countsAsItems: true }),
  node("pops", "cadeaux"),
];
const byId = indexCategories(rows);

describe("category tree", () => {
  it("returns the chain leaf first, with depth = length", () => {
    expect(categoryChain("voitures", byId)?.map((c) => c.id)).toEqual(["voitures", "p2030", "plaques"]);
    expect(categoryChain("plaques", byId)?.length).toBe(1);
    expect(categoryChain("missing", byId)).toBeNull();
  });

  it("rejects broken, looping or too deep chains", () => {
    const broken = indexCategories([node("a", "gone")]);
    expect(categoryChain("a", broken)).toBeNull();
    const loop = indexCategories([node("a", "b"), node("b", "a")]);
    expect(categoryChain("a", loop)).toBeNull();
    const deep = indexCategories([node("1", null), node("2", "1"), node("3", "2"), node("4", "3")]);
    expect(categoryChain("3", deep)?.length).toBe(3);
    expect(categoryChain("4", deep)).toBeNull();
  });

  it("hides a branch when any ancestor is hidden", () => {
    const hidden = indexCategories(rows.map((c) => (c.id === "p2030" ? { ...c, active: false } : c)));
    expect(isCategoryChainActive(categoryChain("voitures", hidden)!)).toBe(false);
    expect(isCategoryChainActive(categoryChain("plaques", hidden)!)).toBe(true);
  });

  it("inherits countsAsItems from any ancestor", () => {
    expect(chainCountsAsItems(categoryChain("pops", byId)!)).toBe(true);
    expect(chainCountsAsItems(categoryChain("voitures", byId)!)).toBe(false);
  });

  it("measures subtrees and descendants", () => {
    expect(categorySubtreeHeight("plaques", rows)).toBe(3);
    expect(categorySubtreeHeight("p2030", rows)).toBe(2);
    expect(categorySubtreeHeight("voitures", rows)).toBe(1);
    expect([...categoryDescendantIds("plaques", rows)].sort()).toEqual(["p2030", "voitures"]);
    expect(categoryDescendantIds("voitures", rows).size).toBe(0);
  });

  it("localizes names, falling back to the base name when blank or missing", () => {
    const voitures = byId.get("voitures")!;
    expect(localizeCategoryName(voitures, "it")).toBe("Auto");
    expect(localizeCategoryName(voitures, "en")).toBe("Voitures");
    expect(localizeCategoryName(voitures, "fr")).toBe("Voitures");
    expect(categoryTranslationsRecord(voitures)).toEqual({ it: "Auto", fr: "", es: "", en: "  ", nl: "", de: "" });
    expect(categorySearchNames(categoryChain("voitures", byId)!)).toContain("Auto");
  });

  it("keeps slugs unique and within 140 characters", () => {
    expect(uniqueCategorySlug("auto", new Set())).toBe("auto");
    expect(uniqueCategorySlug("auto", new Set(["auto", "auto-2"]))).toBe("auto-3");
    const long = "a".repeat(200);
    const first = uniqueCategorySlug(long, new Set());
    expect(first.length).toBe(140);
    const second = uniqueCategorySlug(long, new Set([first]));
    expect(second.length).toBeLessThanOrEqual(140);
    expect(second.endsWith("-2")).toBe(true);
  });
});

describe("category validators", () => {
  const id = "0a2b2920-9d0f-4536-8f29-6c7c08669243";

  it("accepts only UUID ids", () => {
    expect(isCategoryId(id)).toBe(true);
    expect(isCategoryId(id.toUpperCase())).toBe(true);
    expect(isCategoryId(`${id} `)).toBe(false);
    expect(isCategoryId("../etc")).toBe(false);
    expect(isCategoryId(null)).toBe(false);
  });

  it("parses a new category with defaults", () => {
    expect(parseNewCategoryInput({ name: "  Voitures   anciennes " })).toEqual({
      ok: true,
      data: { name: "Voitures anciennes", parentId: null, active: true, countsAsItems: false },
    });
    expect(
      parseNewCategoryInput({ name: "Pops", parentId: id, countsAsItems: true, translations: { it: "Pop" } }),
    ).toEqual({
      ok: true,
      data: { name: "Pops", parentId: id, active: true, countsAsItems: true, translations: { it: "Pop" } },
    });
    for (const body of [
      null,
      [],
      { name: "" },
      { name: "a".repeat(121) },
      { name: "A", parentId: "x" },
      { name: "A", active: "yes" },
      { name: "A", countsAsItems: 1 },
      { name: "A", translations: { it: 3 } },
      { name: "A", translations: "Auto" },
    ]) {
      expect(parseNewCategoryInput(body).ok).toBe(false);
    }
  });

  it("parses an edit with only the fields sent", () => {
    expect(parseCategoryUpdateInput({ active: false })).toEqual({ ok: true, data: { active: false } });
    expect(parseCategoryUpdateInput({ parentId: null })).toEqual({ ok: true, data: { parentId: null } });
    expect(
      parseCategoryUpdateInput({
        name: " Voitures ",
        parentId: id.toUpperCase(),
        countsAsItems: true,
        translations: { it: " Auto ", en: "", de: null, xx: "ignored" },
      }),
    ).toEqual({
      ok: true,
      data: {
        name: "Voitures",
        parentId: id,
        countsAsItems: true,
        translations: { it: "Auto", en: "", de: "" },
      },
    });
    expect(parseCategoryUpdateInput({ translations: { it: "a".repeat(120) } }).ok).toBe(true);
    for (const body of [
      {},
      { unknown: 1 },
      { name: "" },
      { name: "a".repeat(121) },
      { parentId: "Auto" },
      { parentId: 5 },
      { active: "false" },
      { countsAsItems: null },
      { translations: { it: "a".repeat(121) } },
      { translations: [] },
    ]) {
      expect(parseCategoryUpdateInput(body).ok).toBe(false);
    }
  });
});

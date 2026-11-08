import { describe, expect, it } from "vitest";
import {
  cascadeFor,
  catalogClick,
  catalogRows,
  categoryPath,
  deepestChoice,
  descendantIdsOf,
  parentCandidates,
  searchVisibleIds,
  subtreeHeight,
} from "@/lib/category-navigation";

// Same shape as the real tree: Idées cadeaux → 1 child; Plaques → 2 children; 20x30 → 2 themes.
const tree = [
  { id: "gifts", parentId: null, name: "Idées cadeaux" },
  { id: "mugs", parentId: "gifts", name: "Mugs" },
  { id: "plates", parentId: null, name: "Plaques décoratives en métal" },
  { id: "caps", parentId: "plates", name: "Capsules" },
  { id: "p2030", parentId: "plates", name: "Plaques 20x30 cm" },
  { id: "animals", parentId: "p2030", name: "Animaux" },
  { id: "cars", parentId: "p2030", name: "Voitures" },
];
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

describe("categoryPath", () => {
  it("returns the branch from the root down to the category", () => {
    expect(categoryPath("cars", tree).map((category) => category.id)).toEqual(["plates", "p2030", "cars"]);
    expect(categoryPath("gifts", tree).map((category) => category.id)).toEqual(["gifts"]);
  });

  it("is empty for unknown ids, broken chains and loops", () => {
    expect(categoryPath("missing", tree)).toEqual([]);
    expect(categoryPath(null, tree)).toEqual([]);
    expect(categoryPath("orphan", [{ id: "orphan", parentId: "gone" }])).toEqual([]);
    expect(categoryPath("a", [{ id: "a", parentId: "b" }, { id: "b", parentId: "a" }])).toEqual([]);
  });
});

describe("product form cascade", () => {
  it("preselects every level from the saved category, climbing through parentId", () => {
    expect(cascadeFor("cars", tree)).toEqual(["plates", "p2030", "cars"]);
    expect(cascadeFor("caps", tree)).toEqual(["plates", "caps", ""]);
    expect(cascadeFor("gifts", tree)).toEqual(["gifts", "", ""]);
    expect(cascadeFor(null, tree)).toEqual(["", "", ""]);
    expect(cascadeFor("missing", tree)).toEqual(["", "", ""]);
  });

  it("sends the deepest level chosen", () => {
    expect(deepestChoice(["plates", "p2030", "cars"])).toBe("cars");
    expect(deepestChoice(["plates", "p2030", ""])).toBe("p2030");
    expect(deepestChoice(["plates", "", ""])).toBe("plates");
    expect(deepestChoice(["", "", ""])).toBeNull();
  });
});

describe("tree measures", () => {
  it("finds descendants and the height of a branch", () => {
    expect([...descendantIdsOf("plates", tree)].sort()).toEqual(["animals", "caps", "cars", "p2030"]);
    expect(subtreeHeight("plates", tree)).toBe(3);
    expect(subtreeHeight("p2030", tree)).toBe(2);
    expect(subtreeHeight("cars", tree)).toBe(1);
  });
});

describe("parentCandidates (Sposta in / Dove va inserita)", () => {
  it("offers levels 1 and 2 in tree order for a new category", () => {
    expect(parentCandidates(null, tree, byName).map((category) => category.id)).toEqual([
      "gifts",
      "mugs",
      "plates",
      "caps",
      "p2030",
    ]);
  });

  it("never offers the category itself or its descendants", () => {
    const ids = parentCandidates("p2030", tree, byName).map((category) => category.id);
    expect(ids).not.toContain("p2030");
    expect(ids).not.toContain("animals");
  });

  it("keeps a branch with children within 3 levels", () => {
    // Plaques 20x30 cm has themes: it can only go below a main category.
    expect(parentCandidates("p2030", tree, byName).map((category) => category.id)).toEqual(["gifts", "plates"]);
    // A main category with 3 levels can only stay a main category.
    expect(parentCandidates("plates", tree, byName)).toEqual([]);
    // A theme can go below any level 1 or 2 category.
    expect(parentCandidates("cars", tree, byName).map((category) => category.id)).toContain("caps");
  });
});

describe("searchVisibleIds", () => {
  it("shows the matches, the branch above them and everything inside them", () => {
    const visible = searchVisibleIds(tree, (category) => category.name === "Voitures");
    expect([...visible].sort()).toEqual(["cars", "p2030", "plates"]);
    const parent = searchVisibleIds(tree, (category) => category.name === "Plaques 20x30 cm");
    expect([...parent].sort()).toEqual(["animals", "cars", "p2030", "plates"]);
  });
});

describe("public catalog rows", () => {
  it("shows only the main categories at first", () => {
    const rows = catalogRows([], tree);
    expect(rows).toHaveLength(1);
    expect(rows[0].items.map((category) => category.id)).toEqual(["gifts", "plates"]);
  });

  it("adds the subcategories, then the themes, of the opened categories", () => {
    const rows = catalogRows(["plates", "p2030", "cars"], tree);
    expect(rows.map((row) => row.parent?.id ?? null)).toEqual([null, "plates", "p2030"]);
    expect(rows[1].items.map((category) => category.id)).toEqual(["caps", "p2030"]);
    expect(rows[2].items.map((category) => category.id)).toEqual(["animals", "cars"]);
  });

  it("adds no row below a category without children", () => {
    expect(catalogRows(["plates", "caps"], tree)).toHaveLength(2);
  });

  it("ignores an open path that does not follow the tree", () => {
    expect(catalogRows(["gifts", "p2030"], tree)).toHaveLength(2);
  });
});

describe("catalogClick", () => {
  it("opens a category with children and goes to its row", () => {
    expect(catalogClick([], 0, "plates", tree)).toEqual({ openPath: ["plates"], reveal: "row" });
    expect(catalogClick(["plates"], 1, "p2030", tree)).toEqual({ openPath: ["plates", "p2030"], reveal: "row" });
  });

  it("goes to the products for a category without children, at any level", () => {
    expect(catalogClick(["plates"], 1, "caps", tree)).toEqual({ openPath: ["plates", "caps"], reveal: "results" });
    expect(catalogClick(["plates", "p2030"], 2, "cars", tree)).toEqual({
      openPath: ["plates", "p2030", "cars"],
      reveal: "results",
    });
    expect(catalogClick([], 0, "lonely", [...tree, { id: "lonely", parentId: null, name: "Solo" }])).toEqual({
      openPath: ["lonely"],
      reveal: "results",
    });
  });

  it("switches branch and closes the levels below", () => {
    expect(catalogClick(["plates", "p2030", "cars"], 0, "gifts", tree)).toEqual({ openPath: ["gifts"], reveal: "row" });
    expect(catalogClick(["plates", "p2030", "cars"], 1, "caps", tree).openPath).toEqual(["plates", "caps"]);
  });

  it("closes the card when it is clicked again, without moving the page", () => {
    expect(catalogClick(["plates", "p2030"], 1, "p2030", tree)).toEqual({ openPath: ["plates"], reveal: "none" });
    expect(catalogClick(["plates"], 0, "plates", tree)).toEqual({ openPath: [], reveal: "none" });
  });
});

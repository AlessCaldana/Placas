import { describe, expect, it } from "vitest";
import { activeCategoryBranchWhere, draftCategoryPlaceholder } from "@/lib/category-tree";
import { parseCategoryUpdateInput, parseNewCategoryInput } from "@/lib/validators/category";

describe("reserved category names", () => {
  it("refuses names starting with __ when creating or renaming", () => {
    expect(parseNewCategoryInput({ name: "__draft__" }).ok).toBe(false);
    expect(parseNewCategoryInput({ name: "__Draft__" }).ok).toBe(false);
    expect(parseCategoryUpdateInput({ name: "__x" }).ok).toBe(false);
    expect(parseNewCategoryInput({ name: "Route 66" }).ok).toBe(true);
  });

  it("keeps the draft placeholder out of every public query", () => {
    expect(activeCategoryBranchWhere.NOT).toEqual({ parentId: null, name: draftCategoryPlaceholder });
  });
});

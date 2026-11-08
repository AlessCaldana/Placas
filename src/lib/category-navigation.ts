/**
 * Pure helpers to walk the 3-level category tree (root → sub → theme) on the
 * client: public catalog rows, admin tree and the product form cascade. They
 * only need `id` and `parentId`, so they work with every category shape.
 */

/** Root = 1, child = 2, grandchild = 3 (same limit as the API). */
export const categoryLevels = 3;

export type CategoryLink = { id: string; parentId: string | null };

export function childrenOf<T extends CategoryLink>(
  parentId: string | null,
  categories: readonly T[],
): T[] {
  return categories.filter((category) => category.parentId === parentId);
}

/**
 * The category and its ancestors, from the root down to `id`. Empty when the
 * id is unknown, the chain is broken, loops or is deeper than the limit.
 */
export function categoryPath<T extends CategoryLink>(
  id: string | null | undefined,
  categories: readonly T[],
): T[] {
  if (!id) return [];
  const byId = new Map(categories.map((category) => [category.id, category]));
  const path: T[] = [];
  let current = byId.get(id);
  while (current) {
    if (path.length >= categoryLevels) return [];
    path.unshift(current);
    if (!current.parentId) return path;
    current = byId.get(current.parentId);
  }
  return [];
}

/** Level of a category: 1 for a root; 0 when it is unknown or the chain is broken. */
export function categoryDepth(id: string, categories: readonly CategoryLink[]): number {
  return categoryPath(id, categories).length;
}

/** Ids of every category below `id` (not including it). */
export function descendantIdsOf(id: string, categories: readonly CategoryLink[]): Set<string> {
  const found = new Set<string>();
  const pending = [id];
  while (pending.length) {
    const parent = pending.pop()!;
    for (const category of categories) {
      if (category.parentId === parent && category.id !== id && !found.has(category.id)) {
        found.add(category.id);
        pending.push(category.id);
      }
    }
  }
  return found;
}

/** Levels below and including `id`: 1 for a category without children. */
export function subtreeHeight(id: string, categories: readonly CategoryLink[]): number {
  const below = descendantIdsOf(id, categories);
  let height = 1;
  for (const descendant of below) {
    let level = 1;
    let current = categories.find((category) => category.id === descendant);
    while (current && current.id !== id && level <= categoryLevels + 1) {
      level += 1;
      const parentId: string | null = current.parentId;
      current = categories.find((category) => category.id === parentId);
    }
    height = Math.max(height, level);
  }
  return height;
}

/**
 * Categories `id` can be moved below (or a new category placed below when `id`
 * is null) without going deeper than 3 levels: never itself or one of its
 * descendants. Listed in tree order (each root followed by its children).
 */
export function parentCandidates<T extends CategoryLink>(
  id: string | null,
  categories: readonly T[],
  compare: (a: T, b: T) => number = () => 0,
): T[] {
  const excluded = id ? descendantIdsOf(id, categories).add(id) : new Set<string>();
  const height = id ? subtreeHeight(id, categories) : 1;
  const fits = (category: T, depth: number) =>
    !excluded.has(category.id) && depth + height <= categoryLevels;
  const result: T[] = [];
  for (const root of [...childrenOf(null, categories)].sort(compare)) {
    if (!fits(root, 1)) continue;
    result.push(root);
    for (const child of [...childrenOf(root.id, categories)].sort(compare)) {
      if (fits(child, 2)) result.push(child);
    }
  }
  return result;
}

/**
 * Values of the three cascading selects (category, subcategory, theme) for a
 * saved category: its path from the root, padded with "" for empty levels.
 */
export function cascadeFor(
  id: string | null | undefined,
  categories: readonly CategoryLink[],
): [string, string, string] {
  const ids = categoryPath(id, categories).map((category) => category.id);
  return [ids[0] ?? "", ids[1] ?? "", ids[2] ?? ""];
}

/** The deepest category chosen in the cascade, or `null` when none is. */
export function deepestChoice(levels: readonly string[]): string | null {
  let deepest: string | null = null;
  for (const value of levels) {
    if (!value) break;
    deepest = value;
  }
  return deepest;
}

/**
 * Ids visible while searching: the categories that match, their ancestors (so
 * the branch can be opened) and their descendants (a matching parent shows
 * everything inside it).
 */
export function searchVisibleIds<T extends CategoryLink>(
  categories: readonly T[],
  matches: (category: T) => boolean,
): Set<string> {
  const visible = new Set<string>();
  for (const category of categories) {
    if (!matches(category)) continue;
    for (const ancestor of categoryPath(category.id, categories)) visible.add(ancestor.id);
    visible.add(category.id);
    for (const descendant of descendantIdsOf(category.id, categories)) visible.add(descendant);
  }
  return visible;
}

/** One row of category cards in the public catalog. */
export type CatalogRow<T> = {
  /** 0 = main categories, 1 = their subcategories, 2 = themes. */
  level: number;
  /** Category whose children the row shows; `null` for the main categories. */
  parent: T | null;
  items: T[];
};

/**
 * Rows of cards for the categories opened by the visitor (`openPath[0]` is the
 * chosen main category, `openPath[1]` the chosen subcategory...). A row is
 * added below every opened category that has children.
 */
export function catalogRows<T extends CategoryLink>(
  openPath: readonly string[],
  categories: readonly T[],
  isVisible: (category: T) => boolean = () => true,
): CatalogRow<T>[] {
  const rows: CatalogRow<T>[] = [
    { level: 0, parent: null, items: childrenOf(null, categories).filter(isVisible) },
  ];
  for (const [index, id] of openPath.entries()) {
    if (index >= categoryLevels - 1) break;
    const parent = categories.find((category) => category.id === id);
    if (!parent || parent.parentId !== (openPath[index - 1] ?? null)) break;
    const items = childrenOf(id, categories).filter(isVisible);
    if (!items.length) break;
    rows.push({ level: index + 1, parent, items });
  }
  return rows;
}

/** What a click on a category card does in the public catalog. */
export type CatalogClick = {
  /** New open path; its last id is the category whose products are listed. */
  openPath: string[];
  /**
   * `row`: a row of subcategories opened below, go to it; `results`: a
   * category without children was chosen, go to its products; `none`: the
   * card was closed, stay where you are.
   */
  reveal: "row" | "results" | "none";
};

export function catalogClick(
  openPath: readonly string[],
  level: number,
  id: string,
  categories: readonly CategoryLink[],
): CatalogClick {
  if (openPath[level] === id) {
    return { openPath: openPath.slice(0, level), reveal: "none" };
  }
  const next = [...openPath.slice(0, level), id];
  const opensRow = level < categoryLevels - 1 && childrenOf(id, categories).length > 0;
  return { openPath: next, reveal: opensRow ? "row" : "results" };
}

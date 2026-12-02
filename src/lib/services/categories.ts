import { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/lib/db";
import {
  categoryCatalogLocale,
  categoryChain,
  categoryDescendantIds,
  categorySubtreeHeight,
  categoryTranslationsRecord,
  chainCountsAsItems,
  draftCategoryPlaceholder,
  indexCategories,
  isCategoryChainActive,
  localizeCategoryName,
  toCategorySlug,
  uniqueCategorySlug,
  type CategoryTreeNode,
} from "@/lib/category-tree";
import {
  categoryMaxDepth,
  categoryTranslationLocales,
  type CategoryTranslations,
  type CategoryUpdateInput,
  type NewCategoryInput,
} from "@/lib/validators/category";
import type { Locale } from "@/messages";

export type AdminCategory = {
  id: string;
  /** Base name (stored in `categories.name`). */
  name: string;
  parentId: string | null;
  active: boolean;
  /** Own flag: this category and everything below it count as "articoli". */
  countsAsItems: boolean;
  /** True when this category or any ancestor has `countsAsItems`. */
  effectiveCountsAsItems: boolean;
  /** 1 = root, 2 = child, 3 = grandchild. */
  depth: number;
  /** Name per locale; empty string when there is no translation. */
  translations: CategoryTranslations;
};

export type PublicCatalogCategory = {
  id: string;
  /** Translation for the requested locale, or the base name. */
  name: string;
  parentId: string | null;
  depth: number;
  /** True when this category or any ancestor counts its products as "articoli". */
  countsAsItems: boolean;
};

/** Errors thrown by the category services; the message is the API error code. */
export type CategoryErrorCode =
  | "category_parent_not_found"
  | "category_exists"
  | "category_too_deep"
  | "category_cycle";

export class CategoryError extends Error {
  constructor(readonly code: CategoryErrorCode) {
    super(code);
    this.name = "CategoryError";
  }
}

type CategoryClient = Pick<Prisma.TransactionClient, "category">;

const treeSelect = {
  id: true,
  slug: true,
  name: true,
  parentId: true,
  active: true,
  countsAsItems: true,
  translations: { select: { locale: true, name: true } },
} satisfies Prisma.CategorySelect;

export type CategoryTreeRow = Prisma.CategoryGetPayload<{ select: typeof treeSelect }>;

/** Every category with its translations (the table is small: tens of rows). */
export async function loadCategoryTree(client: CategoryClient = getDb()): Promise<CategoryTreeRow[]> {
  return client.category.findMany({ select: treeSelect });
}

function isPlaceholder(category: { name: string; parentId: string | null }): boolean {
  return category.parentId === null && category.name === draftCategoryPlaceholder;
}

function byDepthThenName<T extends { depth: number; name: string }>(locale: Locale) {
  return (a: T, b: T) =>
    a.depth - b.depth || a.name.localeCompare(b.name, locale, { sensitivity: "base", numeric: true });
}

/**
 * Active categories whose parent and grandparent are active too (hiding a
 * branch hides everything below it), with names in `locale`.
 */
export async function listPublicCategories(locale: Locale = "it"): Promise<PublicCatalogCategory[]> {
  const rows = await loadCategoryTree();
  const byId = indexCategories(rows);
  return rows
    .flatMap((row): PublicCatalogCategory[] => {
      if (isPlaceholder(row)) return [];
      const chain = categoryChain(row.id, byId);
      if (!chain || !isCategoryChainActive(chain)) return [];
      return [{
        id: row.id,
        name: localizeCategoryName(row, locale),
        parentId: row.parentId,
        depth: chain.length,
        countsAsItems: chainCountsAsItems(chain),
      }];
    })
    .sort(byDepthThenName(locale));
}

function toAdminCategory(
  row: CategoryTreeRow,
  byId: ReadonlyMap<string, CategoryTreeRow>,
): AdminCategory {
  const chain = categoryChain(row.id, byId) ?? [row];
  return {
    id: row.id,
    name: row.name,
    parentId: row.parentId,
    active: row.active,
    countsAsItems: row.countsAsItems,
    effectiveCountsAsItems: chainCountsAsItems(chain),
    depth: chain.length,
    translations: categoryTranslationsRecord(row),
  };
}

function adminCategoriesFrom(rows: CategoryTreeRow[]): AdminCategory[] {
  const byId = indexCategories(rows);
  return rows
    .filter((row) => !isPlaceholder(row))
    .map((row) => toAdminCategory(row, byId))
    .sort(byDepthThenName("it"));
}

export async function listAdminCategories(): Promise<AdminCategory[]> {
  return adminCategoriesFrom(await loadCategoryTree());
}

async function readAdminCategory(client: CategoryClient, id: string): Promise<AdminCategory> {
  const rows = await loadCategoryTree(client);
  const row = rows.find((candidate) => candidate.id === id);
  if (!row) throw new Error("category_missing_after_save");
  return toAdminCategory(row, indexCategories(rows));
}

/** Depth of a parent (1-3), or `null` when it does not exist (or is internal). */
function parentDepth(parentId: string, byId: ReadonlyMap<string, CategoryTreeRow>): number | null {
  const parent = byId.get(parentId);
  if (!parent || isPlaceholder(parent)) return null;
  // A broken chain is treated as too deep so nothing is hung below it.
  return categoryChain(parentId, byId)?.length ?? categoryMaxDepth;
}

async function assertNoSibling(
  client: CategoryClient,
  parentId: string | null,
  name: string,
  exceptId?: string,
): Promise<void> {
  const duplicate = await client.category.findFirst({
    where: {
      parentId,
      // The utf8mb4_unicode_ci collation ignores case (and accents) here.
      name,
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  });
  if (duplicate) throw new CategoryError("category_exists");
}

/**
 * Upserts the non-empty translations sent and deletes the ones sent empty.
 * Locales not present are left untouched.
 */
async function saveCategoryTranslations(
  client: Pick<Prisma.TransactionClient, "categoryTranslation">,
  categoryId: string,
  translations: Partial<CategoryTranslations> | undefined,
): Promise<void> {
  if (!translations) return;
  for (const locale of categoryTranslationLocales) {
    const name = translations[locale];
    if (name === undefined) continue;
    const catalogLocale = categoryCatalogLocale(locale);
    if (!name) {
      await client.categoryTranslation.deleteMany({ where: { categoryId, locale: catalogLocale } });
      continue;
    }
    await client.categoryTranslation.upsert({
      where: { categoryId_locale: { categoryId, locale: catalogLocale } },
      update: { name },
      create: { categoryId, locale: catalogLocale, name },
    });
  }
}

// Moves and new categories check cycles and depth on a read of the tree, then
// write: Serializable keeps two concurrent requests from both passing.
async function serializable<T>(work: (transaction: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await getDb().$transaction(work, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
      if (attempt < 3 && code === "P2034") continue;
      throw error;
    }
  }
}

export async function createAdminCategory(
  input: Pick<NewCategoryInput, "name" | "parentId" | "active"> &
    Partial<Pick<NewCategoryInput, "countsAsItems" | "translations">>,
): Promise<AdminCategory> {
  return serializable(async (transaction) => {
    const rows = await loadCategoryTree(transaction);
    const byId = indexCategories(rows);
    let parentSlug: string | null = null;
    if (input.parentId) {
      const depth = parentDepth(input.parentId, byId);
      if (depth === null) throw new CategoryError("category_parent_not_found");
      if (depth >= categoryMaxDepth) throw new CategoryError("category_too_deep");
      parentSlug = byId.get(input.parentId)!.slug;
    }
    await assertNoSibling(transaction, input.parentId, input.name);

    const wanted = parentSlug ? `${parentSlug}-${toCategorySlug(input.name)}` : toCategorySlug(input.name);
    const slug = uniqueCategorySlug(wanted, new Set(rows.map((row) => row.slug.toLowerCase())));
    const created = await transaction.category.create({
      data: {
        slug,
        name: input.name,
        parentId: input.parentId,
        active: input.active,
        countsAsItems: input.countsAsItems ?? false,
      },
      select: { id: true },
    });
    await saveCategoryTranslations(transaction, created.id, input.translations);
    return readAdminCategory(transaction, created.id);
  });
}

export async function setAdminCategoryActive(
  id: string,
  active: boolean,
): Promise<AdminCategory | null> {
  return updateAdminCategory(id, { active });
}

/**
 * Edits a category: base name, translations, `countsAsItems`, `active` and
 * parent (move). Returns `null` when it does not exist. Throws
 * `CategoryError` for an unknown parent, a move below itself or one of its
 * descendants, a branch deeper than 3 levels, or a sibling with the same name.
 * When the name or the parent changes, the slugs of the category and of
 * everything below it are rebuilt as `parent-slug-name`, kept unique.
 */
export async function updateAdminCategory(
  id: string,
  input: CategoryUpdateInput,
): Promise<AdminCategory | null> {
  return serializable(async (transaction) => {
    const rows = await loadCategoryTree(transaction);
    const byId = indexCategories(rows);
    const current = byId.get(id);
    if (!current || isPlaceholder(current)) return null;

    const parentId = input.parentId === undefined ? current.parentId : input.parentId;
    const name = input.name ?? current.name;
    const moved = parentId !== current.parentId;
    const renamed = name !== current.name;

    if (moved && parentId) {
      if (parentId === id || categoryDescendantIds(id, rows).has(parentId)) {
        throw new CategoryError("category_cycle");
      }
      const depth = parentDepth(parentId, byId);
      if (depth === null) throw new CategoryError("category_parent_not_found");
      if (depth + categorySubtreeHeight(id, rows) > categoryMaxDepth) {
        throw new CategoryError("category_too_deep");
      }
    }
    if (moved || renamed) await assertNoSibling(transaction, parentId, name, id);

    await transaction.category.update({
      where: { id },
      data: {
        ...(renamed ? { name } : {}),
        ...(moved ? { parentId } : {}),
        ...(input.active === undefined ? {} : { active: input.active }),
        ...(input.countsAsItems === undefined ? {} : { countsAsItems: input.countsAsItems }),
      },
    });
    if (moved || renamed) {
      await rebuildSubtreeSlugs(transaction, rows, id, { name, parentId });
    }
    await saveCategoryTranslations(transaction, id, input.translations);
    return readAdminCategory(transaction, id);
  });
}

/** Rewrites the slugs of `id` and its descendants after a rename or a move. */
async function rebuildSubtreeSlugs(
  transaction: CategoryClient,
  rows: CategoryTreeRow[],
  id: string,
  changed: { name: string; parentId: string | null },
): Promise<void> {
  const nodes: CategoryTreeNode[] = rows.map((row) => (row.id === id ? { ...row, ...changed } : row));
  const subtree = [id, ...categoryDescendantIds(id, nodes)];
  const inSubtree = new Set(subtree);
  const taken = new Set(
    rows.filter((row) => !inSubtree.has(row.id)).map((row) => row.slug.toLowerCase()),
  );
  const slugById = new Map(rows.map((row) => [row.id, row.slug]));
  const nodeById = indexCategories(nodes);
  const next = new Map<string, string>();
  // Parents first, so each parent's new slug is known before its children's.
  for (const nodeId of orderTopDown(subtree, nodeById)) {
    const node = nodeById.get(nodeId)!;
    const parentSlug = node.parentId ? next.get(node.parentId) ?? slugById.get(node.parentId) : null;
    const wanted = parentSlug ? `${parentSlug}-${toCategorySlug(node.name)}` : toCategorySlug(node.name);
    const slug = uniqueCategorySlug(wanted, taken);
    taken.add(slug);
    next.set(nodeId, slug);
  }
  const changes = [...next].filter(([nodeId, slug]) => slugById.get(nodeId) !== slug);
  // Two passes so a new slug never collides with an old one still in place.
  for (const [nodeId] of changes) {
    await transaction.category.update({ where: { id: nodeId }, data: { slug: `tmp-${nodeId}` } });
  }
  for (const [nodeId, slug] of changes) {
    await transaction.category.update({ where: { id: nodeId }, data: { slug } });
  }
}

function orderTopDown(ids: string[], byId: ReadonlyMap<string, CategoryTreeNode>): string[] {
  const depth = (nodeId: string) => categoryChain(nodeId, byId)?.length ?? categoryMaxDepth;
  return [...ids].sort((a, b) => depth(a) - depth(b));
}

/** Base name and parent of a category (for the activity log), or null. */
export async function findCategorySummary(
  id: string,
): Promise<{ name: string; parentName: string | null; active: boolean } | null> {
  const row = await getDb().category.findUnique({
    where: { id },
    select: { name: true, active: true, parent: { select: { name: true } } },
  });
  return row ? { name: row.name, parentName: row.parent?.name ?? null, active: row.active } : null;
}

export async function deleteAdminCategory(
  id: string,
): Promise<"deleted" | "not_found" | "in_use"> {
  return getDb().$transaction(async (transaction) => {
    const category = await transaction.category.findUnique({
      where: { id },
      select: {
        _count: { select: { children: true, products: true, extraProducts: true } },
      },
    });
    if (!category) return "not_found";
    // Also in use when it is the second location of a product.
    if (category._count.children > 0 || category._count.products > 0 || category._count.extraProducts > 0) {
      return "in_use";
    }
    await transaction.category.delete({ where: { id } });
    return "deleted";
  });
}

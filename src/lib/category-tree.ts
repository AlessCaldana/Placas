import type { Prisma } from "@/generated/prisma/client";
import type { CatalogLocale } from "@/generated/prisma/enums";
import type { Locale } from "@/messages";
import {
  categoryMaxDepth,
  categoryTranslationLocales,
  type CategoryTranslations,
} from "@/lib/validators/category";

/** Name of the internal category that holds drafts saved without a category. */
export const draftCategoryPlaceholder = "__draft__";

/**
 * Prisma filter for a category whose whole branch (itself, parent and
 * grandparent) is active. Use it for every public product query.
 */
export const activeCategoryBranchWhere = {
  active: true,
  // Never the internal placeholder for drafts, whatever its products' status.
  NOT: { parentId: null, name: draftCategoryPlaceholder },
  OR: [
    { parentId: null },
    {
      parent: {
        active: true,
        OR: [{ parentId: null }, { parent: { active: true, parentId: null } }],
      },
    },
  ],
} satisfies Prisma.CategoryWhereInput;

export type CategoryTreeNode = {
  id: string;
  name: string;
  parentId: string | null;
  active: boolean;
  countsAsItems: boolean;
  translations?: readonly { locale: CatalogLocale; name: string }[];
};

const catalogLocaleByLocale: Record<Locale, CatalogLocale> = {
  it: "IT",
  fr: "FR",
  es: "ES",
  en: "EN",
  nl: "NL",
  de: "DE",
};

export function categoryCatalogLocale(locale: Locale): CatalogLocale {
  return catalogLocaleByLocale[locale];
}

export function indexCategories<T extends CategoryTreeNode>(rows: readonly T[]): Map<string, T> {
  return new Map(rows.map((row) => [row.id, row]));
}

/**
 * The category followed by its ancestors (leaf first, root last). Returns
 * `null` when the chain is broken, loops, or is deeper than the allowed depth.
 */
export function categoryChain<T extends CategoryTreeNode>(
  id: string,
  byId: ReadonlyMap<string, T>,
): T[] | null {
  const chain: T[] = [];
  let current = byId.get(id);
  while (current) {
    if (chain.length >= categoryMaxDepth) return null;
    chain.push(current);
    if (!current.parentId) return chain;
    current = byId.get(current.parentId);
  }
  return null;
}

/** True when the category and every ancestor are active. */
export function isCategoryChainActive(chain: readonly CategoryTreeNode[]): boolean {
  return chain.every((category) => category.active);
}

/** True when the category or any ancestor counts its products as items. */
export function chainCountsAsItems(chain: readonly CategoryTreeNode[]): boolean {
  return chain.some((category) => category.countsAsItems);
}

/** Levels below and including `id`: 1 for a category without children. */
export function categorySubtreeHeight(id: string, rows: readonly CategoryTreeNode[]): number {
  const children = new Map<string, string[]>();
  for (const row of rows) {
    if (!row.parentId) continue;
    children.set(row.parentId, [...(children.get(row.parentId) ?? []), row.id]);
  }
  const height = (node: string, seen: Set<string>): number => {
    if (seen.has(node)) return Number.POSITIVE_INFINITY;
    const next = new Set(seen).add(node);
    return 1 + Math.max(0, ...(children.get(node) ?? []).map((child) => height(child, next)));
  };
  return height(id, new Set());
}

/** Ids of every category below `id` (not including it). */
export function categoryDescendantIds(id: string, rows: readonly CategoryTreeNode[]): Set<string> {
  const found = new Set<string>();
  const pending = [id];
  while (pending.length) {
    const parent = pending.pop()!;
    for (const row of rows) {
      if (row.parentId === parent && !found.has(row.id) && row.id !== id) {
        found.add(row.id);
        pending.push(row.id);
      }
    }
  }
  return found;
}

/** Translated name for `locale`, or the base name when it is missing or blank. */
export function localizeCategoryName(category: CategoryTreeNode, locale: Locale): string {
  const catalogLocale = categoryCatalogLocale(locale);
  const translated = category.translations
    ?.find((translation) => translation.locale === catalogLocale)
    ?.name.trim();
  return translated || category.name;
}

/** Every stored translation keyed by app locale; empty string when missing. */
export function categoryTranslationsRecord(category: CategoryTreeNode): CategoryTranslations {
  return Object.fromEntries(
    categoryTranslationLocales.map((locale) => {
      const catalogLocale = categoryCatalogLocale(locale);
      const row = category.translations?.find((translation) => translation.locale === catalogLocale);
      return [locale, row?.name ?? ""];
    }),
  ) as CategoryTranslations;
}

/** Base name plus every translation, for the multilingual public search. */
export function categorySearchNames(chain: readonly CategoryTreeNode[]): string[] {
  return chain.flatMap((category) => [
    category.name,
    ...(category.translations ?? []).map((translation) => translation.name),
  ]);
}

export function toCategorySlug(value: string): string {
  return (
    value
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLocaleLowerCase("it")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "categoria"
  );
}

/** Max length of `categories.slug` (VarChar(140)). */
export const categorySlugMaxLength = 140;

/**
 * `wanted` if it is free, otherwise `wanted-2`, `wanted-3`... always within the
 * column length. `taken` holds the slugs already in use.
 */
export function uniqueCategorySlug(wanted: string, taken: ReadonlySet<string>): string {
  const base = wanted.slice(0, categorySlugMaxLength).replace(/-$/, "") || "categoria";
  if (!taken.has(base)) return base;
  for (let suffix = 2; ; suffix += 1) {
    const tail = `-${suffix}`;
    const candidate = `${base.slice(0, categorySlugMaxLength - tail.length).replace(/-$/, "")}${tail}`;
    if (!taken.has(candidate)) return candidate;
  }
}

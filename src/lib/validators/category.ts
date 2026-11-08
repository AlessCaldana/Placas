import { locales, type Locale } from "@/messages";

/** Matches `categories.name` and `category_translations.name` (VarChar(120)). */
export const categoryNameMaxLength = 120;

/** Root = 1, child = 2, grandchild = 3. */
export const categoryMaxDepth = 3;

/** Every app locale can hold a category name translation (Italian included). */
export const categoryTranslationLocales = locales;
export type CategoryTranslationLocale = Locale;
export type CategoryTranslations = Record<CategoryTranslationLocale, string>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Category primary key (UUID) taken from a URL or a request body. */
export function isCategoryId(value: unknown): value is string {
  return typeof value === "string" && value.length === 36 && UUID.test(value);
}

/** Trims and collapses inner whitespace, as the panel shows names. */
export function normalizeCategoryName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export type NewCategoryInput = {
  name: string;
  parentId: string | null;
  active: boolean;
  countsAsItems: boolean;
  translations?: Partial<CategoryTranslations>;
};

export type CategoryUpdateInput = {
  name?: string;
  parentId?: string | null;
  active?: boolean;
  countsAsItems?: boolean;
  /**
   * Only the locales sent. An empty string means "remove that translation";
   * locales not sent are left untouched.
   */
  translations?: Partial<CategoryTranslations>;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = normalizeCategoryName(value);
  // Names starting with "__" are reserved for internal categories (the "__draft__" placeholder).
  if (name.startsWith("__")) return null;
  return name && name.length <= categoryNameMaxLength ? name : null;
}

/** `undefined` = not sent, `null` = root, string = UUID; `false` = invalid. */
function parseParentId(value: unknown): string | null | undefined | false {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return isCategoryId(value) ? value.toLowerCase() : false;
}

/**
 * Parses `{ it?, fr?, es?, en?, nl?, de? }` with string (or null) values of at
 * most 120 characters; `null`/`undefined` as a whole means "not sent". Unknown
 * keys are ignored; wrong types make it invalid.
 */
export function parseCategoryTranslationsInput(
  value: unknown,
): { ok: true; data: Partial<CategoryTranslations> | undefined } | { ok: false } {
  if (value === undefined || value === null) return { ok: true, data: undefined };
  if (!isPlainObject(value)) return { ok: false };
  const data: Partial<CategoryTranslations> = {};
  for (const locale of categoryTranslationLocales) {
    const entry = value[locale];
    if (entry === undefined) continue;
    if (entry !== null && typeof entry !== "string") return { ok: false };
    const name = entry === null ? "" : normalizeCategoryName(entry);
    if (name.length > categoryNameMaxLength) return { ok: false };
    data[locale] = name;
  }
  return { ok: true, data };
}

export function parseNewCategoryInput(
  value: unknown,
): { ok: true; data: NewCategoryInput } | { ok: false } {
  if (!isPlainObject(value)) return { ok: false };
  const name = parseName(value.name);
  const parentId = parseParentId(value.parentId);
  const translations = parseCategoryTranslationsInput(value.translations);
  if (
    name === null ||
    parentId === false ||
    (value.active !== undefined && typeof value.active !== "boolean") ||
    (value.countsAsItems !== undefined && typeof value.countsAsItems !== "boolean") ||
    !translations.ok
  ) {
    return { ok: false };
  }
  return {
    ok: true,
    data: {
      name,
      parentId: parentId ?? null,
      active: typeof value.active === "boolean" ? value.active : true,
      countsAsItems: value.countsAsItems === true,
      ...(translations.data ? { translations: translations.data } : {}),
    },
  };
}

/** PATCH body: every field optional, at least one known field required. */
export function parseCategoryUpdateInput(
  value: unknown,
): { ok: true; data: CategoryUpdateInput } | { ok: false } {
  if (!isPlainObject(value)) return { ok: false };
  const data: CategoryUpdateInput = {};
  if (value.name !== undefined) {
    const name = parseName(value.name);
    if (name === null) return { ok: false };
    data.name = name;
  }
  const parentId = parseParentId(value.parentId);
  if (parentId === false) return { ok: false };
  if (parentId !== undefined) data.parentId = parentId;
  for (const key of ["active", "countsAsItems"] as const) {
    if (value[key] === undefined) continue;
    if (typeof value[key] !== "boolean") return { ok: false };
    data[key] = value[key];
  }
  const translations = parseCategoryTranslationsInput(value.translations);
  if (!translations.ok) return { ok: false };
  if (translations.data) data.translations = translations.data;
  return Object.keys(data).length ? { ok: true, data } : { ok: false };
}

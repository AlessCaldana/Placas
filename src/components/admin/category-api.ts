import { fromAdminCategory, type Cat, type NewCat } from "@/lib/categories";
import type { AdminCategory } from "@/lib/services/categories";
import type { CategoryTranslations } from "@/lib/validators/category";

/** Fields sent to PATCH `/api/admin/categories/[id]`; only the ones that change. */
export type CategoryPatch = Partial<Pick<Cat, "name" | "parentId" | "active" | "countsAsItems">> & {
  /** An empty string removes that translation. */
  translations?: Partial<CategoryTranslations>;
};

/** Error of a category request; `message` is the API error code. */
export class CategoryRequestError extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = "CategoryRequestError";
  }
}

const errorMessageKeys: Record<string, string> = {
  category_exists: "admin.dialog.duplicate",
  category_too_deep: "admin.categories.error.tooDeep",
  category_cycle: "admin.categories.error.cycle",
  category_parent_not_found: "admin.categories.error.parentNotFound",
  category_not_found: "admin.categories.error.notFound",
  invalid_category: "admin.categories.error.invalid",
  database_not_configured: "admin.form.databaseNotConfigured",
};

/** Message key for an error thrown by the requests below (or anything else). */
export function categoryErrorMessageKey(error: unknown): string {
  const code = error instanceof Error ? error.message : "";
  return errorMessageKeys[code] ?? "admin.categories.saveFailed";
}

async function send(url: string, method: "POST" | "PATCH", body: unknown): Promise<Cat> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new CategoryRequestError("category_save_failed");
  }
  const result = (await response.json().catch(() => ({}))) as Partial<AdminCategory> & {
    error?: string;
  };
  if (!response.ok || typeof result.id !== "string") {
    throw new CategoryRequestError(result.error ?? "category_save_failed");
  }
  return fromAdminCategory(result as AdminCategory);
}

/** Only the translations that have text: a new category has nothing to remove. */
function filledTranslations(translations: CategoryTranslations): Partial<CategoryTranslations> {
  return Object.fromEntries(
    Object.entries(translations).filter(([, name]) => name.trim()),
  ) as Partial<CategoryTranslations>;
}

export function createCategoryRequest(category: NewCat): Promise<Cat> {
  return send("/api/admin/categories", "POST", {
    name: category.name,
    parentId: category.parentId,
    active: category.active,
    countsAsItems: category.countsAsItems,
    translations: filledTranslations(category.translations),
  });
}

export function updateCategoryRequest(id: string, patch: CategoryPatch): Promise<Cat> {
  return send(`/api/admin/categories/${encodeURIComponent(id)}`, "PATCH", patch);
}

import { demoCategories } from "./demo-data";
import type { AdminCategory } from "@/lib/services/categories";
import {
  categoryTranslationLocales,
  type CategoryTranslations,
} from "@/lib/validators/category";

/**
 * Category as the admin panel keeps it in memory. `id` is the database UUID,
 * or a local id ("demo-1", "local-7") when the panel runs without database.
 */
export type Cat = {
  id: string;
  /** Base name (the one Flavio writes; the public site shows the translations). */
  name: string;
  parentId: string | null;
  active: boolean;
  /** Own flag: this category and everything below it count as "articoli". */
  countsAsItems: boolean;
  /** Name per locale; empty string when there is no translation. */
  translations: CategoryTranslations;
};
export type NewCat = Omit<Cat, "id">;

export function emptyCategoryTranslations(): CategoryTranslations {
  return Object.fromEntries(
    categoryTranslationLocales.map((locale) => [locale, ""]),
  ) as CategoryTranslations;
}

export function fromAdminCategory(category: AdminCategory): Cat {
  return {
    id: category.id,
    name: category.name,
    parentId: category.parentId,
    active: category.active,
    countsAsItems: category.countsAsItems,
    translations: { ...emptyCategoryTranslations(), ...category.translations },
  };
}

// Subcategorías de ejemplo (DEMOSTRATIVO).
const demoChildren: Record<string, string[]> = {
  Auto: ["BMW", "Ferrari"],
  Moto: ["BMW", "Ducati"],
  Gaming: ["PlayStation"],
};

export function initialCategories(): Cat[] {
  let id = 1;
  const out: Cat[] = [];
  const add = (name: string, parentId: string | null) => {
    const category: Cat = {
      id: `demo-${id++}`,
      name,
      parentId,
      active: true,
      countsAsItems: false,
      translations: emptyCategoryTranslations(),
    };
    out.push(category);
    return category;
  };
  for (const name of demoCategories) {
    const parent = add(name, null);
    for (const child of demoChildren[name] ?? []) add(child, parent.id);
  }
  return out;
}

/** Id for a category added while the panel runs without database. */
export const nextLocalCatId = (cats: Cat[]): string => {
  let next = cats.length + 1;
  while (cats.some((cat) => cat.id === `local-${next}`)) next += 1;
  return `local-${next}`;
};

/** Primera letra en mayúscula; el resto se deja tal cual lo escribió el usuario. */
export function capitalizeFirst(value: string): string {
  return value.charAt(0).toLocaleUpperCase("it") + value.slice(1);
}

/** Alphabetical order of base names, as the panel lists them. */
export function compareCategoryNames(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name, "fr", { sensitivity: "base", numeric: true });
}

/**
 * Checks a category name before saving it below `parentId`. `exceptId` is the
 * category being edited, so keeping its own name is not a duplicate.
 */
export function validateNewCategory(
  cats: Cat[],
  rawName: string,
  parentId: string | null,
  exceptId?: string,
): { ok: true; name: string } | { ok: false; error: string } {
  const name = capitalizeFirst(rawName.trim().replace(/\s+/g, " "));
  if (!name) return { ok: false, error: "Inserisci un nome." };
  const duplicate = cats.some(
    (c) =>
      c.id !== exceptId &&
      c.parentId === parentId &&
      c.name.toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) return { ok: false, error: "Esiste già una categoria con questo nome." };
  return { ok: true, name };
}

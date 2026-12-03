import {
  productTranslationDescriptionMaxLength,
  productTranslationLocales,
  productTranslationMaterialMaxLength,
  productTranslationNameMaxLength,
  type ProductTranslationLocale,
  type ProductTranslationText,
} from "@/lib/product-translations";
import { isCategoryId } from "@/lib/validators/category";

export { draftCategoryPlaceholder } from "@/lib/category-tree";

const productStatuses = ["DRAFT", "PUBLISHED", "UNAVAILABLE"] as const;

/** Limits that match the database columns (VarChar(120) and INTEGER). */
export const productTextFieldMaxLength = 120;
export const productDescriptionMaxLength = productTranslationDescriptionMaxLength;
export const productQuantityMax = 2_147_483_647;

const PRODUCT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Product primary key (UUID) taken from a URL. */
export function isProductId(value: unknown): value is string {
  return typeof value === "string" && value.length === 36 && PRODUCT_ID.test(value);
}
export type NewProductInput = {
  referenceCode: string;
  name: string;
  description: string | null;
  /**
   * Category chosen in the form (level 1, 2 or 3). `null` only for drafts saved
   * without a category: they go to the internal placeholder category.
   */
  categoryId: string | null;
  /**
   * Other places where the product also appears (at most
   * `productMaxExtraCategories`, never the main one). Only present when the
   * request sent `extraCategoryIds`; `undefined` keeps the stored ones.
   */
  extraCategoryIds?: string[];
  brand: string | null;
  model: string | null;
  size: string;
  price: string;
  quantity: number | null;
  material: string | null;
  status: (typeof productStatuses)[number];
  /**
   * Only present when the request sent a `translations` object. Contains just
   * the locales that were sent; an entry with empty name, description and
   * material means "remove that translation". `undefined` leaves stored
   * translations untouched.
   */
  translations?: Partial<Record<ProductTranslationLocale, ProductTranslationText>>;
  /**
   * Only present when the request sent a boolean `showOnHero` (home page hero
   * carousel). `undefined` keeps the stored value when editing (false on create).
   */
  showOnHero?: boolean;
  /**
   * Only when editing: the photos the product keeps, in order (the first is the
   * main one), mixing stored photos ("keep") and the files sent with the request
   * ("new", by their position among them). `undefined` = the old behaviour: new
   * files, if any, replace every photo.
   */
  imageOrder?: ProductImageOrderItem[];
};

export type ProductImageOrderItem = { kind: "keep"; url: string } | { kind: "new"; index: number };

/** Most photos a product can have. */
export const productMaxImages = 8;

const STORED_IMAGE_URL = /^\/uploads\/products\/[A-Za-z0-9-]+\.(?:jpg|png|webp)$/;

/**
 * Parses `imageOrder`: at most `productMaxImages` entries "keep:<stored url>" or
 * "new:<file position>", without repeats. `data` is undefined when not sent.
 */
export function parseImageOrder(value: unknown): { ok: true; data: ProductImageOrderItem[] | undefined } | { ok: false } {
  if (value === undefined || value === null) return { ok: true, data: undefined };
  if (!Array.isArray(value) || value.length > productMaxImages) return { ok: false };
  const items: ProductImageOrderItem[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (typeof entry !== "string" || seen.has(entry)) return { ok: false };
    seen.add(entry);
    if (entry.startsWith("keep:") && STORED_IMAGE_URL.test(entry.slice(5))) {
      items.push({ kind: "keep", url: entry.slice(5) });
    } else if (/^new:[0-7]$/.test(entry)) {
      items.push({ kind: "new", index: Number(entry.slice(4)) });
    } else {
      return { ok: false };
    }
  }
  return { ok: true, data: items };
}

/**
 * Final photo list of an edit: kept photos must belong to the product and every
 * uploaded file must be used exactly once. Null when the order does not match.
 */
export function resolveImageOrder(
  order: readonly ProductImageOrderItem[],
  currentUrls: readonly string[],
  uploadedUrls: readonly string[],
): string[] | null {
  const newIndexes = order.flatMap((item) => (item.kind === "new" ? [item.index] : []));
  if (newIndexes.length !== uploadedUrls.length) return null;
  if (newIndexes.some((index) => index >= uploadedUrls.length)) return null;
  if (order.some((item) => item.kind === "keep" && !currentUrls.includes(item.url))) return null;
  return order.map((item) => (item.kind === "keep" ? item.url : uploadedUrls[item.index]));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseTranslationField(value: unknown, maxLength: number): string | null {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length > maxLength ? null : text;
}

/**
 * Parses the optional `translations` object (keys fr/es/en/nl/de, each
 * `{ name?, description?, material? }`). Unknown keys are ignored; wrong types
 * or values over the length limits make the whole product invalid.
 */
export function parseProductTranslationsInput(
  value: unknown,
):
  | { ok: true; data: NewProductInput["translations"] }
  | { ok: false } {
  if (value === undefined || value === null) return { ok: true, data: undefined };
  if (!isPlainObject(value)) return { ok: false };
  const data: NonNullable<NewProductInput["translations"]> = {};
  for (const locale of productTranslationLocales) {
    if (!(locale in value) || value[locale] === undefined) continue;
    const entry = value[locale];
    if (!isPlainObject(entry)) return { ok: false };
    const name = parseTranslationField(entry.name, productTranslationNameMaxLength);
    const description = parseTranslationField(
      entry.description,
      productTranslationDescriptionMaxLength,
    );
    const material = parseTranslationField(entry.material, productTranslationMaterialMaxLength);
    if (name === null || description === null || material === null) return { ok: false };
    data[locale] = { name, description, material };
  }
  return { ok: true, data };
}

/** Places a product can have besides its main category ("deux emplacements"). */
export const productMaxExtraCategories = 1;

/**
 * Parses the optional `extraCategoryIds` array: valid category ids, without
 * duplicates or the main category. `data` is undefined when it was not sent.
 */
export function parseExtraCategoryIds(
  value: unknown,
  mainCategoryId: string | null,
): { ok: true; data: string[] | undefined } | { ok: false } {
  if (value === undefined || value === null) return { ok: true, data: undefined };
  if (!Array.isArray(value) || !value.every(isCategoryId)) return { ok: false };
  const ids = [...new Set(value.map((id) => id.toLowerCase()))].filter((id) => id !== mainCategoryId);
  if (ids.length > productMaxExtraCategories) return { ok: false };
  return { ok: true, data: ids };
}

export function parseNewProductInput(
  value: unknown,
): { ok: true; data: NewProductInput } | { ok: false } {
  if (!value || typeof value !== "object") return { ok: false };
  const input = value as Record<string, unknown>;
  const referenceCode =
    typeof input.referenceCode === "string" ? input.referenceCode.trim() : "";
  const name = typeof input.name === "string" ? input.name.trim() : "";
  // `categoryName`/`subcategoryName` (old contract) are ignored.
  const rawCategoryId = input.categoryId;
  const categoryId = isCategoryId(rawCategoryId) ? rawCategoryId.toLowerCase() : null;
  const categoryIdInvalid =
    rawCategoryId !== undefined && rawCategoryId !== null && rawCategoryId !== "" && categoryId === null;
  const size = typeof input.size === "string" ? input.size.trim() : "";
  const status = input.status as NewProductInput["status"];
  const isDraft = status === "DRAFT";
  const rawPrice = typeof input.price === "number" ? String(input.price) : input.price;
  const priceText = typeof rawPrice === "string" ? rawPrice.trim().replace(",", ".") : "";
  const price = priceText ? Number(priceText) : isDraft ? 0 : Number.NaN;
  const rawQuantity = input.quantity;
  const quantityText =
    rawQuantity === null || rawQuantity === undefined || rawQuantity === ""
      ? null
      : String(rawQuantity);
  const quantity = quantityText === null ? null : Number(quantityText);
  const translations = parseProductTranslationsInput(input.translations);
  const extraCategoryIds = parseExtraCategoryIds(input.extraCategoryIds, categoryId);
  const imageOrder = parseImageOrder(input.imageOrder);
  const showOnHero = input.showOnHero;
  const tooLong = (field: unknown, max: number) => typeof field === "string" && field.trim().length > max;

  if (
    !translations.ok ||
    !extraCategoryIds.ok ||
    !imageOrder.ok ||
    (showOnHero !== undefined && typeof showOnHero !== "boolean") ||
    (!isDraft && !referenceCode) ||
    referenceCode.length > 64 ||
    (!isDraft && !name) ||
    name.length > 200 ||
    categoryIdInvalid ||
    (!isDraft && !categoryId) ||
    (!isDraft && !size) ||
    size.length > 80 ||
    (priceText !== "" && !/^\d+(?:\.\d{1,2})?$/.test(priceText)) ||
    (!isDraft && priceText === "") ||
    !Number.isFinite(price) ||
    (!isDraft && price <= 0) ||
    (isDraft && price < 0) ||
    price > 99_999_999.99 ||
    (quantity !== null &&
      (!Number.isInteger(quantity) || quantity < 0 || quantity > productQuantityMax)) ||
    tooLong(input.description, productDescriptionMaxLength) ||
    tooLong(input.brand, productTextFieldMaxLength) ||
    tooLong(input.model, productTextFieldMaxLength) ||
    tooLong(input.material, productTextFieldMaxLength) ||
    !productStatuses.includes(status)
  ) {
    return { ok: false };
  }

  const optionalText = (field: unknown): string | null =>
    typeof field === "string" && field.trim() ? field.trim() : null;

  return {
    ok: true,
    data: {
      referenceCode,
      name,
      description: optionalText(input.description),
      categoryId,
      ...(extraCategoryIds.ok && extraCategoryIds.data ? { extraCategoryIds: extraCategoryIds.data } : {}),
      brand: optionalText(input.brand),
      model: optionalText(input.model),
      size,
      price: price.toFixed(2),
      quantity,
      material: optionalText(input.material),
      status,
      ...(translations.data ? { translations: translations.data } : {}),
      ...(typeof showOnHero === "boolean" ? { showOnHero } : {}),
      ...(imageOrder.ok && imageOrder.data ? { imageOrder: imageOrder.data } : {}),
    },
  };
}

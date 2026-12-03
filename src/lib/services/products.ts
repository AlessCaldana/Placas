import { randomUUID } from "node:crypto";
import type { AdminProduct, AdminState } from "@/lib/demo-data";
import type { Prisma } from "@/generated/prisma/client";
import type { CatalogLocale } from "@/generated/prisma/enums";
import { getDb } from "@/lib/db";
import {
  activeCategoryBranchWhere,
  categoryChain,
  categorySearchNames,
  chainCountsAsItems,
  indexCategories,
  isCategoryChainActive,
  localizeCategoryName,
  toCategorySlug,
  uniqueCategorySlug,
} from "@/lib/category-tree";
import { loadCategoryTree } from "@/lib/services/categories";
import {
  buildProductSearchText,
  emptyProductTranslations,
  fromCatalogLocale,
  localizeProductText,
  productTranslationLocales,
  toCatalogLocale,
  type ProductTranslations,
} from "@/lib/product-translations";
import type { Locale } from "@/messages";
import { draftCategoryPlaceholder, productMaxImages, type NewProductInput } from "@/lib/validators/product";

export type PublicCatalogProduct = {
  id: string;
  name: string;
  description: string;
  path: string;
  size: string;
  price: string;
  priceCents: number;
  referenceCode?: string;
  brand?: string | null;
  model?: string | null;
  material?: string | null;
  tone: number;
  /** The product's category followed by its ancestors (leaf first, up to 3). */
  categoryIds: string[];
  /** True when the product's category or any ancestor counts as "articoli". */
  countsAsItems: boolean;
  available: boolean;
  /** Main photo (the first of `imageUrls`), or null without photos. */
  imageUrl: string | null;
  /** Every photo of the product in order, at most `productMaxImages`. */
  imageUrls: string[];
  quantity: number | null;
  /**
   * Italian name, every translated name, brand, model and the category names of
   * its branch in every language, for the public search.
   */
  searchText: string;
};

/** `null` quantity means stock is not tracked, so the product never runs out. */
function isOutOfStock(quantity: number | null): boolean {
  return quantity !== null && quantity <= 0;
}

/** Errors of the product services; the message is the API error code. */
export class ProductSaveError extends Error {
  constructor(readonly code: "category_not_found") {
    super(code);
    this.name = "ProductSaveError";
  }
}

/**
 * Published products whose whole category branch is active, with
 * `name`/`description` in `locale` (each field falls back to the Italian text
 * when its translation is missing or blank) and the category path translated.
 */
export async function listPublicProducts(locale: Locale = "it"): Promise<PublicCatalogProduct[]> {
  const db = getDb();
  const [products, categories] = await Promise.all([
    db.product.findMany({
      where: { status: "PUBLISHED", category: activeCategoryBranchWhere },
      include: {
        images: { orderBy: { position: "asc" }, take: productMaxImages, select: { url: true } },
        translations: { select: { locale: true, name: true, description: true, material: true } },
        extraCategories: { select: { categoryId: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    loadCategoryTree(db),
  ]);
  const categoriesById = indexCategories(categories);
  const visible = products.flatMap((product) => {
    const chain = categoryChain(product.categoryId, categoriesById);
    if (!chain || !isCategoryChainActive(chain)) return [];
    // Second locations whose branch is active: the product is listed there too.
    const extraChains = product.extraCategories.flatMap(({ categoryId }) => {
      const extra = categoryChain(categoryId, categoriesById);
      return extra && isCategoryChainActive(extra) ? [extra] : [];
    });
    return [{ product, chain, extraChains }];
  });
  return visible.map(({ product, chain, extraChains }, index) => {
    const text = localizeProductText(product, product.translations, locale);
    return {
      id: product.id,
      name: text.name,
      description: text.description,
      path: chain.map((category) => localizeCategoryName(category, locale)).reverse().join(" · "),
      size: product.size,
      price: `€ ${product.price.toFixed(2).replace(".", ",")}`,
      priceCents: Number(product.price.toFixed(2).replace(".", "")),
      referenceCode: product.referenceCode,
      brand: product.brand,
      model: product.model,
      material: text.material || null,
      tone: index % 4,
      available: product.status === "PUBLISHED" && !isOutOfStock(product.quantity),
      imageUrl: product.images[0]?.url ?? null,
      imageUrls: product.images.map((image) => image.url),
      quantity: product.quantity,
      categoryIds: [...new Set([chain, ...extraChains].flatMap((branch) => branch.map((category) => category.id)))],
      countsAsItems: chainCountsAsItems(chain),
      searchText: buildProductSearchText(
        product,
        product.translations,
        [chain, ...extraChains].flatMap((branch) => categorySearchNames(branch)),
      ),
    };
  });
}

/**
 * Ids of the products to feature on the home page: available products ranked by
 * pieces sold online, then by page views, then newest first.
 */
export async function listFeaturedProductIds(limit = 8): Promise<string[]> {
  const db = getDb();
  const [products, sales] = await Promise.all([
    db.product.findMany({
      where: { status: "PUBLISHED", category: activeCategoryBranchWhere },
      select: { id: true, quantity: true, viewCount: true, createdAt: true },
    }),
    db.orderItem.groupBy({
      by: ["productId"],
      where: { productId: { not: null }, order: { status: { in: ["PAID", "NEEDS_REVIEW"] } } },
      _sum: { quantity: true },
    }),
  ]);
  const sold = new Map(sales.map((row) => [row.productId, row._sum.quantity ?? 0]));
  return products
    .filter((product) => !isOutOfStock(product.quantity))
    .sort((a, b) =>
      (sold.get(b.id) ?? 0) - (sold.get(a.id) ?? 0) ||
      b.viewCount - a.viewCount ||
      b.createdAt.getTime() - a.createdAt.getTime(),
    )
    .slice(0, limit)
    .map((product) => product.id);
}

export type HeroProduct = {
  id: string;
  /** Name in the requested locale, falling back to Italian. */
  name: string;
  referenceCode: string;
  /** First image of the product (lowest `position`). */
  imageUrl: string;
  /** Stored alt text of that image, or the localized name when it is empty. */
  altText: string;
};

const heroProductInclude = {
  images: { orderBy: { position: "asc" }, take: 1, select: { url: true, altText: true } },
  translations: { select: { locale: true, name: true, description: true, material: true } },
} satisfies Prisma.ProductInclude;

type HeroProductRow = Prisma.ProductGetPayload<{ include: typeof heroProductInclude }>;

function toHeroProduct(product: HeroProductRow, locale: Locale): HeroProduct | null {
  const image = product.images[0];
  if (!image) return null;
  const { name } = localizeProductText(product, product.translations, locale);
  return {
    id: product.id,
    name,
    referenceCode: product.referenceCode,
    imageUrl: image.url,
    altText: image.altText?.trim() || name,
  };
}

/**
 * Products for the home page hero carousel: available products marked
 * `showOnHero` that have at least one image, most recently updated first.
 * When none is marked, falls back to the featured products (same order as
 * `listFeaturedProductIds`) that have an image, so the hero is never empty.
 */
export async function listHeroProducts(locale: Locale = "it", limit = 8): Promise<HeroProduct[]> {
  const db = getDb();
  const visible = {
    status: "PUBLISHED",
    category: activeCategoryBranchWhere,
    images: { some: {} },
  } satisfies Prisma.ProductWhereInput;
  const marked = await db.product.findMany({
    where: { ...visible, showOnHero: true },
    include: heroProductInclude,
    orderBy: { updatedAt: "desc" },
    // Headroom for out-of-stock ones, which are skipped below.
    take: limit * 4,
  });
  const chosen = marked
    .filter((product) => !isOutOfStock(product.quantity))
    .flatMap((product) => toHeroProduct(product, locale) ?? [])
    .slice(0, limit);
  if (chosen.length) return chosen;

  // Headroom so featured ones without images can be skipped.
  const featuredIds = await listFeaturedProductIds(limit * 4);
  if (!featuredIds.length) return [];
  const featured = await db.product.findMany({
    where: { ...visible, id: { in: featuredIds } },
    include: heroProductInclude,
  });
  const byId = new Map(featured.map((product) => [product.id, product]));
  return featuredIds
    .flatMap((id) => {
      const product = byId.get(id);
      if (!product || isOutOfStock(product.quantity)) return [];
      return toHeroProduct(product, locale) ?? [];
    })
    .slice(0, limit);
}

/** Category with up to two ancestors, enough for the 3-level tree. */
const categoryWithAncestors = {
  include: { parent: { include: { parent: true } } },
} satisfies Prisma.CategoryDefaultArgs;

const adminProductInclude = {
  category: categoryWithAncestors,
  extraCategories: { include: { category: categoryWithAncestors }, orderBy: { createdAt: "asc" } },
  images: { orderBy: { position: "asc" } },
} satisfies Prisma.ProductInclude;

type CategoryAncestry = { id: string; name: string; parentId: string | null; parent?: CategoryAncestry | null };

function isDraftPlaceholder(category: { name: string; parentId: string | null }): boolean {
  return category.parentId === null && category.name === draftCategoryPlaceholder;
}

/** Base names from the root down to `category`; empty for the draft placeholder. */
function categoryPathNames(category: CategoryAncestry): string[] {
  if (isDraftPlaceholder(category)) return [];
  const names: string[] = [];
  for (let current: CategoryAncestry | null | undefined = category; current && names.length < 3; current = current.parent) {
    names.unshift(current.name);
  }
  return names;
}

function toAdminProduct(product: {
  name: string;
  referenceCode: string;
  translations?: { locale: CatalogLocale; name: string }[];
  size: string;
  price: { toNumber: () => number };
  quantity: number | null;
  viewCount?: number;
  status: string;
  category: CategoryAncestry;
  extraCategories?: { category: CategoryAncestry }[];
  images?: { url: string }[];
}): AdminProduct {
  // PFdeco works in French: the French name leads, the Italian (base) name goes below.
  const frenchName = product.translations?.find((row) => row.locale === "FR")?.name.trim() ?? "";
  return {
    name: frenchName || product.name || "—",
    italianName: frenchName && product.name && product.name !== frenchName ? product.name : undefined,
    reference: product.referenceCode,
    imageUrl: product.images?.[0]?.url ?? null,
    // Full path, e.g. "Plaques décoratives en métal · Plaques 20x30 cm · Voitures".
    category: categoryPathNames(product.category).join(" · ") || "—",
    extraCategories: (product.extraCategories ?? [])
      .map((extra) => categoryPathNames(extra.category).join(" · "))
      .filter(Boolean),
    size: product.size,
    price: product.price.toNumber(),
    qty: product.quantity,
    views: product.viewCount ?? 0,
    // A published product with no stock left is shown as unavailable automatically.
    state: product.status === "PUBLISHED" && isOutOfStock(product.quantity)
      ? "unavailable"
      : product.status.toLocaleLowerCase("en") as AdminState,
  };
}

export async function listAdminProducts(): Promise<AdminProduct[]> {
  const products = await getDb().product.findMany({
    include: { ...adminProductInclude, translations: { where: { locale: "FR" }, select: { locale: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return products.map(toAdminProduct);
}

export type AdminProductDetails = {
  referenceCode: string;
  name: string;
  description: string;
  /** Category of the product (level 1, 2 or 3); `null` for a draft without category. */
  categoryId: string | null;
  /** Base names from the root down to the product's category; empty without category. */
  categoryPath: string[];
  /** Second locations of the product (category ids), besides `categoryId`. */
  extraCategoryIds: string[];
  /** Base names from the root down to each second location. */
  extraCategoryPaths: string[][];
  brand: string;
  model: string;
  size: string;
  price: number;
  quantity: number | null;
  material: string;
  status: AdminState;
  /** Shown in the home page hero carousel. */
  showOnHero: boolean;
  images: string[];
  /** Translations for fr/es/en/nl/de; empty strings when missing. Italian is `name`/`description`/`material`. */
  translations: ProductTranslations;
};

function toAdminTranslations(
  rows: { locale: CatalogLocale; name: string; description: string | null; material: string | null }[],
): ProductTranslations {
  const translations = emptyProductTranslations();
  for (const row of rows) {
    const locale = fromCatalogLocale(row.locale);
    if (locale) translations[locale] = { name: row.name, description: row.description ?? "", material: row.material ?? "" };
  }
  return translations;
}

/**
 * Upserts the non-empty translations sent and deletes the ones sent empty.
 * Locales not present in `translations` are left untouched; Italian is never stored here.
 */
async function saveProductTranslations(
  transaction: Prisma.TransactionClient,
  productId: string,
  translations: NewProductInput["translations"],
): Promise<void> {
  if (!translations) return;
  for (const locale of productTranslationLocales) {
    const entry = translations[locale];
    if (!entry) continue;
    const catalogLocale = toCatalogLocale(locale);
    if (!entry.name && !entry.description && !entry.material) {
      await transaction.productTranslation.deleteMany({
        where: { productId, locale: catalogLocale },
      });
      continue;
    }
    const data = { name: entry.name, description: entry.description || null, material: entry.material || null };
    await transaction.productTranslation.upsert({
      where: { productId_locale: { productId, locale: catalogLocale } },
      update: data,
      create: { productId, locale: catalogLocale, ...data },
    });
  }
}

export async function getAdminProduct(referenceCode: string): Promise<AdminProductDetails | null> {
  const product = await getDb().product.findUnique({
    where: { referenceCode },
    include: {
      ...adminProductInclude,
      translations: { select: { locale: true, name: true, description: true, material: true } },
    },
  });
  if (!product) return null;
  const categoryPath = categoryPathNames(product.category);
  return {
    referenceCode: product.referenceCode,
    name: product.name,
    description: product.description ?? "",
    categoryId: isDraftPlaceholder(product.category) ? null : product.category.id,
    categoryPath,
    extraCategoryIds: product.extraCategories.map((extra) => extra.category.id),
    extraCategoryPaths: product.extraCategories.map((extra) => categoryPathNames(extra.category)),
    brand: product.brand ?? "",
    model: product.model ?? "",
    size: product.size,
    price: product.price.toNumber(),
    quantity: product.quantity,
    material: product.material ?? "",
    status: product.status.toLocaleLowerCase("en") as AdminState,
    showOnHero: product.showOnHero,
    images: product.images.map((image) => image.url),
    translations: toAdminTranslations(product.translations),
  };
}

export async function deleteAdminProduct(referenceCode: string): Promise<string[] | null> {
  return getDb().$transaction(async (transaction) => {
    const product = await transaction.product.findUnique({
      where: { referenceCode },
      select: { images: { select: { url: true } } },
    });
    if (!product) return null;
    await transaction.product.delete({ where: { referenceCode } });
    return product.images.map((image) => image.url);
  });
}

/**
 * The category the product is saved under: the one chosen (it must exist and
 * is never created or changed here), or the internal placeholder for a draft
 * saved without a category.
 */
async function resolveProductCategoryId(
  transaction: Prisma.TransactionClient,
  categoryId: string | null,
): Promise<string> {
  if (categoryId) {
    const category = await transaction.category.findUnique({
      where: { id: categoryId },
      select: { id: true, name: true, parentId: true },
    });
    if (!category || isDraftPlaceholder(category)) throw new ProductSaveError("category_not_found");
    return category.id;
  }
  // The collation ignores case: compare the name exactly so a "__Draft__" root is never taken.
  const placeholder = (
    await transaction.category.findMany({
      where: { name: draftCategoryPlaceholder, parentId: null },
      select: { id: true, name: true },
    })
  ).find((category) => category.name === draftCategoryPlaceholder);
  if (placeholder) return placeholder.id;
  const slugs = await transaction.category.findMany({ select: { slug: true } });
  const created = await transaction.category.create({
    data: {
      slug: uniqueCategorySlug(
        toCategorySlug(draftCategoryPlaceholder),
        new Set(slugs.map((row) => row.slug.toLowerCase())),
      ),
      name: draftCategoryPlaceholder,
    },
    select: { id: true },
  });
  return created.id;
}

/**
 * Replaces the second locations of the product. Every category must exist and
 * cannot be the draft placeholder; `undefined` keeps the stored ones.
 */
async function saveProductExtraCategories(
  transaction: Prisma.TransactionClient,
  productId: string,
  mainCategoryId: string,
  categoryIds: string[] | undefined,
): Promise<void> {
  if (categoryIds === undefined) return;
  const ids = categoryIds.filter((id) => id !== mainCategoryId);
  if (ids.length) {
    const found = await transaction.category.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, parentId: true },
    });
    if (found.length !== ids.length || found.some(isDraftPlaceholder)) {
      throw new ProductSaveError("category_not_found");
    }
  }
  await transaction.productExtraCategory.deleteMany({ where: { productId } });
  if (ids.length) {
    await transaction.productExtraCategory.createMany({
      data: ids.map((categoryId) => ({ productId, categoryId })),
    });
  }
}

export async function createAdminProduct(
  input: NewProductInput,
  imageUrls: string[] = [],
): Promise<AdminProduct> {
  const db = getDb();
  return db.$transaction(async (transaction) => {
    const categoryId = await resolveProductCategoryId(transaction, input.categoryId);
    const product = await transaction.product.create({
      data: {
        referenceCode: input.referenceCode || `DRAFT-${randomUUID()}`,
        name: input.name,
        description: input.description,
        categoryId,
        brand: input.brand,
        model: input.model,
        size: input.size,
        price: input.price,
        quantity: input.quantity,
        material: input.material,
        status: input.status,
        showOnHero: input.showOnHero ?? false,
        images: {
          create: imageUrls.map((url, position) => ({
            url,
            altText: input.name,
            position,
          })),
        },
      },
      include: adminProductInclude,
    });
    await saveProductTranslations(transaction, product.id, input.translations);
    await saveProductExtraCategories(transaction, product.id, categoryId, input.extraCategoryIds);
    return toAdminProduct(product);
  });
}

export async function updateAdminProduct(
  referenceCode: string,
  input: NewProductInput,
  imageUrls?: string[],
) {
  const db = getDb();
  return db.$transaction(async (transaction) => {
    const categoryId = await resolveProductCategoryId(transaction, input.categoryId);
    const previousImages = imageUrls
      ? await transaction.productImage.findMany({
          where: { product: { referenceCode } },
          select: { url: true },
        })
      : [];
    const product = await transaction.product.update({
      where: { referenceCode },
      data: {
        referenceCode: input.referenceCode || referenceCode,
        name: input.name,
        description: input.description,
        categoryId,
        brand: input.brand,
        model: input.model,
        size: input.size,
        price: input.price,
        quantity: input.quantity,
        material: input.material,
        status: input.status,
        // Omitted `showOnHero` keeps the stored value.
        ...(input.showOnHero === undefined ? {} : { showOnHero: input.showOnHero }),
        ...(imageUrls
          ? {
              images: {
                deleteMany: {},
                create: imageUrls.map((url, position) => ({ url, altText: input.name, position })),
              },
            }
          : {}),
      },
      include: adminProductInclude,
    });
    await saveProductTranslations(transaction, product.id, input.translations);
    await saveProductExtraCategories(transaction, product.id, categoryId, input.extraCategoryIds);
    return { product: toAdminProduct(product), previousImages: previousImages.map((image) => image.url) };
  });
}

export async function replaceAdminProductImage(referenceCode: string, url: string) {
  return getDb().$transaction(async (transaction) => {
    const product = await transaction.product.findUnique({
      where: { referenceCode },
      include: { images: { orderBy: { position: "asc" } } },
    });
    if (!product) return null;

    const currentImage = product.images[0];
    if (currentImage) {
      await transaction.productImage.update({
        where: { id: currentImage.id },
        data: { url, altText: product.name },
      });
    } else {
      await transaction.productImage.create({
        data: { productId: product.id, url, altText: product.name },
      });
    }

    const updated = await transaction.product.findUniqueOrThrow({
      where: { id: product.id },
      include: adminProductInclude,
    });
    return {
      product: toAdminProduct(updated),
      previousUrl: currentImage?.url ?? null,
    };
  });
}

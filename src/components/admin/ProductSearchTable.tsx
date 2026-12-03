"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { StatusBadge } from "@/components/admin/AdminHeader";
import { Icon } from "@/components/ui/Icon";
import { useLocale } from "@/components/ui/LocaleProvider";
import type { AdminProduct } from "@/lib/demo-data";
import { matchesMultilingualSearch } from "@/lib/search";
import { categoryMessageKey } from "@/messages";

export type SortKey = "name" | "reference" | "category" | "size" | "price" | "quantity" | "views" | "state" | "newest";
export type SortDirection = "asc" | "desc";
export type ProductSort = { key: SortKey; dir: SortDirection };

/** Ready-made orders of the "sort by" menu (the only way to sort on phones, where the table becomes cards). */
const presets = {
  referenceAsc: { key: "reference", dir: "asc", label: "admin.products.sortReferenceAsc" },
  referenceDesc: { key: "reference", dir: "desc", label: "admin.products.sortReferenceDesc" },
  priceAsc: { key: "price", dir: "asc", label: "admin.products.sortPriceAsc" },
  priceDesc: { key: "price", dir: "desc", label: "admin.products.sortPriceDesc" },
  quantityDesc: { key: "quantity", dir: "desc", label: "admin.products.sortQuantity" },
  viewsDesc: { key: "views", dir: "desc", label: "admin.products.sortViews" },
  nameAsc: { key: "name", dir: "asc", label: "admin.products.sortName" },
  newest: { key: "newest", dir: "asc", label: "admin.products.sortNewest" },
} as const satisfies Record<string, ProductSort & { label: string }>;
type PresetId = keyof typeof presets;

/** First click on a column: numbers people want to see "most first" start from the highest. */
const firstDirection: Record<SortKey, SortDirection> = {
  name: "asc",
  reference: "asc",
  category: "asc",
  size: "asc",
  price: "asc",
  quantity: "desc",
  views: "desc",
  state: "asc",
  newest: "asc",
};

const stateOrder: Record<AdminProduct["state"], number> = { published: 0, unavailable: 1, draft: 2 };

/**
 * Products in the chosen order. References and sizes compare their numbers as
 * numbers (PFD-9 before PFD-10). An empty value (no quantity, no price) always
 * goes last, whatever the direction. Ties keep the reference order. "newest"
 * ascending is the order the server sends (most recently created first).
 */
export function sortAdminProducts(products: AdminProduct[], sort: ProductSort, locale: string): AdminProduct[] {
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  const sign = sort.dir === "asc" ? 1 : -1;
  if (sort.key === "newest") return sort.dir === "asc" ? products : [...products].reverse();
  const byReference = (a: AdminProduct, b: AdminProduct) => collator.compare(a.reference, b.reference);
  const value = (product: AdminProduct): string | number | null => {
    switch (sort.key) {
      case "name": return product.name;
      case "reference": return product.reference;
      case "category": return product.category === "—" ? null : product.category;
      case "size": return product.size || null;
      case "price": return product.price > 0 ? product.price : null;
      case "quantity": return product.qty;
      case "views": return product.views ?? null;
      case "state": return stateOrder[product.state];
      default: return null; // "newest" is handled above
    }
  };
  return [...products].sort((a, b) => {
    const va = value(a);
    const vb = value(b);
    if (va === null || vb === null) return va === vb ? byReference(a, b) : va === null ? 1 : -1;
    const compared = typeof va === "number" && typeof vb === "number" ? va - vb : collator.compare(String(va), String(vb));
    return compared * sign || byReference(a, b);
  });
}

/** Next order after a click on the title of column `key`. */
export function nextSort(current: ProductSort, key: SortKey): ProductSort {
  if (current.key !== key) return { key, dir: firstDirection[key] };
  return { key, dir: current.dir === "asc" ? "desc" : "asc" };
}

const columns: { key: SortKey; label: string }[] = [
  { key: "name", label: "admin.products.name" },
  { key: "reference", label: "admin.products.reference" },
  { key: "category", label: "admin.products.category" },
  { key: "size", label: "admin.products.size" },
  { key: "price", label: "admin.products.price" },
  { key: "quantity", label: "admin.products.quantity" },
  { key: "views", label: "admin.products.views" },
  { key: "state", label: "admin.products.state" },
];

export function ProductSearchTable({ products }: { products: AdminProduct[] }) {
  const { locale, t } = useLocale();
  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const numbers = new Intl.NumberFormat(locale);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ProductSort>({ key: "reference", dir: "asc" });
  const presetId = (Object.keys(presets) as PresetId[]).find(
    (id) => presets[id].key === sort.key && presets[id].dir === sort.dir,
  );
  const sortedColumn = columns.find((column) => column.key === sort.key);
  const visibleProducts = sortAdminProducts(
    products.filter((product) =>
      matchesMultilingualSearch(
      query,
      product.name,
      product.italianName ?? "",
      product.reference,
      product.category,
      ...(product.extraCategories ?? []),
    ),
    ),
    sort,
    locale,
  );

  return (
    <>
      <div className="product-list-tools">
        <label className="category-search product-search">
          <Icon name="search" size={18} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("admin.products.search")}
            aria-label={t("admin.products.search")}
          />
        </label>
        <label className="product-sort">
          <span>{t("admin.products.sortLabel")}</span>
          <select
            value={presetId ?? ""}
            onChange={(event) => {
              const preset = presets[event.target.value as PresetId];
              if (preset) setSort({ key: preset.key, dir: preset.dir });
            }}
          >
            {/* An order chosen by clicking a column that has no ready-made entry. */}
            {!presetId && sortedColumn && (
              <option value="" disabled>
                {t(sortedColumn.label)} {sort.dir === "asc" ? "↑" : "↓"}
              </option>
            )}
            {(Object.keys(presets) as PresetId[]).map((id) => (
              <option key={id} value={id}>
                {t(presets[id].label)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <section className="admin-card table-card product-table-card">
        <div className="table-scroll admin-scroll-box">
          <table className="product-table">
            <thead>
              <tr>
                {columns.map((column) => {
                  const active = sort.key === column.key;
                  return (
                    <th
                      key={column.key}
                      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                    >
                      <button
                        type="button"
                        className={active ? "sort-header is-active" : "sort-header"}
                        onClick={() => setSort((current) => nextSort(current, column.key))}
                        title={t("admin.products.sortColumn").replace("{column}", t(column.label))}
                      >
                        {t(column.label)}
                        <span className="sort-arrow" aria-hidden="true">
                          {active ? (sort.dir === "asc" ? "▲" : "▼") : "↕"}
                        </span>
                      </button>
                    </th>
                  );
                })}
                <th>{t("admin.products.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {visibleProducts.map((product) => {
                const categoryKey = categoryMessageKey(product.category);
                return (
                  <tr key={product.reference}>
                    <td className="product-cell-name">
                      <div className="product-name-cell">
                        {product.imageUrl ? (
                          <Image
                            className="product-thumbnail"
                            src={product.imageUrl}
                            alt=""
                            width={48}
                            height={48}
                          />
                        ) : (
                          <span
                            className="product-thumbnail-placeholder"
                            aria-hidden="true"
                          >
                            {product.name.charAt(0).toLocaleUpperCase(locale)}
                          </span>
                        )}
                        <span className="product-name-text">
                          <b>{product.name}</b>
                          {product.italianName && (
                            <small className="product-name-italian" lang="it">
                              <span className="translation-sr-only">{t("admin.products.italianName")}: </span>
                              {product.italianName}
                            </small>
                          )}
                        </span>
                      </div>
                    </td>
                    {/* data-label: column name shown on each field when the table becomes cards (narrow screens). */}
                    <td data-label={t("admin.products.reference")}>
                      <code>{product.reference}</code>
                    </td>
                    <td data-label={t("admin.products.category")}>
                      {categoryKey ? t(categoryKey) : product.category}
                      {product.extraCategories?.map((path) => (
                        <small key={path} className="product-category-extra">
                          {t("admin.products.alsoIn")}: {path}
                        </small>
                      ))}
                    </td>
                    <td data-label={t("admin.products.size")}>{product.size || "—"}</td>
                    <td data-label={t("admin.products.price")}>
                      <b>{product.price > 0 ? currency.format(product.price) : "—"}</b>
                    </td>
                    <td data-label={t("admin.products.quantity")}>{product.qty ?? "—"}</td>
                    <td data-label={t("admin.products.views")}>
                      {product.views === undefined ? "—" : numbers.format(product.views)}
                    </td>
                    <td data-label={t("admin.products.state")}>
                      <StatusBadge state={product.state} />
                    </td>
                    <td className="product-cell-actions">
                      <Link
                        className="row-link"
                        href={`/admin/prodotti/${encodeURIComponent(product.reference)}/modifica`}
                      >
                        {t("admin.products.edit")}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {visibleProducts.length === 0 && (
          <p className="category-search-empty">{t("admin.products.noResults")}</p>
        )}
      </section>
    </>
  );
}

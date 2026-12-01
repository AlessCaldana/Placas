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

const sortOptions = ["referenceAsc", "referenceDesc", "views", "newest"] as const;
type SortOption = (typeof sortOptions)[number];

const sortLabels: Record<SortOption, string> = {
  referenceAsc: "admin.products.sortReferenceAsc",
  referenceDesc: "admin.products.sortReferenceDesc",
  views: "admin.products.sortViews",
  newest: "admin.products.sortNewest",
};

/**
 * Products in the chosen order. References compare their numbers as numbers
 * (PFD-9 before PFD-10), because they are not created in order. "newest" keeps
 * the order the server sends (most recently created first).
 */
export function sortAdminProducts(products: AdminProduct[], sort: SortOption, locale: string): AdminProduct[] {
  if (sort === "newest") return products;
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  const byReference = (a: AdminProduct, b: AdminProduct) => collator.compare(a.reference, b.reference);
  const sorted = [...products];
  if (sort === "referenceAsc") sorted.sort(byReference);
  else if (sort === "referenceDesc") sorted.sort((a, b) => byReference(b, a));
  else sorted.sort((a, b) => (b.views ?? 0) - (a.views ?? 0) || byReference(a, b));
  return sorted;
}

export function ProductSearchTable({ products }: { products: AdminProduct[] }) {
  const { locale, t } = useLocale();
  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const numbers = new Intl.NumberFormat(locale);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortOption>("referenceAsc");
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
          <select value={sort} onChange={(event) => setSort(event.target.value as SortOption)}>
            {sortOptions.map((option) => (
              <option key={option} value={option}>
                {t(sortLabels[option])}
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
                <th>{t("admin.products.name")}</th>
                <th>{t("admin.products.reference")}</th>
                <th>{t("admin.products.category")}</th>
                <th>{t("admin.products.size")}</th>
                <th>{t("admin.products.price")}</th>
                <th>{t("admin.products.quantity")}</th>
                <th>{t("admin.products.views")}</th>
                <th>{t("admin.products.state")}</th>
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

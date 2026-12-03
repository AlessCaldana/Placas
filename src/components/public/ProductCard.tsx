import type { PublicCatalogProduct } from "@/lib/services/products";
import { translate, type Locale } from "@/messages";

export function ProductCard({
  product,
  locale,
  onSelect,
}: {
  product: PublicCatalogProduct;
  locale: Locale;
  onSelect: () => void;
}) {
  const unavailable = !product.available;
  // The path arrives already in the visitor's language («Targhe decorative in metallo · …»):
  // the card shows only its last level («Automobili»), the breadcrumb shows the rest.
  const path = product.path.split(" · ").at(-1) ?? product.path;

  return (
    <button className="product-card" type="button" onClick={onSelect} aria-label={`${product.name} — ${product.price}`}>
      <div
        className={`product-image tone-${product.tone}${product.imageUrl ? " has-image" : ""}`}
        data-initial={product.name.charAt(0)}
        role={product.imageUrl ? undefined : "img"}
        aria-label={product.imageUrl ? undefined : translate(locale, "featured.preview").replace("{name}", product.name)}
      >
        {/* Lazy: a category can hold hundreds of photos; only the visible ones are downloaded. */}
        {product.imageUrl && (
          <img className="product-photo" src={product.imageUrl} alt={product.name} loading="lazy" decoding="async" />
        )}
        <span className={`product-status ${unavailable ? "is-unavailable" : "is-available"}`}>
          {translate(locale, unavailable ? "featured.unavailable" : "featured.available")}
        </span>
      </div>
      <div className="product-copy">
        <small>{path}</small>
        <b>{product.name}</b>
        <p>
          <strong>{product.price}</strong>
          <span>{product.size}</span>
        </p>
      </div>
    </button>
  );
}

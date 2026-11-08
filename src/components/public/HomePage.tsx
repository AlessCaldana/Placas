"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useLocale } from "@/components/ui/LocaleProvider";
import { HeroCarousel } from "@/components/public/HeroCarousel";
import { HeroStripes } from "@/components/public/HeroStripes";
import { FestiveHeroDecor } from "@/components/public/FestiveHeroDecor";
import { useFestivity } from "@/components/public/FestivityProvider";
import { ProductCard } from "@/components/public/ProductCard";
import { ProductDetailsDialog } from "@/components/public/ProductDetailsDialog";
import { ReviewsSection } from "@/components/public/ReviewsSection";
import { ShoppingCart, type CartItem } from "@/components/public/ShoppingCart";
import { SearchBar } from "@/components/public/SearchBar";
import type { PublicCatalogCategory } from "@/lib/services/categories";
import type { HeroProduct, PublicCatalogProduct } from "@/lib/services/products";
import type { PublicReview } from "@/lib/services/reviews";
import { whatsappGreeting, whatsappLink } from "@/lib/site";
import { translate } from "@/messages";
import { matchesMultilingualSearch } from "@/lib/search";
import {
  catalogClick,
  catalogRows,
  categoryLevels,
  categoryPath,
  childrenOf,
  searchVisibleIds,
} from "@/lib/category-navigation";
import { canChangeCartQuantity } from "@/lib/cart";
import type { SiteSettings } from "@/lib/services/site-settings";
import { availableShippingCountries } from "@/lib/payments/shipping";

export function HomePage({
  categories,
  products,
  settings,
  paymentsEnabled = false,
  reviews = [],
  featuredIds,
  heroProducts = [],
}: {
  categories: PublicCatalogCategory[];
  products: PublicCatalogProduct[];
  /** Products to show before the visitor filters; without it the first eight are shown. */
  featuredIds?: string[];
  /** Products for the hero carousel (marked in the admin, or featured as fallback). */
  heroProducts?: HeroProduct[];
  settings: SiteSettings;
  paymentsEnabled?: boolean;
  reviews?: PublicReview[];
}) {
  const { locale } = useLocale();
  const festivity = useFestivity();
  const [query, setQuery] = useState("");
  // Category opened at each level (main → sub → theme); the last one filters the products.
  const [openPath, setOpenPath] = useState<string[]>([]);
  const selectedCategory = openPath.at(-1) ?? null;
  const [selectedProduct, setSelectedProduct] = useState<PublicCatalogProduct | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [showAllProducts, setShowAllProducts] = useState(false);
  // Each request takes the visitor to the results once React has rendered the new list.
  const [resultsRequest, setResultsRequest] = useState(0);
  const resultsHeadingRef = useRef<HTMLDivElement>(null);
  const resultsTitleRef = useRef<HTMLHeadingElement>(null);
  const showResults = () => setResultsRequest((current) => current + 1);
  useEffect(() => {
    if (resultsRequest && resultsHeadingRef.current) {
      revealResults(resultsHeadingRef.current, resultsTitleRef.current);
    }
  }, [resultsRequest]);
  // Same for a row of subcategories that has just opened: go to it, not to the products.
  const [rowRequest, setRowRequest] = useState({ level: 0, count: 0 });
  const rowSections = useRef<(HTMLElement | null)[]>([]);
  const rowTitles = useRef<(HTMLHeadingElement | null)[]>([]);
  useEffect(() => {
    const section = rowSections.current[rowRequest.level];
    if (rowRequest.count && section) revealResults(section, rowTitles.current[rowRequest.level] ?? null);
  }, [rowRequest]);
  const t = (key: string) => translate(locale, key);
  // While searching: the matching categories, the branch above them and everything inside.
  const searchIds = query.trim()
    ? searchVisibleIds(categories, (category) => matchesMultilingualSearch(query, category.name))
    : null;
  const shownCategories = searchIds
    ? categories.filter((category) => searchIds.has(category.id))
    : categories;
  const rows = catalogRows(openPath, shownCategories);
  const visibleCategories = rows[0].items;
  const chooseCategory = (level: number, id: string) => {
    const click = catalogClick(openPath, level, id, shownCategories);
    setOpenPath(click.openPath);
    // A category with children opens its row below: go there. Without children, go to its products.
    if (click.reveal === "row") setRowRequest((current) => ({ level: level + 1, count: current.count + 1 }));
    else if (click.reveal === "results") showResults();
  };
  const selectedPath = categoryPath(selectedCategory, categories);
  const isFiltering = Boolean(selectedCategory || query.trim());
  const featuredProducts = featuredIds
    ? featuredIds.flatMap((id) => products.filter((product) => product.id === id))
    : products.slice(0, 8);
  const showFeatured = !isFiltering && !showAllProducts && featuredProducts.length < products.length;
  const visibleProducts = showFeatured ? featuredProducts : products.filter((product) =>
    (!selectedCategory || product.categoryIds.includes(selectedCategory)) &&
    matchesMultilingualSearch(query, product.searchText, product.path),
  );
  // The dialog arrows browse the products currently listed (featured, category or search results).
  const selectedIndex = selectedProduct ? visibleProducts.findIndex((product) => product.id === selectedProduct.id) : -1;
  // Names already arrive in the visitor's language.
  const selectedCategoryName = categories.find((category) => category.id === selectedCategory)?.name;
  // Cover photo of each category card: an available product with a photo, preferring the
  // plates marked for the hero, then the featured ones (categoryIds already include the parent).
  const heroIds = new Set(heroProducts.map((product) => product.id));
  const featuredIdSet = new Set(featuredIds ?? []);
  const categoryCover = (categoryId: string) => {
    const candidates = products.filter((product) =>
      product.available && product.imageUrl && product.categoryIds.includes(categoryId),
    );
    const cover = candidates.find((product) => heroIds.has(product.id))
      ?? candidates.find((product) => featuredIdSet.has(product.id))
      ?? candidates[0];
    return cover?.imageUrl ?? null;
  };
  // Products listed when the card is opened (categoryIds already include every ancestor),
  // called "articoli" in the branches that count as items and "targhe" elsewhere.
  const categoryCount = (category: PublicCatalogCategory) => {
    const count = products.filter((product) => product.categoryIds.includes(category.id)).length;
    const keys = category.countsAsItems
      ? ["catalog.countItems.one", "catalog.countItems.other"]
      : ["catalog.count.one", "catalog.count.other"];
    return count === 1 ? t(keys[0]) : t(keys[1]).replace("{n}", String(count));
  };
  const itemProductIds = new Set(products.filter((product) => product.countsAsItems).map((product) => product.id));
  const renderCard = (category: PublicCatalogCategory, level: number, index: number) => {
    const hasChildren = level < categoryLevels - 1 && childrenOf(category.id, shownCategories).length > 0;
    const isOpen = openPath[level] === category.id;
    return (
      <CategoryCard
        key={category.id}
        category={category}
        tone={index % 4}
        selected={isOpen}
        expandable={hasChildren}
        controls={hasChildren && isOpen ? catalogRowId(level + 1) : undefined}
        count={categoryCount(category)}
        imageUrl={categoryCover(category.id)}
        onClick={() => chooseCategory(level, category.id)}
      />
    );
  };
  const productsTitle = showFeatured
    ? t("featured.title")
    : selectedCategoryName
      ? selectedCategoryName
      : query.trim()
        ? t("featured.searchTitle")
        : t("featured.allTitle");
  const addToCart = (product: PublicCatalogProduct) => {
    if (!product.available) return;
    setCartItems((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (!canChangeCartQuantity(product.quantity, existing?.quantity ?? 0, 1)) return current;
      return existing
        ? current.map((item) => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, { product, quantity: 1 }];
    });
    setSelectedProduct(null);
  };
  // Hero plates open the same details dialog as the catalog; otherwise jump to the products.
  const openHeroProduct = (heroProduct: HeroProduct) => {
    const product = products.find((item) => item.id === heroProduct.id);
    if (product) setSelectedProduct(product);
    else document.getElementById("prodotti")?.scrollIntoView({ behavior: scrollBehavior() });
  };
  const changeCartQuantity = (productId: string, change: number) => {
    setCartItems((current) => current.flatMap((item) => {
      if (item.product.id !== productId) return [item];
      if (!canChangeCartQuantity(item.product.quantity, item.quantity, change)) return [item];
      const quantity = item.quantity + change;
      return quantity > 0 ? [{ ...item, quantity }] : [];
    }));
  };

  return (
    <>
      <section className={heroProducts.length ? "hero has-carousel" : "hero"}>
        {/* Route 66 photo behind the hero (decorative). The <img> is in the first HTML with
            high priority, so the browser fetches it right away without blocking the page. */}
        <picture className="hero-photo">
          <source type="image/webp" srcSet="/brand/hero-route66.webp" />
          <img
            src="/brand/hero-route66.jpg"
            alt=""
            width={1024}
            height={572}
            fetchPriority="high"
            loading="eager"
            decoding="async"
          />
        </picture>
        {heroProducts.length === 0 && <HeroStripes standalone />}
        {festivity && <FestiveHeroDecor festivity={festivity} />}
        <div className="hero-content">
          <div className="hero-copy">
            <h1>{t("hero.titleStart")}<em>{t("hero.titleEm")}</em>{t("hero.titleEnd")}</h1>
            <p className="hero-subtitle">{t("hero.subtitle")}</p>
            <p className="hero-text">{t("hero.text")}</p>
            <p className="hero-tagline"><span>{t("hero.tagline")}</span></p>
            <div className="hero-buttons">
              <ButtonLink href="/#catalogo" kind="gold" icon="arrow">{t("cta.catalog")}</ButtonLink>
              <ButtonLink href={whatsappLink(whatsappGreeting(t, settings.name), settings.whatsappNumber)} kind="light" icon="chat">{t("cta.whatsapp")}</ButtonLink>
            </div>
          </div>
          {heroProducts.length > 0 && (
            <HeroCarousel
              products={heroProducts}
              locale={locale}
              paused={Boolean(selectedProduct)}
              itemIds={itemProductIds}
              onSelect={openHeroProduct}
            />
          )}
        </div>
      </section>

      <section className="search-section">
        <SearchBar
          locale={locale}
          value={query}
          onChange={setQuery}
          onSubmit={() => {
            if (query.trim() && visibleProducts.length) showResults();
          }}
        />
        {query.trim() && visibleCategories.length + visibleProducts.length === 0 && (
          <p className="search-empty" role="status">{t("search.empty")}</p>
        )}
      </section>

      <section className="section" id="catalogo">
        <div className="section-heading"><div>
          <div className="eyebrow"><span /> {t("catalog.eyebrow")}</div>
          <h2>{t("catalog.title")}</h2>
          <p>{t("catalog.text")}</p>
        </div></div>
        <div className="category-grid" id={catalogRowId(0)}>
          {visibleCategories.map((category, index) => renderCard(category, 0, index))}
        </div>
        {rows.slice(1).map((row) => (
          <section
            className={`subcategory-section is-level-${row.level + 1}`}
            key={row.parent?.id ?? row.level}
            id={catalogRowId(row.level)}
            aria-labelledby={`${catalogRowId(row.level)}-title`}
            ref={(element) => { rowSections.current[row.level] = element; }}
          >
            <div className="subcategory-heading">
              <div className="eyebrow"><span /> {t("catalog.subcategories")}</div>
              {/* Focusable from script only: after opening a category, screen readers read its name. */}
              <h3
                id={`${catalogRowId(row.level)}-title`}
                tabIndex={-1}
                ref={(element) => { rowTitles.current[row.level] = element; }}
              >
                {row.parent?.name}
              </h3>
            </div>
            <div className={`category-grid subcategory-grid is-level-${row.level + 1}`}>
              {row.items.map((category, index) => renderCard(category, row.level, index))}
            </div>
          </section>
        ))}
      </section>

      <div className="retro-divider" aria-hidden="true" />

      <section className="section featured" id="prodotti">
        <div className="section-heading products-heading" ref={resultsHeadingRef}><div>
          <div className="eyebrow"><span /> {t(showFeatured ? "featured.eyebrow" : "featured.catalogEyebrow")}</div>
          {!showFeatured && selectedPath.length > 1 && (
            <nav className="catalog-breadcrumb" aria-label={t("catalog.breadcrumb")}>
              <ol>
                {selectedPath.map((category, index) => (
                  <li key={category.id}>
                    {index < selectedPath.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenPath(selectedPath.slice(0, index + 1).map((item) => item.id));
                          setRowRequest((current) => ({ level: index + 1, count: current.count + 1 }));
                        }}
                      >
                        {category.name}
                      </button>
                    ) : (
                      <span aria-current="location">{category.name}</span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
          )}
          {/* Focusable from script only: after choosing a category, screen readers read the results title. */}
          <h2 className="products-title" ref={resultsTitleRef} tabIndex={-1}>{productsTitle}</h2>
        </div></div>
        <div className="products-grid">
          {visibleProducts.map((product) => <ProductCard key={product.id} product={product} locale={locale} onSelect={() => setSelectedProduct(product)} />)}
        </div>
        {!isFiltering && featuredProducts.length < products.length && (
          <div className="products-more">
            <button
              type="button"
              className="btn btn-dark products-more-button"
              onClick={() => {
                setShowAllProducts((current) => !current);
                if (showAllProducts) document.getElementById("prodotti")?.scrollIntoView({ behavior: scrollBehavior() });
              }}
            >
              {showAllProducts
                ? t("featured.showFeatured")
                : t("featured.showAll").replace("{n}", String(products.length))}
            </button>
          </div>
        )}
      </section>

      {selectedProduct && (
        <ProductDetailsDialog
          product={selectedProduct}
          locale={locale}
          quantityInCart={cartItems.find((item) => item.product.id === selectedProduct.id)?.quantity ?? 0}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={() => addToCart(selectedProduct)}
          whatsappHref={whatsappLink(whatsappGreeting(t, settings.name, selectedProduct), settings.whatsappNumber)}
          {...(selectedIndex >= 0 && {
            position: { index: selectedIndex, total: visibleProducts.length },
            onPrevious: () => setSelectedProduct(visibleProducts[(selectedIndex - 1 + visibleProducts.length) % visibleProducts.length]),
            onNext: () => setSelectedProduct(visibleProducts[(selectedIndex + 1) % visibleProducts.length]),
          })}
        />
      )}
      <ShoppingCart
        items={cartItems}
        locale={locale}
        whatsappNumber={settings.whatsappNumber}
        shippingCountries={availableShippingCountries(settings.shippingRates)}
        paymentsEnabled={paymentsEnabled}
        onChangeQuantity={changeCartQuantity}
        onRemove={(productId) => setCartItems((current) => current.filter((item) => item.product.id !== productId))}
      />

      <div className="retro-divider" aria-hidden="true" />

      <section className="section why">
        <div className="eyebrow centered"><span /> {t("why.eyebrow")}</div>
        <h2>{t("why.title")}</h2>
        <div className="benefit-grid">
          {[1, 2, 3].map((index) => <div className="benefit" key={index}>
            <i><Icon name={( ["spark", "box", "chat"] as IconName[])[index - 1]} size={24} /></i>
            <h3>{t(`why.item${index}.title`)}</h3>
            <p>{t(`why.item${index}.text`)}</p>
          </div>)}
        </div>
      </section>

      <ReviewsSection reviews={reviews} locale={locale} />

      <div className="retro-divider is-bold" aria-hidden="true" />

      <section className="cta" id="contatti">
        {/* Canyon sunset behind the block (decorative): the page starts on the road and
            ends at sunset. Far below the fold, so it is only fetched when it gets close. */}
        <picture className="cta-photo">
          <source type="image/webp" srcSet="/brand/cta-canyon.webp" />
          <img src="/brand/cta-canyon.jpg" alt="" width={1024} height={572} loading="lazy" decoding="async" />
        </picture>
        <div className="cta-copy">
          <div className="eyebrow light"><span /> {t("contact.eyebrow")}</div>
          <h2>{t("contact.title1")}<br />{t("contact.title2")}</h2>
          <p className="hero-subtitle cta-subtitle">{t("contact.subtitle")}</p>
          <p className="cta-text">{t("contact.text")}</p>
          <ButtonLink href={whatsappLink(whatsappGreeting(t, settings.name), settings.whatsappNumber)} kind="gold" icon="chat">{t("cta.whatsapp")}</ButtonLink>
        </div>
        <CtaPlates photos={ctaPlatePhotos(heroProducts, products)} />
      </section>
    </>
  );
}

function catalogRowId(level: number): string {
  return `catalogo-livello-${level + 1}`;
}

/**
 * Category card: a real plate of the category on top and its name with the count below.
 * Cards with subcategories open a row below them (aria-expanded); the others filter the
 * products (aria-pressed).
 */
function CategoryCard({
  category,
  tone,
  selected,
  expandable,
  controls,
  count,
  imageUrl,
  onClick,
}: {
  category: PublicCatalogCategory;
  tone: number;
  selected: boolean;
  expandable: boolean;
  controls?: string;
  count: string;
  imageUrl: string | null;
  onClick: () => void;
}) {
  return (
    <button
      className={`category-card tone-${tone}${selected ? " is-selected" : ""}`}
      type="button"
      aria-expanded={expandable ? selected : undefined}
      aria-controls={controls}
      aria-pressed={expandable ? undefined : selected}
      onClick={onClick}
    >
      <CategoryPhoto imageUrl={imageUrl} initial={category.name.charAt(0)} />
      <span className="category-copy">
        <span className="category-label"><b>{withSlashBreaks(category.name)}</b><small>{count}</small></span>
        <i><Icon name="arrow" size={18} /></i>
      </span>
    </button>
  );
}

/** Smooth scrolling, unless the visitor asked the system for reduced motion. */
function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
}

/**
 * Brings the results heading into view, only if it is not already in the upper part of
 * the screen (so the first plates are visible too), and moves focus to its title.
 */
function revealResults(heading: HTMLElement, title: HTMLElement | null) {
  const { top, bottom } = heading.getBoundingClientRect();
  if (top < 0 || bottom > window.innerHeight * 0.6) {
    heading.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  }
  title?.focus({ preventScroll: true });
}

type PlatePhoto = { id: string; imageUrl: string };

/**
 * Up to three real plates for the contact block, from the data the page already has: the
 * hero plates first (skipping the one in front of the carousel when there are enough),
 * then any available plate with a photo.
 */
function ctaPlatePhotos(heroProducts: HeroProduct[], products: PublicCatalogProduct[]): PlatePhoto[] {
  const candidates: { id: string; imageUrl: string | null }[] = [
    ...heroProducts.slice(1),
    ...heroProducts.slice(0, 1),
    ...products.filter((product) => product.available),
  ];
  const photos: PlatePhoto[] = [];
  for (const { id, imageUrl } of candidates) {
    if (photos.length === 3) break;
    if (imageUrl && !photos.some((photo) => photo.id === id)) photos.push({ id, imageUrl });
  }
  return photos;
}

/**
 * Fan of tilted plates next to the WhatsApp button, like the hero pile. Purely decorative:
 * hidden from assistive technology, not clickable, photos loaded only when close.
 */
function CtaPlates({ photos }: { photos: PlatePhoto[] }) {
  if (!photos.length) return null;
  return (
    <div className={`cta-plates has-${photos.length}`} aria-hidden="true">
      {photos.map((photo, index) => (
        <picture className={`cta-plate is-${index}`} key={photo.id}>
          <img src={photo.imageUrl} alt="" loading="lazy" decoding="async" draggable={false} />
        </picture>
      ))}
    </div>
  );
}

/** Top of a category card: a real plate of the category, or a colour block with its initial. */
function CategoryPhoto({ imageUrl, initial }: { imageUrl: string | null; initial: string }) {
  if (!imageUrl) {
    return <span className="category-photo is-empty" aria-hidden="true">{initial}</span>;
  }
  return (
    <span className="category-photo">
      {/* Same photo enlarged and blurred behind the plate: fills the card without cropping it. */}
      <span className="category-photo-backdrop" style={{ backgroundImage: `url(${JSON.stringify(imageUrl)})` }} />
      {/* The category name is the button text, so the photo is decorative. */}
      <img src={imageUrl} alt="" loading="lazy" />
    </span>
  );
}

/** Lets a name like «Cinema/Musica» wrap after the slash instead of in the middle of a word. */
function withSlashBreaks(name: string) {
  const parts = name.split("/");
  return parts.map((part, index) => (
    <Fragment key={index}>
      {part}
      {index < parts.length - 1 && <>/<wbr /></>}
    </Fragment>
  ));
}

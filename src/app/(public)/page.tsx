import type { Metadata } from "next";
import { HomePage } from "@/components/public/HomePage";
import { jsonLdText, storeStructuredData } from "@/lib/seo";
import { categoryMessageKey, translate } from "@/messages";
import { demoCategories, demoProducts } from "@/lib/demo-data";
import { isDatabaseConfigured } from "@/lib/db";
import { getRequestLocale } from "@/lib/locale";
import { isMaintenanceVisitor } from "@/lib/maintenance-view";
import { isStripeConfigured } from "@/lib/payments/stripe";
import { listPublicCategories } from "@/lib/services/categories";
import { buildProductSearchText } from "@/lib/product-translations";
import {
  listFeaturedProductIds,
  listHeroProducts,
  listPublicProducts,
  type PublicCatalogProduct,
} from "@/lib/services/products";
import { listPublishedReviews, type PublicReview } from "@/lib/services/reviews";
import { defaultSiteSettings, getSiteSettings } from "@/lib/services/site-settings";

async function loadPublishedReviews(): Promise<PublicReview[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    return await listPublishedReviews(6);
  } catch {
    // Reviews are optional: the home page stays available without them.
    return [];
  }
}

// The home page is the address search engines should show for the shop.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  // Maintenance: the layout shows the maintenance page; render and load nothing here.
  if (await isMaintenanceVisitor()) return null;
  const reviewsPromise = loadPublishedReviews();
  let settings = defaultSiteSettings();
  try {
    settings = await getSiteSettings();
  } catch {
    // Keep the catalog available if settings cannot be read.
  }
  const locale = await getRequestLocale();
  if (isDatabaseConfigured()) {
    const catalog = await Promise.all([
      listPublicCategories(locale),
      listPublicProducts(locale),
      listFeaturedProductIds(),
      listHeroProducts(locale),
    ])
      // Keep the public page available while the database is being configured.
      .catch(() => null);
    if (catalog) {
      const [categories, products, featuredIds, heroProducts] = catalog;
      const description = translate(locale, "seo.description").replace(
        "{name}",
        settings.name,
      );
      return (
        <>
          <script
            type="application/ld+json"
            // Escaped by jsonLdText: shop data cannot close the script tag.
            dangerouslySetInnerHTML={{
              __html: jsonLdText(storeStructuredData(settings, description)),
            }}
          />
          <HomePage
            categories={categories}
            products={products}
            featuredIds={featuredIds}
            heroProducts={heroProducts}
            settings={settings}
            paymentsEnabled={isStripeConfigured()}
            reviews={await reviewsPromise}
          />
        </>
      );
    }
  }

  // Demo data is written in Italian: translate the known names here, as the
  // database categories already arrive translated.
  const demoCategoryName = (name: string) => {
    const key = categoryMessageKey(name);
    return key ? translate(locale, key) : name;
  };
  const categories = demoCategories.map((name) => ({
    id: `demo-${name}`,
    name: demoCategoryName(name),
    parentId: null,
    depth: 1,
    countsAsItems: false,
  }));
  const products: PublicCatalogProduct[] = demoProducts.map((product, index) => {
    const categoryName = product.path.split(" · ")[0];
    const category = categories.find((item) => item.id === `demo-${categoryName}`);
    return {
      ...product,
      path: product.path.split(" · ").map(demoCategoryName).join(" · "),
      description: product.description,
      referenceCode: product.referenceCode,
      id: `demo-product-${index}`,
      priceCents: Number(product.price.replace(/[^\d,]/g, "").replace(",", "")),
      categoryIds: category ? [category.id] : [],
      countsAsItems: false,
      available: product.available !== false && product.quantity !== 0,
      imageUrl: product.imageUrl ?? null,
      imageUrls: product.imageUrl ? [product.imageUrl] : [],
      quantity: product.quantity ?? null,
      searchText: buildProductSearchText(product),
    };
  });
  return (
    <HomePage
      categories={categories}
      products={products}
      heroProducts={[]}
      settings={settings}
      reviews={await reviewsPromise}
    />
  );
}

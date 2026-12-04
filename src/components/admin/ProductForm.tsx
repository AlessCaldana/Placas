"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useLocale } from "@/components/ui/LocaleProvider";
import { languages as localeLanguages } from "@/components/ui/LocaleSwitcher";
import { Flag } from "@/components/ui/Flag";
import { adminSourceLocale, autoTranslate, translateErrorKey } from "./translate-api";
import type { Locale } from "@/messages";
import {
  compareCategoryNames,
  emptyCategoryTranslations,
  fromAdminCategory,
  initialCategories,
  nextLocalCatId,
  type Cat,
  type NewCat,
} from "@/lib/categories";
import { cascadeFor, childrenOf, deepestChoice } from "@/lib/category-navigation";
import type { AdminProductDetails } from "@/lib/services/products";
import { productMaxImages } from "@/lib/validators/product";
import { PHOTO_MAX_INPUT_BYTES, shrinkPhoto } from "@/lib/photo-resize";
import { productSaveErrorKey, productSaveNetworkErrorKey } from "./product-save-errors";
import type { AdminCategory } from "@/lib/services/categories";
import {
  composeProductSize,
  defaultProductPrices,
  defaultProductSizes,
  getProductOptionSnapshot,
  getServerProductOptionSnapshot,
  normalizeProductSize,
  parseProductOptionPreferences,
  saveProductOptionPreferences,
  subscribeToProductOptions,
} from "@/lib/product-options";
import {
  emptyProductTranslations,
  productTranslationDescriptionMaxLength,
  productTranslationLocales,
  productTranslationMaterialMaxLength,
  productTranslationNameMaxLength,
  type ProductTranslationLocale,
  type ProductTranslationText,
  type ProductTranslations,
} from "@/lib/product-translations";
import { CategoryDialog, type CategoryDialogHandle } from "./CategoryDialog";
import { createCategoryRequest } from "./category-api";

/** Text fields that exist in every language. */
const textFields = ["name", "description", "material"] as const;

/**
 * Languages in the tabs. French is written in the main fields and Italian (the
 * site's base text) right below them, so neither has a tab.
 */
const tabLocales = productTranslationLocales.filter(
  (locale): locale is Exclude<ProductTranslationLocale, "fr"> => locale !== adminSourceLocale,
);
type TabLocale = (typeof tabLocales)[number];

const emptyText = (): ProductTranslationText => ({ name: "", description: "", material: "" });

/**
 * A photo in the form: one already saved (its URL) or a file chosen now, not yet
 * uploaded (with a local preview). The first in the list is the main photo.
 */
type PhotoItem =
  | { id: string; kind: "existing"; url: string }
  | { id: string; kind: "new"; file: File; preview: string };

// Same limits as the server (src/lib/product-images.ts): after shrinking, each
// photo must stay within 5 MB (in practice they end up around 300–600 KB).
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const photoSrc = (photo: PhotoItem) => (photo.kind === "existing" ? photo.url : photo.preview);
const savedPhotos = (urls: readonly string[]): PhotoItem[] =>
  urls.map((url) => ({ id: url, kind: "existing" as const, url }));

const states = [
  { value: "draft", label: "admin.status.draft", hint: "admin.form.draftHint" },
  {
    value: "published",
    label: "admin.status.published",
    hint: "admin.form.publishedHint",
  },
  {
    value: "unavailable",
    label: "admin.status.unavailable",
    hint: "admin.form.unavailableHint",
  },
] as const;

/**
 * Categories offered by the form. Without database the demo tree is used; with
 * a database that could not be read, the product's own category is kept (as a
 * single entry named after its path) so saving does not move it.
 */
function categoriesFor(
  product: AdminProductDetails | null,
  databaseCategories: AdminCategory[] | null,
  databaseConfigured: boolean,
): Cat[] {
  const cats = databaseCategories
    ? databaseCategories.map(fromAdminCategory)
    : databaseConfigured
      ? []
      : initialCategories();
  const saved = product
    ? [
        ...(product.categoryId ? [{ id: product.categoryId, path: product.categoryPath }] : []),
        ...product.extraCategoryIds.map((id, index) => ({ id, path: product.extraCategoryPaths[index] ?? [] })),
      ]
    : [];
  for (const { id, path } of saved) {
    if (cats.some((cat) => cat.id === id)) continue;
    cats.push({
      id,
      name: path.join(" › ") || id,
      parentId: null,
      active: true,
      countsAsItems: false,
      translations: emptyCategoryTranslations(),
    });
  }
  return cats;
}

type Levels = [string, string, string];

/**
 * The three selects Category → Subcategory → Theme, used for the main category
 * and for the second location. `onNew` opens the new-category dialog below the
 * given parent (null = a new top category).
 */
function CategoryCascade({
  idPrefix,
  cats,
  levels,
  onChoose,
  onNew,
  required,
  error,
  emptyTopLabel,
}: {
  idPrefix: string;
  cats: Cat[];
  levels: Levels;
  onChoose: (level: 0 | 1 | 2, value: string) => void;
  onNew: (parentId: string | null) => void;
  required: boolean;
  error?: string;
  emptyTopLabel: string;
}) {
  const { t } = useLocale();
  const [category, sub, theme] = levels;
  // Base names, as Flavio writes them (the panel does not translate categories).
  const tops = childrenOf(null, cats).sort(compareCategoryNames);
  const subs = category ? childrenOf(category, cats).sort(compareCategoryNames) : [];
  const themes = sub ? childrenOf(sub, cats).sort(compareCategoryNames) : [];
  const errorId = `${idPrefix}-category-error`;

  return (
    <div className="form-row three category-cascade">
      <div className="field-with-action">
        <label>
          <span>{t("admin.form.category")}{required && <b className="required-mark" aria-hidden="true">*</b>}</span>
          <select
            value={category}
            onChange={(e) => onChoose(0, e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
          >
            <option value="">{emptyTopLabel}</option>
            {tops.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {error && <small className="field-inline-error" id={errorId} role="alert">{error}</small>}
        </label>
        <button type="button" className="field-action" onClick={() => onNew(null)}>
          <Icon name="plus" size={16} /> {t("admin.form.newCategory")}
        </button>
      </div>
      {category && (
        <div className="field-with-action">
          {subs.length > 0 && (
            <label>
              {t("admin.form.subcategory")}
              <select value={sub} onChange={(e) => onChoose(1, e.target.value)}>
                <option value="">{t("admin.form.none")}</option>
                {subs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="button" className="field-action" onClick={() => onNew(category)}>
            <Icon name="plus" size={16} /> {t("admin.form.newSubcategory")}
          </button>
        </div>
      )}
      {sub && (
        <div className="field-with-action">
          {themes.length > 0 && (
            <label>
              {t("admin.form.theme")}
              <select value={theme} onChange={(e) => onChoose(2, e.target.value)}>
                <option value="">{t("admin.form.noTheme")}</option>
                {themes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="button" className="field-action" onClick={() => onNew(sub)}>
            <Icon name="plus" size={16} /> {t("admin.form.newTheme")}
          </button>
        </div>
      )}
    </div>
  );
}

export function ProductForm({
  databaseConfigured,
  initialProduct = null,
  initialDatabaseCategories = null,
}: {
  databaseConfigured: boolean;
  initialProduct?: AdminProductDetails | null;
  initialDatabaseCategories?: AdminCategory[] | null;
}) {
  const [cats, setCats] = useState<Cat[]>(() =>
    categoriesFor(initialProduct, initialDatabaseCategories, databaseConfigured),
  );
  // Cascade Categoria → Sottocategoria → Tema, preselected from the saved category.
  const [levels, setLevels] = useState<Levels>(() => cascadeFor(initialProduct?.categoryId, cats));
  // Second location (optional): another branch where the product also appears.
  const [extraLevels, setExtraLevels] = useState<Levels>(() =>
    cascadeFor(initialProduct?.extraCategoryIds[0], cats),
  );
  // Which cascade the new-category dialog adds to.
  const newCategoryTarget = useRef<"main" | "extra">("main");
  const savedOptions = useSyncExternalStore(
    subscribeToProductOptions,
    getProductOptionSnapshot,
    getServerProductOptionSnapshot,
  );
  const { sizes, prices } = parseProductOptionPreferences(savedOptions);
  const [selectedSize, setSelectedSize] = useState(initialProduct?.size ?? defaultProductSizes[0]);
  const [selectedPrice, setSelectedPrice] = useState((initialProduct?.price ?? defaultProductPrices[0]).toFixed(2));
  const [selectedStatus, setSelectedStatus] = useState(initialProduct?.status ?? "published");
  const [showOnHero, setShowOnHero] = useState(initialProduct?.showOnHero ?? false);
  const isDraft = selectedStatus === "draft";
  const formSizes = sizes.includes(selectedSize) ? sizes : [selectedSize, ...sizes];
  const formPrices = prices.some((price) => price.toFixed(2) === selectedPrice)
    ? prices
    : [Number(selectedPrice), ...prices];
  const [activeOption, setActiveOption] = useState<"size" | "price" | null>(null);
  const [optionDraft, setOptionDraft] = useState("");
  // Length, width and (optional) height of a new size, in cm.
  const [sizeDraft, setSizeDraft] = useState({ length: "", width: "", height: "" });
  const [optionError, setOptionError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saveError, setSaveError] = useState("");
  // Technical code shown small under the error ("product_save_failed · 500"), to pass on to the administrator.
  const [saveErrorCode, setSaveErrorCode] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleteError, setDeleteError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  // Code the product is stored under: it changes when the code is edited and saved.
  const [savedReference, setSavedReference] = useState(initialProduct?.referenceCode ?? "");
  // `translations.fr` holds the main (French) fields; the other languages are in the tabs.
  const [translations, setTranslations] = useState<ProductTranslations>(
    () => initialProduct?.translations ?? emptyProductTranslations(),
  );
  // Italian = the product's own name/description/material (base text of the site).
  const [italian, setItalian] = useState<ProductTranslationText>(() => ({
    name: initialProduct?.name ?? "",
    description: initialProduct?.description ?? "",
    material: initialProduct?.material ?? "",
  }));
  const [translationLocale, setTranslationLocale] = useState<TabLocale>(tabLocales[0]);
  const french = translations.fr;
  // Photos of the product (up to productMaxImages), in order: the first is the main one.
  const [photos, setPhotos] = useState<PhotoItem[]>(() => savedPhotos(initialProduct?.images ?? []));
  const [photoError, setPhotoError] = useState("");
  // True while chosen photos are being shrunk: saving waits for it.
  const [preparingPhotos, setPreparingPhotos] = useState(false);
  const photoCounter = useRef(0);
  // Latest list, for releasing the previews when the form goes away.
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  const dialog = useRef<CategoryDialogHandle>(null);
  const optionDialog = useRef<HTMLDialogElement>(null);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const { locale, t } = useLocale();
  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });

  useEffect(() => {
    if (activeOption && optionDialog.current && !optionDialog.current.open) {
      optionDialog.current.showModal();
    }
  }, [activeOption]);

  // Release the local previews when the form goes away.
  useEffect(
    () => () => {
      for (const photo of photosRef.current) if (photo.kind === "new") URL.revokeObjectURL(photo.preview);
    },
    [],
  );

  /**
   * Adds the chosen files after the current photos, up to productMaxImages. Big
   * photos (straight from a phone) are shrunk here first, so the upload stays light.
   */
  async function addPhotos(fileList: FileList | null) {
    const files = Array.from(fileList ?? []);
    if (!files.length) return;
    setPhotoError("");
    const room = productMaxImages - photos.length;
    if (room <= 0) return;
    let error = "";
    const chosen: File[] = [];
    for (const file of files) {
      if (!PHOTO_TYPES.includes(file.type)) {
        error = t("admin.form.invalidImageType");
        continue;
      }
      if (file.size <= 0 || file.size > PHOTO_MAX_INPUT_BYTES) {
        error = t("admin.form.imageTooLarge");
        continue;
      }
      // Full: the "already 8 photos" note replaces the add button, no error needed.
      if (chosen.length >= room) break;
      chosen.push(file);
    }
    if (chosen.length) {
      setPreparingPhotos(true);
      const accepted: PhotoItem[] = [];
      for (const original of chosen) {
        const file = await shrinkPhoto(original);
        if (file.size > MAX_PHOTO_BYTES) {
          error = t("admin.form.imageTooLarge");
          continue;
        }
        photoCounter.current += 1;
        accepted.push({ id: `new-${photoCounter.current}`, kind: "new", file, preview: URL.createObjectURL(file) });
      }
      setPreparingPhotos(false);
      if (accepted.length) setPhotos((current) => [...current, ...accepted].slice(0, productMaxImages));
    }
    if (error) setPhotoError(error);
  }

  function removePhoto(id: string) {
    setPhotoError("");
    setPhotos((current) => {
      const photo = current.find((item) => item.id === id);
      if (photo?.kind === "new") URL.revokeObjectURL(photo.preview);
      return current.filter((item) => item.id !== id);
    });
  }

  /** Moves a photo one place earlier (-1) or later (+1). */
  function movePhoto(id: string, step: -1 | 1) {
    setPhotos((current) => {
      const from = current.findIndex((item) => item.id === id);
      const to = from + step;
      if (from < 0 || to < 0 || to >= current.length) return current;
      const next = [...current];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  }

  const mainCategoryId = deepestChoice(levels);
  const extraCategoryId = deepestChoice(extraLevels);
  // The second location only counts when it is a different place.
  const sameLocation = Boolean(extraCategoryId && extraCategoryId === mainCategoryId);

  function clearFieldError(name: string) {
    setFieldErrors((errors) => {
      if (!errors[name]) return errors;
      const next = { ...errors };
      delete next[name];
      return next;
    });
  }

  const [translating, setTranslating] = useState(false);
  const [overwriteTranslations, setOverwriteTranslations] = useState(false);
  const [translateMessage, setTranslateMessage] = useState("");

  /**
   * Translates the French fields (or, when they are empty, the Italian ones)
   * into the other languages. Empty fields are filled; written ones are replaced
   * only with `overwrite`. Returns the new texts, or the message key of the error.
   */
  async function computeTranslations(
    currentItalian: ProductTranslationText,
    currentTranslations: ProductTranslations,
    overwrite: boolean,
  ): Promise<
    | { ok: true; italian: ProductTranslationText; translations: ProductTranslations; source: Locale }
    | { ok: false; messageKey: string }
  > {
    const frenchText = currentTranslations.fr;
    const hasFrench = textFields.some((field) => frenchText[field].trim());
    const source: Locale = hasFrench ? adminSourceLocale : "it";
    const base = hasFrench ? frenchText : currentItalian;
    const fields = textFields.filter((field) => base[field].trim());
    if (!fields.length) return { ok: false, messageKey: "admin.translate.emptySource" };
    const result = await autoTranslate(fields.map((field) => base[field].trim()), source);
    if (!result.ok) return { ok: false, messageKey: translateErrorKey(result.error) };
    const translated = result.value.translations;
    const fill = (current: ProductTranslationText, locale: Locale): ProductTranslationText => {
      const entry = { ...current };
      fields.forEach((field, index) => {
        const value = translated[locale]?.[index] ?? "";
        if (value && (overwrite || !entry[field].trim())) entry[field] = value;
      });
      return entry;
    };
    const nextTranslations = { ...currentTranslations };
    for (const locale of productTranslationLocales) {
      if (locale !== source) nextTranslations[locale] = fill(currentTranslations[locale], locale);
    }
    return {
      ok: true,
      italian: source === "it" ? currentItalian : fill(currentItalian, "it"),
      translations: nextTranslations,
      source,
    };
  }

  /** "Traduire automatiquement": French → Italian and the other languages. */
  async function translateProduct() {
    if (translating) return;
    setTranslating(true);
    setTranslateMessage("");
    const result = await computeTranslations(italian, translations, overwriteTranslations);
    setTranslating(false);
    if (!result.ok) {
      setTranslateMessage(t(result.messageKey));
      return;
    }
    setItalian(result.italian);
    setTranslations(result.translations);
    clearFieldError("name");
    setTranslateMessage(t("admin.translate.done").replace("{from}", localeLanguages[result.source].name));
  }

  function updateTranslation(
    locale: ProductTranslationLocale,
    field: keyof ProductTranslationText,
    text: string,
  ) {
    setTranslations((current) => ({
      ...current,
      [locale]: { ...current[locale], [field]: text },
    }));
  }

  function updateItalian(field: keyof ProductTranslationText, text: string) {
    setItalian((current) => ({ ...current, [field]: text }));
  }

  function translationTabId(locale: TabLocale) {
    return `product-translation-tab-${locale}`;
  }

  function onTranslationTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const items = tabLocales;
    const index = items.indexOf(translationLocale);
    let next: TabLocale | null = null;
    if (event.key === "ArrowRight") next = items[(index + 1) % items.length];
    else if (event.key === "ArrowLeft") next = items[(index - 1 + items.length) % items.length];
    else if (event.key === "Home") next = items[0];
    else if (event.key === "End") next = items[items.length - 1];
    if (!next) return;
    event.preventDefault();
    setTranslationLocale(next);
    document.getElementById(translationTabId(next))?.focus();
  }

  /** `levels` with `value` at `level` (0-2) and the levels below it cleared. */
  function withLevel(current: Levels, level: 0 | 1 | 2, value: string): Levels {
    const next: Levels = [...current];
    next[level] = value;
    for (let below = level + 1; below < next.length; below += 1) next[below] = "";
    return next;
  }

  function chooseLevel(level: 0 | 1 | 2, value: string) {
    setLevels((current) => withLevel(current, level, value));
    clearFieldError("category");
  }

  function chooseExtraLevel(level: 0 | 1 | 2, value: string) {
    setExtraLevels((current) => withLevel(current, level, value));
  }

  function openNewCategory(target: "main" | "extra", parentId: string | null) {
    newCategoryTarget.current = target;
    dialog.current?.open(parentId);
  }

  // New category from the form: saved right away (the product only sends its id).
  async function addCategory(c: NewCat) {
    const saved = databaseConfigured
      ? await createCategoryRequest(c)
      : { ...c, id: nextLocalCatId(cats) };
    const next = [...cats, saved];
    setCats(next);
    if (newCategoryTarget.current === "extra") {
      setExtraLevels(cascadeFor(saved.id, next));
    } else {
      setLevels(cascadeFor(saved.id, next));
      clearFieldError("category");
    }
  }

  function openOptionDialog(option: "size" | "price") {
    setOptionDraft("");
    setSizeDraft({ length: "", width: "", height: "" });
    setOptionError("");
    setActiveOption(option);
  }

  function addProductOption(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeOption === "size") {
      if (!sizeDraft.length.trim() && !sizeDraft.width.trim()) return setOptionError(t("admin.form.optionRequired"));
      const size = composeProductSize(sizeDraft.length, sizeDraft.width, sizeDraft.height);
      if (!size) return setOptionError(t("admin.form.sizeInvalid"));
      const existing = sizes.find((value) => {
        const normalizedExisting = normalizeProductSize(value);
        return normalizedExisting === size || value.toLocaleLowerCase() === size.toLocaleLowerCase();
      });
      if (existing) {
        setSelectedSize(existing);
      } else {
        saveProductOptionPreferences({ sizes: [...sizes, size], prices });
        setSelectedSize(size);
      }
    } else if (activeOption === "price") {
      const parsed = Number(optionDraft.trim().replace(",", "."));
      if (!Number.isFinite(parsed) || parsed <= 0) {
        return setOptionError(t("admin.form.priceInvalid"));
      }
      const price = Math.round(parsed * 100) / 100;
      const existing = prices.find((value) => value === price);
      const selected = (existing ?? price).toFixed(2);
      if (!existing) saveProductOptionPreferences({ sizes, prices: [...prices, price] });
      setSelectedPrice(selected);
    }
    optionDialog.current?.close();
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError("");
    setSaveErrorCode("");
    setSaveMessage("");
    setFieldErrors({});

    if (!databaseConfigured) {
      setSaveError(t("admin.form.databaseNotConfigured"));
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);
    const value = (name: string) => String(formData.get(name) ?? "").trim();
    const categoryId = mainCategoryId;
    const errors: Record<string, string> = {};
    const requiredError = t("admin.form.requiredField");
    // The French name is written in the main field; the Italian one may still be empty.
    const name = (french.name || italian.name).trim();
    const reference = value("reference");
    const size = value("size");
    const priceText = value("price").replace(",", ".");
    const price = Number(priceText);
    const quantity = value("qty");
    if (!isDraft && !name) errors.name = requiredError;
    else if (name.length > 200) errors.name = t("admin.form.nameTooLong");
    if (!isDraft && !reference) errors.reference = requiredError;
    else if (reference.length > 64) errors.reference = t("admin.form.referenceTooLong");
    if (!isDraft && !categoryId) errors.category = requiredError;
    if (!isDraft && !size) errors.size = requiredError;
    else if (size.length > 80) errors.size = t("admin.form.sizeTooLong");
    if ((!isDraft || priceText) && (!/^\d+(?:\.\d{1,2})?$/.test(priceText) || !Number.isFinite(price) || price <= 0 || price > 99_999_999.99)) {
      errors.price = t("admin.form.priceInvalid");
    }
    if (quantity && (!/^\d+$/.test(quantity) || Number(quantity) > 2_147_483_647)) {
      errors.qty = t("admin.form.quantityInvalid");
    }
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      requestAnimationFrame(() => {
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      });
      return;
    }

    setSaving(true);
    // Italian left empty: translate the French text now (only empty fields are
    // filled). Without the translation service the French text is used as base.
    let savedItalian = italian;
    let savedTranslations = translations;
    if (!italian.name.trim() && french.name.trim()) {
      const filled = await computeTranslations(italian, translations, false);
      if (filled.ok) {
        savedItalian = filled.italian;
        savedTranslations = filled.translations;
        setItalian(filled.italian);
        setTranslations(filled.translations);
      } else {
        savedItalian = {
          name: french.name,
          description: italian.description || french.description,
          material: italian.material || french.material,
        };
      }
    }

    const product = {
      referenceCode: value("reference"),
      name: savedItalian.name.trim(),
      description: savedItalian.description.trim(),
      // The deepest level chosen (category, subcategory or theme); none for a draft.
      categoryId,
      // Second location; always sent, so clearing it removes the stored one.
      extraCategoryIds: extraCategoryId && !sameLocation ? [extraCategoryId] : [],
      brand: value("brand"),
      model: value("model"),
      size,
      price: value("price"),
      quantity: value("qty"),
      material: savedItalian.material.trim(),
      status: selectedStatus.toLocaleUpperCase("en"),
      showOnHero,
      // Always send every language with all fields: a missing field would clear it.
      translations: Object.fromEntries(
        productTranslationLocales.map((locale) => [
          locale,
          Object.fromEntries(textFields.map((field) => [field, savedTranslations[locale][field].trim()])),
        ]),
      ) as ProductTranslations,
    };
    // Photos: the new files are sent in the order they have in the list; when
    // editing, `imageOrder` says where each saved and each new photo goes.
    const newPhotos = photos.filter((photo): photo is Extract<PhotoItem, { kind: "new" }> => photo.kind === "new");
    let nextNew = 0;
    const imageOrder = photos.map((photo) => (photo.kind === "existing" ? `keep:${photo.url}` : `new:${nextNew++}`));
    const requestBody = new FormData();
    requestBody.set("product", JSON.stringify(initialProduct ? { ...product, imageOrder } : product));
    for (const photo of newPhotos) requestBody.append("photos", photo.file);
    let answered = false;
    try {
      const response = await fetch(
        initialProduct
          ? `/api/admin/products/${encodeURIComponent(savedReference)}`
          : "/api/admin/products",
        {
        method: initialProduct ? "PUT" : "POST",
        body: requestBody,
      });
      answered = true;
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setSaveError(t(productSaveErrorKey(response.status, result.error)));
        setSaveErrorCode(`${result.error ?? "http"} · ${response.status}`);
        return;
      }

      if (initialProduct && product.referenceCode && product.referenceCode !== savedReference) {
        // New code: later saves and deletes use it, and a reload opens this product.
        setSavedReference(product.referenceCode);
        window.history.replaceState(
          null,
          "",
          `/admin/prodotti/${encodeURIComponent(product.referenceCode)}/modifica`,
        );
      }
      for (const photo of newPhotos) URL.revokeObjectURL(photo.preview);
      if (initialProduct) {
        // The new photos now have their own address: read the saved list back.
        const reference = product.referenceCode || savedReference;
        const fresh = (await fetch(`/api/admin/products/${encodeURIComponent(reference)}`)
          .then((response) => (response.ok ? response.json() : null))
          .catch(() => null)) as { images?: string[] } | null;
        setPhotos(savedPhotos(fresh?.images ?? []));
      } else {
        setPhotos([]);
      }
      setPhotoError("");
      if (!initialProduct) {
        form.reset();
        setLevels(["", "", ""]);
        setExtraLevels(["", "", ""]);
        setShowOnHero(false);
        setTranslations(emptyProductTranslations());
        setItalian(emptyText());
        setTranslationLocale(tabLocales[0]);
      }
      setSaveMessage(t("admin.form.saveSuccess"));
    } catch {
      // No answer at all: the connection dropped (or the upload was cut off).
      setSaveError(t(answered ? "admin.form.saveFailed" : productSaveNetworkErrorKey));
      setSaveErrorCode(answered ? "client" : "network");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct() {
    if (!initialProduct || saving || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(savedReference)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        setDeleteError(t("admin.products.deleteFailed"));
        return;
      }
      deleteDialog.current?.close();
      router.push("/admin/prodotti");
      router.refresh();
    } catch {
      setDeleteError(t("admin.products.deleteFailed"));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <form className="form-layout" onSubmit={saveProduct} noValidate>
        <div className="form-main">
          <section className="admin-card form-card">
            <h2>{t("admin.form.main")}</h2>
            <p>{t("admin.form.mainHint")}</p>
            {!isDraft && <p className="required-legend">* {t("admin.form.requiredLegend")}</p>}
            <label>
              <span>{t("admin.products.name")}{!isDraft && <b className="required-mark" aria-hidden="true">*</b>}</span>
              <input
                name="name"
                lang={adminSourceLocale}
                placeholder="Ex. BMW S1000RR — Garage Edition"
                value={french.name}
                maxLength={productTranslationNameMaxLength}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "product-name-error" : undefined}
                onChange={(event) => {
                  updateTranslation(adminSourceLocale, "name", event.target.value);
                  clearFieldError("name");
                }}
              />
              {fieldErrors.name && <small className="field-inline-error" id="product-name-error" role="alert">{fieldErrors.name}</small>}
            </label>
            <label>
              <span>{t("admin.form.reference")}{!isDraft && <b className="required-mark" aria-hidden="true">*</b>}</span>
              <input
                name="reference"
                placeholder={t("admin.form.referencePlaceholder")}
                defaultValue={initialProduct?.referenceCode}
                aria-invalid={Boolean(fieldErrors.reference)}
                aria-describedby={fieldErrors.reference ? "product-reference-error" : undefined}
                onChange={() => clearFieldError("reference")}
              />
              {fieldErrors.reference && <small className="field-inline-error" id="product-reference-error" role="alert">{fieldErrors.reference}</small>}
            </label>
            <label>
              {t("admin.form.description")}
              <textarea
                name="description"
                lang={adminSourceLocale}
                placeholder={t("admin.form.descriptionPlaceholder")}
                value={french.description}
                maxLength={productTranslationDescriptionMaxLength}
                onChange={(event) => updateTranslation(adminSourceLocale, "description", event.target.value)}
              />
            </label>
            <div className="product-italian-block" role="group" aria-labelledby="product-italian-title">
              <h3 id="product-italian-title">
                <span aria-hidden="true"><Flag locale="it" /></span> {t("admin.form.italianVersion")}
              </h3>
              <p>{t("admin.form.italianHint")}</p>
              <label>
                {t("admin.form.italianName")}
                <input
                  lang="it"
                  value={italian.name}
                  maxLength={productTranslationNameMaxLength}
                  onChange={(event) => updateItalian("name", event.target.value)}
                />
              </label>
              <label>
                {t("admin.form.italianDescription")}
                <textarea
                  lang="it"
                  value={italian.description}
                  maxLength={productTranslationDescriptionMaxLength}
                  onChange={(event) => updateItalian("description", event.target.value)}
                />
              </label>
              <label>
                {t("admin.form.italianMaterial")}
                <input
                  lang="it"
                  value={italian.material}
                  maxLength={productTranslationMaterialMaxLength}
                  onChange={(event) => updateItalian("material", event.target.value)}
                />
              </label>
            </div>
            <CategoryCascade
              idPrefix="product"
              cats={cats}
              levels={levels}
              onChoose={chooseLevel}
              onNew={(parentId) => openNewCategory("main", parentId)}
              required={!isDraft}
              error={fieldErrors.category}
              emptyTopLabel={t("admin.form.selectCategory")}
            />
            <div className="product-second-location" role="group" aria-labelledby="product-second-location-title">
              <h3 id="product-second-location-title">{t("admin.form.secondLocation")}</h3>
              <p>{t("admin.form.secondLocationHint")}</p>
              <CategoryCascade
                idPrefix="product-extra"
                cats={cats}
                levels={extraLevels}
                onChoose={chooseExtraLevel}
                onNew={(parentId) => openNewCategory("extra", parentId)}
                required={false}
                emptyTopLabel={t("admin.form.secondLocationNone")}
              />
              {sameLocation && <p className="field-error" role="note">{t("admin.form.secondLocationSame")}</p>}
            </div>
            <div className="form-row">
              <label>
                {t("admin.form.brand")}
                <input name="brand" placeholder="Es. BMW" defaultValue={initialProduct?.brand} />
              </label>
              <label>
                {t("admin.form.model")}
                <input name="model" placeholder="Es. S1000RR" defaultValue={initialProduct?.model} />
              </label>
            </div>
          </section>

          <section className="admin-card form-card">
            <h2>{t("admin.form.priceAvailability")}</h2>
            <p>{t("admin.form.priceHint")}</p>
            <div className="form-row three">
              <div className="field-with-action">
                <label>
                  <span>{t("admin.form.priceEuro")}{!isDraft && <b className="required-mark" aria-hidden="true">*</b>}</span>
                  <select
                    name="price"
                    value={selectedPrice}
                    onChange={(event) => {
                      setSelectedPrice(event.target.value);
                      clearFieldError("price");
                    }}
                    aria-invalid={Boolean(fieldErrors.price)}
                    aria-describedby={fieldErrors.price ? "product-price-error" : undefined}
                  >
                    {formPrices.map((price) => (
                      <option key={price} value={price.toFixed(2)}>
                        {currency.format(price)}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.price && <small className="field-inline-error" id="product-price-error" role="alert">{fieldErrors.price}</small>}
                </label>
                <button
                  type="button"
                  className="field-action"
                  onClick={() => openOptionDialog("price")}
                >
                  <Icon name="plus" size={16} /> {t("admin.form.addPrice")}
                </button>
              </div>
              <div className="field-with-action">
                <label>
                  <span>{t("admin.form.size")}{!isDraft && <b className="required-mark" aria-hidden="true">*</b>}</span>
                  <select
                    name="size"
                    value={selectedSize}
                    onChange={(event) => {
                      setSelectedSize(event.target.value);
                      clearFieldError("size");
                    }}
                    aria-invalid={Boolean(fieldErrors.size)}
                    aria-describedby={fieldErrors.size ? "product-size-error" : undefined}
                  >
                    {formSizes.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.size && <small className="field-inline-error" id="product-size-error" role="alert">{fieldErrors.size}</small>}
                </label>
                <button
                  type="button"
                  className="field-action"
                  onClick={() => openOptionDialog("size")}
                >
                  <Icon name="plus" size={16} /> {t("admin.form.addSize")}
                </button>
              </div>
              <label>
                <span>{t("admin.form.quantity")}</span>
                <input
                  name="qty"
                  type="number"
                  min="0"
                  placeholder="0"
                  defaultValue={initialProduct?.quantity ?? ""}
                  aria-invalid={Boolean(fieldErrors.qty)}
                  aria-describedby={fieldErrors.qty ? "product-quantity-error" : undefined}
                  onChange={() => clearFieldError("qty")}
                />
                {fieldErrors.qty && <small className="field-inline-error" id="product-quantity-error" role="alert">{fieldErrors.qty}</small>}
              </label>
            </div>
            <label>
              {t("admin.form.material")}
              <input
                name="material"
                lang={adminSourceLocale}
                placeholder="Ex. Aluminium"
                value={french.material}
                maxLength={productTranslationMaterialMaxLength}
                onChange={(event) => updateTranslation(adminSourceLocale, "material", event.target.value)}
              />
            </label>
          </section>

          <section className="admin-card form-card" aria-labelledby="product-translations-title">
            <h2 id="product-translations-title">{t("admin.form.translations")}</h2>
            <p>{t("admin.form.translationsHint")}</p>
            <div className="auto-translate">
              <p className="auto-translate-hint">{t("admin.translate.hint")}</p>
              <div className="auto-translate-actions">
                <button
                  type="button"
                  className="btn btn-light"
                  onClick={() => void translateProduct()}
                  disabled={translating}
                  aria-busy={translating}
                >
                  {translating ? t("admin.translate.working") : t("admin.translate.button")}
                </button>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={overwriteTranslations}
                    onChange={(event) => setOverwriteTranslations(event.target.checked)}
                  />
                  <span>{t("admin.translate.overwrite")}</span>
                </label>
              </div>
              {translateMessage && (
                <p className="auto-translate-status" role="status">{translateMessage}</p>
              )}
            </div>
            <div
              className="translation-tabs"
              role="tablist"
              aria-label={t("admin.form.translationsLanguage")}
            >
              {tabLocales.map((locale) => {
                const selected = translationLocale === locale;
                const filled = textFields.some((field) => translations[locale][field].trim());
                return (
                  <button
                    key={locale}
                    type="button"
                    role="tab"
                    id={translationTabId(locale)}
                    aria-selected={selected}
                    aria-controls="product-translation-panel"
                    tabIndex={selected ? 0 : -1}
                    className={selected ? "translation-tab active" : "translation-tab"}
                    onClick={() => setTranslationLocale(locale)}
                    onKeyDown={onTranslationTabKeyDown}
                  >
                    <span aria-hidden="true"><Flag locale={locale} /></span>
                    <span lang={locale}>{localeLanguages[locale].name}</span>
                    {filled && (
                      <span className="translation-filled">
                        <span className="translation-filled-dot" aria-hidden="true" />
                        <span className="translation-sr-only">{t("admin.form.translationFilled")}</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div
              className="translation-panel"
              id="product-translation-panel"
              role="tabpanel"
              aria-labelledby={translationTabId(translationLocale)}
            >
              <label>
                {t("admin.form.translationName")}
                <input
                  lang={translationLocale}
                  maxLength={productTranslationNameMaxLength}
                  value={translations[translationLocale].name}
                  onChange={(event) =>
                    updateTranslation(translationLocale, "name", event.target.value)
                  }
                />
              </label>
              <label>
                {t("admin.form.translationDescription")}
                <textarea
                  lang={translationLocale}
                  maxLength={productTranslationDescriptionMaxLength}
                  value={translations[translationLocale].description}
                  onChange={(event) =>
                    updateTranslation(translationLocale, "description", event.target.value)
                  }
                />
              </label>
              <label>
                {t("admin.form.translationMaterial")}
                <input
                  lang={translationLocale}
                  maxLength={productTranslationMaterialMaxLength}
                  value={translations[translationLocale].material}
                  onChange={(event) =>
                    updateTranslation(translationLocale, "material", event.target.value)
                  }
                />
              </label>
            </div>
          </section>
        </div>

        <aside className="form-side">
          <section className="admin-card form-card">
            <h2>{t("admin.form.photos")}</h2>
            <p className="photo-count">
              {t("admin.form.photosCount").replace("{n}", String(photos.length)).replace("{max}", String(productMaxImages))}
            </p>
            {photos.length > 0 && (
              <ol className="photo-grid">
                {photos.map((photo, index) => (
                  <li key={photo.id} className="photo-tile">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local previews (blob:) and uploaded files */}
                    <img src={photoSrc(photo)} alt={t("admin.form.photoNumber").replace("{n}", String(index + 1))} />
                    {index === 0 && <span className="photo-badge">{t("admin.form.photoMain")}</span>}
                    {photo.kind === "new" && <span className="photo-badge is-new">{t("admin.form.photoNew")}</span>}
                    <div className="photo-actions">
                      <button type="button" onClick={() => movePhoto(photo.id, -1)} disabled={index === 0} aria-label={t("admin.form.photoMoveLeft")}>
                        ‹
                      </button>
                      <button type="button" className="is-remove" onClick={() => removePhoto(photo.id)} aria-label={t("admin.form.photoRemove")}>
                        ×
                      </button>
                      <button type="button" onClick={() => movePhoto(photo.id, 1)} disabled={index === photos.length - 1} aria-label={t("admin.form.photoMoveRight")}>
                        ›
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            {photos.length > 1 && <p className="settings-help">{t("admin.form.photosOrderHint")}</p>}
            {photos.length < productMaxImages ? (
              <label className="upload">
                <Icon name="upload" size={26} />
                <b>{t(photos.length ? "admin.form.addPhotos" : "admin.form.choosePhotos")}</b>
                <span>{t("admin.form.photoHint")}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={preparingPhotos}
                  onChange={(event) => {
                    const input = event.currentTarget;
                    void addPhotos(input.files).finally(() => {
                      // Lets the same file be chosen again after removing it.
                      input.value = "";
                    });
                  }}
                />
              </label>
            ) : (
              <p className="photo-full" role="note">{t("admin.form.photosFull")}</p>
            )}
            {preparingPhotos && <p className="photo-preparing" role="status">{t("admin.form.photosPreparing")}</p>}
            {photoError && <p className="field-error" role="alert">{photoError}</p>}
          </section>
          <section className="admin-card form-card">
            <h2>{t("admin.form.state")}</h2>
            {states.map((s) => (
              <label className="radio-row" key={s.value}>
                <input
                  type="radio"
                  name="state"
                  value={s.value}
                  checked={selectedStatus === s.value}
                  onChange={() => {
                    setSelectedStatus(s.value);
                    if (s.value === "draft") setFieldErrors({});
                  }}
                />
                <span>
                  <b>{t(s.label)}</b>
                  <small>{t(s.hint)}</small>
                </span>
              </label>
            ))}
            {isDraft && <p className="draft-note">{t("admin.form.draftOptionalNote")}</p>}
          </section>
          <section className="admin-card form-card">
            <h2>{t("admin.form.heroSection")}</h2>
            <label className="radio-row checkbox-row">
              <input
                type="checkbox"
                name="showOnHero"
                checked={showOnHero}
                onChange={(event) => setShowOnHero(event.target.checked)}
              />
              <span>
                <b>{t("admin.form.showOnHero")}</b>
                <small>{t("admin.form.showOnHeroHint")}</small>
              </span>
            </label>
          </section>
          {!databaseConfigured && (
            <p className="field-error" role="note">
              {t("admin.form.databaseNotConfigured")}
            </p>
          )}
          {saveError && (
            <p className="field-error" role="alert">
              {saveError}
              {saveErrorCode && (
                <small className="error-code">
                  {t("admin.form.errorCode")}: <code>{saveErrorCode}</code>
                </small>
              )}
            </p>
          )}
          {saveMessage && (
            <p className="field-success" role="status">
              {saveMessage}
            </p>
          )}
          {deleteError && (
            <p className="field-error" role="alert">
              {deleteError}
            </p>
          )}
          <button
            type="submit"
            className="btn btn-gold"
            disabled={!databaseConfigured || saving || preparingPhotos}
          >
            {t(saving ? "admin.form.saving" : initialProduct ? "admin.products.edit" : "admin.form.save")}
          </button>
          {initialProduct && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => deleteDialog.current?.showModal()}
              disabled={deleting || saving}
            >
              {t("admin.products.delete")}
            </button>
          )}
        </aside>
      </form>
      {initialProduct && (
        <dialog
          ref={deleteDialog}
          className="admin-dialog"
          aria-labelledby="delete-product-title"
          aria-describedby="delete-product-warning"
          onClick={(event) => {
            if (event.target === event.currentTarget) event.currentTarget.close();
          }}
        >
          <h2 id="delete-product-title">{t("admin.products.deleteConfirmTitle")}</h2>
          <p id="delete-product-warning">{t("admin.products.deleteConfirmText")}</p>
          <div className="dialog-actions">
            <button
              type="button"
              className="btn btn-line"
              onClick={() => deleteDialog.current?.close()}
              disabled={deleting}
            >
              {t("admin.products.deleteCancel")}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={deleteProduct}
              disabled={deleting}
            >
              {t(deleting ? "admin.products.deleteWorking" : "admin.products.delete")}
            </button>
          </div>
        </dialog>
      )}
      <dialog
        ref={optionDialog}
        className="admin-dialog"
        aria-labelledby="product-option-title"
        onClose={() => setActiveOption(null)}
      >
        <form onSubmit={addProductOption} noValidate>
          <h2 id="product-option-title">
            {t(
              activeOption === "price"
                ? "admin.form.priceDialogTitle"
                : "admin.form.sizeDialogTitle",
            )}
          </h2>
          <p>{t("admin.form.preferencesNote")}</p>
          {activeOption === "size" ? (
            <div className="form-row three">
              {(["length", "width", "height"] as const).map((dimension, index) => (
                <label key={dimension}>
                  {t(
                    dimension === "length"
                      ? "admin.form.sizeLength"
                      : dimension === "width"
                        ? "admin.form.sizeWidth"
                        : "admin.form.sizeHeight",
                  )}
                  <input
                    autoFocus={index === 0}
                    type="number"
                    inputMode="decimal"
                    min="0.1"
                    max="200"
                    step="0.1"
                    value={sizeDraft[dimension]}
                    onChange={(event) => {
                      const { value } = event.target;
                      setSizeDraft((current) => ({ ...current, [dimension]: value }));
                      if (optionError) setOptionError("");
                    }}
                    aria-invalid={dimension !== "height" && Boolean(optionError)}
                    aria-describedby={
                      [dimension === "height" ? "product-size-height-hint" : "", optionError ? "product-option-error" : ""]
                        .filter(Boolean)
                        .join(" ") || undefined
                    }
                  />
                  {dimension === "height" && (
                    <small id="product-size-height-hint">{t("admin.form.sizeHeightHint")}</small>
                  )}
                </label>
              ))}
            </div>
          ) : (
            <label>
              {t("admin.form.priceValue")}
              <input
                autoFocus
                type="number"
                min="0.01"
                step="0.01"
                value={optionDraft}
                onChange={(event) => {
                  setOptionDraft(event.target.value);
                  if (optionError) setOptionError("");
                }}
                aria-invalid={Boolean(optionError)}
                aria-describedby={optionError ? "product-option-error" : undefined}
              />
            </label>
          )}
          {optionError && (
            <p className="field-error" id="product-option-error" role="alert">
              {optionError}
            </p>
          )}
          <div className="dialog-actions">
            <button
              type="button"
              className="btn btn-line"
              onClick={() => optionDialog.current?.close()}
            >
              {t("admin.form.cancelOption")}
            </button>
            <button type="submit" className="btn btn-dark">
              {t("admin.form.addOption")}
            </button>
          </div>
        </form>
      </dialog>
      <CategoryDialog ref={dialog} cats={cats} onAdd={addCategory} />
    </>
  );
}

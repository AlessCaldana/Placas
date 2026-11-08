"use client";

import { useImperativeHandle, useRef, useState, type FormEvent, type Ref } from "react";
import { Flag } from "@/components/ui/Flag";
import { useLocale } from "@/components/ui/LocaleProvider";
import { languages } from "@/components/ui/LocaleSwitcher";
import {
  capitalizeFirst,
  compareCategoryNames,
  emptyCategoryTranslations,
  validateNewCategory,
  type Cat,
  type NewCat,
} from "@/lib/categories";
import { categoryPath, parentCandidates, subtreeHeight } from "@/lib/category-navigation";
import {
  categoryNameMaxLength,
  categoryTranslationLocales,
  normalizeCategoryName,
  type CategoryTranslations,
} from "@/lib/validators/category";
import { categoryErrorMessageKey, type CategoryPatch } from "./category-api";
import { autoTranslate, translateErrorKey } from "./translate-api";

export type CategoryDialogHandle = {
  /** New category, optionally already placed below `parentId`. */
  open: (parentId?: string | null) => void;
  /** Edit an existing category: name, translations, "articoli" flag and parent. */
  edit: (id: string) => void;
};

/** Base names from the root down, as the panel shows a position in the tree. */
function pathLabel(id: string, cats: Cat[]): string {
  return categoryPath(id, cats).map((cat) => cat.name).join(" › ");
}

export function CategoryDialog({
  ref,
  cats,
  onAdd,
  onUpdate,
}: {
  ref?: Ref<CategoryDialogHandle>;
  cats: Cat[];
  onAdd: (cat: NewCat) => void | Promise<void>;
  onUpdate?: (id: string, patch: CategoryPatch) => void | Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const [active, setActive] = useState(true);
  const [countsAsItems, setCountsAsItems] = useState(false);
  const [translations, setTranslations] = useState<CategoryTranslations>(emptyCategoryTranslations);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translateMessage, setTranslateMessage] = useState("");

  /** Fills the empty languages from the name, written in any language. */
  async function translateName() {
    const source = normalizeCategoryName(name);
    if (!source || translating) {
      if (!source) setTranslateMessage(t("admin.translate.emptySource"));
      return;
    }
    setTranslating(true);
    setTranslateMessage("");
    const result = await autoTranslate([source]);
    setTranslating(false);
    if (!result.ok) {
      setTranslateMessage(t(translateErrorKey(result.error)));
      return;
    }
    const { detected, translations: translated } = result.value;
    setTranslations((current) => {
      const next = { ...current };
      for (const locale of categoryTranslationLocales) {
        const value = locale === detected ? source : translated[locale]?.[0] ?? "";
        if (value && !next[locale]?.trim()) next[locale] = value;
      }
      return next;
    });
    setTranslateMessage(t("admin.translate.done").replace("{from}", detected ? languages[detected].name : "—"));
  }
  const { t } = useLocale();
  const editing = editingId ? cats.find((cat) => cat.id === editingId) ?? null : null;
  const candidates = parentCandidates(editingId, cats, compareCategoryNames);
  const hasChildren = editingId ? subtreeHeight(editingId, cats) > 1 : false;
  // Nearest category above (in the position chosen here) that already counts as items.
  const inheritedFrom = parent
    ? categoryPath(parent, cats).reverse().find((cat) => cat.countsAsItems) ?? null
    : null;

  function reset(values: {
    id: string | null;
    name: string;
    parentId: string | null;
    countsAsItems: boolean;
    translations: CategoryTranslations;
  }) {
    setEditingId(values.id);
    setName(values.name);
    setParent(values.parentId ?? "");
    setActive(true);
    setCountsAsItems(values.countsAsItems);
    setTranslations({ ...emptyCategoryTranslations(), ...values.translations });
    setError("");
    dialog.current?.showModal();
  }

  useImperativeHandle(ref, () => ({
    open(parentId) {
      reset({
        id: null,
        name: "",
        parentId: parentId ?? null,
        countsAsItems: false,
        translations: emptyCategoryTranslations(),
      });
    },
    edit(id) {
      const cat = cats.find((item) => item.id === id);
      if (!cat) return;
      reset({
        id: cat.id,
        name: cat.name,
        parentId: cat.parentId,
        countsAsItems: cat.countsAsItems,
        translations: cat.translations,
      });
    },
  }));

  function changedFields(cat: Cat, values: { name: string; parentId: string | null }): CategoryPatch {
    const patch: CategoryPatch = {};
    if (values.name !== cat.name) patch.name = values.name;
    if (values.parentId !== cat.parentId) patch.parentId = values.parentId;
    if (countsAsItems !== cat.countsAsItems) patch.countsAsItems = countsAsItems;
    const changedTranslations = Object.fromEntries(
      categoryTranslationLocales.flatMap((locale) => {
        const next = normalizeCategoryName(translations[locale]);
        return next === normalizeCategoryName(cat.translations[locale] ?? "") ? [] : [[locale, next]];
      }),
    ) as Partial<CategoryTranslations>;
    if (Object.keys(changedTranslations).length) patch.translations = changedTranslations;
    return patch;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parentId = parent || null;
    const result = validateNewCategory(cats, name, parentId, editingId ?? undefined);
    if (!result.ok) {
      const key =
        result.error === "Inserisci un nome."
          ? "admin.dialog.emptyName"
          : "admin.dialog.duplicate";
      return setError(t(key));
    }
    const cleanTranslations = Object.fromEntries(
      categoryTranslationLocales.map((locale) => [locale, normalizeCategoryName(translations[locale])]),
    ) as CategoryTranslations;
    setSaving(true);
    setError("");
    try {
      if (editing) {
        const patch = changedFields(editing, { name: result.name, parentId });
        if (Object.keys(patch).length && onUpdate) await onUpdate(editing.id, patch);
      } else {
        await onAdd({
          name: result.name,
          parentId,
          active,
          countsAsItems,
          translations: cleanTranslations,
        });
      }
      dialog.current?.close();
    } catch (cause) {
      setError(t(categoryErrorMessageKey(cause)));
    } finally {
      setSaving(false);
    }
  }

  const titleId = "cat-dialog-title";
  return (
    <dialog
      ref={dialog}
      className="admin-dialog category-dialog"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) e.currentTarget.close();
      }}
    >
      <form onSubmit={submit} noValidate>
        <h2 id={titleId}>{t(editing ? "admin.dialog.editCategory" : "admin.dialog.newCategory")}</h2>
        <p>{t(editing ? "admin.dialog.editSubtitle" : "admin.dialog.subtitle")}</p>
        <label>
          {t("admin.dialog.name")}
          <input
            value={name}
            onChange={(e) => setName(capitalizeFirst(e.target.value))}
            maxLength={categoryNameMaxLength}
            placeholder={t("admin.dialog.namePlaceholder")}
            autoFocus
            aria-invalid={Boolean(error)}
            aria-describedby="cat-dialog-name-hint"
            disabled={saving}
          />
          <small className="category-dialog-hint" id="cat-dialog-name-hint">{t("admin.dialog.nameHint")}</small>
        </label>
        <label>
          {t(editing ? "admin.dialog.moveTo" : "admin.dialog.insertWhere")}
          <select
            value={parent}
            onChange={(e) => setParent(e.target.value)}
            disabled={saving}
            aria-describedby={hasChildren ? "cat-dialog-move-hint" : undefined}
          >
            <option value="">{t(editing ? "admin.dialog.rootOption" : "admin.dialog.root")}</option>
            {candidates.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {t("admin.dialog.childOf").replace("{name}", pathLabel(candidate.id, cats))}
              </option>
            ))}
          </select>
          {hasChildren && (
            <small className="category-dialog-hint" id="cat-dialog-move-hint">{t("admin.dialog.moveHint")}</small>
          )}
        </label>

        <fieldset className="category-dialog-translations" disabled={saving}>
          <legend>{t("admin.dialog.translations")}</legend>
          <p className="category-dialog-hint">{t("admin.dialog.translationsHint")}</p>
          <div className="auto-translate">
            <p className="auto-translate-hint">{t("admin.translate.categoryHint")}</p>
            <div className="auto-translate-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => void translateName()}
                disabled={translating}
                aria-busy={translating}
              >
                {translating ? t("admin.translate.working") : t("admin.translate.button")}
              </button>
            </div>
            {translateMessage && <p className="auto-translate-status" role="status">{translateMessage}</p>}
          </div>
          <div className="category-translation-grid">
            {categoryTranslationLocales.map((locale) => (
              <label key={locale} className="category-translation-field">
                <span className="category-translation-language">
                  <Flag locale={locale} />
                  <span lang={locale}>{languages[locale].name}</span>
                </span>
                <input
                  lang={locale}
                  value={translations[locale]}
                  maxLength={categoryNameMaxLength}
                  onChange={(e) =>
                    setTranslations((current) => ({ ...current, [locale]: e.target.value }))
                  }
                />
              </label>
            ))}
          </div>
        </fieldset>

        <label className="check-row category-dialog-check">
          <input
            type="checkbox"
            checked={countsAsItems || Boolean(inheritedFrom)}
            onChange={(e) => setCountsAsItems(e.target.checked)}
            disabled={saving || Boolean(inheritedFrom)}
            aria-describedby="cat-dialog-items-hint"
          />
          <span>
            {t("admin.dialog.countsAsItems")}
            <small className="category-dialog-hint" id="cat-dialog-items-hint">
              {inheritedFrom
                ? t("admin.dialog.countsAsItemsInherited").replace("{name}", inheritedFrom.name)
                : t("admin.dialog.countsAsItemsHint")}
            </small>
          </span>
        </label>
        {!editing && (
          <label className="check-row">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              disabled={saving}
            />
            <span>{t("admin.dialog.visible")}</span>
          </label>
        )}
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button
            type="button"
            className="btn btn-line"
            onClick={() => dialog.current?.close()}
            disabled={saving}
          >
            {t("admin.dialog.cancel")}
          </button>
          <button type="submit" className="btn btn-dark" disabled={saving}>
            {t(saving ? "admin.form.saving" : editing ? "admin.dialog.save" : "admin.dialog.add")}
          </button>
        </div>
      </form>
    </dialog>
  );
}

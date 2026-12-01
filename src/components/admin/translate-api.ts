"use client";

import { locales, type Locale } from "@/messages";

export type AutoTranslation = {
  /** Language DeepL recognised in the text, or null if it is not one of the shop's. */
  detected: Locale | null;
  /** For each language, the texts in the same order they were sent. */
  translations: Partial<Record<Locale, string[]>>;
};

/** Message key for an automatic translation error. */
export function translateErrorKey(error: string): string {
  return error === "translation_not_configured" ? "admin.translate.notConfigured" : "admin.translate.failed";
}

/** Language PFdeco writes products and categories in. */
export const adminSourceLocale = "fr" satisfies Locale;

/**
 * Translates `texts` into every shop language through /api/admin/translate.
 * With `source` the texts are read in that language instead of being detected.
 */
export async function autoTranslate(
  texts: string[],
  source?: Locale,
): Promise<{ ok: true; value: AutoTranslation } | { ok: false; error: string }> {
  try {
    const response = await fetch("/api/admin/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texts, targets: locales, ...(source ? { source } : {}) }),
    });
    const body = (await response.json().catch(() => ({}))) as Partial<AutoTranslation> & { error?: string };
    if (!response.ok || !body.translations) return { ok: false, error: body.error ?? "translation_failed" };
    return { ok: true, value: { detected: body.detected ?? null, translations: body.translations } };
  } catch {
    return { ok: false, error: "translation_failed" };
  }
}

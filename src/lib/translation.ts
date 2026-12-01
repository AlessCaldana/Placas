// Automatic translation for the admin (product and category names), with the
// DeepL API. The key lives only in the server environment (DEEPL_API_KEY); a
// DeepL API Free key ends in ":fx" and uses its own host.
import { locales, type Locale } from "@/messages";

const TIMEOUT_MS = 15_000;
export const MAX_TRANSLATION_TEXTS = 20;
export const MAX_TRANSLATION_CHARS = 8_000;

// DeepL target codes; English needs a variant (British, as the shop sells in Europe).
const targetCodes: Record<Locale, string> = {
  it: "IT",
  fr: "FR",
  es: "ES",
  en: "EN-GB",
  nl: "NL",
  de: "DE",
};

export class TranslationError extends Error {
  constructor(readonly code: "translation_not_configured" | "translation_failed") {
    super(code);
  }
}

function deeplKey(): string | null {
  const key = process.env.DEEPL_API_KEY?.trim();
  return key ? key : null;
}

export function isTranslationConfigured(): boolean {
  return deeplKey() !== null;
}

function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/**
 * Translates `texts` into every target language. With `source` the texts are
 * read in that language (short names such as "POP Naruto" are often detected
 * wrongly) and the source language itself is returned unchanged; without it
 * DeepL detects the language and `detected` is null when it is not one of the shop's.
 */
export async function translateTexts(
  texts: string[],
  targets: Locale[],
  source?: Locale,
): Promise<{ detected: Locale | null; translations: Partial<Record<Locale, string[]>> }> {
  const key = deeplKey();
  if (!key) throw new TranslationError("translation_not_configured");
  const host = key.endsWith(":fx") ? "https://api-free.deepl.com" : "https://api.deepl.com";

  let detected: Locale | null = source ?? null;
  const translations: Partial<Record<Locale, string[]>> = {};
  for (const target of targets) {
    if (target === source) {
      translations[target] = [...texts];
      continue;
    }
    let response: Response;
    try {
      response = await fetch(`${host}/v2/translate`, {
        method: "POST",
        headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          text: texts,
          target_lang: targetCodes[target],
          ...(source ? { source_lang: source.toUpperCase() } : {}),
          preserve_formatting: true,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new TranslationError("translation_failed");
    }
    if (!response.ok) throw new TranslationError("translation_failed");
    const body = (await response.json().catch(() => null)) as {
      translations?: { text?: unknown; detected_source_language?: unknown }[];
    } | null;
    const items = body?.translations;
    if (!Array.isArray(items) || items.length !== texts.length) throw new TranslationError("translation_failed");
    translations[target] = items.map((item) => (typeof item.text === "string" ? item.text : ""));
    const detectedSource = String(items[0]?.detected_source_language ?? "").toLowerCase();
    if (!detected && isLocale(detectedSource)) detected = detectedSource;
  }
  return { detected, translations };
}

/** `{ texts: string[], targets: Locale[], source?: Locale }` within the limits, or null. */
export function parseTranslateInput(
  value: unknown,
): { texts: string[]; targets: Locale[]; source?: Locale } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { texts, targets, source } = value as Record<string, unknown>;
  if (source !== undefined && (typeof source !== "string" || !isLocale(source))) return null;
  if (!Array.isArray(texts) || texts.length === 0 || texts.length > MAX_TRANSLATION_TEXTS) return null;
  if (!texts.every((text) => typeof text === "string")) return null;
  const total = (texts as string[]).reduce((sum, text) => sum + text.length, 0);
  if (total === 0 || total > MAX_TRANSLATION_CHARS) return null;
  if (!Array.isArray(targets) || targets.length === 0) return null;
  const unique = [...new Set(targets)];
  if (!unique.every((target) => typeof target === "string" && (locales as readonly string[]).includes(target))) {
    return null;
  }
  return { texts: texts as string[], targets: unique as Locale[], ...(source ? { source: source as Locale } : {}) };
}

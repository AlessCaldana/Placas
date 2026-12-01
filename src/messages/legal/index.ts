import type { Locale } from "@/messages";
import { legalDe } from "./de";
import { legalEn } from "./en";
import { legalEs } from "./es";
import { legalFr } from "./fr";
import { legalIt } from "./it";
import { legalNl } from "./nl";
import type { LegalDocuments } from "./shared";

export type { LegalBlock, LegalContext, LegalDocuments, LegalInline, LegalSection } from "./shared";

/** Language of the legally binding version of the legal texts. */
export const bindingLegalLocale: Locale = "fr";

const documentsByLocale: Record<Locale, LegalDocuments> = {
  fr: legalFr,
  it: legalIt,
  es: legalEs,
  en: legalEn,
  nl: legalNl,
  de: legalDe,
};

export function legalDocumentsFor(locale: Locale): LegalDocuments {
  return documentsByLocale[locale];
}

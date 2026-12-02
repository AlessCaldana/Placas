import { describe, expect, it } from "vitest";
import { locales, translate } from "@/messages";
import { bindingLegalLocale, legalDocumentsFor, type LegalBlock, type LegalContext, type LegalInline } from "@/messages/legal";

const ctx = (locale: string): LegalContext => ({
  holder: "PFdeco",
  shopName: "PFdeco",
  email: "shop@example.com",
  vatNumber: "BE0123456789",
  taxCode: "",
  legalAddress: "Rue Exemple 1, 1000 Bruxelles",
  pecEmail: "",
  reaNumber: "",
  whatsapp: null,
  shipping: { home: "BELGIUM", foreign: ["ITALY", "GERMANY"], world: [] },
  joinList: (values) => new Intl.ListFormat(locale, { type: "conjunction" }).format(values),
  joinOr: (values) => new Intl.ListFormat(locale, { type: "disjunction" }).format(values),
});

const inlineText = (part: LegalInline) => (typeof part === "string" ? part : part.text);
const blockText = (block: LegalBlock): string =>
  block.kind === "h3"
    ? block.text
    : block.kind === "p"
      ? block.content.map(inlineText).join("")
      : block.items.map((item) => item.map(inlineText).join("")).join("\n");

function documentText(locale: (typeof locales)[number], id: "privacy" | "cookie" | "sales" | "shipping") {
  const sections = legalDocumentsFor(locale)[id](ctx(locale));
  return { sections, text: sections.flatMap((section) => [section.title, ...section.blocks.map(blockText)]).join("\n") };
}

describe("legal texts", () => {
  it("are binding in French", () => {
    expect(bindingLegalLocale).toBe("fr");
  });

  it("have the same sections in every language, so anchors such as #recesso keep working", () => {
    for (const id of ["privacy", "cookie", "sales", "shipping"] as const) {
      const frenchIds = documentText("fr", id).sections.map((section) => section.id);
      for (const locale of locales) {
        expect(documentText(locale, id).sections.map((section) => section.id), `${locale} ${id}`).toEqual(frenchIds);
      }
    }
    expect(documentText("fr", "sales").sections.map((section) => section.id)).toContain("recesso");
    expect(documentText("fr", "sales").sections.map((section) => section.id)).toContain("garanzia");
  });

  it("list Belgium first and the other countries after it", () => {
    for (const locale of locales) {
      const { text } = documentText(locale, "shipping");
      expect(text.indexOf("BELGIUM"), locale).toBeGreaterThan(-1);
      expect(text.indexOf("BELGIUM"), locale).toBeLessThan(text.indexOf("ITALY"));
      expect(text, locale).toContain("GERMANY");
    }
  });

  it("name Mondial Relay first and the other carriers only as a fallback", () => {
    for (const locale of locales) {
      const { text } = documentText(locale, "shipping");
      expect(text.indexOf("Mondial Relay"), locale).toBeGreaterThan(-1);
      expect(text.indexOf("Mondial Relay"), locale).toBeLessThan(text.indexOf("bpost"));
    }
  });

  it("name the checkout line exactly as the payment page shows it", () => {
    for (const locale of locales) {
      const label = translate(locale, "checkout.shippingAndHandling");
      expect(documentText(locale, "sales").text, locale).toContain(label);
      expect(documentText(locale, "shipping").text, locale).toContain(label);
    }
  });

  it("are written in the page language", () => {
    expect(documentText("fr", "sales").text).toContain("Droit de rétractation");
    expect(documentText("it", "sales").text).toContain("Diritto di recesso");
    expect(documentText("es", "sales").text).toContain("Derecho de desistimiento");
    expect(documentText("en", "sales").text).toContain("Right of withdrawal");
    expect(documentText("nl", "sales").text).toContain("Herroepingsrecht");
    expect(documentText("de", "sales").text).toContain("Widerrufsrecht");
  });
});

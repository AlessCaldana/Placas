// Shared structure of the legal pages. Each language has its own complete text
// (legal/fr.ts, legal/it.ts, …) built with these helpers; the French text is the
// legally binding one. Section ids are the same in every language so links such
// as `/condizioni-di-vendita#recesso` keep working.

export type LegalInline =
  | string
  | { kind: "link"; text: string; href: string }
  | { kind: "code"; text: string }
  | { kind: "strong"; text: string };

export type LegalBlock =
  | { kind: "p"; content: LegalInline[] }
  | { kind: "list"; items: LegalInline[][] }
  | { kind: "h3"; text: string };

export type LegalSection = { id: string; title: string; blocks: LegalBlock[] };

export type LegalContext = {
  /** Company name, or first and last name of the holder (or the shop name). */
  holder: string;
  shopName: string;
  /** "" when not set. */
  email: string;
  vatNumber: string;
  taxCode: string;
  legalAddress: string;
  pecEmail: string;
  reaNumber: string;
  /** WhatsApp contact, or null when the number is not configured. */
  whatsapp: { label: string; href: string } | null;
  /**
   * Where the shop ships, with country names in the page language: the home
   * country (Belgium) or null, the other countries of the table, and the rest of the world.
   */
  shipping: { home: string | null; foreign: string[]; world: string[] };
  /** Joins names with the "and" of the page language ("A, B and C"). */
  joinList: (values: string[]) => string;
  /** Joins names with the "or" of the page language ("A, B or C"). */
  joinOr: (values: string[]) => string;
};

export type LegalDocuments = {
  privacy: (ctx: LegalContext) => LegalSection[];
  cookie: (ctx: LegalContext) => LegalSection[];
  sales: (ctx: LegalContext) => LegalSection[];
  shipping: (ctx: LegalContext) => LegalSection[];
};

export const link = (text: string, href: string): LegalInline => ({ kind: "link", text, href });
export const code = (text: string): LegalInline => ({ kind: "code", text });
export const strong = (text: string): LegalInline => ({ kind: "strong", text });
export const p = (...content: LegalInline[]): LegalBlock => ({ kind: "p", content });
export const h3 = (text: string): LegalBlock => ({ kind: "h3", text });
export const list = (...items: (LegalInline | LegalInline[])[]): LegalBlock => ({
  kind: "list",
  items: items.map((item) => (Array.isArray(item) ? item : [item])),
});

/** Carriers named in the texts: Mondial Relay first, the others only as a fallback. */
export const fallbackCarriers = ["bpost", "DPD", "GLS", "FedEx", "UPS", "DHL Express"];

export function emailRef(ctx: LegalContext, placeholder: string): LegalInline {
  return ctx.email ? link(ctx.email, `mailto:${ctx.email}`) : placeholder;
}

export type SellerLabels = {
  holder: string;
  address: string;
  vat: string;
  taxCode: string;
  rea: string;
  pec: string;
  email: string;
  whatsapp: string;
};

export function sellerIdentity(ctx: LegalContext, labels: SellerLabels, placeholder: string): LegalBlock {
  const items: LegalInline[][] = [
    [strong(`${labels.holder}: `), ctx.holder],
    [strong(`${labels.address}: `), ctx.legalAddress || placeholder],
    [strong(`${labels.vat}: `), ctx.vatNumber || placeholder],
  ];
  if (ctx.taxCode) items.push([strong(`${labels.taxCode}: `), ctx.taxCode]);
  if (ctx.reaNumber) items.push([strong(`${labels.rea}: `), ctx.reaNumber]);
  if (ctx.pecEmail) items.push([strong(`${labels.pec}: `), link(ctx.pecEmail, `mailto:${ctx.pecEmail}`)]);
  items.push([strong(`${labels.email}: `), emailRef(ctx, placeholder)]);
  if (ctx.whatsapp) items.push([strong(`${labels.whatsapp}: `), link(ctx.whatsapp.label, ctx.whatsapp.href)]);
  return { kind: "list", items };
}

/** Recipient line of the model withdrawal form: holder, address and email. */
export function withdrawalRecipient(ctx: LegalContext, placeholder: string): string {
  return [ctx.holder, ctx.legalAddress || placeholder, ctx.email || placeholder].join(", ");
}

// Legal page texts in English (translation of the French text, which is the
// legally binding one).

import { legalRoutes } from "@/components/public/legal-routes";
import {
  code,
  emailRef,
  fallbackCarriers,
  h3,
  link,
  list,
  p,
  sellerIdentity,
  strong,
  withdrawalRecipient,
  type LegalBlock,
  type LegalContext,
  type LegalDocuments,
  type LegalInline,
  type LegalSection,
} from "./shared";

const placeholder = "[details being registered]";

const sellerLabels = {
  holder: "Owner",
  address: "Registered office",
  vat: "VAT number",
  taxCode: "Tax code",
  rea: "REA number",
  pec: "PEC (certified email)",
  email: "Email",
  whatsapp: "WhatsApp",
};

/** "by email at … or on WhatsApp at …" */
function contactChannels(ctx: LegalContext): LegalInline[] {
  const channels: LegalInline[] = ["by email at ", emailRef(ctx, placeholder)];
  if (ctx.whatsapp) channels.push(" or on WhatsApp at ", link(ctx.whatsapp.label, ctx.whatsapp.href));
  return channels;
}

const otherCarriers = (ctx: LegalContext) => ctx.joinOr(fallbackCarriers);

/** Model withdrawal form (Annex I, part B, of Directive 2011/83/EU). */
function withdrawalForm(ctx: LegalContext): LegalBlock[] {
  return [
    h3("Model withdrawal form"),
    p("(complete and return this form only if you wish to withdraw from the contract)"),
    list(
      `To: ${withdrawalRecipient(ctx, placeholder)}`,
      "I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract of sale of the following goods: …",
      "Ordered on (*) / received on (*): …",
      "Order number: …",
      "Name of consumer(s): …",
      "Address of consumer(s): …",
      "Signature of consumer(s) (only if this form is notified on paper): …",
      "Date: …",
    ),
    p("(*) Delete as appropriate."),
  ];
}

const customsNotice = p(
  "For shipments outside the European Union, the destination country may charge customs duties, import taxes (for example local VAT) and clearance fees: these are paid by the recipient and are not included in the price.",
);

function privacy(ctx: LegalContext): LegalSection[] {
  return [
    {
      id: "titolare",
      title: "Data controller",
      blocks: [
        p(
          `This notice is provided under Articles 13 and 14 of Regulation (EU) 2016/679 on the protection of personal data ("GDPR"), which applies throughout the European Union, to people who visit the ${ctx.shopName} website and to those who buy from it. The controller of personal data is:`,
        ),
        sellerIdentity(ctx, sellerLabels, placeholder),
        p("For any question about how your data is processed, you can write to us ", ...contactChannels(ctx), "."),
      ],
    },
    {
      id: "dati-trattati",
      title: "What data we process",
      blocks: [
        h3("Order data"),
        p(
          "When you buy, payment takes place on the secure Stripe Checkout page, which collects and passes to us: first and last name, email address, phone number and shipping address. We also keep the order details: order number, products and quantities, amounts, shipping country, language chosen on the site and, after shipping, the carrier and tracking code.",
        ),
        p(
          "Card details and other payment details are processed directly by Stripe: we do not receive or store them.",
        ),
        h3("Product reviews"),
        p(
          "After a purchase you can leave a review with your first and last name, a star rating and a comment, linked to your order. Reviews are published only after our approval, and the site shows only your first name and the initial of your last name, together with the stars and the comment.",
        ),
        h3("Messages you send us"),
        p(
          "If you contact us by email or WhatsApp, we process your email address or phone number and the content of your messages in order to reply.",
        ),
        h3("Technical data"),
        p(
          "To work and protect itself from abuse, the site processes minimal technical data: the IP address, used only temporarily to limit repeated attempts (for example when looking up an order), and browsing data recorded by the hosting provider's systems. Product views are counted anonymously. We do not use profiling cookies or analytics tools: details are in the ",
          link("Cookie Policy", legalRoutes.cookie),
          ".",
        ),
      ],
    },
    {
      id: "finalita",
      title: "Purposes and legal bases",
      blocks: [
        list(
          [
            strong("Handling your order"),
            ": receiving payment, preparing and shipping the products, sending you the shipping notice by WhatsApp or email, letting you track the order and handling withdrawal, returns and warranty. Legal basis: performance of the contract (Art. 6(1)(b) GDPR).",
          ],
          [
            strong("Meeting legal obligations"),
            ", in particular accounting and tax obligations. Legal basis: legal obligation (Art. 6(1)(c) GDPR).",
          ],
          [
            strong("Answering your requests"),
            " sent by email or WhatsApp. Legal basis: pre-contractual measures or performance of the contract (Art. 6(1)(b) GDPR).",
          ],
          [
            strong("Publishing your review"),
            " on the site. Legal basis: your consent (Art. 6(1)(a) GDPR), which you can withdraw at any time.",
          ],
          [
            strong("Keeping the site secure"),
            " and preventing abuse and fraud. Legal basis: the controller's legitimate interest (Art. 6(1)(f) GDPR).",
          ],
        ),
        p("We do not make decisions based solely on automated processing and we do not carry out profiling."),
      ],
    },
    {
      id: "conferimento",
      title: "Whether you must provide your data",
      blocks: [
        p(
          "The details requested at checkout are needed to conclude and deliver the order: without them it is not possible to buy. Leaving a review is optional.",
        ),
      ],
    },
    {
      id: "destinatari",
      title: "Who we share data with",
      blocks: [
        p("Data is processed by the controller and may be shared, only for the purposes described, with:"),
        list(
          [
            strong("Stripe Payments Europe, Ltd."),
            " (Ireland), which handles payments as an independent controller under its own privacy policy;",
          ],
          [
            strong("carriers"),
            `, to deliver the parcel (normally Mondial Relay; if shipping with Mondial Relay is not possible, another carrier such as ${otherCarriers(ctx)}), which receive the name, address and, where needed, phone number and email;`,
          ],
          [
            strong("hosting and IT service providers"),
            " that host the site and the database, acting as processors;",
          ],
          "advisers and public authorities, where required by law (for example for accounting and tax obligations).",
        ),
        p("Data is not sold or disclosed to the public, apart from the publication of reviews described above."),
      ],
    },
    {
      id: "trasferimenti",
      title: "Transfers outside the European Union",
      blocks: [
        p(
          "Stripe may also process some data in the United States or in other countries outside the European Economic Area. In these cases the transfer takes place with the appropriate safeguards provided for in Articles 44 et seq. GDPR, such as the EU–US adequacy decision (EU-U.S. Data Privacy Framework) or the standard contractual clauses approved by the European Commission. The same applies to carriers when we ship to countries outside the European Union.",
        ),
      ],
    },
    {
      id: "conservazione",
      title: "How long we keep data",
      blocks: [
        list(
          [
            strong("Order data"),
            ": for the period required by the applicable tax and accounting rules (generally up to 10 years after the order is concluded).",
          ],
          [strong("Reviews"), ": until they are deleted or until you withdraw your consent to their publication."],
          [strong("Messages"), ": for as long as needed to handle the request and any related order."],
          [strong("Technical data"), ": for as long as strictly necessary for the security of the site."],
        ),
      ],
    },
    {
      id: "diritti",
      title: "Your rights",
      blocks: [
        p("Under Articles 15–22 GDPR you can ask at any time for:"),
        list(
          "access to your data and a copy of it;",
          "correction of inaccurate or incomplete data;",
          "erasure of your data, except data we must keep by law;",
          "restriction of processing;",
          "portability of the data you have given us;",
          "objection to processing based on legitimate interest;",
          "withdrawal of consent (for example to the publication of your review), without affecting processing already carried out.",
        ),
        p(
          "To exercise them, write to us ",
          ...contactChannels(ctx),
          ...(ctx.pecEmail ? [" or by PEC at ", link(ctx.pecEmail, `mailto:${ctx.pecEmail}`)] : []),
          ", giving the order number if the request concerns a purchase. We will reply within one month (Art. 12 GDPR).",
        ),
      ],
    },
    {
      id: "reclamo",
      title: "Complaint to a supervisory authority",
      blocks: [
        p(
          "If you believe that the processing of your data infringes the GDPR, you have the right to lodge a complaint with a data protection supervisory authority, in particular in the Member State where you habitually live, where you work or where the alleged infringement took place (Art. 77 GDPR). For example:",
        ),
        list(
          [
            strong("Belgium"),
            ": Autorité de protection des données / Gegevensbeschermingsautoriteit (",
            link("www.autoriteprotectiondonnees.be", "https://www.autoriteprotectiondonnees.be"),
            ");",
          ],
          [
            strong("Italy"),
            ": Garante per la protezione dei dati personali (",
            link("www.garanteprivacy.it", "https://www.garanteprivacy.it"),
            ").",
          ],
        ),
        p(
          "The list of supervisory authorities in the other European Union countries is published by the European Data Protection Board (",
          link("www.edpb.europa.eu", "https://www.edpb.europa.eu"),
          ").",
        ),
      ],
    },
    {
      id: "whatsapp",
      title: "WhatsApp",
      blocks: [
        p(
          "If you write to us on WhatsApp, or if we send you the shipping notice there, the messages also pass through the WhatsApp service, provided by WhatsApp Ireland Limited (Meta group), which processes them under its own privacy policy. If you prefer, you can contact us by email.",
        ),
      ],
    },
    {
      id: "modifiche",
      title: "Changes to this notice",
      blocks: [
        p(
          "We may update this notice, for example if the site's services change. The date of the last update is shown at the top of the page.",
        ),
      ],
    },
  ];
}

function cookie(ctx: LegalContext): LegalSection[] {
  return [
    {
      id: "cosa-sono",
      title: "What cookies are",
      blocks: [
        p(
          "Cookies are small text files that a website saves in your browser to remember some information between visits. Similar technologies, such as the browser's local storage (localStorage and sessionStorage), work in a similar way.",
        ),
        p(`This page describes the cookies and similar technologies used by the ${ctx.shopName} website, run by ${ctx.holder}.`),
      ],
    },
    {
      id: "cookie-usati",
      title: "Cookies we use",
      blocks: [
        p("The site uses only technical cookies that are strictly necessary for it to work:"),
        list(
          [
            code("placa_locale"),
            ": remembers the language you chose, so we don't ask you again on every visit. Duration: 1 year.",
          ],
          [
            code("placa_admin_session"),
            ": keeps you signed in to the shop's management area. It is set only for authorised staff who sign in, never for visitors. Duration: 12 hours.",
          ],
        ),
        p("The site does not use profiling cookies, analytics cookies or third-party cookies."),
      ],
    },
    {
      id: "tecnologie-simili",
      title: "Browser local storage",
      blocks: [
        list(
          [
            code("placa-product-view:…"),
            " (sessionStorage): avoids counting a view of the same product more than once during your visit. It contains no personal data and is cleared when you close the tab.",
          ],
          [
            code("placa_product_options_v2"),
            " (localStorage): used only in the management area, to remember the sizes and prices suggested in the product form.",
          ],
        ),
      ],
    },
    {
      id: "servizi-esterni",
      title: "Payments and external services",
      blocks: [
        p(
          "Payment takes place on Stripe's page, outside our site: there Stripe uses its own cookies, including to prevent fraud, under its cookie policy. Likewise, links to WhatsApp and to carriers' websites open external services that apply their own policies.",
        ),
      ],
    },
    {
      id: "consenso",
      title: "Why we don't show a banner",
      blocks: [
        p(
          "Under Article 5(3) of Directive 2002/58/EC (the \"ePrivacy\" Directive), as transposed into the national laws of the European Union Member States, storing information on your device requires your consent, except where it is strictly necessary to provide the service you have requested. The technical cookies and similar technologies described above fall within this exception: this notice is enough for them.",
        ),
        p(
          "This is also confirmed by the guidance of data protection authorities, for example that of the Belgian Autorité de protection des données / Gegevensbeschermingsautoriteit on cookies and the guidelines of the Italian Garante per la protezione dei dati personali on cookies and other tracking tools (decision of 10 June 2021).",
        ),
        p(
          "That is why the site does not show a consent banner. If in future we introduce cookies that are not strictly necessary, we will ask for your consent first.",
        ),
      ],
    },
    {
      id: "gestire",
      title: "How to manage or delete cookies",
      blocks: [
        p(
          "You can view and delete cookies and site data in your browser settings, usually under Privacy or History (for example in Chrome, Safari, Firefox or Edge). You can also block them, but without the language cookie the site will ask you again which language you prefer.",
        ),
        p(
          "For the processing of personal data, see the ",
          link("Privacy Policy", legalRoutes.privacy),
          ". For questions, write to us ",
          ...contactChannels(ctx),
          ".",
        ),
      ],
    },
  ];
}

function sales(ctx: LegalContext): LegalSection[] {
  return [
    {
      id: "venditore",
      title: "Seller",
      blocks: [p(`The products shown on the ${ctx.shopName} website are sold by:`), sellerIdentity(ctx, sellerLabels, placeholder)],
    },
    {
      id: "ambito",
      title: "Scope",
      blocks: [
        p(
          "These terms govern purchases made on the site by customers in the European Union and in the other countries we ship to. By placing an order you confirm that you have read and accepted them.",
        ),
        p(
          "If you buy as a consumer, you always keep the protections provided by European Union law, in particular Directive 2011/83/EU on consumer rights and Directive (EU) 2019/771 on the sale of goods, as transposed into national law (for example the Code de droit économique in Belgium and the Codice del Consumo, Legislative Decree 206/2005, in Italy). These terms do not limit those protections.",
        ),
        p(
          "These terms are written in French and translated into the site's other languages. If the versions differ, the French text prevails, without prejudice to mandatory consumer protection rules.",
        ),
      ],
    },
    {
      id: "prodotti",
      title: "Products",
      blocks: [
        p(
          "We sell decorative plates and other gift items. Size, material, price and availability are shown on each product page. Images are representative: colours and details may vary slightly depending on your screen.",
        ),
      ],
    },
    {
      id: "prezzi",
      title: "Prices and VAT",
      blocks: [
        p(
          "Prices are in euros and are final consumer prices: they include VAT, where due, under the seller's tax regime. For distance sales to consumers in other European Union countries, VAT may be applied through the One-Stop Shop (OSS) scheme, at no extra cost to you.",
        ),
        p(
          "The total to pay is the price of the products plus the \"Shipping and handling\" line, which depends on the shipping country and the weight of the parcel and is shown on the payment page before you confirm. There are no other costs payable to us.",
        ),
        ...(ctx.shipping.world.length ? [customsNotice] : []),
      ],
    },
    {
      id: "ordine",
      title: "Ordering and conclusion of the contract",
      blocks: [
        p(
          "To order, add the products to the cart, choose the shipping country and continue to payment. On the Stripe page you enter your contact details, shipping address and payment details and check the summary before confirming.",
        ),
        p(
          "The contract is concluded when payment is confirmed. At the end you receive an order number in the format ",
          code("PL-XXXXXX"),
          ": keep it, you will need it to track the shipment and for any request.",
        ),
        p(
          "If, due to an exceptional error, a product you have paid for is not available, we will contact you and refund the corresponding amount in full.",
        ),
      ],
    },
    {
      id: "pagamento",
      title: "Payment",
      blocks: [
        p(
          "Payment is made online through Stripe by credit or debit card or by the other methods offered by Stripe on the payment page. The amount is charged when you place the order. We do not receive or store your card details.",
        ),
      ],
    },
    {
      id: "consegna",
      title: "Shipping and delivery",
      blocks: [
        p(
          "Shipping zones, timing and tracking are described on the ",
          link("Shipping and returns", legalRoutes.shipping),
          " page. Unless otherwise agreed, we deliver the products without undue delay and in any case within 30 days of the conclusion of the contract (Art. 18 of Directive 2011/83/EU).",
        ),
        p(
          "The risk of loss of or damage to the products passes to you when you, or a third party indicated by you other than the carrier, acquire physical possession of them (Art. 20 of Directive 2011/83/EU).",
        ),
      ],
    },
    {
      id: "recesso",
      title: "Right of withdrawal",
      blocks: [
        p(
          "If you are a consumer, you can withdraw from the contract without giving any reason within 14 days of the day on which you, or a third party indicated by you other than the carrier, receive the products; if the products of one order are delivered separately, the period runs from receipt of the last one (Arts. 9 et seq. of Directive 2011/83/EU).",
        ),
        h3("How to exercise it"),
        p(
          "Send us a clear statement ",
          ...contactChannels(ctx),
          ", giving the order number and the products you want to return. You may use the model withdrawal form below, but it is not compulsory. It is enough to send your communication before the 14-day period has expired.",
        ),
        h3("Returning the products"),
        p(
          "We will tell you the address to send the products to; return them without undue delay and in any case within 14 days of your withdrawal notice. The direct cost of returning the products is borne by you, unless the product is faulty or different from what you ordered.",
        ),
        p(
          "Products must be returned intact and well packed. You are only liable for any diminished value resulting from handling other than what is necessary to establish their nature, characteristics and functioning (Art. 14 of Directive 2011/83/EU).",
        ),
        h3("Refund"),
        p(
          "We will refund all payments received from you, including the initial standard delivery costs, without undue delay and in any case within 14 days of the day we are informed of your decision to withdraw, using the same means of payment as for the purchase and at no cost to you. We may withhold the refund until we have received the products back or you have supplied evidence of having sent them, whichever is earlier (Art. 13 of Directive 2011/83/EU).",
        ),
        ...withdrawalForm(ctx),
      ],
    },
    {
      id: "garanzia",
      title: "Legal guarantee of conformity",
      blocks: [
        p(
          "All products are covered by the legal guarantee of conformity provided for by Directive (EU) 2019/771, as transposed into the applicable national law (in Italy, for example, Articles 128 et seq. of the Codice del Consumo). The seller is liable for any lack of conformity that exists at the time of delivery and becomes apparent within at least two years of delivery; the law of your country may provide for a longer period. Any lack of conformity that becomes apparent within one year of delivery is presumed to have existed at the time of delivery, unless proven otherwise.",
        ),
        p(
          "If there is a defect you can ask for the product to be repaired or replaced free of charge and, where provided by law, for a price reduction or termination of the contract. Write to us ",
          ...contactChannels(ctx),
          " with the order number, a short description and a few photos of the problem.",
        ),
      ],
    },
    {
      id: "reclami",
      title: "Complaints and dispute resolution",
      blocks: [
        p("For any complaint, write to us ", ...contactChannels(ctx), ": we will look for a solution as quickly as possible."),
        p(
          "If we cannot reach an agreement, you can turn to an alternative dispute resolution (ADR) body recognised in your country or in the seller's country. For example:",
        ),
        list(
          [
            strong("Belgium"),
            ": Service de Médiation pour le Consommateur / Consumentenombudsdienst (",
            link("www.mediationconsommateur.be", "https://www.mediationconsommateur.be"),
            ");",
          ],
          [
            strong("Italy"),
            ": the ADR bodies on the list kept by the Ministry of Enterprises and Made in Italy (MIMIT).",
          ],
        ),
        p(
          "For disputes with a seller in another European Union country you can also ask for free assistance from the European Consumer Centres Network (ECC-Net), present in every Member State. Your right to go to court is not affected.",
        ),
        p(
          "The European Online Dispute Resolution (ODR) platform was closed on 20 July 2025 under Regulation (EU) 2024/3228 and is no longer available.",
        ),
      ],
    },
    {
      id: "legge",
      title: "Applicable law and jurisdiction",
      blocks: [
        p(
          "The contract is governed by Belgian law, the law of the seller's country. If you are a consumer, under Article 6 of Regulation (EC) No 593/2008 (\"Rome I\") this choice does not deprive you of the protection given by the more favourable mandatory rules of the law of the country where you habitually live.",
        ),
        p(
          "For disputes with consumers domiciled in the European Union, Article 18 of Regulation (EU) No 1215/2012 (\"Brussels I bis\") applies: you can bring proceedings before the courts of the Member State where you are domiciled or before those of the seller's Member State, while the seller can bring proceedings against you only before the courts of the Member State where you are domiciled.",
        ),
      ],
    },
  ];
}

function shipping(ctx: LegalContext): LegalSection[] {
  const zones: LegalInline[][] = [];
  if (ctx.shipping.home) zones.push([strong(ctx.shipping.home)]);
  if (ctx.shipping.foreign.length) zones.push([strong("Other countries"), `: ${ctx.joinList(ctx.shipping.foreign)}.`]);
  if (ctx.shipping.world.length) zones.push([strong("Rest of the world"), `: ${ctx.joinList(ctx.shipping.world)}.`]);

  return [
    {
      id: "zone",
      title: "Where we ship",
      blocks: [
        ...(zones.length
          ? [p("We currently ship to these zones:"), { kind: "list", items: zones } satisfies LegalBlock]
          : [p("Shipping zones are still being defined. Write to us ", ...contactChannels(ctx), " to find out whether we can ship to your country.")]),
        p("You choose the shipping country in the cart, before going to payment."),
      ],
    },
    {
      id: "costi",
      title: "Shipping costs",
      blocks: [
        p(
          "The cost depends on the destination country and the weight of the parcel (that is, on how many and which items you order) and is shown on the payment page as \"Shipping and handling\", before you confirm the order. Orders too large for a single parcel are arranged on WhatsApp.",
        ),
        ...(ctx.shipping.world.length ? [customsNotice] : []),
      ],
    },
    {
      id: "tempi",
      title: "Preparation and delivery times",
      blocks: [
        p(
          "We usually prepare the parcel and hand it to the carrier within 2–5 working days of payment. This is a guide: at busy times it may take a few extra days.",
        ),
        p(
          `We ship with Mondial Relay. Only if shipping with Mondial Relay is not possible do we use another carrier (${otherCarriers(ctx)}). The carrier's delivery time, which depends on the destination, comes on top of this. Unless otherwise agreed, delivery takes place in any case within 30 days of the conclusion of the contract (Art. 18 of Directive 2011/83/EU).`,
        ),
      ],
    },
    {
      id: "tracciamento",
      title: "Shipping notice and tracking",
      blocks: [
        p("When the parcel leaves, we let you know on WhatsApp or by email with the carrier's name and the tracking code."),
        p(
          "You can check the status of your order at any time on the ",
          link("Track order", "/traccia-ordine"),
          " page by entering the order number (in the format ",
          code("PL-XXXXXX"),
          ") and the email used for payment.",
        ),
      ],
    },
    {
      id: "danni",
      title: "Damaged or incomplete parcel",
      blocks: [
        p(
          "On delivery, check that the packaging is intact. If it is visibly damaged, where possible accept the parcel \"with reservation\" and tell the carrier.",
        ),
        p(
          "If the product arrives damaged or does not match your order, please write to us, if possible within 48 hours of delivery, ",
          ...contactChannels(ctx),
          ", with the order number and a few photos of the parcel and the product: it helps us sort it out faster with the carrier. We will offer you a replacement or a refund. This request does not in any way limit the ",
          link("legal guarantee of conformity", `${legalRoutes.sales}#garanzia`),
          ".",
        ),
      ],
    },
    {
      id: "resi",
      title: "Returns and right of withdrawal",
      blocks: [
        p(
          "If you are a consumer you have 14 days from delivery to withdraw from the contract without giving any reason, as provided for by Directive 2011/83/EU. To withdraw, write to us with the order number: we will tell you how to send the return. Return costs are borne by you, except for faulty products or products that do not match the order.",
        ),
        p(
          "The refund, including the initial standard delivery costs, is made within 14 days of your withdrawal notice, using the same means of payment; we may wait until we receive the products or proof that they have been sent. All the details, including the model withdrawal form, are in the ",
          link("Terms of sale", `${legalRoutes.sales}#recesso`),
          ".",
        ),
      ],
    },
  ];
}

export const legalEn: LegalDocuments = { privacy, cookie, sales, shipping };

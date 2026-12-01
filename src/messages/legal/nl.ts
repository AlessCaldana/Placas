// Teksten van de juridische pagina's in het Nederlands (vertaling van de Franse
// tekst, die juridisch bindend is).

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

const placeholder = "[gegevens worden geregistreerd]";

const sellerLabels = {
  holder: "Eigenaar",
  address: "Maatschappelijke zetel",
  vat: "Btw-nummer",
  taxCode: "Fiscale code",
  rea: "REA-nummer",
  pec: "PEC (gecertificeerde e-mail)",
  email: "E-mail",
  whatsapp: "WhatsApp",
};

/** "per e-mail naar … of via WhatsApp op …" */
function contactChannels(ctx: LegalContext): LegalInline[] {
  const channels: LegalInline[] = ["per e-mail naar ", emailRef(ctx, placeholder)];
  if (ctx.whatsapp) channels.push(" of via WhatsApp op ", link(ctx.whatsapp.label, ctx.whatsapp.href));
  return channels;
}

const otherCarriers = (ctx: LegalContext) => ctx.joinOr(fallbackCarriers);

/** Modelformulier voor herroeping (bijlage I, deel B, bij Richtlijn 2011/83/EU). */
function withdrawalForm(ctx: LegalContext): LegalBlock[] {
  return [
    h3("Modelformulier voor herroeping"),
    p("(dit formulier alleen invullen en terugzenden als u de overeenkomst wilt herroepen)"),
    list(
      `Aan: ${withdrawalRecipient(ctx, placeholder)}`,
      "Ik/Wij (*) deel/delen (*) u hierbij mede dat ik/wij (*) onze overeenkomst betreffende de verkoop van de volgende goederen herroep/herroepen (*): …",
      "Besteld op (*) / ontvangen op (*): …",
      "Bestelnummer: …",
      "Naam/namen consument(en): …",
      "Adres consument(en): …",
      "Handtekening van consument(en) (alleen wanneer dit formulier op papier wordt ingediend): …",
      "Datum: …",
    ),
    p("(*) Doorhalen wat niet van toepassing is."),
  ];
}

const customsNotice = p(
  "Bij zendingen buiten de Europese Unie kan het land van bestemming douanerechten, invoerbelastingen (bijvoorbeeld de lokale btw) en inklaringskosten aanrekenen: die zijn voor rekening van de ontvanger en niet inbegrepen in de prijs.",
);

function privacy(ctx: LegalContext): LegalSection[] {
  return [
    {
      id: "titolare",
      title: "Verwerkingsverantwoordelijke",
      blocks: [
        p(
          `Deze verklaring wordt verstrekt op grond van de artikelen 13 en 14 van Verordening (EU) 2016/679 betreffende de bescherming van persoonsgegevens ("AVG"), die in de hele Europese Unie van toepassing is, aan wie de site ${ctx.shopName} bezoekt en aan wie er aankopen doet. De verwerkingsverantwoordelijke voor de persoonsgegevens is:`,
        ),
        sellerIdentity(ctx, sellerLabels, placeholder),
        p("Voor vragen over de verwerking van je gegevens kun je ons schrijven ", ...contactChannels(ctx), "."),
      ],
    },
    {
      id: "dati-trattati",
      title: "Welke gegevens we verwerken",
      blocks: [
        h3("Bestelgegevens"),
        p(
          "Wanneer je koopt, gebeurt de betaling op de beveiligde pagina van Stripe Checkout, die het volgende verzamelt en aan ons doorgeeft: voor- en achternaam, e-mailadres, telefoonnummer en verzendadres. We bewaren ook de gegevens van de bestelling: bestelnummer, producten en aantallen, bedragen, land van verzending, de op de site gekozen taal en, na verzending, de vervoerder en de trackingcode.",
        ),
        p(
          "Kaartgegevens en gegevens van andere betaalmiddelen worden rechtstreeks door Stripe verwerkt: wij ontvangen en bewaren ze niet.",
        ),
        h3("Beoordelingen van producten"),
        p(
          "Na een aankoop kun je een beoordeling achterlaten met je voor- en achternaam, een score in sterren en een opmerking, gekoppeld aan je bestelling. Beoordelingen worden pas gepubliceerd na onze goedkeuring en op de site verschijnen alleen je voornaam en de eerste letter van je achternaam, samen met de sterren en de opmerking.",
        ),
        h3("Berichten die je ons stuurt"),
        p(
          "Als je ons per e-mail of via WhatsApp contacteert, verwerken we je e-mailadres of telefoonnummer en de inhoud van de berichten om je te antwoorden.",
        ),
        h3("Technische gegevens"),
        p(
          "Om te werken en zich tegen misbruik te beschermen, verwerkt de site een minimum aan technische gegevens: het IP-adres, dat alleen tijdelijk wordt gebruikt om herhaalde pogingen te beperken (bijvoorbeeld bij het opzoeken van een bestelling), en de surfgegevens die de systemen van de hostingprovider registreren. Het tellen van productweergaven gebeurt anoniem. We gebruiken geen profileringscookies of analysetools: de details staan in het ",
          link("Cookiebeleid", legalRoutes.cookie),
          ".",
        ),
      ],
    },
    {
      id: "finalita",
      title: "Doeleinden en rechtsgronden",
      blocks: [
        list(
          [
            strong("De bestelling afhandelen"),
            ": de betaling ontvangen, de producten voorbereiden en verzenden, je het verzendbericht via WhatsApp of e-mail sturen, je de bestelling laten volgen en herroeping, retouren en garantie afhandelen. Rechtsgrond: uitvoering van de overeenkomst (art. 6, lid 1, b, AVG).",
          ],
          [
            strong("Wettelijke verplichtingen nakomen"),
            ", met name boekhoudkundige en fiscale. Rechtsgrond: wettelijke verplichting (art. 6, lid 1, c, AVG).",
          ],
          [
            strong("Je vragen beantwoorden"),
            " die je per e-mail of via WhatsApp stuurt. Rechtsgrond: precontractuele maatregelen of uitvoering van de overeenkomst (art. 6, lid 1, b, AVG).",
          ],
          [
            strong("Je beoordeling publiceren"),
            " op de site. Rechtsgrond: je toestemming (art. 6, lid 1, a, AVG), die je op elk moment kunt intrekken.",
          ],
          [
            strong("De veiligheid van de site waarborgen"),
            " en misbruik en fraude voorkomen. Rechtsgrond: gerechtvaardigd belang van de verwerkingsverantwoordelijke (art. 6, lid 1, f, AVG).",
          ],
        ),
        p("We nemen geen besluiten die uitsluitend op geautomatiseerde verwerking berusten en we doen niet aan profilering."),
      ],
    },
    {
      id: "conferimento",
      title: "Verplichte of vrijwillige verstrekking",
      blocks: [
        p(
          "De gegevens die bij de betaling worden gevraagd, zijn nodig om de bestelling te sluiten en te leveren: zonder die gegevens is kopen niet mogelijk. Een beoordeling achterlaten is vrijwillig.",
        ),
      ],
    },
    {
      id: "destinatari",
      title: "Aan wie we gegevens doorgeven",
      blocks: [
        p("De gegevens worden verwerkt door de verwerkingsverantwoordelijke en kunnen, uitsluitend voor de vermelde doeleinden, worden doorgegeven aan:"),
        list(
          [
            strong("Stripe Payments Europe, Ltd."),
            " (Ierland), dat de betalingen beheert als zelfstandige verwerkingsverantwoordelijke volgens zijn eigen privacybeleid;",
          ],
          [
            strong("vervoerders"),
            `, om het pakket te leveren (in principe Mondial Relay; als verzending met Mondial Relay niet mogelijk is, een andere vervoerder zoals ${otherCarriers(ctx)}), die de naam, het adres en zo nodig het telefoonnummer en het e-mailadres ontvangen;`,
          ],
          [
            strong("hosting- en IT-dienstverleners"),
            " die de site en de database hosten, als verwerkers;",
          ],
          "adviseurs en overheidsinstanties, wanneer de wet dat voorschrijft (bijvoorbeeld voor boekhoudkundige en fiscale verplichtingen).",
        ),
        p("De gegevens worden niet verkocht of openbaar gemaakt, behalve de hierboven beschreven publicatie van beoordelingen."),
      ],
    },
    {
      id: "trasferimenti",
      title: "Doorgifte buiten de Europese Unie",
      blocks: [
        p(
          "Stripe kan sommige gegevens ook in de Verenigde Staten of in andere landen buiten de Europese Economische Ruimte verwerken. In dat geval gebeurt de doorgifte met de passende waarborgen van de artikelen 44 en volgende van de AVG, zoals het adequaatheidsbesluit EU-VS (EU-U.S. Data Privacy Framework) of de door de Europese Commissie goedgekeurde modelcontractbepalingen. Hetzelfde geldt voor de vervoerders wanneer we naar landen buiten de Europese Unie verzenden.",
        ),
      ],
    },
    {
      id: "conservazione",
      title: "Hoelang we gegevens bewaren",
      blocks: [
        list(
          [
            strong("Bestelgegevens"),
            ": gedurende de termijn die de toepasselijke fiscale en boekhoudkundige regels voorschrijven (doorgaans tot 10 jaar na het sluiten van de bestelling).",
          ],
          [strong("Beoordelingen"), ": tot ze worden verwijderd of tot je je toestemming voor de publicatie intrekt."],
          [strong("Berichten"), ": zolang nodig om de vraag en de eventueel gekoppelde bestelling af te handelen."],
          [strong("Technische gegevens"), ": zolang strikt nodig voor de veiligheid van de site."],
        ),
      ],
    },
    {
      id: "diritti",
      title: "Je rechten",
      blocks: [
        p("Op grond van de artikelen 15 tot en met 22 van de AVG kun je op elk moment vragen om:"),
        list(
          "inzage in je gegevens en een kopie ervan;",
          "rectificatie van onjuiste of onvolledige gegevens;",
          "wissing van je gegevens, behalve die we wettelijk moeten bewaren;",
          "beperking van de verwerking;",
          "overdraagbaarheid van de gegevens die je ons hebt verstrekt;",
          "bezwaar tegen verwerking op grond van gerechtvaardigd belang;",
          "intrekking van je toestemming (bijvoorbeeld voor de publicatie van je beoordeling), zonder gevolgen voor de verwerking die al heeft plaatsgevonden.",
        ),
        p(
          "Om ze uit te oefenen, schrijf je ons ",
          ...contactChannels(ctx),
          ...(ctx.pecEmail ? [" of via PEC naar ", link(ctx.pecEmail, `mailto:${ctx.pecEmail}`)] : []),
          ", met vermelding van het bestelnummer als het verzoek een aankoop betreft. We antwoorden binnen een maand (art. 12 AVG).",
        ),
      ],
    },
    {
      id: "reclamo",
      title: "Klacht bij een toezichthoudende autoriteit",
      blocks: [
        p(
          "Als je vindt dat de verwerking van je gegevens in strijd is met de AVG, heb je het recht een klacht in te dienen bij een toezichthoudende autoriteit voor gegevensbescherming, met name in de lidstaat waar je gewoonlijk verblijft, waar je werkt of waar de vermeende inbreuk heeft plaatsgevonden (art. 77 AVG). Bijvoorbeeld:",
        ),
        list(
          [
            strong("België"),
            ": Gegevensbeschermingsautoriteit / Autorité de protection des données (",
            link("www.gegevensbeschermingsautoriteit.be", "https://www.gegevensbeschermingsautoriteit.be"),
            ");",
          ],
          [
            strong("Italië"),
            ": Garante per la protezione dei dati personali (",
            link("www.garanteprivacy.it", "https://www.garanteprivacy.it"),
            ").",
          ],
        ),
        p(
          "De lijst van de toezichthoudende autoriteiten in de andere landen van de Europese Unie wordt gepubliceerd door het Europees Comité voor gegevensbescherming (",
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
          "Als je ons via WhatsApp schrijft, of als we je daar het verzendbericht sturen, lopen de berichten ook via de dienst WhatsApp, aangeboden door WhatsApp Ireland Limited (Meta-groep), die ze verwerkt volgens haar eigen privacybeleid. Als je dat liever hebt, kun je ons per e-mail contacteren.",
        ),
      ],
    },
    {
      id: "modifiche",
      title: "Wijzigingen in deze verklaring",
      blocks: [
        p(
          "We kunnen deze verklaring bijwerken, bijvoorbeeld als de diensten van de site veranderen. De datum van de laatste bijwerking staat bovenaan de pagina.",
        ),
      ],
    },
  ];
}

function cookie(ctx: LegalContext): LegalSection[] {
  return [
    {
      id: "cosa-sono",
      title: "Wat cookies zijn",
      blocks: [
        p(
          "Cookies zijn kleine tekstbestanden die een website in je browser opslaat om bepaalde informatie te onthouden van het ene bezoek tot het andere. Vergelijkbare technologieën, zoals de lokale opslag van de browser (localStorage en sessionStorage), werken op een gelijkaardige manier.",
        ),
        p(`Deze pagina beschrijft de cookies en vergelijkbare technologieën die de site ${ctx.shopName} gebruikt, beheerd door ${ctx.holder}.`),
      ],
    },
    {
      id: "cookie-usati",
      title: "Cookies die we gebruiken",
      blocks: [
        p("De site gebruikt uitsluitend technische cookies die strikt noodzakelijk zijn om te werken:"),
        list(
          [
            code("placa_locale"),
            ": onthoudt de taal die je hebt gekozen, zodat we die niet bij elk bezoek opnieuw vragen. Duur: 1 jaar.",
          ],
          [
            code("placa_admin_session"),
            ": houdt de aanmelding op de beheeromgeving van de winkel actief. Wordt alleen geplaatst voor bevoegd personeel dat zich aanmeldt, nooit voor bezoekers. Duur: 12 uur.",
          ],
        ),
        p("De site gebruikt geen profileringscookies, analysecookies of cookies van derden."),
      ],
    },
    {
      id: "tecnologie-simili",
      title: "Lokale opslag van de browser",
      blocks: [
        list(
          [
            code("placa-product-view:…"),
            " (sessionStorage): voorkomt dat de weergave van hetzelfde product tijdens je bezoek meerdere keren wordt geteld. Bevat geen persoonsgegevens en wordt gewist wanneer je het tabblad sluit.",
          ],
          [
            code("placa_product_options_v2"),
            " (localStorage): alleen gebruikt in de beheeromgeving, om de afmetingen en prijzen te onthouden die in het productformulier worden voorgesteld.",
          ],
        ),
      ],
    },
    {
      id: "servizi-esterni",
      title: "Betalingen en externe diensten",
      blocks: [
        p(
          "De betaling gebeurt op de pagina van Stripe, buiten onze site: daar gebruikt Stripe zijn eigen cookies, ook om fraude te voorkomen, volgens zijn cookiebeleid. Ook de links naar WhatsApp en naar de websites van de vervoerders openen externe diensten die hun eigen beleid toepassen.",
        ),
      ],
    },
    {
      id: "consenso",
      title: "Waarom we geen banner tonen",
      blocks: [
        p(
          "Volgens artikel 5, lid 3, van Richtlijn 2002/58/EG (de \"e-privacyrichtlijn\"), omgezet in de nationale wetgeving van de lidstaten van de Europese Unie, is voor het opslaan van informatie op je toestel toestemming nodig, behalve wanneer dat strikt noodzakelijk is om de dienst te leveren die je hebt gevraagd. De hierboven beschreven technische cookies en vergelijkbare technologieën vallen onder deze uitzondering: voor hen volstaat dit beleid.",
        ),
        p(
          "Dat bevestigen ook de richtsnoeren van de gegevensbeschermingsautoriteiten, bijvoorbeeld die van de Belgische Gegevensbeschermingsautoriteit / Autorité de protection des données over cookies en de richtsnoeren van de Italiaanse Garante per la protezione dei dati personali over cookies en andere trackingtools (beslissing van 10 juni 2021).",
        ),
        p(
          "Daarom toont de site geen toestemmingsbanner. Als we in de toekomst cookies invoeren die niet strikt noodzakelijk zijn, vragen we eerst je toestemming.",
        ),
      ],
    },
    {
      id: "gestire",
      title: "Cookies beheren of verwijderen",
      blocks: [
        p(
          "Je kunt cookies en sitegegevens bekijken en verwijderen in de instellingen van je browser, meestal onder Privacy of Geschiedenis (bijvoorbeeld in Chrome, Safari, Firefox of Edge). Je kunt ze ook blokkeren, maar zonder de taalcookie vraagt de site je opnieuw welke taal je verkiest.",
        ),
        p(
          "Voor de verwerking van persoonsgegevens kun je het ",
          link("Privacybeleid", legalRoutes.privacy),
          " raadplegen. Voor vragen schrijf je ons ",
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
      title: "Verkoper",
      blocks: [p(`De producten op de site ${ctx.shopName} worden verkocht door:`), sellerIdentity(ctx, sellerLabels, placeholder)],
    },
    {
      id: "ambito",
      title: "Toepassingsgebied",
      blocks: [
        p(
          "Deze voorwaarden regelen de aankopen die op de site worden gedaan door klanten uit de Europese Unie en uit de andere landen waarnaar we verzenden. Door een bestelling te plaatsen verklaar je dat je ze hebt gelezen en aanvaard.",
        ),
        p(
          "Als je als consument koopt, geniet je in elk geval de bescherming van het recht van de Europese Unie, met name van Richtlijn 2011/83/EU betreffende consumentenrechten en Richtlijn (EU) 2019/771 betreffende de verkoop van goederen, zoals omgezet in de nationale wetgeving (bijvoorbeeld het Wetboek van economisch recht in België en de Codice del Consumo, wetsbesluit 206/2005, in Italië). Deze voorwaarden beperken die bescherming niet.",
        ),
        p(
          "Deze voorwaarden zijn opgesteld in het Frans en vertaald in de andere talen van de site. Bij verschillen tussen de versies heeft de Franse tekst voorrang, onverminderd de dwingende regels ter bescherming van consumenten.",
        ),
      ],
    },
    {
      id: "prodotti",
      title: "Producten",
      blocks: [
        p(
          "We verkopen decoratieve borden en andere cadeauartikelen. Afmetingen, materiaal, prijs en beschikbaarheid staan op de pagina van elk product. De afbeeldingen zijn representatief: kleuren en details kunnen licht verschillen afhankelijk van het scherm.",
        ),
      ],
    },
    {
      id: "prezzi",
      title: "Prijzen en btw",
      blocks: [
        p(
          "De prijzen zijn in euro en zijn eindprijzen voor de consument: ze bevatten de btw, indien verschuldigd, volgens het belastingstelsel van de verkoper. Voor verkopen op afstand aan consumenten in andere landen van de Europese Unie kan de btw worden toegepast via het éénloketsysteem (OSS, One-Stop Shop), zonder extra kosten voor jou.",
        ),
        p(
          "Het te betalen totaal is de prijs van de producten plus de post \"Verzending en behandeling\", die afhangt van het land van verzending en het gewicht van het pakket en die op de betaalpagina wordt getoond vóór de bevestiging. Er zijn geen andere kosten die je aan ons moet betalen.",
        ),
        ...(ctx.shipping.world.length ? [customsNotice] : []),
      ],
    },
    {
      id: "ordine",
      title: "Bestelling en sluiting van de overeenkomst",
      blocks: [
        p(
          "Om te bestellen voeg je de producten toe aan het winkelmandje, kies je het land van verzending en ga je verder naar de betaling. Op de pagina van Stripe vul je je contactgegevens, het verzendadres en de betaalgegevens in en controleer je het overzicht voordat je bevestigt.",
        ),
        p(
          "De overeenkomst is gesloten wanneer de betaling is bevestigd. Daarna ontvang je een bestelnummer in de vorm ",
          code("PL-XXXXXX"),
          ": bewaar het, je hebt het nodig om de zending te volgen en voor elk verzoek.",
        ),
        p(
          "Als een betaald product door een uitzonderlijke fout niet beschikbaar zou zijn, nemen we contact met je op en betalen we het overeenkomstige bedrag volledig terug.",
        ),
      ],
    },
    {
      id: "pagamento",
      title: "Betaling",
      blocks: [
        p(
          "De betaling gebeurt online via Stripe met een krediet- of debetkaart of met de andere methoden die Stripe op de betaalpagina aanbiedt. Het bedrag wordt aangerekend op het moment van de bestelling. We ontvangen en bewaren je kaartgegevens niet.",
        ),
      ],
    },
    {
      id: "consegna",
      title: "Verzending en levering",
      blocks: [
        p(
          "Verzendzones, termijnen en tracking worden beschreven op de pagina ",
          link("Verzending en retouren", legalRoutes.shipping),
          ". Tenzij anders overeengekomen, leveren we de producten zonder onnodige vertraging en in elk geval binnen 30 dagen na het sluiten van de overeenkomst (art. 18 van Richtlijn 2011/83/EU).",
        ),
        p(
          "Het risico van verlies of beschadiging van de producten gaat op jou over wanneer jij, of een door jou aangewezen derde die niet de vervoerder is, de producten fysiek in bezit neemt (art. 20 van Richtlijn 2011/83/EU).",
        ),
      ],
    },
    {
      id: "recesso",
      title: "Herroepingsrecht",
      blocks: [
        p(
          "Als je consument bent, kun je de overeenkomst zonder opgave van redenen herroepen binnen 14 dagen na de dag waarop jij, of een door jou aangewezen derde die niet de vervoerder is, de producten ontvangt; als de producten van één bestelling afzonderlijk worden geleverd, loopt de termijn vanaf de ontvangst van het laatste product (art. 9 en volgende van Richtlijn 2011/83/EU).",
        ),
        h3("Hoe je het uitoefent"),
        p(
          "Stuur ons een ondubbelzinnige verklaring ",
          ...contactChannels(ctx),
          ", met vermelding van het bestelnummer en de producten die je wilt terugsturen. Je kunt het modelformulier voor herroeping hieronder gebruiken, maar dat is niet verplicht. Het volstaat dat je bericht vóór het verstrijken van de termijn van 14 dagen wordt verstuurd.",
        ),
        h3("Terugzending van de producten"),
        p(
          "We laten je weten naar welk adres je de producten moet sturen; stuur ze zonder onnodige vertraging terug en in elk geval binnen 14 dagen na je herroepingsbericht. De rechtstreekse kosten van terugzending zijn voor jouw rekening, tenzij het product defect is of verschilt van wat je hebt besteld.",
        ),
        p(
          "De producten moeten intact en goed verpakt worden teruggestuurd. Je bent alleen aansprakelijk voor de waardevermindering die het gevolg is van een behandeling die verder gaat dan nodig is om de aard, de kenmerken en de werking ervan vast te stellen (art. 14 van Richtlijn 2011/83/EU).",
        ),
        h3("Terugbetaling"),
        p(
          "We betalen alle ontvangen betalingen terug, inclusief de oorspronkelijke standaardleveringskosten, zonder onnodige vertraging en in elk geval binnen 14 dagen na de dag waarop we je herroepingsbericht ontvangen, met hetzelfde betaalmiddel als voor de aankoop en zonder kosten voor jou. We mogen wachten met terugbetalen tot we de producten hebben ontvangen of tot je hebt aangetoond dat je ze hebt teruggezonden, naargelang welk tijdstip eerst valt (art. 13 van Richtlijn 2011/83/EU).",
        ),
        ...withdrawalForm(ctx),
      ],
    },
    {
      id: "garanzia",
      title: "Wettelijke conformiteitsgarantie",
      blocks: [
        p(
          "Alle producten vallen onder de wettelijke conformiteitsgarantie van Richtlijn (EU) 2019/771, zoals omgezet in het toepasselijke nationale recht (in Italië bijvoorbeeld de artikelen 128 en volgende van de Codice del Consumo). De verkoper is aansprakelijk voor elk conformiteitsgebrek dat bestaat op het moment van de levering en dat zich binnen ten minste twee jaar na de levering manifesteert; de wet van je land kan een langere termijn bepalen. Gebreken die zich binnen een jaar na de levering manifesteren, worden vermoed al te hebben bestaan op het moment van de levering, behoudens tegenbewijs.",
        ),
        p(
          "Bij een gebrek kun je kosteloos herstel of vervanging van het product vragen en, in de gevallen die de wet bepaalt, een prijsvermindering of de ontbinding van de overeenkomst. Schrijf ons ",
          ...contactChannels(ctx),
          " met het bestelnummer, een korte beschrijving en enkele foto's van het probleem.",
        ),
      ],
    },
    {
      id: "reclami",
      title: "Klachten en geschillenbeslechting",
      blocks: [
        p("Voor elke klacht schrijf je ons ", ...contactChannels(ctx), ": we zoeken zo snel mogelijk een oplossing."),
        p(
          "Als we geen akkoord bereiken, kun je je wenden tot een instantie voor alternatieve geschillenbeslechting (ADR) die erkend is in jouw land of in dat van de verkoper. Bijvoorbeeld:",
        ),
        list(
          [
            strong("België"),
            ": Consumentenombudsdienst / Service de Médiation pour le Consommateur (",
            link("www.consumentenombudsdienst.be", "https://www.consumentenombudsdienst.be"),
            ");",
          ],
          [
            strong("Italië"),
            ": de ADR-instanties die zijn opgenomen in de lijst van het ministerie van Ondernemingen en Made in Italy (MIMIT).",
          ],
        ),
        p(
          "Voor geschillen met een verkoper uit een ander land van de Europese Unie kun je ook gratis hulp vragen aan het netwerk van Europese Consumentencentra (ECC-Net), dat in elke lidstaat aanwezig is. Je recht om naar de rechter te stappen blijft onverminderd bestaan.",
        ),
        p(
          "Het Europese platform voor onlinegeschillenbeslechting (ODR) is op 20 juli 2025 gesloten op grond van Verordening (EU) 2024/3228 en is niet langer beschikbaar.",
        ),
      ],
    },
    {
      id: "legge",
      title: "Toepasselijk recht en bevoegde rechter",
      blocks: [
        p(
          "Op de overeenkomst is het Belgische recht van toepassing, het recht van het land van de verkoper. Als je consument bent, ontneemt deze keuze je op grond van artikel 6 van Verordening (EG) nr. 593/2008 (\"Rome I\") niet de bescherming die je geniet op grond van de gunstigere dwingende bepalingen van het recht van het land waar je je gewone verblijfplaats hebt.",
        ),
        p(
          "Voor geschillen met consumenten met woonplaats in de Europese Unie geldt artikel 18 van Verordening (EU) nr. 1215/2012 (\"Brussel I bis\"): je kunt een vordering instellen bij de gerechten van de lidstaat waar je woont of bij die van de lidstaat van de verkoper, terwijl de verkoper alleen een vordering tegen jou kan instellen bij de gerechten van de lidstaat waar je woont.",
        ),
      ],
    },
  ];
}

function shipping(ctx: LegalContext): LegalSection[] {
  const zones: LegalInline[][] = [];
  if (ctx.shipping.home) zones.push([strong(ctx.shipping.home)]);
  if (ctx.shipping.foreign.length) zones.push([strong("Buitenland"), `: ${ctx.joinList(ctx.shipping.foreign)}.`]);
  if (ctx.shipping.world.length) zones.push([strong("Rest van de wereld"), `: ${ctx.joinList(ctx.shipping.world)}.`]);

  return [
    {
      id: "zone",
      title: "Waar we naartoe verzenden",
      blocks: [
        ...(zones.length
          ? [p("Momenteel verzenden we naar deze zones:"), { kind: "list", items: zones } satisfies LegalBlock]
          : [p("De verzendzones worden nog vastgelegd. Schrijf ons ", ...contactChannels(ctx), " om te weten of we naar jouw land kunnen verzenden.")]),
        p("Het land van verzending kies je in het winkelmandje, voordat je naar de betaling gaat."),
      ],
    },
    {
      id: "costi",
      title: "Verzendkosten",
      blocks: [
        p(
          "De kosten hangen af van het land van bestemming en het gewicht van het pakket (dus van hoeveel en welke artikelen je bestelt) en worden op de betaalpagina getoond als \"Verzending en behandeling\", voordat je de bestelling bevestigt. Bestellingen die te groot zijn voor één pakket spreken we af via WhatsApp.",
        ),
        ...(ctx.shipping.world.length ? [customsNotice] : []),
      ],
    },
    {
      id: "tempi",
      title: "Voorbereidings- en levertijden",
      blocks: [
        p(
          "Meestal maken we het pakket klaar en geven we het aan de vervoerder binnen 2 tot 5 werkdagen na de betaling. Dat is een richtwaarde: in drukke periodes kan het enkele dagen langer duren.",
        ),
        p(
          `We verzenden met Mondial Relay. Alleen als verzending met Mondial Relay niet mogelijk is, doen we een beroep op een andere vervoerder (${otherCarriers(ctx)}). Daar komt de levertijd van de vervoerder bij, die afhangt van de bestemming. Tenzij anders overeengekomen, vindt de levering in elk geval plaats binnen 30 dagen na het sluiten van de overeenkomst (art. 18 van Richtlijn 2011/83/EU).`,
        ),
      ],
    },
    {
      id: "tracciamento",
      title: "Verzendbericht en tracking",
      blocks: [
        p("Wanneer het pakket vertrekt, laten we het je weten via WhatsApp of per e-mail, met de naam van de vervoerder en de trackingcode."),
        p(
          "Je kunt de status van je bestelling op elk moment controleren op de pagina ",
          link("Bestelling volgen", "/traccia-ordine"),
          " door het bestelnummer (in de vorm ",
          code("PL-XXXXXX"),
          ") en het voor de betaling gebruikte e-mailadres in te voeren.",
        ),
      ],
    },
    {
      id: "danni",
      title: "Beschadigd of onvolledig pakket",
      blocks: [
        p(
          "Controleer bij de levering of de verpakking intact is. Als ze zichtbaar beschadigd is, aanvaard het pakket dan indien mogelijk \"onder voorbehoud\" en meld dat aan de vervoerder.",
        ),
        p(
          "Als het product beschadigd aankomt of niet overeenkomt met de bestelling, vragen we je ons indien mogelijk binnen 48 uur na de levering te schrijven ",
          ...contactChannels(ctx),
          ", met het bestelnummer en enkele foto's van het pakket en het product: zo kunnen we het sneller met de vervoerder oplossen. We stellen je een vervanging of een terugbetaling voor. Dit verzoek beperkt op geen enkele manier de ",
          link("wettelijke conformiteitsgarantie", `${legalRoutes.sales}#garanzia`),
          ".",
        ),
      ],
    },
    {
      id: "resi",
      title: "Retouren en herroepingsrecht",
      blocks: [
        p(
          "Als je consument bent, heb je 14 dagen na de levering om de overeenkomst zonder opgave van redenen te herroepen, zoals bepaald door Richtlijn 2011/83/EU. Om te herroepen schrijf je ons met het bestelnummer: we laten je weten hoe je de retour verstuurt. De retourkosten zijn voor jouw rekening, behalve bij defecte producten of producten die niet overeenkomen met de bestelling.",
        ),
        p(
          "De terugbetaling, inclusief de oorspronkelijke standaardleveringskosten, gebeurt binnen 14 dagen na je herroepingsbericht, met hetzelfde betaalmiddel; we mogen wachten tot we de producten of het bewijs van verzending hebben ontvangen. Alle details, ook het modelformulier voor herroeping, staan in de ",
          link("Verkoopvoorwaarden", `${legalRoutes.sales}#recesso`),
          ".",
        ),
      ],
    },
  ];
}

export const legalNl: LegalDocuments = { privacy, cookie, sales, shipping };

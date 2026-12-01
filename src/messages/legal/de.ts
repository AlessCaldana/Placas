// Texte der rechtlichen Seiten auf Deutsch (Übersetzung des französischen Textes,
// der rechtlich verbindlich ist).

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

const placeholder = "[Angabe wird eingetragen]";

const sellerLabels = {
  holder: "Inhaber",
  address: "Sitz",
  vat: "USt-IdNr.",
  taxCode: "Steuernummer",
  rea: "REA-Nummer",
  pec: "PEC (zertifizierte E-Mail)",
  email: "E-Mail",
  whatsapp: "WhatsApp",
};

/** "per E-Mail an … oder über WhatsApp unter …" */
function contactChannels(ctx: LegalContext): LegalInline[] {
  const channels: LegalInline[] = ["per E-Mail an ", emailRef(ctx, placeholder)];
  if (ctx.whatsapp) channels.push(" oder über WhatsApp unter ", link(ctx.whatsapp.label, ctx.whatsapp.href));
  return channels;
}

const otherCarriers = (ctx: LegalContext) => ctx.joinOr(fallbackCarriers);

/** Muster-Widerrufsformular (Anhang I Teil B der Richtlinie 2011/83/EU). */
function withdrawalForm(ctx: LegalContext): LegalBlock[] {
  return [
    h3("Muster-Widerrufsformular"),
    p("(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)"),
    list(
      `An: ${withdrawalRecipient(ctx, placeholder)}`,
      "Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren: …",
      "Bestellt am (*) / erhalten am (*): …",
      "Bestellnummer: …",
      "Name des/der Verbraucher(s): …",
      "Anschrift des/der Verbraucher(s): …",
      "Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier): …",
      "Datum: …",
    ),
    p("(*) Unzutreffendes streichen."),
  ];
}

const customsNotice = p(
  "Bei Sendungen außerhalb der Europäischen Union kann das Bestimmungsland Zölle, Einfuhrabgaben (zum Beispiel die örtliche Mehrwertsteuer) und Verzollungsgebühren erheben: Diese trägt der Empfänger, sie sind nicht im Preis enthalten.",
);

function privacy(ctx: LegalContext): LegalSection[] {
  return [
    {
      id: "titolare",
      title: "Verantwortlicher",
      blocks: [
        p(
          `Diese Erklärung wird gemäß Art. 13 und 14 der Verordnung (EU) 2016/679 zum Schutz personenbezogener Daten („DSGVO“), die in der gesamten Europäischen Union gilt, den Besuchern der Website ${ctx.shopName} und allen, die dort einkaufen, zur Verfügung gestellt. Verantwortlicher für die Verarbeitung personenbezogener Daten ist:`,
        ),
        sellerIdentity(ctx, sellerLabels, placeholder),
        p("Bei Fragen zur Verarbeitung deiner Daten kannst du uns schreiben, ", ...contactChannels(ctx), "."),
      ],
    },
    {
      id: "dati-trattati",
      title: "Welche Daten wir verarbeiten",
      blocks: [
        h3("Bestelldaten"),
        p(
          "Beim Kauf erfolgt die Zahlung auf der sicheren Seite von Stripe Checkout, die folgende Daten erhebt und an uns übermittelt: Vor- und Nachname, E-Mail-Adresse, Telefonnummer und Lieferadresse. Außerdem speichern wir die Bestelldaten: Bestellnummer, Produkte und Mengen, Beträge, Lieferland, die auf der Website gewählte Sprache und nach dem Versand den Versanddienstleister und die Sendungsnummer.",
        ),
        p(
          "Die Daten deiner Karte oder anderer Zahlungsmittel verarbeitet Stripe direkt: Wir erhalten und speichern sie nicht.",
        ),
        h3("Produktbewertungen"),
        p(
          "Nach einem Kauf kannst du eine Bewertung mit Vor- und Nachname, einer Sternebewertung und einem Kommentar abgeben, die mit deiner Bestellung verknüpft ist. Bewertungen werden erst nach unserer Freigabe veröffentlicht, und auf der Website erscheinen nur der Vorname und der Anfangsbuchstabe des Nachnamens zusammen mit den Sternen und dem Kommentar.",
        ),
        h3("Nachrichten, die du uns sendest"),
        p(
          "Wenn du uns per E-Mail oder über WhatsApp kontaktierst, verarbeiten wir deine E-Mail-Adresse oder Telefonnummer und den Inhalt der Nachrichten, um dir zu antworten.",
        ),
        h3("Technische Daten"),
        p(
          "Um zu funktionieren und sich vor Missbrauch zu schützen, verarbeitet die Website ein Minimum an technischen Daten: die IP-Adresse, die nur vorübergehend genutzt wird, um wiederholte Versuche zu begrenzen (zum Beispiel bei der Suche nach einer Bestellung), sowie die Nutzungsdaten, die die Systeme des Hosting-Anbieters aufzeichnen. Die Aufrufe der Produkte werden anonym gezählt. Wir verwenden keine Profiling-Cookies und keine Analysetools: Einzelheiten findest du in der ",
          link("Cookie-Richtlinie", legalRoutes.cookie),
          ".",
        ),
      ],
    },
    {
      id: "finalita",
      title: "Zwecke und Rechtsgrundlagen",
      blocks: [
        list(
          [
            strong("Abwicklung der Bestellung"),
            ": Zahlung entgegennehmen, Produkte vorbereiten und versenden, dir die Versandbenachrichtigung über WhatsApp oder per E-Mail senden, dir die Sendungsverfolgung ermöglichen und Widerruf, Rücksendungen und Gewährleistung abwickeln. Rechtsgrundlage: Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO).",
          ],
          [
            strong("Erfüllung gesetzlicher Pflichten"),
            ", insbesondere buchhalterischer und steuerlicher Pflichten. Rechtsgrundlage: rechtliche Verpflichtung (Art. 6 Abs. 1 lit. c DSGVO).",
          ],
          [
            strong("Beantwortung deiner Anfragen"),
            " per E-Mail oder WhatsApp. Rechtsgrundlage: vorvertragliche Maßnahmen oder Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO).",
          ],
          [
            strong("Veröffentlichung deiner Bewertung"),
            " auf der Website. Rechtsgrundlage: deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO), die du jederzeit widerrufen kannst.",
          ],
          [
            strong("Sicherheit der Website"),
            " und Verhinderung von Missbrauch und Betrug. Rechtsgrundlage: berechtigtes Interesse des Verantwortlichen (Art. 6 Abs. 1 lit. f DSGVO).",
          ],
        ),
        p("Wir treffen keine ausschließlich auf automatisierter Verarbeitung beruhenden Entscheidungen und betreiben kein Profiling."),
      ],
    },
    {
      id: "conferimento",
      title: "Pflicht zur Bereitstellung der Daten",
      blocks: [
        p(
          "Die bei der Zahlung abgefragten Daten sind erforderlich, um die Bestellung abzuschließen und zu liefern: Ohne sie ist kein Kauf möglich. Eine Bewertung abzugeben ist freiwillig.",
        ),
      ],
    },
    {
      id: "destinatari",
      title: "An wen wir Daten weitergeben",
      blocks: [
        p("Die Daten werden vom Verantwortlichen verarbeitet und können ausschließlich zu den genannten Zwecken weitergegeben werden an:"),
        list(
          [
            strong("Stripe Payments Europe, Ltd."),
            " (Irland), das die Zahlungen als eigenständig Verantwortlicher nach seiner eigenen Datenschutzerklärung abwickelt;",
          ],
          [
            strong("Versanddienstleister"),
            `, um das Paket zuzustellen (in der Regel Mondial Relay; wenn der Versand mit Mondial Relay nicht möglich ist, ein anderer Versanddienstleister wie ${otherCarriers(ctx)}), die Name, Adresse und bei Bedarf Telefonnummer und E-Mail-Adresse erhalten;`,
          ],
          [
            strong("Hosting- und IT-Dienstleister"),
            ", die die Website und die Datenbank hosten, als Auftragsverarbeiter;",
          ],
          "Berater und Behörden, wenn das Gesetz es vorsieht (zum Beispiel für buchhalterische und steuerliche Pflichten).",
        ),
        p("Die Daten werden weder verkauft noch veröffentlicht, mit Ausnahme der oben beschriebenen Veröffentlichung von Bewertungen."),
      ],
    },
    {
      id: "trasferimenti",
      title: "Übermittlungen außerhalb der Europäischen Union",
      blocks: [
        p(
          "Stripe kann einige Daten auch in den Vereinigten Staaten oder in anderen Ländern außerhalb des Europäischen Wirtschaftsraums verarbeiten. In diesen Fällen erfolgt die Übermittlung mit den geeigneten Garantien nach Art. 44 ff. DSGVO, etwa dem Angemessenheitsbeschluss EU-USA (EU-U.S. Data Privacy Framework) oder den von der Europäischen Kommission genehmigten Standardvertragsklauseln. Dasselbe gilt für die Versanddienstleister, wenn wir in Länder außerhalb der Europäischen Union versenden.",
        ),
      ],
    },
    {
      id: "conservazione",
      title: "Wie lange wir Daten speichern",
      blocks: [
        list(
          [
            strong("Bestelldaten"),
            ": für die nach den geltenden steuer- und handelsrechtlichen Vorschriften vorgeschriebene Dauer (in der Regel bis zu 10 Jahre nach Abschluss der Bestellung).",
          ],
          [strong("Bewertungen"), ": bis sie gelöscht werden oder bis du deine Einwilligung zur Veröffentlichung widerrufst."],
          [strong("Nachrichten"), ": so lange, wie es für die Bearbeitung der Anfrage und einer etwaigen zugehörigen Bestellung nötig ist."],
          [strong("Technische Daten"), ": so lange, wie es für die Sicherheit der Website unbedingt erforderlich ist."],
        ),
      ],
    },
    {
      id: "diritti",
      title: "Deine Rechte",
      blocks: [
        p("Nach Art. 15–22 DSGVO kannst du jederzeit Folgendes verlangen:"),
        list(
          "Auskunft über deine Daten und eine Kopie davon;",
          "Berichtigung unrichtiger oder unvollständiger Daten;",
          "Löschung deiner Daten, mit Ausnahme der Daten, die wir gesetzlich aufbewahren müssen;",
          "Einschränkung der Verarbeitung;",
          "Übertragbarkeit der Daten, die du uns bereitgestellt hast;",
          "Widerspruch gegen die Verarbeitung auf Grundlage des berechtigten Interesses;",
          "Widerruf deiner Einwilligung (zum Beispiel zur Veröffentlichung deiner Bewertung), ohne dass dies die bereits erfolgte Verarbeitung berührt.",
        ),
        p(
          "Um sie auszuüben, schreib uns ",
          ...contactChannels(ctx),
          ...(ctx.pecEmail ? [" oder per PEC an ", link(ctx.pecEmail, `mailto:${ctx.pecEmail}`)] : []),
          " und gib die Bestellnummer an, wenn die Anfrage einen Kauf betrifft. Wir antworten innerhalb eines Monats (Art. 12 DSGVO).",
        ),
      ],
    },
    {
      id: "reclamo",
      title: "Beschwerde bei einer Aufsichtsbehörde",
      blocks: [
        p(
          "Wenn du der Ansicht bist, dass die Verarbeitung deiner Daten gegen die DSGVO verstößt, hast du das Recht, bei einer Datenschutz-Aufsichtsbehörde Beschwerde einzulegen, insbesondere in dem Mitgliedstaat deines gewöhnlichen Aufenthalts, deines Arbeitsplatzes oder des Orts des mutmaßlichen Verstoßes (Art. 77 DSGVO). Zum Beispiel:",
        ),
        list(
          [
            strong("Belgien"),
            ": Autorité de protection des données / Gegevensbeschermingsautoriteit (",
            link("www.autoriteprotectiondonnees.be", "https://www.autoriteprotectiondonnees.be"),
            ");",
          ],
          [
            strong("Italien"),
            ": Garante per la protezione dei dati personali (",
            link("www.garanteprivacy.it", "https://www.garanteprivacy.it"),
            ").",
          ],
        ),
        p(
          "Die Liste der Aufsichtsbehörden der anderen Länder der Europäischen Union veröffentlicht der Europäische Datenschutzausschuss (",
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
          "Wenn du uns über WhatsApp schreibst oder wir dir dort die Versandbenachrichtigung senden, laufen die Nachrichten auch über den Dienst WhatsApp der WhatsApp Ireland Limited (Meta-Gruppe), die sie nach ihrer eigenen Datenschutzerklärung verarbeitet. Wenn du möchtest, kannst du uns auch per E-Mail kontaktieren.",
        ),
      ],
    },
    {
      id: "modifiche",
      title: "Änderungen dieser Erklärung",
      blocks: [
        p(
          "Wir können diese Erklärung aktualisieren, zum Beispiel wenn sich die Dienste der Website ändern. Das Datum der letzten Aktualisierung steht oben auf der Seite.",
        ),
      ],
    },
  ];
}

function cookie(ctx: LegalContext): LegalSection[] {
  return [
    {
      id: "cosa-sono",
      title: "Was Cookies sind",
      blocks: [
        p(
          "Cookies sind kleine Textdateien, die eine Website im Browser speichert, um bestimmte Informationen von einem Besuch zum nächsten zu behalten. Ähnliche Technologien, wie der lokale Speicher des Browsers (localStorage und sessionStorage), funktionieren auf vergleichbare Weise.",
        ),
        p(`Diese Seite beschreibt die Cookies und ähnlichen Technologien, die die Website ${ctx.shopName} verwendet, betrieben von ${ctx.holder}.`),
      ],
    },
    {
      id: "cookie-usati",
      title: "Cookies, die wir verwenden",
      blocks: [
        p("Die Website verwendet ausschließlich technische Cookies, die für ihren Betrieb unbedingt erforderlich sind:"),
        list(
          [
            code("placa_locale"),
            ": merkt sich die Sprache, die du gewählt hast, damit wir sie nicht bei jedem Besuch erneut abfragen. Dauer: 1 Jahr.",
          ],
          [
            code("placa_admin_session"),
            ": hält die Anmeldung im Verwaltungsbereich des Shops aufrecht. Es wird nur für befugtes Personal gesetzt, das sich anmeldet, nie für Besucher. Dauer: 12 Stunden.",
          ],
        ),
        p("Die Website verwendet keine Profiling-Cookies, keine Analyse-Cookies und keine Cookies von Drittanbietern."),
      ],
    },
    {
      id: "tecnologie-simili",
      title: "Lokaler Speicher des Browsers",
      blocks: [
        list(
          [
            code("placa-product-view:…"),
            " (sessionStorage): verhindert, dass der Aufruf desselben Produkts während deines Besuchs mehrfach gezählt wird. Enthält keine personenbezogenen Daten und wird beim Schließen des Tabs gelöscht.",
          ],
          [
            code("placa_product_options_v2"),
            " (localStorage): wird nur im Verwaltungsbereich verwendet, um die im Produktformular vorgeschlagenen Maße und Preise zu speichern.",
          ],
        ),
      ],
    },
    {
      id: "servizi-esterni",
      title: "Zahlungen und externe Dienste",
      blocks: [
        p(
          "Die Zahlung erfolgt auf der Seite von Stripe, außerhalb unserer Website: Dort verwendet Stripe eigene Cookies, auch zur Betrugsvermeidung, gemäß seiner Cookie-Richtlinie. Ebenso öffnen die Links zu WhatsApp und zu den Websites der Versanddienstleister externe Dienste, die ihre eigenen Richtlinien anwenden.",
        ),
      ],
    },
    {
      id: "consenso",
      title: "Warum wir kein Banner anzeigen",
      blocks: [
        p(
          "Nach Art. 5 Abs. 3 der Richtlinie 2002/58/EG („ePrivacy-Richtlinie“), umgesetzt in den nationalen Gesetzen der Mitgliedstaaten der Europäischen Union, erfordert das Speichern von Informationen auf deinem Gerät deine Einwilligung, außer wenn es unbedingt erforderlich ist, um den von dir gewünschten Dienst bereitzustellen. Die oben beschriebenen technischen Cookies und ähnlichen Technologien fallen unter diese Ausnahme: Für sie genügt diese Richtlinie.",
        ),
        p(
          "Das bestätigen auch die Leitlinien der Datenschutzbehörden, zum Beispiel die der belgischen Autorité de protection des données / Gegevensbeschermingsautoriteit zu Cookies und die Leitlinien der italienischen Garante per la protezione dei dati personali zu Cookies und anderen Tracking-Instrumenten (Beschluss vom 10. Juni 2021).",
        ),
        p(
          "Deshalb zeigt die Website kein Einwilligungsbanner an. Sollten wir künftig Cookies einführen, die nicht unbedingt erforderlich sind, bitten wir dich vorher um deine Einwilligung.",
        ),
      ],
    },
    {
      id: "gestire",
      title: "Cookies verwalten oder löschen",
      blocks: [
        p(
          "Du kannst Cookies und Websitedaten in den Einstellungen deines Browsers einsehen und löschen, meist im Bereich Datenschutz oder Verlauf (zum Beispiel in Chrome, Safari, Firefox oder Edge). Du kannst sie auch blockieren, aber ohne das Sprach-Cookie fragt dich die Website erneut, welche Sprache du bevorzugst.",
        ),
        p(
          "Zur Verarbeitung personenbezogener Daten siehe die ",
          link("Datenschutzerklärung", legalRoutes.privacy),
          ". Bei Fragen schreib uns ",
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
      title: "Verkäufer",
      blocks: [p(`Die auf der Website ${ctx.shopName} angebotenen Produkte werden verkauft von:`), sellerIdentity(ctx, sellerLabels, placeholder)],
    },
    {
      id: "ambito",
      title: "Geltungsbereich",
      blocks: [
        p(
          "Diese Bedingungen regeln die Käufe, die Kunden aus der Europäischen Union und aus den anderen Ländern, in die wir liefern, auf der Website tätigen. Mit deiner Bestellung bestätigst du, dass du sie gelesen und akzeptiert hast.",
        ),
        p(
          "Wenn du als Verbraucher kaufst, stehen dir in jedem Fall die Schutzrechte des Rechts der Europäischen Union zu, insbesondere aus der Richtlinie 2011/83/EU über die Rechte der Verbraucher und der Richtlinie (EU) 2019/771 über den Warenkauf, wie sie in nationales Recht umgesetzt wurden (zum Beispiel der Code de droit économique in Belgien und der Codice del Consumo, Gesetzesdekret 206/2005, in Italien). Diese Bedingungen schränken diese Rechte nicht ein.",
        ),
        p(
          "Diese Bedingungen sind auf Französisch verfasst und in die anderen Sprachen der Website übersetzt. Bei Abweichungen zwischen den Fassungen ist der französische Text maßgeblich, unbeschadet der zwingenden Vorschriften zum Schutz der Verbraucher.",
        ),
      ],
    },
    {
      id: "prodotti",
      title: "Produkte",
      blocks: [
        p(
          "Wir verkaufen Dekoschilder und andere Geschenkartikel. Maße, Material, Preis und Verfügbarkeit sind auf der Seite jedes Produkts angegeben. Die Bilder sind beispielhaft: Farben und Details können je nach Bildschirm leicht abweichen.",
        ),
      ],
    },
    {
      id: "prezzi",
      title: "Preise und Mehrwertsteuer",
      blocks: [
        p(
          "Die Preise sind in Euro angegeben und sind Endpreise für Verbraucher: Sie enthalten die Mehrwertsteuer, soweit sie anfällt, nach der steuerlichen Regelung des Verkäufers. Bei Fernverkäufen an Verbraucher in anderen Ländern der Europäischen Union kann die Mehrwertsteuer über die einzige Anlaufstelle (OSS, One-Stop-Shop) erhoben werden, ohne zusätzliche Kosten für dich.",
        ),
        p(
          "Der zu zahlende Gesamtbetrag setzt sich aus dem Preis der Produkte und dem Posten „Versand und Bearbeitung“ zusammen, der vom Lieferland und vom Gewicht des Pakets abhängt und auf der Zahlungsseite vor der Bestätigung angezeigt wird. Weitere Kosten an uns fallen nicht an.",
        ),
        ...(ctx.shipping.world.length ? [customsNotice] : []),
      ],
    },
    {
      id: "ordine",
      title: "Bestellung und Vertragsschluss",
      blocks: [
        p(
          "Um zu bestellen, lege die Produkte in den Warenkorb, wähle das Lieferland und gehe zur Zahlung weiter. Auf der Seite von Stripe gibst du deine Kontaktdaten, die Lieferadresse und die Zahlungsdaten ein und prüfst die Zusammenfassung, bevor du bestätigst.",
        ),
        p(
          "Der Vertrag kommt zustande, wenn die Zahlung bestätigt wird. Am Ende erhältst du eine Bestellnummer im Format ",
          code("PL-XXXXXX"),
          ": Bewahre sie auf, du brauchst sie für die Sendungsverfolgung und für jede Anfrage.",
        ),
        p(
          "Sollte ein bezahltes Produkt aufgrund eines außergewöhnlichen Fehlers nicht verfügbar sein, kontaktieren wir dich und erstatten dir den entsprechenden Betrag vollständig.",
        ),
      ],
    },
    {
      id: "pagamento",
      title: "Zahlung",
      blocks: [
        p(
          "Die Zahlung erfolgt online über Stripe per Kredit- oder Debitkarte oder mit den anderen Zahlungsarten, die Stripe auf der Zahlungsseite anbietet. Der Betrag wird zum Zeitpunkt der Bestellung belastet. Wir erhalten und speichern deine Kartendaten nicht.",
        ),
      ],
    },
    {
      id: "consegna",
      title: "Versand und Lieferung",
      blocks: [
        p(
          "Liefergebiete, Lieferzeiten und Sendungsverfolgung sind auf der Seite ",
          link("Versand und Rücksendungen", legalRoutes.shipping),
          " beschrieben. Sofern nichts anderes vereinbart ist, liefern wir die Produkte unverzüglich und spätestens innerhalb von 30 Tagen nach Vertragsschluss (Art. 18 der Richtlinie 2011/83/EU).",
        ),
        p(
          "Die Gefahr des Verlusts oder der Beschädigung der Produkte geht auf dich über, sobald du oder ein von dir benannter Dritter, der nicht der Beförderer ist, die Produkte in Besitz genommen hat (Art. 20 der Richtlinie 2011/83/EU).",
        ),
      ],
    },
    {
      id: "recesso",
      title: "Widerrufsrecht",
      blocks: [
        p(
          "Wenn du Verbraucher bist, kannst du den Vertrag binnen 14 Tagen ohne Angabe von Gründen widerrufen, gerechnet ab dem Tag, an dem du oder ein von dir benannter Dritter, der nicht der Beförderer ist, die Produkte erhalten hast; werden die Produkte einer Bestellung getrennt geliefert, beginnt die Frist mit Erhalt der letzten Ware (Art. 9 ff. der Richtlinie 2011/83/EU).",
        ),
        h3("So übst du es aus"),
        p(
          "Sende uns eine eindeutige Erklärung ",
          ...contactChannels(ctx),
          " und gib die Bestellnummer sowie die Produkte an, die du zurücksenden möchtest. Du kannst das Muster-Widerrufsformular unten verwenden, das ist aber nicht vorgeschrieben. Es genügt, dass du die Mitteilung vor Ablauf der 14-tägigen Frist absendest.",
        ),
        h3("Rücksendung der Produkte"),
        p(
          "Wir teilen dir die Adresse mit, an die du die Produkte senden sollst; sende sie unverzüglich und spätestens binnen 14 Tagen ab deiner Widerrufserklärung zurück. Die unmittelbaren Kosten der Rücksendung trägst du, es sei denn, das Produkt ist mangelhaft oder entspricht nicht der Bestellung.",
        ),
        p(
          "Die Produkte müssen unversehrt und gut verpackt zurückgesendet werden. Du musst nur für einen Wertverlust aufkommen, der auf einen Umgang zurückzuführen ist, der zur Prüfung der Beschaffenheit, Eigenschaften und Funktionsweise nicht notwendig war (Art. 14 der Richtlinie 2011/83/EU).",
        ),
        h3("Erstattung"),
        p(
          "Wir erstatten dir alle Zahlungen, die wir von dir erhalten haben, einschließlich der ursprünglichen Standardlieferkosten, unverzüglich und spätestens binnen 14 Tagen ab dem Tag, an dem die Mitteilung über deinen Widerruf bei uns eingegangen ist, mit demselben Zahlungsmittel, das du beim Kauf verwendet hast, und ohne Kosten für dich. Wir können die Erstattung verweigern, bis wir die Produkte zurückerhalten haben oder bis du den Nachweis erbracht hast, dass du sie zurückgesandt hast, je nachdem, welches der frühere Zeitpunkt ist (Art. 13 der Richtlinie 2011/83/EU).",
        ),
        ...withdrawalForm(ctx),
      ],
    },
    {
      id: "garanzia",
      title: "Gesetzliche Gewährleistung",
      blocks: [
        p(
          "Für alle Produkte gilt die gesetzliche Gewährleistung nach der Richtlinie (EU) 2019/771, wie sie im anwendbaren nationalen Recht umgesetzt wurde (in Italien zum Beispiel Art. 128 ff. des Codice del Consumo). Der Verkäufer haftet für Vertragswidrigkeiten, die zum Zeitpunkt der Lieferung bestehen und innerhalb von mindestens zwei Jahren nach der Lieferung offenbar werden; das Recht deines Landes kann eine längere Frist vorsehen. Bei Vertragswidrigkeiten, die innerhalb eines Jahres nach der Lieferung offenbar werden, wird vermutet, dass sie bereits bei der Lieferung bestanden, sofern nicht das Gegenteil bewiesen wird.",
        ),
        p(
          "Bei einem Mangel kannst du die kostenlose Reparatur oder den Ersatz des Produkts verlangen und in den gesetzlich vorgesehenen Fällen eine Preisminderung oder die Beendigung des Vertrags. Schreib uns ",
          ...contactChannels(ctx),
          " mit der Bestellnummer, einer kurzen Beschreibung und einigen Fotos des Problems.",
        ),
      ],
    },
    {
      id: "reclami",
      title: "Beschwerden und Streitbeilegung",
      blocks: [
        p("Für jede Beschwerde schreib uns ", ...contactChannels(ctx), ": Wir suchen so schnell wie möglich nach einer Lösung."),
        p(
          "Wenn wir uns nicht einigen, kannst du dich an eine Stelle zur alternativen Streitbeilegung (AS/ADR) wenden, die in deinem Land oder im Land des Verkäufers anerkannt ist. Zum Beispiel:",
        ),
        list(
          [
            strong("Belgien"),
            ": Service de Médiation pour le Consommateur / Consumentenombudsdienst (",
            link("www.mediationconsommateur.be", "https://www.mediationconsommateur.be"),
            ");",
          ],
          [
            strong("Italien"),
            ": die ADR-Stellen, die in der Liste des Ministeriums für Unternehmen und Made in Italy (MIMIT) eingetragen sind.",
          ],
        ),
        p(
          "Bei Streitigkeiten mit einem Verkäufer aus einem anderen Land der Europäischen Union kannst du außerdem kostenlose Hilfe beim Netz der Europäischen Verbraucherzentren (ECC-Net) erhalten, das in jedem Mitgliedstaat vertreten ist. Dein Recht, die Gerichte anzurufen, bleibt unberührt.",
        ),
        p(
          "Die europäische Plattform zur Online-Streitbeilegung (OS/ODR) wurde am 20. Juli 2025 gemäß der Verordnung (EU) 2024/3228 eingestellt und ist nicht mehr verfügbar.",
        ),
      ],
    },
    {
      id: "legge",
      title: "Anwendbares Recht und Gerichtsstand",
      blocks: [
        p(
          "Für den Vertrag gilt belgisches Recht, das Recht des Landes des Verkäufers. Wenn du Verbraucher bist, entzieht dir diese Rechtswahl nach Art. 6 der Verordnung (EG) Nr. 593/2008 („Rom I“) nicht den Schutz, den dir die günstigeren zwingenden Bestimmungen des Rechts des Landes deines gewöhnlichen Aufenthalts gewähren.",
        ),
        p(
          "Für Streitigkeiten mit Verbrauchern mit Wohnsitz in der Europäischen Union gilt Art. 18 der Verordnung (EU) Nr. 1215/2012 („Brüssel Ia“): Du kannst vor den Gerichten des Mitgliedstaats deines Wohnsitzes oder vor denen des Mitgliedstaats des Verkäufers klagen, während der Verkäufer nur vor den Gerichten des Mitgliedstaats deines Wohnsitzes gegen dich klagen kann.",
        ),
      ],
    },
  ];
}

function shipping(ctx: LegalContext): LegalSection[] {
  const zones: LegalInline[][] = [];
  if (ctx.shipping.home) zones.push([strong(ctx.shipping.home)]);
  if (ctx.shipping.foreign.length) zones.push([strong("Ausland"), `: ${ctx.joinList(ctx.shipping.foreign)}.`]);
  if (ctx.shipping.world.length) zones.push([strong("Rest der Welt"), `: ${ctx.joinList(ctx.shipping.world)}.`]);

  return [
    {
      id: "zone",
      title: "Wohin wir liefern",
      blocks: [
        ...(zones.length
          ? [p("Derzeit liefern wir in diese Gebiete:"), { kind: "list", items: zones } satisfies LegalBlock]
          : [p("Die Liefergebiete werden noch festgelegt. Schreib uns ", ...contactChannels(ctx), ", um zu erfahren, ob wir in dein Land liefern können.")]),
        p("Das Lieferland wählst du im Warenkorb, bevor du zur Zahlung gehst."),
      ],
    },
    {
      id: "costi",
      title: "Versandkosten",
      blocks: [
        p(
          "Die Kosten hängen vom Bestimmungsland und vom Gewicht des Pakets ab (also davon, wie viele und welche Artikel du bestellst) und werden auf der Zahlungsseite als „Versand und Bearbeitung“ angezeigt, bevor du die Bestellung bestätigst. Bestellungen, die für ein einzelnes Paket zu groß sind, vereinbaren wir über WhatsApp.",
        ),
        ...(ctx.shipping.world.length ? [customsNotice] : []),
      ],
    },
    {
      id: "tempi",
      title: "Bearbeitungs- und Lieferzeiten",
      blocks: [
        p(
          "In der Regel bereiten wir das Paket innerhalb von 2–5 Werktagen nach der Zahlung vor und übergeben es dem Versanddienstleister. Das ist ein Richtwert: In Zeiten hoher Nachfrage kann es einige Tage länger dauern.",
        ),
        p(
          `Wir versenden mit Mondial Relay. Nur wenn der Versand mit Mondial Relay nicht möglich ist, beauftragen wir einen anderen Versanddienstleister (${otherCarriers(ctx)}). Hinzu kommt die Laufzeit des Versanddienstleisters, die vom Bestimmungsort abhängt. Sofern nichts anderes vereinbart ist, erfolgt die Lieferung in jedem Fall innerhalb von 30 Tagen nach Vertragsschluss (Art. 18 der Richtlinie 2011/83/EU).`,
        ),
      ],
    },
    {
      id: "tracciamento",
      title: "Versandbenachrichtigung und Sendungsverfolgung",
      blocks: [
        p("Wenn das Paket losgeht, benachrichtigen wir dich über WhatsApp oder per E-Mail mit dem Namen des Versanddienstleisters und der Sendungsnummer."),
        p(
          "Den Status deiner Bestellung kannst du jederzeit auf der Seite ",
          link("Bestellung verfolgen", "/traccia-ordine"),
          " prüfen, indem du die Bestellnummer (im Format ",
          code("PL-XXXXXX"),
          ") und die bei der Zahlung verwendete E-Mail-Adresse eingibst.",
        ),
      ],
    },
    {
      id: "danni",
      title: "Beschädigtes oder unvollständiges Paket",
      blocks: [
        p(
          "Prüfe bei der Zustellung, ob die Verpackung unversehrt ist. Ist sie sichtbar beschädigt, nimm das Paket nach Möglichkeit „unter Vorbehalt“ an und weise den Zusteller darauf hin.",
        ),
        p(
          "Wenn das Produkt beschädigt ankommt oder nicht der Bestellung entspricht, bitten wir dich, uns möglichst innerhalb von 48 Stunden nach der Zustellung zu schreiben, ",
          ...contactChannels(ctx),
          ", mit der Bestellnummer und einigen Fotos von Paket und Produkt: Das hilft uns, die Sache mit dem Versanddienstleister schneller zu klären. Wir bieten dir Ersatz oder eine Erstattung an. Diese Bitte schränkt die ",
          link("gesetzliche Gewährleistung", `${legalRoutes.sales}#garanzia`),
          " in keiner Weise ein.",
        ),
      ],
    },
    {
      id: "resi",
      title: "Rücksendungen und Widerrufsrecht",
      blocks: [
        p(
          "Wenn du Verbraucher bist, hast du ab der Lieferung 14 Tage Zeit, den Vertrag ohne Angabe von Gründen zu widerrufen, wie es die Richtlinie 2011/83/EU vorsieht. Um zu widerrufen, schreib uns mit der Bestellnummer: Wir teilen dir mit, wie du die Rücksendung verschickst. Die Rücksendekosten trägst du, außer bei mangelhaften Produkten oder Produkten, die nicht der Bestellung entsprechen.",
        ),
        p(
          "Die Erstattung, einschließlich der ursprünglichen Standardlieferkosten, erfolgt binnen 14 Tagen ab deiner Widerrufserklärung mit demselben Zahlungsmittel; wir können warten, bis wir die Produkte oder den Nachweis ihrer Rücksendung erhalten haben. Alle Einzelheiten, auch das Muster-Widerrufsformular, findest du in den ",
          link("Verkaufsbedingungen", `${legalRoutes.sales}#recesso`),
          ".",
        ),
      ],
    },
  ];
}

export const legalDe: LegalDocuments = { privacy, cookie, sales, shipping };

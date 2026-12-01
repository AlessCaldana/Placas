// Textes des pages légales en français : c'est la version juridiquement
// contraignante ; les autres langues en sont des traductions. Base juridique :
// droit de l'Union européenne (RGPD, directive ePrivacy, directives 2011/83/UE et
// (UE) 2019/771, règlements Rome I et Bruxelles I bis), avec le droit belge comme
// loi du contrat, le vendeur ayant un numéro de TVA belge.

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

const placeholder = "[donnée en cours d'enregistrement]";

const sellerLabels = {
  holder: "Titulaire",
  address: "Siège social",
  vat: "Numéro de TVA",
  taxCode: "Code fiscal",
  rea: "Numéro REA",
  pec: "PEC (e-mail certifié)",
  email: "E-mail",
  whatsapp: "WhatsApp",
};

/** "par e-mail à l'adresse … ou sur WhatsApp au numéro …" */
function contactChannels(ctx: LegalContext): LegalInline[] {
  const channels: LegalInline[] = ["par e-mail à l'adresse ", emailRef(ctx, placeholder)];
  if (ctx.whatsapp) channels.push(" ou sur WhatsApp au numéro ", link(ctx.whatsapp.label, ctx.whatsapp.href));
  return channels;
}

const otherCarriers = (ctx: LegalContext) => ctx.joinOr(fallbackCarriers);

/** Modèle de formulaire de rétractation (annexe I, partie B, de la directive 2011/83/UE). */
function withdrawalForm(ctx: LegalContext): LegalBlock[] {
  return [
    h3("Modèle de formulaire de rétractation"),
    p("(veuillez compléter et renvoyer le présent formulaire uniquement si vous souhaitez vous rétracter du contrat)"),
    list(
      `À l'attention de : ${withdrawalRecipient(ctx, placeholder)}`,
      "Je/Nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation du contrat portant sur la vente des biens ci-dessous : …",
      "Commandé le (*) / reçu le (*) : …",
      "Numéro de commande : …",
      "Nom du (des) consommateur(s) : …",
      "Adresse du (des) consommateur(s) : …",
      "Signature du (des) consommateur(s) (uniquement en cas de notification du présent formulaire sur papier) : …",
      "Date : …",
    ),
    p("(*) Rayez la mention inutile."),
  ];
}

const customsNotice = p(
  "Pour les envois hors de l'Union européenne, le pays de destination peut appliquer des droits de douane, des taxes à l'importation (par exemple la TVA locale) et des frais de dédouanement : ils sont à la charge du destinataire et ne sont pas compris dans le prix.",
);

function privacy(ctx: LegalContext): LegalSection[] {
  return [
    {
      id: "titolare",
      title: "Responsable du traitement",
      blocks: [
        p(
          `La présente politique est fournie conformément aux articles 13 et 14 du règlement (UE) 2016/679 relatif à la protection des données à caractère personnel (« RGPD »), applicable dans toute l'Union européenne, aux personnes qui visitent le site ${ctx.shopName} et à celles qui y effectuent des achats. Le responsable du traitement des données à caractère personnel est :`,
        ),
        sellerIdentity(ctx, sellerLabels, placeholder),
        p("Pour toute question sur le traitement de vos données, vous pouvez nous écrire ", ...contactChannels(ctx), "."),
      ],
    },
    {
      id: "dati-trattati",
      title: "Quelles données nous traitons",
      blocks: [
        h3("Données de la commande"),
        p(
          "Lorsque vous achetez, le paiement s'effectue sur la page sécurisée de Stripe Checkout, qui collecte et nous transmet : vos nom et prénom, votre adresse e-mail, votre numéro de téléphone et votre adresse de livraison. Nous conservons également les données de la commande : numéro de commande, produits et quantités, montants, pays de livraison, langue choisie sur le site et, après l'expédition, transporteur et numéro de suivi.",
        ),
        p(
          "Les données de votre carte ou des autres moyens de paiement sont traitées directement par Stripe : nous ne les recevons pas et ne les conservons pas.",
        ),
        h3("Avis sur les produits"),
        p(
          "Après un achat, vous pouvez laisser un avis en indiquant vos nom et prénom, une note en étoiles et un commentaire, liés à votre commande. Les avis ne sont publiés qu'après notre approbation et le site n'affiche que le prénom et l'initiale du nom, avec les étoiles et le commentaire.",
        ),
        h3("Messages que vous nous envoyez"),
        p(
          "Si vous nous contactez par e-mail ou sur WhatsApp, nous traitons votre adresse e-mail ou votre numéro de téléphone et le contenu des messages, afin de vous répondre.",
        ),
        h3("Données techniques"),
        p(
          "Pour fonctionner et se protéger contre les abus, le site traite un minimum de données techniques : l'adresse IP, utilisée uniquement de façon temporaire pour limiter les tentatives répétées (par exemple lors de la recherche d'une commande), et les données de navigation enregistrées par les systèmes de l'hébergeur. Le comptage des vues des produits est anonyme. Nous n'utilisons ni cookies de profilage ni outils de mesure d'audience : les détails figurent dans la ",
          link("Politique relative aux cookies", legalRoutes.cookie),
          ".",
        ),
      ],
    },
    {
      id: "finalita",
      title: "Finalités et bases juridiques",
      blocks: [
        list(
          [
            strong("Gérer la commande"),
            " : recevoir le paiement, préparer et expédier les produits, vous envoyer l'avis d'expédition par WhatsApp ou par e-mail, vous permettre de suivre la commande et gérer la rétractation, les retours et la garantie. Base juridique : exécution du contrat (art. 6, par. 1, point b, du RGPD).",
          ],
          [
            strong("Respecter nos obligations légales"),
            ", notamment comptables et fiscales. Base juridique : obligation légale (art. 6, par. 1, point c, du RGPD).",
          ],
          [
            strong("Répondre à vos demandes"),
            " envoyées par e-mail ou sur WhatsApp. Base juridique : mesures précontractuelles ou exécution du contrat (art. 6, par. 1, point b, du RGPD).",
          ],
          [
            strong("Publier votre avis"),
            " sur le site. Base juridique : votre consentement (art. 6, par. 1, point a, du RGPD), que vous pouvez retirer à tout moment.",
          ],
          [
            strong("Assurer la sécurité du site"),
            " et prévenir les abus et les fraudes. Base juridique : intérêt légitime du responsable du traitement (art. 6, par. 1, point f, du RGPD).",
          ],
        ),
        p("Nous ne prenons aucune décision fondée exclusivement sur un traitement automatisé et ne faisons pas de profilage."),
      ],
    },
    {
      id: "conferimento",
      title: "Caractère obligatoire ou facultatif des données",
      blocks: [
        p(
          "Les données demandées lors du paiement sont nécessaires pour conclure et livrer la commande : sans elles, l'achat n'est pas possible. Laisser un avis est facultatif.",
        ),
      ],
    },
    {
      id: "destinatari",
      title: "À qui nous communiquons les données",
      blocks: [
        p("Les données sont traitées par le responsable du traitement et peuvent être communiquées, uniquement pour les finalités indiquées, à :"),
        list(
          [
            strong("Stripe Payments Europe, Ltd."),
            " (Irlande), qui gère les paiements en tant que responsable du traitement indépendant, selon sa propre politique de confidentialité ;",
          ],
          [
            strong("transporteurs"),
            `, pour livrer le colis (en principe Mondial Relay ; si l'envoi avec Mondial Relay n'est pas possible, un autre transporteur tel que ${otherCarriers(ctx)}), qui reçoivent le nom, l'adresse et, si nécessaire, le téléphone et l'e-mail ;`,
          ],
          [
            strong("prestataires d'hébergement et de services informatiques"),
            " qui hébergent le site et la base de données, en qualité de sous-traitants ;",
          ],
          "conseillers et autorités publiques, lorsque la loi le prévoit (par exemple pour les obligations comptables et fiscales).",
        ),
        p("Les données ne sont ni vendues ni diffusées, à l'exception de la publication des avis décrite ci-dessus."),
      ],
    },
    {
      id: "trasferimenti",
      title: "Transferts hors de l'Union européenne",
      blocks: [
        p(
          "Stripe peut également traiter certaines données aux États-Unis ou dans d'autres pays situés hors de l'Espace économique européen. Dans ce cas, le transfert s'effectue avec les garanties appropriées prévues aux articles 44 et suivants du RGPD, comme la décision d'adéquation UE–États-Unis (EU-U.S. Data Privacy Framework) ou les clauses contractuelles types approuvées par la Commission européenne. Il en va de même pour les transporteurs, lorsque nous expédions vers des pays situés hors de l'Union européenne.",
        ),
      ],
    },
    {
      id: "conservazione",
      title: "Durée de conservation des données",
      blocks: [
        list(
          [
            strong("Données des commandes"),
            " : pendant la durée exigée par la réglementation fiscale et comptable applicable (en général jusqu'à 10 ans après la conclusion de la commande).",
          ],
          [strong("Avis"), " : jusqu'à leur suppression ou jusqu'au retrait de votre consentement à la publication."],
          [strong("Messages"), " : pendant le temps nécessaire au traitement de la demande et de la commande éventuellement liée."],
          [strong("Données techniques"), " : pendant le temps strictement nécessaire à la sécurité du site."],
        ),
      ],
    },
    {
      id: "diritti",
      title: "Vos droits",
      blocks: [
        p("Conformément aux articles 15 à 22 du RGPD, vous pouvez demander à tout moment :"),
        list(
          "l'accès à vos données et une copie de celles-ci ;",
          "la rectification des données inexactes ou incomplètes ;",
          "l'effacement des données, à l'exception de celles que nous devons conserver en vertu de la loi ;",
          "la limitation du traitement ;",
          "la portabilité des données que vous nous avez fournies ;",
          "l'opposition au traitement fondé sur l'intérêt légitime ;",
          "le retrait de votre consentement (par exemple à la publication de votre avis), sans effet sur les traitements déjà effectués.",
        ),
        p(
          "Pour les exercer, écrivez-nous ",
          ...contactChannels(ctx),
          ...(ctx.pecEmail ? [" ou par PEC à ", link(ctx.pecEmail, `mailto:${ctx.pecEmail}`)] : []),
          ", en indiquant le numéro de commande si la demande concerne un achat. Nous vous répondrons dans un délai d'un mois (art. 12 du RGPD).",
        ),
      ],
    },
    {
      id: "reclamo",
      title: "Réclamation auprès d'une autorité de contrôle",
      blocks: [
        p(
          "Si vous estimez que le traitement de vos données enfreint le RGPD, vous avez le droit d'introduire une réclamation auprès d'une autorité de contrôle de la protection des données, en particulier dans l'État membre de votre résidence habituelle, de votre lieu de travail ou du lieu où la violation aurait été commise (art. 77 du RGPD). Par exemple :",
        ),
        list(
          [
            strong("Belgique"),
            " : Autorité de protection des données / Gegevensbeschermingsautoriteit (",
            link("www.autoriteprotectiondonnees.be", "https://www.autoriteprotectiondonnees.be"),
            ") ;",
          ],
          [
            strong("Italie"),
            " : Garante per la protezione dei dati personali (",
            link("www.garanteprivacy.it", "https://www.garanteprivacy.it"),
            ").",
          ],
        ),
        p(
          "La liste des autorités de contrôle des autres pays de l'Union européenne est publiée par le Comité européen de la protection des données (",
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
          "Si vous nous écrivez sur WhatsApp, ou si nous vous y envoyons l'avis d'expédition, les messages transitent également par le service WhatsApp, fourni par WhatsApp Ireland Limited (groupe Meta), qui les traite selon sa propre politique de confidentialité. Si vous préférez, vous pouvez nous contacter par e-mail.",
        ),
      ],
    },
    {
      id: "modifiche",
      title: "Modifications de la présente politique",
      blocks: [
        p(
          "Nous pouvons mettre à jour la présente politique, par exemple si les services du site changent. La date de la dernière mise à jour est indiquée en haut de la page.",
        ),
      ],
    },
  ];
}

function cookie(ctx: LegalContext): LegalSection[] {
  return [
    {
      id: "cosa-sono",
      title: "Qu'est-ce qu'un cookie",
      blocks: [
        p(
          "Les cookies sont de petits fichiers texte qu'un site enregistre dans le navigateur pour mémoriser certaines informations d'une visite à l'autre. Des technologies similaires, comme le stockage local du navigateur (localStorage et sessionStorage), fonctionnent de manière analogue.",
        ),
        p(`Cette page décrit les cookies et les technologies similaires utilisés par le site ${ctx.shopName}, géré par ${ctx.holder}.`),
      ],
    },
    {
      id: "cookie-usati",
      title: "Cookies que nous utilisons",
      blocks: [
        p("Le site utilise exclusivement des cookies techniques, strictement nécessaires à son fonctionnement :"),
        list(
          [
            code("placa_locale"),
            " : mémorise la langue que vous avez choisie, pour ne pas vous la redemander à chaque visite. Durée : 1 an.",
          ],
          [
            code("placa_admin_session"),
            " : maintient la connexion à l'espace de gestion de la boutique. Il n'est déposé que pour le personnel autorisé qui se connecte, jamais pour les visiteurs. Durée : 12 heures.",
          ],
        ),
        p("Le site n'utilise ni cookies de profilage, ni cookies de mesure d'audience, ni cookies tiers."),
      ],
    },
    {
      id: "tecnologie-simili",
      title: "Stockage local du navigateur",
      blocks: [
        list(
          [
            code("placa-product-view:…"),
            " (sessionStorage) : évite de compter plusieurs fois la vue d'un même produit pendant la visite. Il ne contient aucune donnée personnelle et s'efface à la fermeture de l'onglet.",
          ],
          [
            code("placa_product_options_v2"),
            " (localStorage) : utilisé uniquement dans l'espace de gestion, pour mémoriser les dimensions et les prix proposés dans le formulaire des produits.",
          ],
        ),
      ],
    },
    {
      id: "servizi-esterni",
      title: "Paiements et services externes",
      blocks: [
        p(
          "Le paiement s'effectue sur la page de Stripe, en dehors de notre site : Stripe y utilise ses propres cookies, notamment pour prévenir la fraude, selon sa politique en matière de cookies. De même, les liens vers WhatsApp et vers les sites des transporteurs ouvrent des services externes qui appliquent leurs propres politiques.",
        ),
      ],
    },
    {
      id: "consenso",
      title: "Pourquoi nous n'affichons pas de bannière",
      blocks: [
        p(
          "Selon l'article 5, paragraphe 3, de la directive 2002/58/CE (directive « ePrivacy »), transposée dans les législations nationales des États membres de l'Union européenne, le stockage d'informations sur votre appareil nécessite votre consentement, sauf lorsqu'il est strictement nécessaire pour fournir le service que vous avez demandé. Les cookies techniques et les technologies similaires décrits ci-dessus relèvent de cette exception : la présente politique suffit à leur égard.",
        ),
        p(
          "C'est ce que confirment aussi les lignes directrices des autorités de protection des données, par exemple celles de l'Autorité de protection des données / Gegevensbeschermingsautoriteit belge sur les cookies et les lignes directrices du Garante per la protezione dei dati personali italien sur les cookies et autres traceurs (décision du 10 juin 2021).",
        ),
        p(
          "C'est pourquoi le site n'affiche pas de bannière de consentement. Si nous introduisions à l'avenir des cookies non strictement nécessaires, nous vous demanderions d'abord votre consentement.",
        ),
      ],
    },
    {
      id: "gestire",
      title: "Comment gérer ou supprimer les cookies",
      blocks: [
        p(
          "Vous pouvez consulter et supprimer les cookies et les données des sites dans les paramètres de votre navigateur, généralement dans la rubrique Confidentialité ou Historique (par exemple dans Chrome, Safari, Firefox ou Edge). Vous pouvez aussi les bloquer, mais sans le cookie de langue, le site vous redemandera quelle langue vous préférez.",
        ),
        p(
          "Pour le traitement des données personnelles, consultez la ",
          link("Politique de confidentialité", legalRoutes.privacy),
          ". Pour toute question, écrivez-nous ",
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
      title: "Vendeur",
      blocks: [p(`Les produits présentés sur le site ${ctx.shopName} sont vendus par :`), sellerIdentity(ctx, sellerLabels, placeholder)],
    },
    {
      id: "ambito",
      title: "Champ d'application",
      blocks: [
        p(
          "Les présentes conditions régissent les achats effectués sur le site par des clients de l'Union européenne et des autres pays vers lesquels nous expédions. En passant commande, vous déclarez les avoir lues et acceptées.",
        ),
        p(
          "Si vous achetez en tant que consommateur, vous bénéficiez en tout état de cause des protections prévues par le droit de l'Union européenne, en particulier par la directive 2011/83/UE relative aux droits des consommateurs et par la directive (UE) 2019/771 relative à la vente de biens, telles que transposées dans les législations nationales (par exemple le Code de droit économique en Belgique et le Codice del Consumo, décret législatif 206/2005, en Italie). Les présentes conditions ne limitent pas ces protections.",
        ),
        p(
          "Les présentes conditions sont rédigées en français et traduites dans les autres langues du site. En cas de divergence entre les versions, le texte français prévaut, sans préjudice des règles impératives protégeant les consommateurs.",
        ),
      ],
    },
    {
      id: "prodotti",
      title: "Produits",
      blocks: [
        p(
          "Nous vendons des plaques décoratives et d'autres articles à offrir. Les dimensions, le matériau, le prix et la disponibilité sont indiqués sur la fiche de chaque produit. Les images sont représentatives : les couleurs et les détails peuvent varier légèrement selon l'écran.",
        ),
      ],
    },
    {
      id: "prezzi",
      title: "Prix et TVA",
      blocks: [
        p(
          "Les prix sont exprimés en euros et sont des prix finaux pour le consommateur : ils comprennent la TVA, lorsqu'elle est due, selon le régime fiscal du vendeur. Pour les ventes à distance à des consommateurs d'autres pays de l'Union européenne, la TVA peut être appliquée via le régime du guichet unique (OSS, One-Stop Shop), sans frais supplémentaires pour vous.",
        ),
        p(
          "Le total à payer correspond au prix des produits plus la ligne « Expédition et traitement », qui dépend du pays de livraison et du poids du colis et s'affiche sur la page de paiement avant la confirmation. Aucun autre frais ne nous est dû.",
        ),
        ...(ctx.shipping.world.length ? [customsNotice] : []),
      ],
    },
    {
      id: "ordine",
      title: "Commande et conclusion du contrat",
      blocks: [
        p(
          "Pour commander, ajoutez les produits au panier, choisissez le pays de livraison et passez au paiement. Sur la page de Stripe, vous saisissez vos coordonnées, l'adresse de livraison et les données de paiement, et vous vérifiez le récapitulatif avant de confirmer.",
        ),
        p(
          "Le contrat est conclu lorsque le paiement est confirmé. Vous recevez alors un numéro de commande au format ",
          code("PL-XXXXXX"),
          " : conservez-le, il vous servira pour suivre l'envoi et pour toute demande.",
        ),
        p(
          "Si, à la suite d'une erreur exceptionnelle, un produit payé n'était pas disponible, nous vous contacterons et vous rembourserons intégralement le montant correspondant.",
        ),
      ],
    },
    {
      id: "pagamento",
      title: "Paiement",
      blocks: [
        p(
          "Le paiement s'effectue en ligne via Stripe, par carte de crédit ou de débit ou par les autres moyens proposés par Stripe sur la page de paiement. Le montant est débité au moment de la commande. Nous ne recevons ni ne conservons les données de votre carte.",
        ),
      ],
    },
    {
      id: "consegna",
      title: "Expédition et livraison",
      blocks: [
        p(
          "Les zones de livraison, les délais et le suivi sont décrits sur la page ",
          link("Livraisons et retours", legalRoutes.shipping),
          ". Sauf accord contraire, nous livrons les produits sans retard injustifié et au plus tard dans les 30 jours suivant la conclusion du contrat (art. 18 de la directive 2011/83/UE).",
        ),
        p(
          "Le risque de perte ou d'endommagement des produits vous est transféré lorsque vous, ou un tiers désigné par vous autre que le transporteur, en prenez physiquement possession (art. 20 de la directive 2011/83/UE).",
        ),
      ],
    },
    {
      id: "recesso",
      title: "Droit de rétractation",
      blocks: [
        p(
          "Si vous êtes un consommateur, vous pouvez vous rétracter du contrat sans donner de motif dans un délai de 14 jours à compter du jour où vous, ou un tiers désigné par vous autre que le transporteur, recevez les produits ; si les produits d'une même commande sont livrés séparément, le délai court à compter de la réception du dernier (art. 9 et suivants de la directive 2011/83/UE).",
        ),
        h3("Comment l'exercer"),
        p(
          "Envoyez-nous une déclaration dénuée d'ambiguïté ",
          ...contactChannels(ctx),
          ", en indiquant le numéro de commande et les produits que vous souhaitez retourner. Vous pouvez utiliser le modèle de formulaire de rétractation ci-dessous, mais ce n'est pas obligatoire. Il suffit que votre communication soit envoyée avant l'expiration du délai de 14 jours.",
        ),
        h3("Renvoi des produits"),
        p(
          "Nous vous indiquerons l'adresse à laquelle renvoyer les produits, sans retard excessif et au plus tard dans les 14 jours suivant la communication de votre rétractation. Les frais directs de renvoi sont à votre charge, sauf si le produit est défectueux ou ne correspond pas à celui commandé.",
        ),
        p(
          "Les produits doivent être renvoyés intacts et bien emballés. Vous n'êtes responsable que de la dépréciation résultant de manipulations autres que celles nécessaires pour établir leur nature, leurs caractéristiques et leur bon fonctionnement (art. 14 de la directive 2011/83/UE).",
        ),
        h3("Remboursement"),
        p(
          "Nous vous rembourserons tous les paiements reçus, y compris les frais de livraison standard initiaux, sans retard excessif et au plus tard dans les 14 jours suivant le jour où nous sommes informés de votre décision de rétractation, en utilisant le même moyen de paiement que celui de l'achat et sans frais pour vous. Nous pouvons différer le remboursement jusqu'à la réception des produits ou jusqu'à ce que vous ayez fourni une preuve de leur expédition, la date retenue étant celle du premier de ces faits (art. 13 de la directive 2011/83/UE).",
        ),
        ...withdrawalForm(ctx),
      ],
    },
    {
      id: "garanzia",
      title: "Garantie légale de conformité",
      blocks: [
        p(
          "Tous les produits bénéficient de la garantie légale de conformité prévue par la directive (UE) 2019/771, telle que transposée dans la législation nationale applicable (en Italie, par exemple, les articles 128 et suivants du Codice del Consumo). Le vendeur répond des défauts de conformité qui existent au moment de la livraison et qui apparaissent dans un délai d'au moins deux ans à compter de la livraison ; la loi de votre pays peut prévoir un délai plus long. Les défauts qui apparaissent dans un délai d'un an à compter de la livraison sont présumés exister au moment de la livraison, sauf preuve contraire.",
        ),
        p(
          "En cas de défaut, vous pouvez demander la réparation ou le remplacement du produit sans frais et, dans les cas prévus par la loi, une réduction du prix ou la résolution du contrat. Écrivez-nous ",
          ...contactChannels(ctx),
          " avec le numéro de commande, une brève description et quelques photos du problème.",
        ),
      ],
    },
    {
      id: "reclami",
      title: "Réclamations et règlement des litiges",
      blocks: [
        p("Pour toute réclamation, écrivez-nous ", ...contactChannels(ctx), " : nous chercherons une solution le plus rapidement possible."),
        p(
          "Si nous ne parvenons pas à un accord, vous pouvez vous adresser à un organisme de règlement extrajudiciaire des litiges (REL / ADR) reconnu dans votre pays ou dans celui du vendeur. Par exemple :",
        ),
        list(
          [
            strong("Belgique"),
            " : Service de Médiation pour le Consommateur / Consumentenombudsdienst (",
            link("www.mediationconsommateur.be", "https://www.mediationconsommateur.be"),
            ") ;",
          ],
          [
            strong("Italie"),
            " : les organismes ADR inscrits sur la liste tenue par le ministère des Entreprises et du Made in Italy (MIMIT).",
          ],
        ),
        p(
          "Pour les litiges avec un vendeur établi dans un autre pays de l'Union européenne, vous pouvez aussi demander une assistance gratuite au réseau des Centres européens des consommateurs (ECC-Net), présent dans chaque État membre. Votre droit de saisir les tribunaux reste inchangé.",
        ),
        p(
          "La plateforme européenne de règlement en ligne des litiges (RLL / ODR) a été fermée le 20 juillet 2025, en application du règlement (UE) 2024/3228, et n'est plus disponible.",
        ),
      ],
    },
    {
      id: "legge",
      title: "Droit applicable et juridiction compétente",
      blocks: [
        p(
          "Le contrat est régi par le droit belge, droit du pays du vendeur. Si vous êtes un consommateur, conformément à l'article 6 du règlement (CE) n° 593/2008 (« Rome I »), ce choix ne vous prive pas de la protection que vous assurent les dispositions impératives plus favorables de la loi du pays de votre résidence habituelle.",
        ),
        p(
          "Pour les litiges avec des consommateurs domiciliés dans l'Union européenne, l'article 18 du règlement (UE) n° 1215/2012 (« Bruxelles I bis ») s'applique : vous pouvez agir devant les juridictions de l'État membre de votre domicile ou devant celles de l'État membre du vendeur, tandis que le vendeur ne peut agir contre vous que devant les juridictions de l'État membre de votre domicile.",
        ),
      ],
    },
  ];
}

function shipping(ctx: LegalContext): LegalSection[] {
  const zones: LegalInline[][] = [];
  if (ctx.shipping.home) zones.push([strong(ctx.shipping.home)]);
  if (ctx.shipping.foreign.length) zones.push([strong("Pays étrangers"), ` : ${ctx.joinList(ctx.shipping.foreign)}.`]);
  if (ctx.shipping.world.length) zones.push([strong("Reste du monde"), ` : ${ctx.joinList(ctx.shipping.world)}.`]);

  return [
    {
      id: "zone",
      title: "Où nous livrons",
      blocks: [
        ...(zones.length
          ? [p("Nous livrons actuellement dans les zones suivantes :"), { kind: "list", items: zones } satisfies LegalBlock]
          : [p("Les zones de livraison sont en cours de définition. Écrivez-nous ", ...contactChannels(ctx), " pour savoir si nous pouvons livrer dans votre pays.")]),
        p("Le pays de livraison se choisit dans le panier, avant de passer au paiement."),
      ],
    },
    {
      id: "costi",
      title: "Frais de livraison",
      blocks: [
        p(
          "Les frais dépendent du pays de destination et du poids du colis (c'est-à-dire du nombre et du type d'articles commandés) et sont indiqués sur la page de paiement à la ligne « Expédition et traitement », avant que vous ne confirmiez la commande. Les commandes trop volumineuses pour un seul colis se conviennent sur WhatsApp.",
        ),
        ...(ctx.shipping.world.length ? [customsNotice] : []),
      ],
    },
    {
      id: "tempi",
      title: "Délais de préparation et de livraison",
      blocks: [
        p(
          "En général, nous préparons le colis et le confions au transporteur dans un délai de 2 à 5 jours ouvrables après le paiement. Il s'agit d'une indication : en période de forte demande, quelques jours supplémentaires peuvent être nécessaires.",
        ),
        p(
          `Nous expédions avec Mondial Relay. Ce n'est que si l'envoi avec Mondial Relay n'est pas possible que nous faisons appel à un autre transporteur (${otherCarriers(ctx)}). À cela s'ajoutent les délais du transporteur, qui dépendent de la destination. Sauf accord contraire, la livraison a lieu en tout état de cause dans les 30 jours suivant la conclusion du contrat (art. 18 de la directive 2011/83/UE).`,
        ),
      ],
    },
    {
      id: "tracciamento",
      title: "Avis d'expédition et suivi",
      blocks: [
        p("Lorsque le colis part, nous vous prévenons sur WhatsApp ou par e-mail avec le nom du transporteur et le numéro de suivi."),
        p(
          "Vous pouvez vérifier l'état de votre commande à tout moment sur la page ",
          link("Suivre ma commande", "/traccia-ordine"),
          ", en saisissant le numéro de commande (au format ",
          code("PL-XXXXXX"),
          ") et l'e-mail utilisé pour le paiement.",
        ),
      ],
    },
    {
      id: "danni",
      title: "Colis endommagé ou incomplet",
      blocks: [
        p(
          "À la livraison, vérifiez que l'emballage est intact. S'il est visiblement endommagé, acceptez si possible le colis « sous réserve » en le signalant au transporteur.",
        ),
        p(
          "Si le produit arrive endommagé ou ne correspond pas à la commande, nous vous demandons de nous écrire si possible dans les 48 heures suivant la livraison ",
          ...contactChannels(ctx),
          ", avec le numéro de commande et quelques photos du colis et du produit : cela nous aide à régler la situation plus rapidement avec le transporteur. Nous vous proposerons le remplacement ou le remboursement. Cette demande ne limite en rien la ",
          link("garantie légale de conformité", `${legalRoutes.sales}#garanzia`),
          ".",
        ),
      ],
    },
    {
      id: "resi",
      title: "Retours et droit de rétractation",
      blocks: [
        p(
          "Si vous êtes un consommateur, vous disposez de 14 jours à compter de la livraison pour vous rétracter du contrat sans donner de motif, comme le prévoit la directive 2011/83/UE. Pour exercer votre droit de rétractation, écrivez-nous avec le numéro de commande : nous vous indiquerons comment renvoyer le colis. Les frais de renvoi sont à votre charge, sauf pour les produits défectueux ou non conformes à la commande.",
        ),
        p(
          "Le remboursement, y compris les frais de livraison standard initiaux, intervient dans les 14 jours suivant votre communication de rétractation, par le même moyen de paiement ; nous pouvons attendre d'avoir reçu les produits ou la preuve de leur expédition. Tous les détails, y compris le modèle de formulaire de rétractation, figurent dans les ",
          link("Conditions de vente", `${legalRoutes.sales}#recesso`),
          ".",
        ),
      ],
    },
  ];
}

export const legalFr: LegalDocuments = { privacy, cookie, sales, shipping };

// Textos de las páginas legales en español (traducción del texto francés, que es
// el jurídicamente vinculante).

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

const placeholder = "[dato en proceso de registro]";

const sellerLabels = {
  holder: "Titular",
  address: "Domicilio social",
  vat: "Número de IVA",
  taxCode: "Código fiscal",
  rea: "Número REA",
  pec: "PEC (correo certificado)",
  email: "Correo electrónico",
  whatsapp: "WhatsApp",
};

/** "por correo electrónico a la dirección … o por WhatsApp al número …" */
function contactChannels(ctx: LegalContext): LegalInline[] {
  const channels: LegalInline[] = ["por correo electrónico a la dirección ", emailRef(ctx, placeholder)];
  if (ctx.whatsapp) channels.push(" o por WhatsApp al número ", link(ctx.whatsapp.label, ctx.whatsapp.href));
  return channels;
}

const otherCarriers = (ctx: LegalContext) => ctx.joinOr(fallbackCarriers);

/** Modelo de formulario de desistimiento (anexo I, parte B, de la Directiva 2011/83/UE). */
function withdrawalForm(ctx: LegalContext): LegalBlock[] {
  return [
    h3("Modelo de formulario de desistimiento"),
    p("(solo debe cumplimentar y enviar el presente formulario si desea desistir del contrato)"),
    list(
      `A la atención de: ${withdrawalRecipient(ctx, placeholder)}`,
      "Por la presente le comunico/comunicamos (*) que desisto de mi/desistimos de nuestro (*) contrato de venta de los siguientes bienes: …",
      "Pedido el (*) / recibido el (*): …",
      "Número de pedido: …",
      "Nombre del consumidor o de los consumidores: …",
      "Domicilio del consumidor o de los consumidores: …",
      "Firma del consumidor o de los consumidores (solo si el presente formulario se presenta en papel): …",
      "Fecha: …",
    ),
    p("(*) Táchese lo que no proceda."),
  ];
}

const customsNotice = p(
  "En los envíos fuera de la Unión Europea, el país de destino puede aplicar aranceles, impuestos de importación (por ejemplo, el IVA local) y gastos de despacho de aduanas: corren a cargo del destinatario y no están incluidos en el precio.",
);

function privacy(ctx: LegalContext): LegalSection[] {
  return [
    {
      id: "titolare",
      title: "Responsable del tratamiento",
      blocks: [
        p(
          `Esta política se facilita conforme a los artículos 13 y 14 del Reglamento (UE) 2016/679 relativo a la protección de datos personales («RGPD»), aplicable en toda la Unión Europea, a quienes visitan la web ${ctx.shopName} y a quienes compran en ella. El responsable del tratamiento de los datos personales es:`,
        ),
        sellerIdentity(ctx, sellerLabels, placeholder),
        p("Para cualquier pregunta sobre el tratamiento de tus datos puedes escribirnos ", ...contactChannels(ctx), "."),
      ],
    },
    {
      id: "dati-trattati",
      title: "Qué datos tratamos",
      blocks: [
        h3("Datos del pedido"),
        p(
          "Cuando compras, el pago se realiza en la página segura de Stripe Checkout, que recoge y nos transmite: nombre y apellidos, dirección de correo electrónico, número de teléfono y dirección de envío. También conservamos los datos del pedido: número de pedido, productos y cantidades, importes, país de envío, idioma elegido en la web y, tras el envío, transportista y número de seguimiento.",
        ),
        p(
          "Los datos de la tarjeta o de otros medios de pago los trata directamente Stripe: nosotros no los recibimos ni los conservamos.",
        ),
        h3("Opiniones sobre los productos"),
        p(
          "Después de una compra puedes dejar una opinión indicando nombre, apellidos, una valoración en estrellas y un comentario, vinculados a tu pedido. Las opiniones solo se publican tras nuestra aprobación y en la web aparecen únicamente el nombre y la inicial del apellido, junto con las estrellas y el comentario.",
        ),
        h3("Mensajes que nos envías"),
        p(
          "Si nos contactas por correo electrónico o WhatsApp tratamos tu dirección de correo o tu número de teléfono y el contenido de los mensajes, para responderte.",
        ),
        h3("Datos técnicos"),
        p(
          "Para funcionar y protegerse frente a abusos, la web trata datos técnicos mínimos: la dirección IP, usada solo temporalmente para limitar los intentos repetidos (por ejemplo, al buscar un pedido), y los datos de navegación registrados por los sistemas del proveedor de alojamiento. El recuento de visualizaciones de los productos es anónimo. No usamos cookies de perfilado ni herramientas de análisis estadístico: los detalles están en la ",
          link("Política de cookies", legalRoutes.cookie),
          ".",
        ),
      ],
    },
    {
      id: "finalita",
      title: "Finalidades y bases jurídicas",
      blocks: [
        list(
          [
            strong("Gestionar el pedido"),
            ": recibir el pago, preparar y enviar los productos, enviarte el aviso de envío por WhatsApp o correo electrónico, permitirte seguir el pedido y gestionar el desistimiento, las devoluciones y la garantía. Base jurídica: ejecución del contrato (art. 6.1.b RGPD).",
          ],
          [
            strong("Cumplir las obligaciones legales"),
            ", en particular contables y fiscales. Base jurídica: obligación legal (art. 6.1.c RGPD).",
          ],
          [
            strong("Responder a tus solicitudes"),
            " enviadas por correo electrónico o WhatsApp. Base jurídica: medidas precontractuales o ejecución del contrato (art. 6.1.b RGPD).",
          ],
          [
            strong("Publicar tu opinión"),
            " en la web. Base jurídica: tu consentimiento (art. 6.1.a RGPD), que puedes retirar en cualquier momento.",
          ],
          [
            strong("Garantizar la seguridad de la web"),
            " y prevenir abusos y fraudes. Base jurídica: interés legítimo del responsable (art. 6.1.f RGPD).",
          ],
        ),
        p("No tomamos decisiones basadas únicamente en tratamientos automatizados ni elaboramos perfiles."),
      ],
    },
    {
      id: "conferimento",
      title: "Carácter obligatorio o facultativo de los datos",
      blocks: [
        p(
          "Los datos solicitados en el pago son necesarios para formalizar y entregar el pedido: sin ellos no es posible comprar. Dejar una opinión es opcional.",
        ),
      ],
    },
    {
      id: "destinatari",
      title: "A quién comunicamos los datos",
      blocks: [
        p("Los datos los trata el responsable y pueden comunicarse, solo para las finalidades indicadas, a:"),
        list(
          [
            strong("Stripe Payments Europe, Ltd."),
            " (Irlanda), que gestiona los pagos como responsable independiente según su propia política de privacidad;",
          ],
          [
            strong("transportistas"),
            `, para entregar el paquete (normalmente Mondial Relay; si el envío con Mondial Relay no es posible, otro transportista como ${otherCarriers(ctx)}), que reciben el nombre, la dirección y, si es necesario, el teléfono y el correo electrónico;`,
          ],
          [
            strong("proveedores de alojamiento y servicios informáticos"),
            " que alojan la web y la base de datos, como encargados del tratamiento;",
          ],
          "asesores y autoridades públicas, cuando lo exija la ley (por ejemplo, para las obligaciones contables y fiscales).",
        ),
        p("Los datos no se venden ni se difunden, salvo la publicación de las opiniones descrita anteriormente."),
      ],
    },
    {
      id: "trasferimenti",
      title: "Transferencias fuera de la Unión Europea",
      blocks: [
        p(
          "Stripe puede tratar algunos datos también en Estados Unidos o en otros países fuera del Espacio Económico Europeo. En esos casos, la transferencia se realiza con las garantías adecuadas previstas en los artículos 44 y siguientes del RGPD, como la decisión de adecuación UE-EE. UU. (EU-U.S. Data Privacy Framework) o las cláusulas contractuales tipo aprobadas por la Comisión Europea. Lo mismo se aplica a los transportistas cuando enviamos a países fuera de la Unión Europea.",
        ),
      ],
    },
    {
      id: "conservazione",
      title: "Cuánto tiempo conservamos los datos",
      blocks: [
        list(
          [
            strong("Datos de los pedidos"),
            ": durante el plazo exigido por la normativa fiscal y contable aplicable (en general, hasta 10 años desde la formalización del pedido).",
          ],
          [strong("Opiniones"), ": hasta que se eliminen o hasta que retires el consentimiento a su publicación."],
          [strong("Mensajes"), ": durante el tiempo necesario para gestionar la solicitud y el posible pedido relacionado."],
          [strong("Datos técnicos"), ": durante el tiempo estrictamente necesario para la seguridad de la web."],
        ),
      ],
    },
    {
      id: "diritti",
      title: "Tus derechos",
      blocks: [
        p("Conforme a los artículos 15 a 22 del RGPD puedes solicitar en cualquier momento:"),
        list(
          "el acceso a tus datos y una copia de ellos;",
          "la rectificación de los datos inexactos o incompletos;",
          "la supresión de los datos, salvo los que debamos conservar por ley;",
          "la limitación del tratamiento;",
          "la portabilidad de los datos que nos has facilitado;",
          "la oposición al tratamiento basado en el interés legítimo;",
          "la retirada del consentimiento (por ejemplo, a la publicación de tu opinión), sin que afecte a los tratamientos ya realizados.",
        ),
        p(
          "Para ejercerlos escríbenos ",
          ...contactChannels(ctx),
          ...(ctx.pecEmail ? [" o por PEC a ", link(ctx.pecEmail, `mailto:${ctx.pecEmail}`)] : []),
          ", indicando el número de pedido si la solicitud se refiere a una compra. Te responderemos en el plazo de un mes (art. 12 RGPD).",
        ),
      ],
    },
    {
      id: "reclamo",
      title: "Reclamación ante una autoridad de control",
      blocks: [
        p(
          "Si consideras que el tratamiento de tus datos infringe el RGPD, tienes derecho a presentar una reclamación ante una autoridad de control de protección de datos, en particular en el Estado miembro en el que tengas tu residencia habitual, tu lugar de trabajo o en el que se haya producido la supuesta infracción (art. 77 RGPD). Por ejemplo:",
        ),
        list(
          [
            strong("Bélgica"),
            ": Autorité de protection des données / Gegevensbeschermingsautoriteit (",
            link("www.autoriteprotectiondonnees.be", "https://www.autoriteprotectiondonnees.be"),
            ");",
          ],
          [
            strong("Italia"),
            ": Garante per la protezione dei dati personali (",
            link("www.garanteprivacy.it", "https://www.garanteprivacy.it"),
            ").",
          ],
        ),
        p(
          "La lista de las autoridades de control de los demás países de la Unión Europea la publica el Comité Europeo de Protección de Datos (",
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
          "Si nos escribes por WhatsApp, o si te enviamos allí el aviso de envío, los mensajes pasan también por el servicio WhatsApp, prestado por WhatsApp Ireland Limited (grupo Meta), que los trata según su propia política de privacidad. Si lo prefieres, puedes contactarnos por correo electrónico.",
        ),
      ],
    },
    {
      id: "modifiche",
      title: "Cambios en esta política",
      blocks: [
        p(
          "Podemos actualizar esta política, por ejemplo si cambian los servicios de la web. La fecha de la última actualización se indica en la parte superior de la página.",
        ),
      ],
    },
  ];
}

function cookie(ctx: LegalContext): LegalSection[] {
  return [
    {
      id: "cosa-sono",
      title: "Qué son las cookies",
      blocks: [
        p(
          "Las cookies son pequeños archivos de texto que una web guarda en el navegador para recordar cierta información entre una visita y otra. Tecnologías similares, como el almacenamiento local del navegador (localStorage y sessionStorage), funcionan de forma parecida.",
        ),
        p(`Esta página describe las cookies y tecnologías similares que usa la web ${ctx.shopName}, gestionada por ${ctx.holder}.`),
      ],
    },
    {
      id: "cookie-usati",
      title: "Cookies que usamos",
      blocks: [
        p("La web usa exclusivamente cookies técnicas, estrictamente necesarias para su funcionamiento:"),
        list(
          [
            code("placa_locale"),
            ": recuerda el idioma que has elegido, para no preguntártelo en cada visita. Duración: 1 año.",
          ],
          [
            code("placa_admin_session"),
            ": mantiene la sesión en el área de gestión de la tienda. Solo se instala al personal autorizado que inicia sesión, nunca a los visitantes. Duración: 12 horas.",
          ],
        ),
        p("La web no usa cookies de perfilado, cookies de análisis estadístico ni cookies de terceros."),
      ],
    },
    {
      id: "tecnologie-simili",
      title: "Almacenamiento local del navegador",
      blocks: [
        list(
          [
            code("placa-product-view:…"),
            " (sessionStorage): evita contar varias veces la visualización del mismo producto durante la visita. No contiene datos personales y se borra al cerrar la pestaña.",
          ],
          [
            code("placa_product_options_v2"),
            " (localStorage): se usa solo en el área de gestión, para recordar las medidas y los precios propuestos en el formulario de productos.",
          ],
        ),
      ],
    },
    {
      id: "servizi-esterni",
      title: "Pagos y servicios externos",
      blocks: [
        p(
          "El pago se realiza en la página de Stripe, fuera de nuestra web: allí Stripe usa sus propias cookies, también para prevenir el fraude, según su política de cookies. Del mismo modo, los enlaces a WhatsApp y a las webs de los transportistas abren servicios externos que aplican sus propias políticas.",
        ),
      ],
    },
    {
      id: "consenso",
      title: "Por qué no mostramos un banner",
      blocks: [
        p(
          "Según el artículo 5, apartado 3, de la Directiva 2002/58/CE (Directiva «ePrivacy»), incorporada a las leyes nacionales de los Estados miembros de la Unión Europea, almacenar información en tu dispositivo requiere tu consentimiento, salvo cuando sea estrictamente necesario para prestar el servicio que has solicitado. Las cookies técnicas y las tecnologías similares descritas arriba entran en esta excepción: para ellas basta con esta política.",
        ),
        p(
          "Así lo confirman también las indicaciones de las autoridades de protección de datos, por ejemplo las de la Autorité de protection des données / Gegevensbeschermingsautoriteit belga sobre las cookies y las directrices del Garante per la protezione dei dati personali italiano sobre cookies y otros instrumentos de seguimiento (resolución del 10 de junio de 2021).",
        ),
        p(
          "Por eso la web no muestra un banner de consentimiento. Si en el futuro introdujéramos cookies que no sean estrictamente necesarias, te pediríamos antes tu consentimiento.",
        ),
      ],
    },
    {
      id: "gestire",
      title: "Cómo gestionar o borrar las cookies",
      blocks: [
        p(
          "Puedes ver y borrar las cookies y los datos de los sitios web desde la configuración del navegador, normalmente en la sección Privacidad o Historial (por ejemplo, en Chrome, Safari, Firefox o Edge). También puedes bloquearlas, pero sin la cookie de idioma la web te volverá a preguntar qué idioma prefieres.",
        ),
        p(
          "Para el tratamiento de los datos personales consulta la ",
          link("Política de privacidad", legalRoutes.privacy),
          ". Si tienes preguntas, escríbenos ",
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
      title: "Vendedor",
      blocks: [p(`Los productos presentados en la web ${ctx.shopName} los vende:`), sellerIdentity(ctx, sellerLabels, placeholder)],
    },
    {
      id: "ambito",
      title: "Ámbito de aplicación",
      blocks: [
        p(
          "Estas condiciones regulan las compras realizadas en la web por clientes de la Unión Europea y de los demás países a los que enviamos. Al hacer un pedido declaras haberlas leído y aceptado.",
        ),
        p(
          "Si compras como consumidor, te corresponden en todo caso las protecciones previstas por el Derecho de la Unión Europea, en particular por la Directiva 2011/83/UE sobre los derechos de los consumidores y por la Directiva (UE) 2019/771 relativa a la venta de bienes, tal como se han incorporado a las leyes nacionales (por ejemplo, el Code de droit économique en Bélgica y el Codice del Consumo, Decreto Legislativo 206/2005, en Italia). Estas condiciones no limitan dichas protecciones.",
        ),
        p(
          "Estas condiciones están redactadas en francés y traducidas a los demás idiomas de la web. En caso de diferencias entre las versiones prevalece el texto francés, sin perjuicio de las normas imperativas de protección de los consumidores.",
        ),
      ],
    },
    {
      id: "prodotti",
      title: "Productos",
      blocks: [
        p(
          "Vendemos placas decorativas y otros artículos para regalar. Las medidas, el material, el precio y la disponibilidad se indican en la ficha de cada producto. Las imágenes son orientativas: los colores y los detalles pueden variar ligeramente según la pantalla.",
        ),
      ],
    },
    {
      id: "prezzi",
      title: "Precios e IVA",
      blocks: [
        p(
          "Los precios se expresan en euros y son precios finales para el consumidor: incluyen el IVA, cuando corresponda, según el régimen fiscal del vendedor. En las ventas a distancia a consumidores de otros países de la Unión Europea, el IVA puede aplicarse mediante el régimen de ventanilla única (OSS, One-Stop Shop), sin costes adicionales para ti.",
        ),
        p(
          "El total a pagar es el precio de los productos más la partida «Envío y gestión», que depende del país de envío y del peso del paquete y se muestra en la página de pago antes de la confirmación. No hay otros costes que pagarnos.",
        ),
        ...(ctx.shipping.world.length ? [customsNotice] : []),
      ],
    },
    {
      id: "ordine",
      title: "Pedido y formalización del contrato",
      blocks: [
        p(
          "Para hacer un pedido, añade los productos al carrito, elige el país de envío y continúa al pago. En la página de Stripe introduces tus datos de contacto, la dirección de envío y los datos de pago, y revisas el resumen antes de confirmar.",
        ),
        p(
          "El contrato se formaliza cuando se confirma el pago. Al terminar recibes un número de pedido con el formato ",
          code("PL-XXXXXX"),
          ": guárdalo, lo necesitarás para seguir el envío y para cualquier solicitud.",
        ),
        p(
          "Si, por un error excepcional, un producto pagado no estuviera disponible, te contactaremos y te reembolsaremos íntegramente el importe correspondiente.",
        ),
      ],
    },
    {
      id: "pagamento",
      title: "Pago",
      blocks: [
        p(
          "El pago se realiza en línea a través de Stripe con tarjeta de crédito o débito o con los demás métodos que Stripe ofrece en la página de pago. El importe se carga en el momento del pedido. No recibimos ni conservamos los datos de tu tarjeta.",
        ),
      ],
    },
    {
      id: "consegna",
      title: "Envío y entrega",
      blocks: [
        p(
          "Las zonas de envío, los plazos y el seguimiento se describen en la página ",
          link("Envíos y devoluciones", legalRoutes.shipping),
          ". Salvo acuerdo en contrario, entregamos los productos sin demora indebida y, en todo caso, en un plazo máximo de 30 días desde la formalización del contrato (art. 18 de la Directiva 2011/83/UE).",
        ),
        p(
          "El riesgo de pérdida o deterioro de los productos se te transmite cuando tú, o un tercero indicado por ti distinto del transportista, adquieres su posesión material (art. 20 de la Directiva 2011/83/UE).",
        ),
      ],
    },
    {
      id: "recesso",
      title: "Derecho de desistimiento",
      blocks: [
        p(
          "Si eres consumidor puedes desistir del contrato sin indicar el motivo en un plazo de 14 días desde el día en que tú, o un tercero indicado por ti distinto del transportista, recibes los productos; si los productos de un mismo pedido se entregan por separado, el plazo empieza a contar desde la recepción del último (art. 9 y siguientes de la Directiva 2011/83/UE).",
        ),
        h3("Cómo ejercerlo"),
        p(
          "Envíanos una declaración inequívoca ",
          ...contactChannels(ctx),
          ", indicando el número de pedido y los productos que quieres devolver. Puedes usar el modelo de formulario de desistimiento que figura más abajo, pero no es obligatorio. Basta con que la comunicación se envíe antes de que venza el plazo de 14 días.",
        ),
        h3("Devolución de los productos"),
        p(
          "Te indicaremos la dirección a la que enviar los productos, que deberás devolver sin demora indebida y, en todo caso, en un plazo máximo de 14 días desde la comunicación del desistimiento. Los costes directos de devolución corren de tu cuenta, salvo que el producto sea defectuoso o distinto del pedido.",
        ),
        p(
          "Los productos deben devolverse intactos y bien embalados. Solo eres responsable de la disminución de valor resultante de una manipulación distinta de la necesaria para establecer su naturaleza, sus características y su funcionamiento (art. 14 de la Directiva 2011/83/UE).",
        ),
        h3("Reembolso"),
        p(
          "Te reembolsaremos todos los pagos recibidos, incluidos los gastos de entrega estándar iniciales, sin demora indebida y, en todo caso, en un plazo máximo de 14 días desde el día en que recibamos la comunicación de tu desistimiento, utilizando el mismo medio de pago empleado en la compra y sin coste alguno para ti. Podemos retener el reembolso hasta haber recibido los productos o hasta que presentes una prueba de su devolución, según qué condición se cumpla primero (art. 13 de la Directiva 2011/83/UE).",
        ),
        ...withdrawalForm(ctx),
      ],
    },
    {
      id: "garanzia",
      title: "Garantía legal de conformidad",
      blocks: [
        p(
          "Todos los productos disfrutan de la garantía legal de conformidad prevista por la Directiva (UE) 2019/771, tal como se ha incorporado a la ley nacional aplicable (en Italia, por ejemplo, los artículos 128 y siguientes del Codice del Consumo). El vendedor responde de las faltas de conformidad que existan en el momento de la entrega y se manifiesten en un plazo de al menos dos años desde la entrega; la ley de tu país puede prever un plazo más largo. Se presume que las faltas de conformidad que se manifiesten en el plazo de un año desde la entrega ya existían en el momento de la entrega, salvo prueba en contrario.",
        ),
        p(
          "En caso de defecto puedes solicitar la reparación o la sustitución del producto sin coste y, en los casos previstos por la ley, una reducción del precio o la resolución del contrato. Escríbenos ",
          ...contactChannels(ctx),
          " con el número de pedido, una breve descripción y algunas fotos del problema.",
        ),
      ],
    },
    {
      id: "reclami",
      title: "Reclamaciones y resolución de litigios",
      blocks: [
        p("Para cualquier reclamación escríbenos ", ...contactChannels(ctx), ": buscaremos una solución lo antes posible."),
        p(
          "Si no llegamos a un acuerdo, puedes acudir a una entidad de resolución alternativa de litigios (ADR) reconocida en tu país o en el del vendedor. Por ejemplo:",
        ),
        list(
          [
            strong("Bélgica"),
            ": Service de Médiation pour le Consommateur / Consumentenombudsdienst (",
            link("www.mediationconsommateur.be", "https://www.mediationconsommateur.be"),
            ");",
          ],
          [
            strong("Italia"),
            ": las entidades ADR inscritas en la lista que mantiene el Ministerio de Empresas y del Made in Italy (MIMIT).",
          ],
        ),
        p(
          "Para los litigios con un vendedor de otro país de la Unión Europea también puedes pedir asistencia gratuita a la red de Centros Europeos del Consumidor (ECC-Net), presente en todos los Estados miembros. Se mantiene en todo caso tu derecho a acudir a los tribunales.",
        ),
        p(
          "La plataforma europea de resolución de litigios en línea (ODR) se cerró el 20 de julio de 2025, en aplicación del Reglamento (UE) 2024/3228, y ya no está disponible.",
        ),
      ],
    },
    {
      id: "legge",
      title: "Ley aplicable y jurisdicción competente",
      blocks: [
        p(
          "El contrato se rige por la ley belga, la ley del país del vendedor. Si eres consumidor, conforme al artículo 6 del Reglamento (CE) n.º 593/2008 («Roma I»), esta elección no te priva de la protección que te ofrecen las disposiciones imperativas más favorables de la ley del país en el que tengas tu residencia habitual.",
        ),
        p(
          "Para los litigios con consumidores domiciliados en la Unión Europea se aplica el artículo 18 del Reglamento (UE) n.º 1215/2012 («Bruselas I bis»): puedes demandar ante los tribunales del Estado miembro de tu domicilio o ante los del Estado miembro del vendedor, mientras que el vendedor solo puede demandarte ante los tribunales del Estado miembro de tu domicilio.",
        ),
      ],
    },
  ];
}

function shipping(ctx: LegalContext): LegalSection[] {
  const zones: LegalInline[][] = [];
  if (ctx.shipping.home) zones.push([strong(ctx.shipping.home)]);
  if (ctx.shipping.foreign.length) zones.push([strong("Países extranjeros"), `: ${ctx.joinList(ctx.shipping.foreign)}.`]);
  if (ctx.shipping.world.length) zones.push([strong("Resto del mundo"), `: ${ctx.joinList(ctx.shipping.world)}.`]);

  return [
    {
      id: "zone",
      title: "Dónde enviamos",
      blocks: [
        ...(zones.length
          ? [p("Por ahora enviamos a estas zonas:"), { kind: "list", items: zones } satisfies LegalBlock]
          : [p("Las zonas de envío se están definiendo. Escríbenos ", ...contactChannels(ctx), " para saber si podemos enviar a tu país.")]),
        p("El país de envío se elige en el carrito, antes de pasar al pago."),
      ],
    },
    {
      id: "costi",
      title: "Gastos de envío",
      blocks: [
        p(
          "El coste depende del país de destino y del peso del paquete (es decir, de cuántos y qué artículos pidas) y se indica en la página de pago en la partida «Envío y gestión», antes de que confirmes el pedido. Los pedidos demasiado grandes para un solo paquete se acuerdan por WhatsApp.",
        ),
        ...(ctx.shipping.world.length ? [customsNotice] : []),
      ],
    },
    {
      id: "tempi",
      title: "Plazos de preparación y entrega",
      blocks: [
        p(
          "Normalmente preparamos el paquete y lo entregamos al transportista en un plazo de 2 a 5 días laborables desde el pago. Es una indicación orientativa: en los periodos de mayor demanda pueden hacer falta algunos días más.",
        ),
        p(
          `Enviamos con Mondial Relay. Solo si el envío con Mondial Relay no es posible recurrimos a otro transportista (${otherCarriers(ctx)}). A esto se suman los plazos del transportista, que dependen del destino. Salvo acuerdo en contrario, la entrega se realiza en todo caso en un plazo máximo de 30 días desde la formalización del contrato (art. 18 de la Directiva 2011/83/UE).`,
        ),
      ],
    },
    {
      id: "tracciamento",
      title: "Aviso de envío y seguimiento",
      blocks: [
        p("Cuando sale el paquete te avisamos por WhatsApp o por correo electrónico con el nombre del transportista y el número de seguimiento."),
        p(
          "Puedes comprobar el estado del pedido en cualquier momento en la página ",
          link("Seguir pedido", "/traccia-ordine"),
          ", introduciendo el número de pedido (con el formato ",
          code("PL-XXXXXX"),
          ") y el correo electrónico usado para el pago.",
        ),
      ],
    },
    {
      id: "danni",
      title: "Paquete dañado o incompleto",
      blocks: [
        p(
          "En el momento de la entrega comprueba que el embalaje esté intacto. Si está visiblemente dañado, cuando sea posible acepta el paquete «con reservas», indicándoselo al transportista.",
        ),
        p(
          "Si el producto llega dañado o no corresponde al pedido, te pedimos que nos escribas, si es posible en las 48 horas siguientes a la entrega, ",
          ...contactChannels(ctx),
          ", con el número de pedido y algunas fotos del paquete y del producto: nos ayuda a resolverlo más rápido con el transportista. Te propondremos la sustitución o el reembolso. Esta solicitud no limita en modo alguno la ",
          link("garantía legal de conformidad", `${legalRoutes.sales}#garanzia`),
          ".",
        ),
      ],
    },
    {
      id: "resi",
      title: "Devoluciones y derecho de desistimiento",
      blocks: [
        p(
          "Si eres consumidor tienes 14 días desde la entrega para desistir del contrato sin indicar el motivo, como prevé la Directiva 2011/83/UE. Para ejercer el desistimiento escríbenos con el número de pedido: te indicaremos cómo enviar la devolución. Los gastos de devolución corren de tu cuenta, salvo en el caso de productos defectuosos o no conformes con el pedido.",
        ),
        p(
          "El reembolso, incluidos los gastos de entrega estándar iniciales, se realiza en un plazo de 14 días desde tu comunicación de desistimiento, con el mismo medio de pago; podemos esperar a recibir los productos o la prueba de su envío. Todos los detalles, incluido el modelo de formulario de desistimiento, están en las ",
          link("Condiciones de venta", `${legalRoutes.sales}#recesso`),
          ".",
        ),
      ],
    },
  ];
}

export const legalEs: LegalDocuments = { privacy, cookie, sales, shipping };

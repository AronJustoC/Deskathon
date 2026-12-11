# Investigación: ecommerce con IA para personas no técnicas (panel de Deska)

Consulta: 2026-12-10. Convención: las estrellas de GitHub se leyeron con `gh` ese día (verificadas). Todo precio salió de resúmenes de búsqueda web de terceros, no de la página oficial: va marcado **no verificado**. Contexto: `/home/aron/2027/Deskathon/docs/plataforma-deska/deska-paneles.md` y `/home/aron/2027/Deskathon/docs/propuestas/producto-agentes-no-tecnicos.md`.

## Resumen

1. Shopify, Wix y Tiendanube ya generan tienda y textos con IA dentro de su suscripción; el hueco está en lo que queda fuera: fotos, cobros locales, atención por WhatsApp y orden de inventario.
2. En LATAM el canal real es WhatsApp: catálogo + link de pago (Mercado Pago); el pago nativo en el chat no está disponible en la mayoría de países [S9, no verificado con Meta].
3. En 2026 la tendencia es "comercio agéntico": vender a través de ChatGPT, Copilot y Gemini (Shopify Agentic Storefronts, Stripe ACP) y exigir catálogos "legibles por IA".
4. En GitHub no hay un "AI store builder" popular y reutilizable; lo reutilizable son piezas: plataformas headless (Medusa, Saleor), WhatsApp (Evolution API), soporte (Chatwoot), pagos (stripe/ai, SDK Mercado Pago), automatización (n8n, Dify) y recorte de fondo (rembg).
5. Un panel de Deska encaja como "encargo" tipo formulario: foto + datos -> catálogo, textos, imágenes y mensajes listos, delegando la tienda y el cobro a plataformas existentes.

## Herramientas comerciales

Precios: todos **no verificados** (leídos en snippets de terceros, no en la página oficial).

| Nombre | Qué resuelve | Precio aproximado (no verificado) | Fuente |
|---|---|---|---|
| Shopify (Magic, Sidekick, AI store builder) | Tienda desde un prompt, textos y asistente dentro del admin | IA incluida; plan Basic ~19 USD/mes anual, ~25 mensual. Posible renombrado a "AI store builder" y "built-in commerce AI" en dic 2026 (una sola fuente) | S1 |
| Shopify Agentic Storefronts | Catálogo visible en ChatGPT, Copilot, Gemini; checkout en la tienda del comerciante | Sin comisión extra salvo procesamiento (según Shopify, promocional) | S3 |
| Wix (Harmony, AI builder) | Sitio y tienda por prompt o editor visual | Planes de tienda ~29 a 159 USD/mes anual; procesamiento 2,9% + 0,30 USD | S2 |
| Base44 (de Wix) | Apps con IA (no tiendas) | Free; 16 / 40 / 80 / 160 USD/mes por créditos | S2 |
| Square Online | Tienda gratis ligada a su POS; sin constructor IA de tienda confirmado ("Square AI" es reportería) | Free; Plus ~49; Premium ~149 USD/mes; 2,9% + 0,30 USD (algunas fuentes 3,3%) | S4 |
| Tiendanube + Meta Business AI / Chat Nube | IA en WhatsApp que arma carrito y cobra con Pago Nube; consulta inventario y pedidos | No encontrado | S9 |
| Mercado Pago (WhatsApp Business) | Catálogo + link de pago + respuestas automáticas | No encontrado (es contenido de marketing, no un anuncio de producto) | S10 |
| Stripe Agentic Commerce Suite / ACP | Vender a agentes de IA con tokens de pago compartidos | No encontrado; lista de espera, páginas "US only" | S5 |
| Photoroom (API) | Recorte de fondo y edición de imagen de producto | 0,02 USD/imagen (fondo), 0,10 USD/llamada (edición IA); planes desde 20 USD/mes | S6 |
| Framer, Pebblely | No se encontraron datos en esta pasada | no investigado | - |

Qué les falta a sus usuarios (según las fuentes): Square casi no tiene IA de creación; el procesamiento y el cobro local dependen de otro proveedor; impuestos, envíos y fulfillment siguen a cargo del comerciante incluso con Stripe ACP [S5]; en Shopify el checkout de ChatGPT volvió a la tienda propia [S3].

## Repos de GitHub

Estrellas verificadas con `gh` el 2026-12-10. Las búsquedas con `gh search repos` ("ai ecommerce", "ai store builder", "llm storefront", "whatsapp ecommerce bot", "product description generator") no devolvieron repos con más de 200 estrellas que sean constructores IA de tienda; los de "product description" son investigación académica antigua (KOBE 240, productner 248). Por eso se listan piezas reutilizables.

| Nombre | URL | Estrellas | Licencia | Qué hace | Aplicable a panel |
|---|---|---|---|---|---|
| medusajs/medusa | https://github.com/medusajs/medusa | 37737 | "other" (revisar) | Plataforma de comercio headless (TS), se presenta "para agentes y desarrolladores" | Sí, como backend de tienda llamado por un agente; no como panel directo |
| saleor/saleor | https://github.com/saleor/saleor | 23650 | BSD-3 | API de comercio headless (Python/GraphQL) | Parcial: backend alternativo |
| vendurehq/vendure | https://github.com/vendurehq/vendure | 8647 | "other" (revisar) | Comercio headless NestJS/GraphQL | Parcial |
| stripe/ai | https://github.com/stripe/ai | 2128 | MIT | Herramientas para agentes con Stripe (cobros, productos) | Sí, como agente de cobro (solo donde Stripe opere) |
| agentic-commerce-protocol/agentic-commerce-protocol | https://github.com/agentic-commerce-protocol/agentic-commerce-protocol | 1615 | Apache-2.0 | Estándar abierto para que agentes compren | No como panel; sí como referencia de catálogo |
| Shopify/Shopify-AI-Toolkit | https://github.com/Shopify/Shopify-AI-Toolkit | 666 | MIT | Plugins para CLIs e IDEs de agentes sobre Shopify | Sí, como agente (requiere tienda Shopify) |
| GeLi2001/shopify-mcp | https://github.com/GeLi2001/shopify-mcp | 253 | MIT | Servidor MCP para operar una tienda Shopify | Sí, como agente |
| evolution-foundation/evolution-api | https://github.com/evolution-foundation/evolution-api | 10325 | "other" (revisar) | API de WhatsApp de código abierto | Sí, como agente de atención; riesgo de términos de WhatsApp si usa WhatsApp Web |
| chatwoot/chatwoot | https://github.com/chatwoot/chatwoot | 41253 | "other" (revisar) | Bandeja omnicanal de atención | Parcial: se autoaloja, pesado para no técnicos |
| n8n-io/n8n | https://github.com/n8n-io/n8n | 213744 | "other" (fair-code) | Automatización con IA nativa | Parcial: motor, no UI para no técnicos |
| langgenius/dify | https://github.com/langgenius/dify | 162789 | "other" | Flujos y RAG con agentes | Parcial |
| danielgatis/rembg | https://github.com/danielgatis/rembg | 26094 | MIT | Quita el fondo de fotos | Sí, como herramienta de agente (fotos de producto) |
| mercadopago/sdk-nodejs | https://github.com/mercadopago/sdk-nodejs | 492 | MIT | SDK oficial de Mercado Pago | Sí, para links de pago en LATAM |

Notas: la clave de licencia "other" la devuelve GitHub cuando no es una licencia estándar; leer el archivo LICENSE antes de reutilizar. No se verificó que ningún repo funcione dentro del sandbox de un panel (`network` y permisos se declaran en `panel.json`).

## Necesidades reales de usuarios no técnicos

1. Fotos de producto presentables sin estudio: los vendedores pierden en mediana 15 minutos por imagen y casi 6 de cada 10 dicen haber perdido ventas por malas fotos [S6b; encuesta de Photoroom, muestra de sus usuarios, 1356 vendedores].
2. Delegar trabajo administrativo: el dueño promedio cumple 5 roles; quiere delegar contabilidad (25%), marketing (21%) y redes (18%) [S7; encuesta de Adobe Express, 1000 dueños de EE. UU.].
3. Catálogo ordenado para IA: solo 23% de las pymes tiene 80% o más de su catálogo en formato legible por IA [S7b; encuesta encargada por PayPal].
4. Vender y cobrar por WhatsApp con catálogo y link de pago [S9, S10].
5. Atención que no se pare: respuestas automáticas con acceso a inventario, precios y estado de pedido [S9].
6. Medir el tráfico que llega desde agentes de IA: solo 37% de las pymes puede rastrearlo [S7b].
7. Impuestos, envíos e inventario siguen siendo manuales aun con IA [S5].
8. Facturación local: no se investigó en esta pasada (hueco para una segunda ronda por país).

## Tendencias 2026

- Shopify Agentic Storefronts: el catálogo del comerciante aparece en ChatGPT, Copilot, AI Mode de Google y Gemini; el checkout en ChatGPT se movió de dentro del chat a la tienda propia [S3].
- Stripe Agentic Commerce Suite + ACP: vender a múltiples agentes con tokens de pago compartidos; socios citados: Microsoft Copilot, Anthropic, Perplexity, Vercel, Lovable, Replit, Bolt [S5].
- Constructores de apps por prompt (Wix Harmony, Base44) acercan "tienda a medida" al público no técnico [S2].
- WhatsApp con IA que cierra ventas (Tiendanube + Meta Business AI) [S9]. Las cifras de conversión que citan son de Tiendanube, no verificadas.
- Problema que resuelven: descubrimiento por agentes y cierre de venta sin humano. Problema que no resuelven: calidad de datos del catálogo, logística e impuestos.

## Fuentes (consultadas 2026-12-10)

Marcadas como resumen de búsqueda: el contenido se leyó en el resultado del buscador, no abriendo la página.

| ID | URL |
|---|---|
| S1 | https://www.shopify.com/ai ; https://eseospace.com/blog/shopify-sidekick-and-magic/ ; https://pricingsaas.com/companies/shopify/diffs/2026W50 |
| S2 | https://www.expertmarket.com/website-sales/wix-pricing ; https://toolquestor.com/vs/base44-vs-wix |
| S3 | https://www.shopify.com/news/winter-26-edition-agentic-storefronts ; https://www.modernretail.co/technology/shopify-says-purchases-are-coming-inside-chatgpt-through-agentic-storefronts-as-openai-retreats-on-instant-checkout/ |
| S4 | https://squareup.com/us/en/online-store/plans ; https://tech.co/website-builders/square-online-store-review |
| S5 | https://stripe.com/us/newsroom/news/agentic-commerce-suite |
| S6 | https://docs.photoroom.com/getting-started/pricing |
| S6b | https://www.photoroom.com/it/industry-trends/product-photography-cost-for-smbs |
| S7 | https://www.adobe.com/express/learn/blog/survey-small-business-owners-wear-many-hats |
| S7b | https://www.paypal.com/us/brc/article/ai-for-small-business-agentic-commerce |
| S9 | https://www.xataka.com.mx/comercio-electronico/whatsapp-principal-medio-para-vender-mexico-meta-tiendanube-creen-que-ahora-ia-puede-hacer-trabajo ; https://guiawabusiness.cliengo.com/in-chat-checkout-whatsapp |
| S10 | https://www.mercadopago.com.mx/blog/vender-whatsapp-catalogo-atencion-cobro |
| GH | Repos de la tabla, leídos con `gh repo view` y `gh search repos` el 2026-12-10 |

Limitaciones: WebSearch en modo standard, un único pase; no se abrieron las páginas oficiales de precios; Framer, Pebblely, envíos y facturación quedan sin cubrir.

import { PRODUCTS, STORES } from '@/data/catalog';

export interface BotQuickAction {
  id: string;
  label: string;
  type: 'navigate' | 'apply_coupon' | 'add_ice' | 'advance_order' | 'prompt';
  payload: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  actions?: BotQuickAction[];
}

export interface BotContextSnapshot {
  userName: string;
  address: string;
  cartCount: number;
  cartTotal: number;
  appliedCoupon: string | null;
  activeOrder?: {
    id: string;
    storeName: string;
    status: string;
    eta: string;
    total: number;
    courierName: string;
  };
  lastOrder?: {
    id: string;
    storeName: string;
    total: number;
  };
  geminiApiKey?: string;
}

function nowTime(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function createInitialBotGreeting(userName: string, hasActiveOrder: boolean): ChatMessage {
  const firstName = userName.trim().split(' ')[0] || 'amigo';
  return {
    id: 'bot-welcome',
    sender: 'bot',
    timestamp: nowTime(),
    text: hasActiveOrder
      ? `¡Hola ${firstName}! Soy DrinkBot IA, tu asistente inteligente de Drinkalo. Veo que tienes un pedido en curso ahora mismo. ¿En qué te ayudo hoy?`
      : `¡Hola ${firstName}! Soy DrinkBot IA, el asistente inteligente 24/7 de Drinkalo. Puedo rastrear tus pedidos, calcular cuánto hielo y bebida necesitas para una reunión, aplicar cupones o resolver cualquier problema con pagos y entregas.`,
    actions: [
      {
        id: 'act-track',
        label: '¿Dónde está mi pedido?',
        type: 'prompt',
        payload: '¿Cuál es el estado de mi pedido?',
      },
      {
        id: 'act-calc',
        label: 'Calcular bebidas y hielo p/ fiesta',
        type: 'prompt',
        payload: 'Somos 10 personas en una reunión, ¿cuánto hielo y bebida recomiendas?',
      },
      {
        id: 'act-coupon',
        label: '¿Tienen algún cupón activo?',
        type: 'prompt',
        payload: '¿Qué cupones de descuento tienen disponibles?',
      },
      {
        id: 'act-issue',
        label: 'Problema con un producto / reembolso',
        type: 'prompt',
        payload: 'Tuve un inconveniente con un producto de mi pedido',
      },
    ],
  };
}

async function tryGeminiReply(
  userText: string,
  ctx: BotContextSnapshot,
  history: ChatMessage[]
): Promise<string | null> {
  const apiKey = ctx.geminiApiKey?.trim();
  if (!apiKey) return null;

  try {
    const catalogSummary = STORES.map(
      (s) => `${s.name} (${s.deliveryTime}, envío ${s.deliveryFee === 0 ? 'Gratis' : '$' + s.deliveryFee})`
    ).join('; ');
    const systemInstruction = `Eres DrinkBot IA, el asistente de soporte inteligente de Drinkalo (app tipo Uber Eats en color azul pastel para entrega rápida de bebidas alcohólicas, cigarros y hielo).
Responde siempre en español cálido, conciso (máximo 4-5 frases) y resolutivo.
Datos en tiempo real del cliente:
- Nombre: ${ctx.userName}
- Dirección actual: ${ctx.address}
- Carrito: ${ctx.cartCount} artículos ($${ctx.cartTotal.toFixed(2)}), cupón aplicado: ${ctx.appliedCoupon || 'ninguno'}.
- Pedido activo: ${
      ctx.activeOrder
        ? `#${ctx.activeOrder.id} de ${ctx.activeOrder.storeName}, estado "${ctx.activeOrder.status}", llega en ${ctx.activeOrder.eta}, repartidor ${ctx.activeOrder.courierName}, total $${ctx.activeOrder.total.toFixed(2)}`
        : 'No tiene pedido en tránsito en este momento'
    }.
- Cupones reales de la app: DRINKALO10 (10% de descuento) y ENVIOGRATIS (envío $0).
- Negocios aliados: ${catalogSummary}.
- Políticas: Venta de alcohol y tabaco estrictamente +18 años con documento al recibir. Garantía Frío Drinkalo: si el hielo llega derretido o las cervezas calientes, reembolso inmediato o reposición sin costo.`;

    const recentContents = history.slice(-6).map((m) => ({
      role: m.sender === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));
    recentContents.push({ role: 'user', parts: [{ text: userText }] });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: recentContents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 320 },
        }),
      }
    );

    if (!response.ok) return null;
    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return typeof reply === 'string' && reply.trim().length > 0 ? reply.trim() : null;
  } catch {
    return null;
  }
}

export async function generateSmartSupportReply(
  userText: string,
  ctx: BotContextSnapshot,
  history: ChatMessage[]
): Promise<ChatMessage> {
  const normalized = userText
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // Si configuró API Key de Gemini, intentamos respuesta generativa enriquecida con acciones inteligentes
  const cloudReply = await tryGeminiReply(userText, ctx, history);
  if (cloudReply) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      timestamp: nowTime(),
      text: cloudReply,
      actions: ctx.activeOrder
        ? [
            {
              id: `go-ord-${Date.now()}`,
              label: `Ver pedido #${ctx.activeOrder.id}`,
              type: 'navigate',
              payload: `/order/${ctx.activeOrder.id}`,
            },
          ]
        : undefined,
    };
  }

  // Motor Inteligente Contextual Local (0 latencia de red, conoce pedidos, carrito, cálculos y políticas)
  const firstName = ctx.userName.trim().split(' ')[0] || 'Cliente';

  // 1. Seguimiento / dónde está mi pedido
  if (
    normalized.includes('pedido') ||
    normalized.includes('donde esta') ||
    normalized.includes('repartidor') ||
    normalized.includes('demora') ||
    normalized.includes('tarda') ||
    normalized.includes('estado')
  ) {
    if (ctx.activeOrder) {
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        timestamp: nowTime(),
        text: `${firstName}, revisé tu pedido activo #${ctx.activeOrder.id} de **${ctx.activeOrder.storeName}**:\n\n• Estado actual: ${ctx.activeOrder.status}\n• Repartidor asignado: ${ctx.activeOrder.courierName} (bolso isotérmico activo)\n• Tiempo estimado: ${ctx.activeOrder.eta}\n• Dirección: ${ctx.address}`,
        actions: [
          {
            id: 'view-order',
            label: `Abrir mapa / detalle #${ctx.activeOrder.id}`,
            type: 'navigate',
            payload: `/order/${ctx.activeOrder.id}`,
          },
          {
            id: 'sim-step',
            label: 'Priorizar entrega ahora',
            type: 'advance_order',
            payload: ctx.activeOrder.id,
          },
        ],
      };
    }

    if (ctx.lastOrder) {
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        timestamp: nowTime(),
        text: `No tienes ningún pedido en camino ahora mismo, ${firstName}. Tu último pedido fue el #${ctx.lastOrder.id} en ${ctx.lastOrder.storeName} ($${ctx.lastOrder.total.toFixed(2)}). ¿Quieres repetirlo desde Favoritos o explorar tiendas abiertas 24/7?`,
        actions: [
          {
            id: 'go-favs',
            label: 'Ir a Favoritos / Repetir pedido',
            type: 'navigate',
            payload: '/favorites',
          },
          {
            id: 'go-home',
            label: 'Explorar negocios',
            type: 'navigate',
            payload: '/',
          },
        ],
      };
    }
  }

  // 2. Calculadora inteligente para fiestas / reuniones / cuánto hielo
  if (
    normalized.includes('personas') ||
    normalized.includes('fiesta') ||
    normalized.includes('reunion') ||
    normalized.includes('cuanto hielo') ||
    normalized.includes('calcular') ||
    normalized.includes('recomienda')
  ) {
    const matchNum = normalized.match(/(\d+)/);
    const guests = matchNum ? Math.max(2, Math.min(100, parseInt(matchNum[1], 10))) : 8;
    const iceKg = Math.ceil(guests * 0.85);
    const iceBags5kg = Math.max(1, Math.ceil(iceKg / 5));
    const bottles = Math.max(1, Math.ceil(guests / 5));
    const sixPacks = Math.max(1, Math.ceil(guests / 3));

    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      timestamp: nowTime(),
      text: `Para **${guests} personas** (duración ~4-5 horas), mi cálculo recomendado en Drinkalo es:\n\n• Hielo: **${iceBags5kg} bolsas de 5 kg** (${iceBags5kg * 5} kg en total para vasos + enfriar bebidas).\n• Destilados: **${bottles} botella(s) de 750ml** ( rinde ~16 tragos c/u ).\n• Cervezas: **${sixPacks} Six-Packs** bien fríos.\n\n¿Quieres que agregue una bolsa de Hielo Cristalino 5kg a tu carrito para empezar?`,
      actions: [
        {
          id: 'add-ice-now',
          label: 'Agregar Hielo 5kg ($3.50) al carrito',
          type: 'add_ice',
          payload: 'prod-hielo-cristal-5kg',
        },
        {
          id: 'see-combos',
          label: 'Ver Combos Fiesta',
          type: 'navigate',
          payload: '/store/bodega-azul',
        },
      ],
    };
  }

  // 3. Cupones / descuentos / promociones
  if (
    normalized.includes('cupon') ||
    normalized.includes('descuento') ||
    normalized.includes('promo') ||
    normalized.includes('codigo') ||
    normalized.includes('oferta')
  ) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      timestamp: nowTime(),
      text: `¡Claro, ${firstName}! Tienes estos códigos activos hoy en Drinkalo:\n\n• **DRINKALO10** → 10% de descuento directo en tu carrito.\n• **ENVIOGRATIS** → Envío $0.00 en cualquier licorería.\n\nAdemás, *Ice & Smoke Express* tiene envío gratis automático. Puedo aplicarte DRINKALO10 con un toque:`,
      actions: [
        {
          id: 'apply-d10',
          label: 'Aplicar cupón DRINKALO10',
          type: 'apply_coupon',
          payload: 'DRINKALO10',
        },
        {
          id: 'apply-free',
          label: 'Aplicar ENVIOGRATIS',
          type: 'apply_coupon',
          payload: 'ENVIOGRATIS',
        },
      ],
    };
  }

  // 4. Problemas con producto / hielo derretido / cerveza caliente / reembolso
  if (
    normalized.includes('problema') ||
    normalized.includes('inconveniente') ||
    normalized.includes('reembolso') ||
    normalized.includes('derretido') ||
    normalized.includes('caliente') ||
    normalized.includes('falt') ||
    normalized.includes('equivoc') ||
    normalized.includes('mal')
  ) {
    const orderRef = ctx.activeOrder?.id || ctx.lastOrder?.id || 'reciente';
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      timestamp: nowTime(),
      text: `Lamento mucho eso, ${firstName}. En Drinkalo cuentas con **Garantía Frío & Sellado**: si una bebida llegó tibia, el hielo se derritió o faltó un producto en tu pedido #${orderRef}, te generamos reposición express sin costo o crédito/reembolso inmediato en tu método de pago. ¿Cómo prefieres resolverlo?`,
      actions: [
        {
          id: 'refund-credit',
          label: 'Solicitar crédito inmediato + cupón 10%',
          type: 'apply_coupon',
          payload: 'DRINKALO10',
        },
        {
          id: 'human-agent',
          label: 'Escalar a supervisor humano',
          type: 'prompt',
          payload: 'Quiero escalar mi caso a un agente humano prioritario',
        },
      ],
    };
  }

  // 5. Escalar a humano
  if (
    normalized.includes('humano') ||
    normalized.includes('agente') ||
    normalized.includes('persona') ||
    normalized.includes('supervisor') ||
    normalized.includes('llamar')
  ) {
    const ticket = `DRK-${Math.floor(10000 + Math.random() * 90000)}`;
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      timestamp: nowTime(),
      text: `He creado el ticket prioritario **#${ticket}** con los datos de tu perfil (${ctx.userName}) y dirección (${ctx.address}). Un especialista de soporte en vivo de Drinkalo te atenderá en menos de 2 minutos por este mismo chat o vía telefónica.`,
    };
  }

  // 6. Pagos / métodos / efectivo / tarjeta
  if (
    normalized.includes('pago') ||
    normalized.includes('tarjeta') ||
    normalized.includes('efectivo') ||
    normalized.includes('apple pay') ||
    normalized.includes('transferencia')
  ) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      timestamp: nowTime(),
      text: `Aceptamos Tarjetas de Crédito y Débito (Visa, Mastercard, Amex), Apple Pay / Google Pay, Transferencia instantánea y Efectivo al recibir. Actualmente tienes ${ctx.cartCount} producto(s) en tu carrito por $${ctx.cartTotal.toFixed(2)}.`,
      actions:
        ctx.cartCount > 0
          ? [
              {
                id: 'go-checkout',
                label: 'Ir a mi Carrito y Pagar',
                type: 'navigate',
                payload: '/cart',
              },
            ]
          : undefined,
    };
  }

  // 7. Dirección / perfil / +18 edad
  if (
    normalized.includes('direccion') ||
    normalized.includes('ubicacion') ||
    normalized.includes('perfil') ||
    normalized.includes('edad') ||
    normalized.includes('18') ||
    normalized.includes('documento')
  ) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      timestamp: nowTime(),
      text: `Tu dirección activa es **${ctx.address}**. Puedes actualizar tu nombre, teléfono, dirección y documento desde tu Perfil. Recuerda que para bebidas alcohólicas y cigarros el repartidor puede verificar mayoría de edad (+18) al entregar.`,
      actions: [
        {
          id: 'edit-prof',
          label: 'Editar mi Perfil / Dirección',
          type: 'navigate',
          payload: '/profile',
        },
      ],
    };
  }

  // 8. Búsqueda de productos específicos en el chat (ej. "tienen whisky", "cigarros marlboro", "hielo")
  const matchedProduct = PRODUCTS.find(
    (p) =>
      normalized.includes(p.name.toLowerCase().split(' ')[0]) ||
      (normalized.includes('whisky') && p.id.includes('buchanans')) ||
      (normalized.includes('tequila') && p.id.includes('don-julio')) ||
      (normalized.includes('marlboro') && p.id.includes('marlboro')) ||
      (normalized.includes('cigarro') && p.categoryId === 'cigarros') ||
      (normalized.includes('cerveza') && p.categoryId === 'cervezas') ||
      (normalized.includes('hielo') && p.id === 'prod-hielo-cristal-5kg')
  );

  if (matchedProduct) {
    const store = STORES.find((s) => s.id === matchedProduct.storeId);
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      timestamp: nowTime(),
      text: `¡Sí tenemos! Te recomiendo **${matchedProduct.name}** disponible en **${store?.name || 'tienda oficial'}** desde **$${matchedProduct.basePrice.toFixed(2)}** (entrega en ${store?.deliveryTime || '20 min'}). ¿Quieres verlo a detalle?`,
      actions: [
        {
          id: 'open-prod',
          label: `Ver ${matchedProduct.name}`,
          type: 'navigate',
          payload: `/product/${matchedProduct.id}`,
        },
        {
          id: 'open-store',
          label: `Ir a ${store?.name || 'la tienda'}`,
          type: 'navigate',
          payload: `/store/${matchedProduct.storeId}`,
        },
      ],
    };
  }

  // Respuesta inteligente general
  return {
    id: `bot-${Date.now()}`,
    sender: 'bot',
    timestamp: nowTime(),
    text: `Entendido, ${firstName}. Puedo ayudarte al instante con cualquiera de estas opciones sobre tus pedidos de bebidas, cigarros o hielo en Drinkalo:`,
    actions: [
      {
        id: 'fb-1',
        label: 'Estado de mi pedido',
        type: 'prompt',
        payload: '¿Cuál es el estado de mi pedido?',
      },
      {
        id: 'fb-2',
        label: 'Aplicar cupón 10% OFF',
        type: 'apply_coupon',
        payload: 'DRINKALO10',
      },
      {
        id: 'fb-3',
        label: 'Calcular hielo y bebida p/ reunión',
        type: 'prompt',
        payload: 'Somos 12 personas en una fiesta, ¿qué recomiendas?',
      },
      {
        id: 'fb-4',
        label: 'Hablar con un agente',
        type: 'prompt',
        payload: 'Quiero hablar con un agente humano',
      },
    ],
  };
}

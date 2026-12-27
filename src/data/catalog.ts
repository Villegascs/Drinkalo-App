export type CategoryId =
  | 'all'
  | 'licores'
  | 'cervezas'
  | 'cigarros'
  | 'hielo'
  | 'vinos'
  | 'combos';

export interface CategoryItem {
  id: Exclude<CategoryId, 'all'>;
  title: string;
  subtitle: string;
  icon: string;
  accentBg: string;
  image: string;
}

export interface Store {
  id: string;
  name: string;
  tagline: string;
  verified: boolean;
  rating: number;
  reviewCount: number;
  deliveryTime: string;
  deliveryFee: number; // 0 = Gratis
  minOrder: number;
  isOpen24h?: boolean;
  schedule: string;
  distance: string;
  avatarColor: string;
  coverImage: string;
  logoImage: string;
  tags: string[];
  categories: Exclude<CategoryId, 'all'>[];
}

export interface PresentationOption {
  id: string;
  label: string;       // Ej: "750ml", "Six Pack", "Cajetilla x20", "5 kg"
  shortCode: string;   // Ej: "750ml", "6PK", "x20", "5KG" (para los cuadros estilo referencia)
  price: number;
}

export interface Product {
  id: string;
  storeId: string;
  categoryId: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  name: string;
  subtitle: string;
  description: string;
  basePrice: number;
  originalPrice?: number;
  badge?: string;
  isColdGuaranteed?: boolean;
  requiresAgeCheck: boolean;
  rating: number;
  image: string;
  gallery: string[];
  fallbackIcon: string;
  presentations: PresentationOption[];
}

export interface PromoBanner {
  id: string;
  tag: string;
  sponsor: string;
  title: string;
  subtitle: string;
  ctaText: string;
  bgColor: string;
  waveColor: string;
  couponCode?: string;
  targetCategory?: CategoryId;
  targetStoreId?: string;
  targetProductId?: string;
  image: string;
}

export const PROMO_BANNERS: PromoBanner[] = [
  {
    id: 'promo-1',
    tag: 'Oferta Limitada',
    sponsor: 'Anuncio · Drinkalo',
    title: 'Tu 1er pedido con\n10% OFF + Hielo Frío',
    subtitle: 'Usa el cupón DRINKALO10 al pagar',
    ctaText: 'Pedir Ahora',
    bgColor: '#89BFF8',
    waveColor: '#A9D3FB',
    couponCode: 'DRINKALO10',
    targetStoreId: 'bodega-azul',
    image:
      'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'promo-2',
    tag: 'Envío Gratis',
    sponsor: 'Anuncio · Ice & Smoke',
    title: 'Hielo Cristalino 5kg &\nCigarros en 15 min',
    subtitle: 'Entrega $0 en Ice & Smoke Express 24/7',
    ctaText: 'Ver Tienda',
    bgColor: '#7EC4F2',
    waveColor: '#A4D8F9',
    couponCode: 'ENVIOGRATIS',
    targetStoreId: 'ice-smoke-express',
    image:
      'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'promo-3',
    tag: 'Frías a -2°C',
    sponsor: 'Anuncio · Estación Cervecera',
    title: 'Six Packs Corona &\nStella Ultra Heladas',
    subtitle: 'Directo de cava fría a tu puerta',
    ctaText: 'Ver Cervezas',
    bgColor: '#94C4FA',
    waveColor: '#B5D8FD',
    targetProductId: 'prod-corona-pack',
    image:
      'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'promo-4',
    tag: 'Combo Fiesta',
    sponsor: 'Anuncio · La Bodega Azul',
    title: 'Vodka + Mixers +\nHielo 5kg + Vasos',
    subtitle: 'Ahorra $6.60 armando tu previa en 1 toque',
    ctaText: 'Ver Combo',
    bgColor: '#85B8F3',
    waveColor: '#A7CEFA',
    targetProductId: 'prod-combo-previa-azul',
    image:
      'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'promo-5',
    tag: 'Selección VIP',
    sponsor: 'Anuncio · Cava & Whisky',
    title: "Buchanan's 12, Don Julio\ny Habanos de Humidor",
    subtitle: 'Etiquetas oficiales selladas + Esferas de hielo',
    ctaText: 'Explorar Cava',
    bgColor: '#8EC5FC',
    waveColor: '#B1D8FE',
    targetStoreId: 'cava-premium',
    image:
      'https://images.unsplash.com/photo-1527281400683-1aae777175f8?auto=format&fit=crop&w=600&q=80',
  },
];

export const CATEGORIES: CategoryItem[] = [
  {
    id: 'licores',
    title: 'Bebidas\nalcohólicas',
    subtitle: 'Whisky, Ron, Tequila',
    icon: 'wine-outline',
    accentBg: '#E6F2FF',
    image:
      'https://images.unsplash.com/photo-1527281400683-1aae777175f8?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'cervezas',
    title: 'Cervezas\nbien frías',
    subtitle: 'Packs y Cajas',
    icon: 'beer-outline',
    accentBg: '#EAF4FF',
    image:
      'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'cigarros',
    title: 'Cigarros\ny Tabaco',
    subtitle: 'Cajetillas y Vapes',
    icon: 'flame-outline',
    accentBg: '#EEF2F8',
    image:
      'https://images.unsplash.com/photo-1579445710183-f9a816f5da05?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'hielo',
    title: 'Hielo\ncristalino',
    subtitle: '3kg, 5kg y Esferas',
    icon: 'snow-outline',
    accentBg: '#E1F0FF',
    image:
      'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'vinos',
    title: 'Vinos y\nEspumantes',
    subtitle: 'Tintos, Blancos, Brut',
    icon: 'wine',
    accentBg: '#EDF3FC',
    image:
      'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'combos',
    title: 'Combos\nFiesta',
    subtitle: 'Licor + Hielo + Vasos',
    icon: 'sparkles-outline',
    accentBg: '#E2F0FE',
    image:
      'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=300&q=80',
  },
];

export const STORES: Store[] = [
  {
    id: 'bodega-azul',
    name: 'La Bodega Azul 24/7',
    tagline: 'Tienda oficial · Licores, cervezas heladas, cigarros y hielo',
    verified: true,
    rating: 4.9,
    reviewCount: 642,
    deliveryTime: '15-25 min',
    deliveryFee: 1.99,
    minOrder: 10,
    isOpen24h: true,
    schedule: 'Abierto 24 horas',
    distance: '1.2 km',
    avatarColor: '#DCEEFF',
    coverImage:
      'https://images.unsplash.com/photo-1578911373434-0cb395d2cbfb?auto=format&fit=crop&w=900&q=80',
    logoImage:
      'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?auto=format&fit=crop&w=240&q=80',
    tags: ['Licores', 'Cervezas', 'Cigarros', 'Hielo'],
    categories: ['licores', 'cervezas', 'cigarros', 'hielo', 'combos'],
  },
  {
    id: 'ice-smoke-express',
    name: 'Ice & Smoke Express',
    tagline: 'Especialistas en hielo gourmet, cigarros, tabaco y mixers',
    verified: true,
    rating: 4.9,
    reviewCount: 418,
    deliveryTime: '10-20 min',
    deliveryFee: 0,
    minOrder: 6,
    isOpen24h: true,
    schedule: 'Abierto 24 horas',
    distance: '0.8 km',
    avatarColor: '#E0F2FE',
    coverImage:
      'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=900&q=80',
    logoImage:
      'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=240&q=80',
    tags: ['Envío Gratis', 'Hielo 5kg', 'Cigarros', 'Vapes'],
    categories: ['hielo', 'cigarros', 'cervezas', 'combos'],
  },
  {
    id: 'cava-premium',
    name: 'Cava & Whisky Club',
    tagline: 'Etiquetas de autor, whiskies, tequilas, vinos y habanos',
    verified: true,
    rating: 4.8,
    reviewCount: 329,
    deliveryTime: '20-35 min',
    deliveryFee: 2.49,
    minOrder: 18,
    schedule: '10:00 AM - 3:00 AM',
    distance: '2.1 km',
    avatarColor: '#E6EEF8',
    coverImage:
      'https://images.unsplash.com/photo-1516594915697-87eb3b1c14ea?auto=format&fit=crop&w=900&q=80',
    logoImage:
      'https://images.unsplash.com/photo-1527281400683-1aae777175f8?auto=format&fit=crop&w=240&q=80',
    tags: ['Whisky', 'Tequila', 'Vinos', 'Habanos'],
    categories: ['licores', 'vinos', 'cigarros', 'hielo', 'combos'],
  },
  {
    id: 'estacion-cervecera',
    name: 'Estación Cervecera Fría',
    tagline: 'Cervezas a -2°C garantizadas, bolsas de hielo y snacks',
    verified: true,
    rating: 4.7,
    reviewCount: 512,
    deliveryTime: '15-30 min',
    deliveryFee: 1.49,
    minOrder: 8,
    schedule: '11:00 AM - 4:00 AM',
    distance: '1.5 km',
    avatarColor: '#E3F0FF',
    coverImage:
      'https://images.unsplash.com/photo-1535958636474-b021ee887b13?auto=format&fit=crop&w=900&q=80',
    logoImage:
      'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=240&q=80',
    tags: ['Ultra Frías', 'Six Packs', 'Hielo', 'Cigarros'],
    categories: ['cervezas', 'hielo', 'cigarros', 'combos'],
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'prod-buchanans-12',
    storeId: 'bodega-azul',
    categoryId: 'licores',
    categoryLabel: 'Whisky Escocés',
    name: "Buchanan's DeLuxe 12 Años",
    subtitle: 'Blended Scotch Whisky suave con notas cítricas y miel',
    description:
      "Clásico whisky escocés envejecido 12 años. Ideal para disfrutar en las rocas con nuestro hielo cristalino o con soda. Entrega protegida y sellada de tienda oficial.",
    basePrice: 38.5,
    originalPrice: 44.0,
    badge: 'Más pedido',
    requiresAgeCheck: true,
    rating: 4.9,
    fallbackIcon: 'wine',
    image:
      'https://images.unsplash.com/photo-1527281400683-1aae777175f8?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1527281400683-1aae777175f8?auto=format&fit=crop&w=700&q=80',
      'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: '375ml', label: 'Media 375ml', shortCode: '375ml', price: 22.0 },
      { id: '750ml', label: 'Botella 750ml', shortCode: '750ml', price: 38.5 },
      { id: '1L', label: 'Botella 1 Litro', shortCode: '1 L', price: 47.0 },
      { id: 'combo', label: '750ml + Hielo 5kg', shortCode: '+Hielo', price: 41.5 },
    ],
  },
  {
    id: 'prod-corona-pack',
    storeId: 'estacion-cervecera',
    categoryId: 'cervezas',
    categoryLabel: 'Cervezas Importadas',
    name: 'Corona Extra Ultra Fría',
    subtitle: 'Servida de cava refrigerada a -2°C lista para abrir',
    description:
      'Cerveza lager ligera y refrescante. Sale directamente de cámara fría en empaque térmico para que llegue helada a tu puerta.',
    basePrice: 10.9,
    isColdGuaranteed: true,
    badge: 'Fría -2°C',
    requiresAgeCheck: true,
    rating: 4.9,
    fallbackIcon: 'beer',
    image:
      'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=700&q=80',
      'https://images.unsplash.com/photo-1535958636474-b021ee887b13?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: '6pk', label: 'Six Pack (6x355ml)', shortCode: '6 PK', price: 10.9 },
      { id: '12pk', label: '12 Pack Fiesta', shortCode: '12 PK', price: 20.5 },
      { id: '24pk', label: 'Caja x24 Unidades', shortCode: 'x24', price: 38.0 },
    ],
  },
  {
    id: 'prod-hielo-cristal-5kg',
    storeId: 'ice-smoke-express',
    categoryId: 'hielo',
    categoryLabel: 'Hielo Gourmet Purificado',
    name: 'Hielo Cristalino Rolito Premium',
    subtitle: 'Doble filtración, larga duración, no altera el sabor',
    description:
      'Cubos cilíndricos macizos elaborados con agua osmotizada. Se derriten hasta 40% más lento que el hielo convencional. Transporte en bolso isotérmico.',
    basePrice: 3.5,
    isColdGuaranteed: true,
    badge: 'Esencial',
    requiresAgeCheck: false,
    rating: 5.0,
    fallbackIcon: 'snow',
    image:
      'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=700&q=80',
      'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: '3kg', label: 'Bolsa 3 kg', shortCode: '3 KG', price: 2.5 },
      { id: '5kg', label: 'Bolsa 5 kg', shortCode: '5 KG', price: 3.5 },
      { id: '10kg', label: 'Pack 2 x 5 kg', shortCode: '10 KG', price: 6.5 },
      { id: '15kg', label: 'Pack Evento 3 x 5 kg', shortCode: '15 KG', price: 9.0 },
    ],
  },
  {
    id: 'prod-marlboro-gold',
    storeId: 'ice-smoke-express',
    categoryId: 'cigarros',
    categoryLabel: 'Cigarros y Tabaco',
    name: 'Marlboro Gold Original',
    subtitle: 'Filtro firme sabor suave · Producto sellado +18',
    description:
      'Cajetilla original sellada. Venta exclusiva para mayores de 18 años con verificación de identidad al momento de la entrega.',
    basePrice: 5.5,
    badge: '+18',
    requiresAgeCheck: true,
    rating: 4.8,
    fallbackIcon: 'flame',
    image:
      'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: 'x10', label: 'Media Cajetilla x10', shortCode: 'x10', price: 3.2 },
      { id: 'x20', label: 'Cajetilla Dura x20', shortCode: 'x20', price: 5.5 },
      { id: 'duo', label: 'Dúo 2 Cajetillas + Encendedor', shortCode: '2x20', price: 11.2 },
      { id: 'carton', label: 'Cartón x10 Cajetillas', shortCode: 'Cartón', price: 51.0 },
    ],
  },
  {
    id: 'prod-don-julio-70',
    storeId: 'cava-premium',
    categoryId: 'licores',
    categoryLabel: 'Tequila 100% Agave',
    name: 'Tequila Don Julio 70 Cristalino',
    subtitle: 'Añejo cristalino con notas de vainilla, miel y roble',
    description:
      'La suavidad de un tequila blanco y la complejidad de un añejo envejecido 18 meses en barricas de roble blanco americano.',
    basePrice: 64.0,
    originalPrice: 72.0,
    badge: '-11%',
    requiresAgeCheck: true,
    rating: 4.9,
    fallbackIcon: 'wine',
    image:
      'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: '700ml', label: 'Botella 700ml', shortCode: '700ml', price: 64.0 },
      { id: 'combo', label: '700ml + Hielo + Limones', shortCode: 'Combo', price: 68.5 },
    ],
  },
  {
    id: 'prod-lucky-strike-mint',
    storeId: 'bodega-azul',
    categoryId: 'cigarros',
    categoryLabel: 'Cigarros Cápsula',
    name: 'Lucky Strike Double Click Mint',
    subtitle: 'Doble cápsula refrescante mentolada · Cajetilla sellada',
    description:
      'Cigarros con doble cápsula de frescura adaptable. Incluye opción de agregar encendedor Clipper recargable.',
    basePrice: 5.2,
    badge: 'Top ventas',
    requiresAgeCheck: true,
    rating: 4.8,
    fallbackIcon: 'flame',
    image:
      'https://images.unsplash.com/photo-1579445710183-f9a816f5da05?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1579445710183-f9a816f5da05?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: 'x10', label: 'Cajetilla x10', shortCode: 'x10', price: 2.9 },
      { id: 'x20', label: 'Cajetilla x20', shortCode: 'x20', price: 5.2 },
      { id: 'x20-clip', label: 'x20 + Encendedor', shortCode: '+Fuego', price: 6.5 },
    ],
  },
  {
    id: 'prod-hielo-esferas',
    storeId: 'cava-premium',
    categoryId: 'hielo',
    categoryLabel: 'Hielo Coctelería',
    name: 'Esferas de Hielo Cristal (Whisky Ice)',
    subtitle: 'Bandeja sellada de esferas transparentes de 6cm',
    description:
      'Esferas talladas de hielo 100% transparente sin burbujas, diseñadas especialmente para vasos Old Fashioned de whisky, ron añejo o negroni.',
    basePrice: 6.9,
    isColdGuaranteed: true,
    badge: 'Gourmet',
    requiresAgeCheck: false,
    rating: 4.9,
    fallbackIcon: 'snow',
    image:
      'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: '6u', label: 'Pack 6 Esferas', shortCode: '6 Uds', price: 6.9 },
      { id: '12u', label: 'Pack 12 Esferas', shortCode: '12 Uds', price: 12.5 },
    ],
  },
  {
    id: 'prod-stella-artois',
    storeId: 'bodega-azul',
    categoryId: 'cervezas',
    categoryLabel: 'Cerveza Belga Lager',
    name: 'Stella Artois Helada',
    subtitle: 'Sabor europeo equilibrado, entregada bien fría',
    description:
      'Pilsner belga premium con amargor fino y final refrescante. Ideal para reuniones, cenas o tardes de amigos.',
    basePrice: 11.5,
    isColdGuaranteed: true,
    requiresAgeCheck: true,
    rating: 4.8,
    fallbackIcon: 'beer',
    image:
      'https://images.unsplash.com/photo-1535958636474-b021ee887b13?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1535958636474-b021ee887b13?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: '6pk', label: 'Six Pack Latas 355ml', shortCode: '6 PK', price: 11.5 },
      { id: '12pk', label: '12 Pack Botellas 330ml', shortCode: '12 PK', price: 21.9 },
    ],
  },
  {
    id: 'prod-combo-previa-azul',
    storeId: 'bodega-azul',
    categoryId: 'combos',
    categoryLabel: 'Combo Fiesta Completo',
    name: 'Combo Previa Drinkalo: Vodka + Mixers + Hielo 5kg',
    subtitle: 'Absolut 750ml + 4 Tónicas/Jugos + Bolsa Hielo 5kg + Vasos',
    description:
      'Todo resuelto en un solo pedido: 1 Vodka Absolut Original 750ml, 4 mixers fríos a elección, 1 bolsa de hielo cristalino de 5 kg y 10 vasos resistentes.',
    basePrice: 31.9,
    originalPrice: 38.5,
    badge: 'Ahorra $6.60',
    isColdGuaranteed: true,
    requiresAgeCheck: true,
    rating: 5.0,
    fallbackIcon: 'sparkles',
    image:
      'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: 'std', label: 'Combo 4-6 Personas', shortCode: 'Estándar', price: 31.9 },
      { id: 'doble', label: 'Combo Doble + Cigarros x20', shortCode: '+Tabaco', price: 36.9 },
      { id: 'xl', label: 'Combo XL (2 Botellas + 10kg Hielo)', shortCode: 'XL', price: 58.0 },
    ],
  },
  {
    id: 'prod-vino-malbec',
    storeId: 'cava-premium',
    categoryId: 'vinos',
    categoryLabel: 'Vino Tinto Reserva',
    name: 'Catena Zapata Malbec Alta',
    subtitle: 'Mendoza · Cuerpo intenso, frutos rojos maduros y cacao',
    description:
      'Uno de los Malbec más premiados de Sudamérica. Elegante, sedoso y equilibrado, listo para descorchar.',
    basePrice: 29.0,
    requiresAgeCheck: true,
    rating: 4.9,
    fallbackIcon: 'wine',
    image:
      'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: '750ml', label: 'Botella 750ml', shortCode: '750ml', price: 29.0 },
      { id: 'caja2', label: 'Estuche Dúo (2x750ml)', shortCode: '2 Bot', price: 54.0 },
    ],
  },
  {
    id: 'prod-habano-montecristo',
    storeId: 'cava-premium',
    categoryId: 'cigarros',
    categoryLabel: 'Puros & Habanos',
    name: 'Habano Montecristo No. 4 (Conservado en Humidor)',
    subtitle: 'Hecho totalmente a mano · Empaque con control de humedad',
    description:
      'Puro clásico conservado a 69% de humedad relativa hasta el minuto del despacho. Ideal para acompañar whisky o ron añejo.',
    basePrice: 16.5,
    badge: 'Humidor',
    requiresAgeCheck: true,
    rating: 4.9,
    fallbackIcon: 'flame',
    image:
      'https://images.unsplash.com/photo-1579445710183-f9a816f5da05?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1579445710183-f9a816f5da05?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: '1u', label: '1 Unidad en Tubo', shortCode: '1 Ud', price: 16.5 },
      { id: '3u', label: 'Petaca x3 Unidades', shortCode: 'x3', price: 46.0 },
    ],
  },
  {
    id: 'prod-hielo-frappe-express',
    storeId: 'estacion-cervecera',
    categoryId: 'hielo',
    categoryLabel: 'Hielo Picado / Frappé',
    name: 'Hielo Picado Cocktail & Cava 5kg',
    subtitle: 'Enfría botellas en 4 minutos · Especial para cavas y mojitos',
    description:
      'Hielo triturado limpio ideal para llenar hieleras, enfriar cervezas al instante o preparar mojitos, margaritas y daiquiris.',
    basePrice: 3.2,
    isColdGuaranteed: true,
    requiresAgeCheck: false,
    rating: 4.8,
    fallbackIcon: 'snow',
    image:
      'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: '5kg', label: 'Bolsa 5 kg', shortCode: '5 KG', price: 3.2 },
      { id: '10kg', label: 'Pack Cava 2 x 5 kg', shortCode: '10 KG', price: 5.9 },
    ],
  },
  {
    id: 'prod-espumante-chandon',
    storeId: 'cava-premium',
    categoryId: 'vinos',
    categoryLabel: 'Espumante Brut Frío',
    name: 'Chandon Extra Brut Helado',
    subtitle: 'Se envía refrigerado listo para brindar',
    description:
      'Burbujas finas con notas frescas de manzana verde y cítricos. Sale frío de cava para brindar apenas llegue el repartidor.',
    basePrice: 19.5,
    isColdGuaranteed: true,
    badge: 'Listo p/ brindar',
    requiresAgeCheck: true,
    rating: 4.9,
    fallbackIcon: 'wine',
    image:
      'https://images.unsplash.com/photo-1594372365401-3b5ff14eaaed?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1594372365401-3b5ff14eaaed?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: '750ml', label: 'Botella 750ml Fría', shortCode: '750ml', price: 19.5 },
      { id: 'combo-hielo', label: '2 Botellas + Hielo 5kg', shortCode: '2+Hielo', price: 39.9 },
    ],
  },
  {
    id: 'prod-combo-cervecero',
    storeId: 'estacion-cervecera',
    categoryId: 'combos',
    categoryLabel: 'Combo Partido / Reunión',
    name: 'Pack 12 Cervezas Heladas + Hielo 5kg + Cigarros',
    subtitle: '12 Coronas frías + Bolsa Hielo 5kg + Cajetilla x20',
    description:
      'El favorito para reuniones: 12 cervezas heladas listas para tomar, 5 kg de hielo para mantenerlas frías toda la noche y 1 cajetilla de 20 cigarros.',
    basePrice: 27.9,
    originalPrice: 32.5,
    badge: 'Favorito',
    isColdGuaranteed: true,
    requiresAgeCheck: true,
    rating: 4.9,
    fallbackIcon: 'sparkles',
    image:
      'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=700&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=700&q=80',
    ],
    presentations: [
      { id: 'con-cigarros', label: '12 Cervezas + Hielo + Cigarros', shortCode: 'Completo', price: 27.9 },
      { id: 'sin-cigarros', label: '12 Cervezas + 2x Hielo 5kg', shortCode: 'Sin Tabaco', price: 25.5 },
    ],
  },
];

export function getStoreById(storeId: string): Store | undefined {
  return STORES.find((s) => s.id === storeId);
}

export function getProductById(productId: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === productId);
}

export function getProductsByStore(storeId: string): Product[] {
  return PRODUCTS.filter((p) => p.storeId === storeId);
}

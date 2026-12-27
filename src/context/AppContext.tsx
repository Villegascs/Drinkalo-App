import { dispatch, loadMarket } from '@/services/managementSync';
import { partnerMode } from '@/services/partnerMode';
import { client } from '@/services/online';
import {
  initialOps,
  type Ops,
  transition,
  priced,
  cents,
  uid,
  adult,
} from '@/services/operations';
import type { DeliveryAddress } from '@/services/addressBook';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { GeoPoint } from '@/components/RouteMapView';
import {
  getProductById,
  getStoreById,
  PresentationOption,
  Product,
} from '@/data/catalog';
import {
  BotContextSnapshot,
  ChatMessage,
  createInitialBotGreeting,
  generateSmartSupportReply,
} from '@/services/supportBot';

export type UserRole = 'client' | 'driver' | null;

export interface RegisteredAccount {
  id: string;
  role: 'client' | 'driver';
  firstName: string;
  lastName: string;
  idDocument: string;
  phone: string;
  birthDate: string;
  email: string;
  password: string;
  notes?: string;
  otherAddresses?: DeliveryAddress[];
  address: string;
  addressCoords?: GeoPoint;
  vehicleType?: string;
}

export interface CartItem {
  key: string;
  productId: string;
  storeId: string;
  presentation: PresentationOption;
  quantity: number;
}

export type OrderStatus =
  | 'Cancelado'
  | 'Confirmado'
  | 'Preparando en negocio'
  | 'Repartidor en camino'
  | 'Entregado';

export interface OrderRecord {
  owner?: string;
  code?: string;
  fee?: number;
  payment?: string;
  time?: number;
  id: string;
  createdAt: string;
  storeId: string;
  storeName: string;
  items: {
    productId: string;
    name: string;
    image: string;
    presentationId: string;
    presentationLabel: string;
    unitPrice: number;
    quantity: number;
  }[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  tip: number;
  total: number;
  paymentMethod: string;
  address: string;
  addressCoords?: GeoPoint;
  status: OrderStatus;
  eta: string;
  courierName: string;
}

export type DeliveryPoolStatus =
  | 'submitted'
  | 'preparing'
  | 'cancelled'
  | 'available'
  | 'accepted'
  | 'picked_up'
  | 'delivered'
  | 'taken_by_other';

export interface DeliveryOrderTicket {
  code?: string;
  shopNet?: number;
  margin?: number;
  tip?: number;
  validated?: boolean;
  acceptedAt?: number;
  pickedAt?: number;
  completedAt?: number;
  cash?: boolean;
  remitted?: boolean;
  id: string;
  createdAt: string;
  storeId: string;
  storeName: string;
  storeAddress: string;
  storeCoords: GeoPoint;
  customerFirstName: string;
  customerLastName: string;
  customerPhone: string;
  customerAddress: string;
  customerNotes: string;
  customerCoords?: GeoPoint;
  distanceKm: string;
  estimatedMinutes: string;
  driverEarnings: number;
  orderTotal: number;
  paymentMethod: string;
  itemsSummary: { name: string; presentation: string; qty: number }[];
  poolStatus: DeliveryPoolStatus;
  assignedDriverId: string | null;
  assignedDriverName: string | null;
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone: string;
  birthDate: string;
  idDocument: string;
  address: string;
  addressCoords?: GeoPoint;
  notes: string;
  otherAddresses?: DeliveryAddress[];
  vehicleType: string;
  geminiApiKey: string;
}

interface PersistedState {
  ops?: Ops;
  userRole: UserRole;
  currentAccountId: string | null;
  accounts: RegisteredAccount[];
  ageVerified: boolean;
  profile: UserProfile;
  favoriteProducts: string[];
  followedStores: string[];
  cart: CartItem[];
  orders?: OrderRecord[];
  deliveryPool?: DeliveryOrderTicket[];
  appliedCoupon: string | null;
}

const STORAGE_KEY = '@drinkalo_state_v2';

const STORE_COORDS: Record<string, { address: string; coords: GeoPoint }> = {
  'bodega-azul': {
    address: 'Av. Principal de Las Mercedes, Local 4',
    coords: { lat: 10.4806, lng: -66.8608 },
  },
  'ice-smoke-express': {
    address: 'Calle Madrid con Mucuchíes, Las Mercedes',
    coords: { lat: 10.4835, lng: -66.8579 },
  },
  'cava-premium': {
    address: 'Av. San Juan Bosco, Altamira Plaza',
    coords: { lat: 10.4988, lng: -66.8523 },
  },
  'estacion-cervecera': {
    address: 'Av. Francisco de Miranda, Los Palos Grandes',
    coords: { lat: 10.4962, lng: -66.8435 },
  },
};

const DEFAULT_PROFILE: UserProfile = {
  firstName: 'Armando',
  lastName: 'Rivera',
  name: 'Armando Rivera',
  email: 'armando@drinkalo.app',
  phone: '+58 412 555 0192',
  birthDate: '14/08/1996',
  idDocument: 'V-24.819.302',
  address: 'Av. Las Mercedes, Torre Azul Piso 4',
  notes: 'Llamar al llegar a recepción',
  vehicleType: 'Moto Térmica',
  geminiApiKey: '',
};

const INITIAL_DELIVERY_POOL: DeliveryOrderTicket[] = [
  {
    id: '5910',
    createdAt: 'Hace 25 seg',
    storeId: 'bodega-azul',
    storeName: 'La Bodega Azul 24/7',
    storeAddress: 'Av. Principal de Las Mercedes, Local 4',
    storeCoords: { lat: 10.4806, lng: -66.8608 },
    customerFirstName: 'Valentina',
    customerLastName: 'Gómez',
    customerPhone: '+58 414 882 3410',
    customerAddress: 'Calle París, Res. Vista Azul Piso 6, Las Mercedes',
    customerNotes: 'Subir por ascensor B, portón blanco',
    customerCoords: { lat: 10.4859, lng: -66.8551 },
    distanceKm: '1.6 km',
    estimatedMinutes: '9 min',
    driverEarnings: 5.4,
    orderTotal: 45.5,
    paymentMethod: 'Pagado con Tarjeta',
    itemsSummary: [
      {
        name: "Buchanan's DeLuxe 12 Años",
        presentation: 'Botella 750ml',
        qty: 1,
      },
      { name: 'Hielo Cristalino Rolito', presentation: 'Bolsa 5 kg', qty: 2 },
    ],
    poolStatus: 'available',
    assignedDriverId: null,
    assignedDriverName: null,
  },
  {
    id: '5914',
    createdAt: 'Hace 10 seg',
    storeId: 'ice-smoke-express',
    storeName: 'Ice & Smoke Express',
    storeAddress: 'Calle Madrid con Mucuchíes, Las Mercedes',
    storeCoords: { lat: 10.4835, lng: -66.8579 },
    customerFirstName: 'Alejandro',
    customerLastName: 'Mendoza',
    customerPhone: '+58 424 190 7731',
    customerAddress: 'Urb. Altamira Sur, Quinta Los Pinos #14',
    customerNotes: 'Tocar timbre principal al llegar',
    customerCoords: { lat: 10.4945, lng: -66.8518 },
    distanceKm: '2.3 km',
    estimatedMinutes: '12 min',
    driverEarnings: 4.8,
    orderTotal: 25.4,
    paymentMethod: 'Pago Móvil Verificado',
    itemsSummary: [
      { name: 'Marlboro Gold Original', presentation: 'Cajetilla x20', qty: 2 },
      {
        name: 'Hielo Cristalino Rolito',
        presentation: 'Pack 2 x 5 kg',
        qty: 1,
      },
      { name: 'Corona Extra Ultra Fría', presentation: 'Six Pack', qty: 1 },
    ],
    poolStatus: 'available',
    assignedDriverId: null,
    assignedDriverName: null,
  },
];

const SIMULATED_INCOMING_TEMPLATES: Omit<
  DeliveryOrderTicket,
  'id' | 'createdAt' | 'poolStatus' | 'assignedDriverId' | 'assignedDriverName'
>[] = [
  {
    storeId: 'estacion-cervecera',
    storeName: 'Estación Cervecera Fría',
    storeAddress: 'Av. Francisco de Miranda, Los Palos Grandes',
    storeCoords: { lat: 10.4962, lng: -66.8435 },
    customerFirstName: 'Sofía',
    customerLastName: 'Herrera',
    customerPhone: '+58 412 934 6120',
    customerAddress: 'Av. 4ta de Los Palos Grandes, Edif. Atrium Apto 3B',
    customerNotes: 'Avisar por llamada al estacionar',
    customerCoords: { lat: 10.5014, lng: -66.8412 },
    distanceKm: '1.3 km',
    estimatedMinutes: '8 min',
    driverEarnings: 4.5,
    orderTotal: 31.1,
    paymentMethod: 'Pagado con Apple Pay',
    itemsSummary: [
      {
        name: 'Pack 12 Cervezas + Hielo 5kg + Cigarros',
        presentation: 'Combo Completo',
        qty: 1,
      },
    ],
  },
  {
    storeId: 'cava-premium',
    storeName: 'Cava & Whisky Club',
    storeAddress: 'Av. San Juan Bosco, Altamira Plaza',
    storeCoords: { lat: 10.4988, lng: -66.8523 },
    customerFirstName: 'Gabriel',
    customerLastName: 'Castillo',
    customerPhone: '+58 414 302 9984',
    customerAddress: 'Urb. La Castellana, Calle El Bosque, Torre Cristal PB',
    customerNotes: 'Entregar en vigilancia con cédula lista',
    customerCoords: { lat: 10.4971, lng: -66.8594 },
    distanceKm: '1.8 km',
    estimatedMinutes: '10 min',
    driverEarnings: 6.75,
    orderTotal: 80.5,
    paymentMethod: 'Pagado con Tarjeta',
    itemsSummary: [
      {
        name: 'Tequila Don Julio 70 Cristalino',
        presentation: 'Botella 700ml',
        qty: 1,
      },
      {
        name: 'Habano Montecristo No. 4',
        presentation: '1 Unidad en Tubo',
        qty: 1,
      },
    ],
  },
  {
    storeId: 'bodega-azul',
    storeName: 'La Bodega Azul 24/7',
    storeAddress: 'Av. Principal de Las Mercedes, Local 4',
    storeCoords: { lat: 10.4806, lng: -66.8608 },
    customerFirstName: 'Mariana',
    customerLastName: 'Salazar',
    customerPhone: '+58 424 615 4088',
    customerAddress: 'Chuao, Calle La Guairita, Res. Mirador Piso 2',
    customerNotes: 'Portón eléctrico gris frente a la plaza',
    customerCoords: { lat: 10.4789, lng: -66.8482 },
    distanceKm: '2.4 km',
    estimatedMinutes: '13 min',
    driverEarnings: 5.2,
    orderTotal: 36.9,
    paymentMethod: 'Efectivo exacto al recibir',
    itemsSummary: [
      {
        name: 'Combo Previa Vodka + Mixers + Hielo 5kg',
        presentation: '+Tabaco',
        qty: 1,
      },
    ],
  },
  {
    storeId: 'ice-smoke-express',
    storeName: 'Ice & Smoke Express',
    storeAddress: 'Calle Madrid con Mucuchíes, Las Mercedes',
    storeCoords: { lat: 10.4835, lng: -66.8579 },
    customerFirstName: 'Daniel',
    customerLastName: 'Morales',
    customerPhone: '+58 412 771 2309',
    customerAddress: 'Colinas de Bello Monte, Av. Caurimare, Res. Horizonte',
    customerNotes: 'Llamar al número cuando esté a 2 cuadras',
    customerCoords: { lat: 10.4848, lng: -66.8732 },
    distanceKm: '2.7 km',
    estimatedMinutes: '14 min',
    driverEarnings: 5.9,
    orderTotal: 22.7,
    paymentMethod: 'Pagado con Tarjeta',
    itemsSummary: [
      {
        name: 'Hielo Cristalino Rolito Premium',
        presentation: 'Pack 3 x 5 kg',
        qty: 1,
      },
      {
        name: 'Lucky Strike Double Click Mint',
        presentation: 'Cajetilla x20',
        qty: 2,
      },
    ],
  },
];

const SEED_ORDERS: OrderRecord[] = [
  {
    id: '4821',
    createdAt: 'Hace 3 días · 9:40 PM',
    storeId: 'bodega-azul',
    storeName: 'La Bodega Azul 24/7',
    items: [
      {
        productId: 'prod-buchanans-12',
        name: "Buchanan's DeLuxe 12 Años",
        image:
          'https://images.unsplash.com/photo-1527281400683-1aae777175f8?auto=format&fit=crop&w=400&q=80',
        presentationId: '750ml',
        presentationLabel: 'Botella 750ml',
        unitPrice: 38.5,
        quantity: 1,
      },
      {
        productId: 'prod-hielo-cristal-5kg',
        name: 'Hielo Cristalino Rolito Premium',
        image:
          'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=400&q=80',
        presentationId: '5kg',
        presentationLabel: 'Bolsa 5 kg',
        unitPrice: 3.5,
        quantity: 2,
      },
      {
        productId: 'prod-lucky-strike-mint',
        name: 'Lucky Strike Double Click Mint',
        image:
          'https://images.unsplash.com/photo-1579445710183-f9a816f5da05?auto=format&fit=crop&w=400&q=80',
        presentationId: 'x20',
        presentationLabel: 'Cajetilla x20',
        unitPrice: 5.2,
        quantity: 1,
      },
    ],
    subtotal: 50.7,
    deliveryFee: 1.99,
    discount: 0,
    tip: 2.5,
    total: 55.19,
    paymentMethod: 'Tarjeta Visa •••• 4242',
    address: 'Av. Las Mercedes, Torre Azul Piso 4',
    status: 'Entregado',
    eta: 'Entregado en 19 min',
    courierName: 'Carlos Méndez',
  },
];

export interface RegisterPayload {
  role: 'client' | 'driver';
  firstName: string;
  lastName: string;
  idDocument: string;
  phone: string;
  birthDate: string;
  email: string;
  password: string;
  address?: string;
  addressCoords?: GeoPoint;
  vehicleType?: string;
  notes?: string;
  otherAddresses?: DeliveryAddress[];
}

interface AppContextValue {
  ops: Ops;
  commit: (fn: (s: Ops) => Ops) => boolean;
  hydrated: boolean;
  userRole: UserRole;
  currentDriverId: string;
  accounts: RegisteredAccount[];
  registerAccount: (
    payload: RegisterPayload,
    accountId?: string
  ) => RegisteredAccount;
  loginWithEmail: (
    email: string,
    password: string
  ) => { ok: boolean; role?: 'client' | 'driver'; message?: string };
  switchAccountOrLogout: () => void;
  ageVerified: boolean;
  confirmAgeVerified: () => void;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  favoriteProducts: string[];
  isProductFavorite: (productId: string) => boolean;
  toggleFavoriteProduct: (productId: string) => void;
  followedStores: string[];
  isStoreFollowed: (storeId: string) => boolean;
  toggleFollowStore: (storeId: string) => void;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartDeliveryFee: number;
  cartDiscount: number;
  appliedCoupon: string | null;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  addToCart: (
    product: Product,
    presentation?: PresentationOption,
    quantity?: number
  ) => void;
  updateCartQuantity: (key: string, delta: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  orders: OrderRecord[];
  activeOrder: OrderRecord | undefined;
  placeOrder: (opts: {
    tipRate: number;
    paymentMethod: string;
  }) => Promise<OrderRecord | null>;
  advanceOrderStatus: (orderId: string) => void;
  reorderToCart: (orderId: string) => number;
  // Funciones exclusivas de Repartidor (Delivery)
  availableDeliveries: DeliveryOrderTicket[];
  myActiveDelivery: DeliveryOrderTicket | undefined;
  driverEarningsToday: number;
  driverCompletedCount: number;
  lastOtherDriverNotice: string | null;
  spawnIncomingDeliveryOrder: () => void;
  acceptDeliveryOrder: (ticketId: string) => void;
  markDeliveryPickedUp: (ticketId: string) => void;
  completeDeliveryOrder: (
    ticketId: string,
    code: string,
    checked: boolean
  ) => void;
  // Soporte IA
  chatMessages: ChatMessage[];
  isBotTyping: boolean;
  sendSupportMessage: (text: string) => Promise<void>;
  resetSupportChat: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [currentAccountId, setCurrentAccountId] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<RegisteredAccount[]>([]);
  const [ageVerified, setAgeVerified] = useState(true);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [favoriteProducts, setFavoriteProducts] = useState<string[]>(
    partnerMode
      ? []
      : [
          'prod-buchanans-12',
          'prod-corona-pack',
          'prod-hielo-cristal-5kg',
          'prod-marlboro-gold',
        ]
  );
  const [followedStores, setFollowedStores] = useState<string[]>(
    partnerMode ? [] : ['bodega-azul', 'ice-smoke-express']
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [ops, setOps] = useState<Ops>({
    ...initialOps,
    orders: partnerMode ? [] : SEED_ORDERS,
    tickets: partnerMode ? [] : INITIAL_DELIVERY_POOL,
  });
  const latest = useRef(ops);
  const commit = useCallback((fn: (s: Ops) => Ops) => {
    const next = fn(latest.current);
    if (next === latest.current) return false;
    latest.current = next;
    setOps(next);
    return true;
  }, []);
  const deliveryPool = ops.tickets;
  const orders = useMemo(
    () => ops.orders.filter((o) => !o.owner || o.owner === currentAccountId),
    [ops.orders, currentAccountId]
  );
  const done = deliveryPool.filter(
    (t) =>
      t.assignedDriverId === currentAccountId &&
      t.completedAt &&
      new Date(t.completedAt).toDateString() === new Date().toDateString()
  );
  const driverEarningsToday = done.reduce((n, t) => n + t.driverEarnings, 0);
  const driverCompletedCount = done.length;
  const [lastOtherDriverNotice, setLastOtherDriverNotice] = useState<
    string | null
  >(null);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => [
    createInitialBotGreeting(DEFAULT_PROFILE.name, false),
  ]);
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const currentDriverId = currentAccountId || 'driver-local-1';

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    if (!lastOtherDriverNotice) return;
    const t = setTimeout(() => setLastOtherDriverNotice(null), 5000);
    return () => clearTimeout(t);
  }, [lastOtherDriverNotice]);

  const generation = useRef(0);
  const refreshMarket = useCallback(async () => {
    if (!partnerMode || !currentAccountId || !userRole) return;
    const key = ++generation.current;
    try {
      const result = await loadMarket(currentAccountId, userRole === 'driver');
      if (key !== generation.current) return;
      commit((s) => ({ ...s, ...result }));
    } catch {
      if (key === generation.current)
        showToast('No se pudo actualizar. Reintentando…');
    }
  }, [currentAccountId, userRole, commit, showToast]);
  useEffect(() => {
    if (!partnerMode || !currentAccountId || !userRole) return;
    const first = setTimeout(refreshMarket, 0),
      timer = setInterval(refreshMarket, userRole === 'driver' ? 5500 : 9500);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [currentAccountId, userRole, refreshMarket]);
  const trip = useCallback(
    async (action: string, id: string, code?: string, checked?: boolean) => {
      try {
        await dispatch(action, { id, code, checked });
        showToast(
          action === 'deliver'
            ? 'Entrega registrada'
            : action === 'pickup'
              ? 'Pedido recogido'
              : 'Pedido asignado'
        );
      } catch {
        showToast(
          action === 'deliver'
            ? 'Revisa el código y la edad. Tras cinco intentos, espera cinco minutos.'
            : 'El pedido ya no está disponible o perdiste la conexión.'
        );
      }
      await refreshMarket();
    },
    [refreshMarket, showToast]
  );

  // Cargar estado persistido
  useEffect(() => {
    (async () => {
      try {
        if (partnerMode) return;
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed: Partial<PersistedState> = JSON.parse(raw);
          if (parsed.userRole !== undefined) setUserRole(parsed.userRole);
          if (parsed.currentAccountId !== undefined)
            setCurrentAccountId(parsed.currentAccountId);
          if (Array.isArray(parsed.accounts)) setAccounts(parsed.accounts);
          if (typeof parsed.ageVerified === 'boolean')
            setAgeVerified(parsed.ageVerified);
          if (parsed.profile)
            setProfile({ ...DEFAULT_PROFILE, ...parsed.profile });
          if (Array.isArray(parsed.favoriteProducts))
            setFavoriteProducts(parsed.favoriteProducts);
          if (Array.isArray(parsed.followedStores))
            setFollowedStores(parsed.followedStores);
          if (Array.isArray(parsed.cart)) setCart(parsed.cart);
          commit(
            () =>
              parsed.ops ?? {
                ...initialOps,
                orders: parsed.orders ?? SEED_ORDERS,
                tickets: parsed.deliveryPool ?? INITIAL_DELIVERY_POOL,
              }
          );
          if (parsed.appliedCoupon !== undefined)
            setAppliedCoupon(parsed.appliedCoupon);
        }
      } catch {
        // continuar con defaults
      } finally {
        setHydrated(true);
      }
    })();
  }, [commit]);

  // Guardar estado
  useEffect(() => {
    if (!hydrated || partnerMode) return;
    const payload: PersistedState = {
      userRole,
      currentAccountId,
      accounts,
      ageVerified,
      profile,
      favoriteProducts,
      followedStores,
      cart,
      ops,
      appliedCoupon,
    };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload)).catch(() =>
      setToastMessage('No se pudieron guardar los cambios locales')
    );
  }, [
    hydrated,
    userRole,
    currentAccountId,
    accounts,
    ageVerified,
    profile,
    favoriteProducts,
    followedStores,
    cart,
    ops,
    appliedCoupon,
  ]);

  const registerAccount = useCallback(
    (payload: RegisterPayload, accountId?: string): RegisteredAccount => {
      setCart([]);
      setAppliedCoupon(null);
      const firstName = payload.firstName.trim();
      const lastName = payload.lastName.trim();
      const fullName = `${firstName} ${lastName}`.trim();
      const acc: RegisteredAccount = {
        id: accountId ?? payload.role + '-' + uid(),
        role: payload.role,
        firstName,
        lastName,
        idDocument: payload.idDocument.trim(),
        phone: payload.phone.trim(),
        birthDate: payload.birthDate.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        address: payload.address?.trim() || '',
        addressCoords: payload.addressCoords,
        vehicleType: payload.vehicleType || 'Moto Térmica',
      };

      if (!partnerMode)
        setAccounts((prev) => [
          acc,
          ...prev.filter(
            (a) => !(a.email === acc.email && a.role === acc.role)
          ),
        ]);
      setCurrentAccountId(acc.id);
      setProfile((prev) => ({
        ...prev,
        firstName,
        lastName,
        name: fullName,
        idDocument: acc.idDocument,
        phone: acc.phone,
        birthDate: acc.birthDate,
        email: acc.email,
        address: acc.address,
        addressCoords: acc.addressCoords,
        otherAddresses: payload.otherAddresses ?? [],
        notes: payload.notes ?? '',
        vehicleType: acc.vehicleType || 'Moto Térmica',
      }));
      setAgeVerified(true);
      setUserRole(acc.role);
      showToast(
        acc.role === 'driver'
          ? `¡Bienvenido Repartidor ${firstName}! Ya estás en línea`
          : `¡Bienvenido a Drinkalo, ${firstName}!`
      );
      return acc;
    },
    [showToast]
  );

  const loginWithEmail = useCallback(
    (
      email: string,
      password: string
    ): { ok: boolean; role?: 'client' | 'driver'; message?: string } => {
      const cleanEmail = email.trim().toLowerCase();
      const found = accounts.find(
        (a) => a.email === cleanEmail && a.password === password
      );
      if (!found) {
        return {
          ok: false,
          message:
            'Correo o contraseña incorrectos, o aún no te has registrado.',
        };
      }
      if (ops.blocked.includes(found.id))
        return { ok: false, message: 'Cuenta suspendida' };
      if (found.id !== currentAccountId) {
        setCart([]);
        setAppliedCoupon(null);
      }
      const fullName = `${found.firstName} ${found.lastName}`.trim();
      setCurrentAccountId(found.id);
      setProfile((prev) => ({
        ...prev,
        firstName: found.firstName,
        lastName: found.lastName,
        name: fullName,
        idDocument: found.idDocument,
        phone: found.phone,
        birthDate: found.birthDate,
        email: found.email,
        address: found.address,
        addressCoords: found.addressCoords,
        otherAddresses: found.otherAddresses ?? [],
        notes: found.notes ?? '',
        vehicleType: found.vehicleType || 'Moto Térmica',
      }));
      setAgeVerified(true);
      setUserRole(found.role);
      showToast(`Sesión iniciada como ${fullName}`);
      return { ok: true, role: found.role };
    },
    [accounts, showToast, ops.blocked, currentAccountId]
  );

  const switchAccountOrLogout = useCallback(() => {
    if (partnerMode) {
      generation.current++;
      void client?.auth.signOut({ scope: 'local' });
      setCurrentAccountId(null);
      setCart([]);
      setFavoriteProducts([]);
      setFollowedStores([]);
      setAppliedCoupon(null);
      commit(() => initialOps);
      setProfile(DEFAULT_PROFILE);
    }
    setChatMessages([]);
    setProfile((prev) => ({ ...prev, geminiApiKey: '' }));
    setUserRole(null);
  }, [commit]);

  const confirmAgeVerified = useCallback(() => {
    setAgeVerified(true);
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      if (
        partnerMode &&
        client &&
        currentAccountId &&
        !('geminiApiKey' in patch)
      ) {
        const names = patch.name?.trim().split(/\s+/);
        const p =
          patch.address !== undefined
            ? {
                address: patch.address,
                addressCoords: patch.addressCoords ?? null,
                notes: patch.notes || '',
                otherAddresses: patch.otherAddresses ?? [],
              }
            : {
                firstName: names?.[0],
                lastName: names?.slice(1).join(' '),
                phone: patch.phone,
                birthDate: patch.birthDate,
                idDocument: patch.idDocument,
              };
        void client
          .rpc('drinkalo_edit_profile', { p })
          .then(({ error }) =>
            showToast(
              error
                ? 'No pudimos guardar los cambios en tu cuenta.'
                : 'Cambios guardados'
            )
          );
      }
      if (patch.address !== undefined) {
        const address = patch.address;
        setAccounts((prev) =>
          prev.map((account) =>
            account.id === currentAccountId
              ? {
                  ...account,
                  address,
                  addressCoords: patch.addressCoords,
                  notes: patch.notes,
                  otherAddresses: patch.otherAddresses,
                }
              : account
          )
        );
      }
      setProfile((prev) => {
        const next = { ...prev, ...patch };
        if (patch.name && (!patch.firstName || !patch.lastName)) {
          const parts = patch.name.trim().split(' ');
          next.firstName = parts[0] || prev.firstName;
          next.lastName = parts.slice(1).join(' ') || prev.lastName;
        } else if (patch.firstName || patch.lastName) {
          next.name = `${next.firstName} ${next.lastName}`.trim();
        }
        return next;
      });
      if (!partnerMode)
        showToast(
          patch.address !== undefined
            ? 'Direcciones actualizadas'
            : 'Perfil actualizado correctamente'
        );
    },
    [showToast, currentAccountId]
  );

  const isProductFavorite = useCallback(
    (productId: string) => favoriteProducts.includes(productId),
    [favoriteProducts]
  );

  const toggleFavoriteProduct = useCallback(
    (productId: string) => {
      setFavoriteProducts((prev) => {
        const exists = prev.includes(productId);
        const next = exists
          ? prev.filter((id) => id !== productId)
          : [productId, ...prev];
        showToast(
          exists ? 'Eliminado de favoritos' : 'Guardado en tus favoritos'
        );
        return next;
      });
    },
    [showToast]
  );

  const isStoreFollowed = useCallback(
    (storeId: string) => followedStores.includes(storeId),
    [followedStores]
  );

  const toggleFollowStore = useCallback(
    (storeId: string) => {
      setFollowedStores((prev) => {
        const exists = prev.includes(storeId);
        const next = exists
          ? prev.filter((id) => id !== storeId)
          : [storeId, ...prev];
        showToast(
          exists
            ? 'Dejaste de seguir este negocio'
            : 'Negocio guardado en seguidos'
        );
        return next;
      });
    },
    [showToast]
  );

  const addToCart = useCallback(
    (product: Product, presentation?: PresentationOption, quantity = 1) => {
      if (cart.length && cart[0].storeId !== product.storeId) {
        showToast('Finaliza el pedido actual antes de cambiar de tienda');
        return;
      }
      const chosen = presentation || product.presentations[0];
      const key = `${product.id}__${chosen.id}`;
      setCart((prev) => {
        const idx = prev.findIndex((item) => item.key === key);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + quantity };
          return copy;
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            storeId: product.storeId,
            presentation: chosen,
            quantity,
          },
        ];
      });
      showToast(`${product.name} (${chosen.shortCode}) agregado`);
    },
    [showToast, cart]
  );

  const updateCartQuantity = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () =>
      cart.reduce(
        (acc, item) => acc + item.presentation.price * item.quantity,
        0
      ),
    [cart]
  );

  const cartDeliveryFee = useMemo(() => {
    if (cart.length === 0) return 0;
    if (ops.coupons && appliedCoupon === 'ENVIOGRATIS') return 0;
    const uniqueStoreIds = Array.from(new Set(cart.map((c) => c.storeId)));
    return uniqueStoreIds.reduce((sum, sId) => {
      const st = ops.shops.find((v) => v.id === sId) ?? getStoreById(sId);
      return sum + (st ? st.deliveryFee : 1.99);
    }, 0);
  }, [cart, appliedCoupon, ops.shops, ops.coupons]);

  const cartDiscount = useMemo(() => {
    if (!ops.coupons || cartSubtotal <= 0 || !appliedCoupon) return 0;
    if (appliedCoupon === 'DRINKALO10')
      return Math.round(cents(cartSubtotal) / 10) / 100;
    if (appliedCoupon === 'HIELO5' && cartSubtotal >= 20) return 5;
    return 0;
  }, [cartSubtotal, appliedCoupon, ops.coupons]);

  const applyCoupon = useCallback(
    (rawCode: string): { ok: boolean; message: string } => {
      if (!ops.coupons) return { ok: false, message: 'Cupones pausados' };
      const code = rawCode.trim().toUpperCase();
      if (!code) return { ok: false, message: 'Ingresa un código promocional' };
      if (code === 'DRINKALO10') {
        setAppliedCoupon('DRINKALO10');
        showToast('Cupón DRINKALO10 (10% OFF) activado');
        return { ok: true, message: '10% de descuento aplicado' };
      }
      if (code === 'ENVIOGRATIS') {
        setAppliedCoupon('ENVIOGRATIS');
        showToast('Cupón ENVIOGRATIS activado');
        return { ok: true, message: 'Envío gratis aplicado' };
      }
      if (code === 'HIELO5') {
        setAppliedCoupon('HIELO5');
        showToast('Cupón HIELO5 ($5 OFF en compras +$20) activado');
        return { ok: true, message: '$5 OFF aplicado' };
      }
      return {
        ok: false,
        message: 'Este cupón no es válido.',
      };
    },
    [showToast, ops.coupons]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const activeOrder = useMemo(
    () =>
      orders.find((o) => o.status !== 'Entregado' && o.status !== 'Cancelado'),
    [orders]
  );

  const placeOrder = useCallback(
    async ({
      tipRate,
      paymentMethod,
    }: {
      tipRate: number;
      paymentMethod: string;
    }): Promise<OrderRecord | null> => {
      if (cart.length === 0) return null;
      const primaryStoreId = cart[0].storeId;
      const shop = ops.shops.find((v) => v.id === primaryStoreId);
      const primaryStore = shop ?? getStoreById(primaryStoreId);
      if (
        !primaryStore ||
        (partnerMode && !shop) ||
        cart.some((i) => i.storeId !== primaryStoreId) ||
        !currentAccountId ||
        ops.blocked.includes(currentAccountId)
      ) {
        showToast('Revisa tu cuenta y elige una sola tienda por pedido');
        return null;
      }
      if (
        shop &&
        (!shop.open ||
          shop.state !== 'Aprobada' ||
          cart.some((i) => {
            if (partnerMode && getStoreById(primaryStoreId)) return false;
            const p = ops.stock.find((v) => v.id === i.productId);
            return (
              !p ||
              p.stock < i.quantity ||
              priced(p).basePrice !== i.presentation.price
            );
          }))
      ) {
        showToast(
          'Tienda cerrada, precio actualizado o stock insuficiente. Revisa el carrito.'
        );
        return null;
      }
      if (!adult(profile.birthDate)) {
        showToast(
          'Verifica tu fecha de nacimiento en el perfil. Solo mayores de 18 años.'
        );
        return null;
      }
      const code = String(1000 + Math.floor(Math.random() * 9000));
      const fee = ops.fee / 100;
      const shopNet = Math.round(
        cents(cartSubtotal) * (1 - (shop?.commission ?? ops.commission) / 100)
      );
      const storeName = primaryStore.name;
      const tip = Number((cartSubtotal * tipRate).toFixed(2));
      const total = Math.max(
        0,
        Number(
          (cartSubtotal + cartDeliveryFee - cartDiscount + tip + fee).toFixed(2)
        )
      );
      const orderId = uid();

      const newOrder: OrderRecord = {
        id: orderId,
        time: Date.now(),
        owner: currentAccountId,
        code,
        fee,
        payment: paymentMethod.includes('Efectivo') ? 'Por cobrar' : 'Pagado',
        createdAt: new Date().toLocaleString('es-VE'),
        storeId: primaryStoreId,
        storeName,
        items: cart.map((c) => {
          const prod =
            ops.stock.find((p) => p.id === c.productId) ??
            getProductById(c.productId);
          return {
            productId: c.productId,
            name: prod?.name || 'Producto Drinkalo',
            image: prod?.image || '',
            presentationId: c.presentation.id,
            presentationLabel: c.presentation.label,
            unitPrice: c.presentation.price,
            quantity: c.quantity,
          };
        }),
        subtotal: cartSubtotal,
        deliveryFee: cartDeliveryFee,
        discount: cartDiscount,
        tip,
        total,
        paymentMethod,
        address: profile.address,
        addressCoords: profile.addressCoords,
        status: shop && !partnerMode ? 'Confirmado' : 'Preparando en negocio',
        eta: primaryStore?.deliveryTime || '15-25 min',
        courierName: 'Asignando repartidor...',
      };

      if (partnerMode) {
        try {
          const saved: OrderRecord = await dispatch('place', {
            ...newOrder,
            coupon: appliedCoupon,
            notes: profile.notes,
          });
          if (
            (await client?.auth.getSession())?.data.session?.user.id !==
            currentAccountId
          )
            return null;
          generation.current++;
          commit((s) => ({
            ...s,
            orders: [saved, ...s.orders.filter((o) => o.id !== saved.id)],
          }));
          setCart([]);
          setAppliedCoupon(null);
          showToast('Tu pedido fue recibido');
          void refreshMarket();
          return saved;
        } catch {
          showToast(
            'No se pudo registrar el pedido. Comprueba la conexión, precios y existencias.'
          );
          void refreshMarket();
          return null;
        }
      }
      // Las tiendas registradas liberan el pedido al terminar la preparación.
      const storeGeo =
        shop || STORE_COORDS[primaryStoreId] || STORE_COORDS['bodega-azul'];
      const nameParts = profile.name.trim().split(' ');
      const cFirst = profile.firstName || nameParts[0] || 'Cliente';
      const cLast =
        profile.lastName || nameParts.slice(1).join(' ') || 'Drinkalo';

      const newDeliveryTicket: DeliveryOrderTicket = {
        id: orderId,
        createdAt: newOrder.createdAt,
        storeId: primaryStoreId,
        storeName,
        storeAddress: storeGeo.address,
        storeCoords: storeGeo.coords,
        customerFirstName: cFirst,
        customerLastName: cLast,
        customerPhone: profile.phone,
        customerAddress: profile.address,
        customerNotes: profile.notes || 'Verificar +18 al entregar',
        customerCoords: profile.addressCoords,
        distanceKm: profile.addressCoords
          ? 'Punto confirmado'
          : 'Dirección escrita',
        estimatedMinutes: '',
        driverEarnings: Number(
          ((primaryStore.deliveryFee ?? 3) + tip).toFixed(2)
        ),
        cash: paymentMethod.includes('Efectivo'),
        code,
        shopNet,
        tip,
        margin:
          cents(total) - shopNet - cents((primaryStore.deliveryFee ?? 3) + tip),
        orderTotal: total,
        paymentMethod,
        itemsSummary: newOrder.items.map((it) => ({
          name: it.name,
          presentation: it.presentationLabel,
          qty: it.quantity,
        })),
        poolStatus: shop && !partnerMode ? 'submitted' : 'available',
        assignedDriverId: null,
        assignedDriverName: null,
      };

      if (
        !commit((s) =>
          s !== ops
            ? s
            : {
                ...s,
                tickets: [newDeliveryTicket, ...s.tickets],
                orders: [newOrder, ...s.orders],
                stock: s.stock.map((p) => ({
                  ...p,
                  stock:
                    p.stock -
                    (cart.find((i) => i.productId === p.id)?.quantity ?? 0),
                })),
              }
        )
      )
        return null;
      setCart([]);
      setAppliedCoupon(null);
      showToast(`¡Pedido #${newOrder.id} registrado!`);
      return newOrder;
    },
    [
      ops,
      appliedCoupon,
      refreshMarket,
      commit,
      currentAccountId,
      cart,
      cartSubtotal,
      cartDeliveryFee,
      cartDiscount,
      profile,
      showToast,
    ]
  );

  const advanceOrderStatus = useCallback(
    () => showToast('El estado cambia al preparar o entregar el pedido'),
    [showToast]
  );

  const reorderToCart = useCallback(
    (orderId: string): number => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return 0;
      let countAdded = 0;
      target.items.forEach((item) => {
        const prod =
          ops.stock
            .filter((p) => p.stock > 0)
            .map(priced)
            .find((p) => p.id === item.productId) ??
          getProductById(item.productId);
        if (!prod) return;
        const pres =
          prod.presentations.find((p) => p.id === item.presentationId) ||
          prod.presentations[0];
        addToCart(prod, pres, item.quantity);
        countAdded += item.quantity;
      });
      showToast(`Se cargaron ${countAdded} productos al carrito`);
      return countAdded;
    },
    [orders, addToCart, showToast, ops.stock]
  );

  // === FUNCIONES DE REPARTIDOR (BOLSA EN TIEMPO REAL Y BLOQUEO EXCLUSIVO) ===
  const availableDeliveries = useMemo(
    () =>
      deliveryPool.filter(
        (t) => t.poolStatus === 'available' && t.assignedDriverId === null
      ),
    [deliveryPool]
  );

  const myActiveDelivery = useMemo(
    () =>
      deliveryPool.find(
        (t) =>
          t.assignedDriverId === currentDriverId &&
          (t.poolStatus === 'accepted' || t.poolStatus === 'picked_up')
      ),
    [deliveryPool, currentDriverId]
  );

  const spawnIncomingDeliveryOrder = useCallback(() => {
    const tpl =
      SIMULATED_INCOMING_TEMPLATES[
        Math.floor(Math.random() * SIMULATED_INCOMING_TEMPLATES.length)
      ];
    const newId = uid();
    const ticket: DeliveryOrderTicket = {
      ...tpl,
      id: newId,
      createdAt: '¡Nuevo ahora!',
      poolStatus: 'available',
      assignedDriverId: null,
      assignedDriverName: null,
    };
    commit((s) => ({ ...s, tickets: [ticket, ...s.tickets] }));
  }, [commit]);

  const acceptDeliveryOrder = useCallback(
    (id: string) => {
      if (partnerMode) {
        void trip('accept', id);
        return;
      }
      const ok = commit((s) =>
        transition(s, id, 'accepted', currentDriverId, profile.name)
      );
      showToast(
        ok ? 'Pedido asignado' : 'Pedido no disponible o cuenta suspendida'
      );
      return ok;
    },
    [commit, trip, currentDriverId, profile.name, showToast]
  );
  const markDeliveryPickedUp = useCallback(
    (id: string) => {
      if (partnerMode) {
        void trip('pickup', id);
        return;
      }
      if (commit((s) => transition(s, id, 'picked_up', currentDriverId)))
        showToast('Pedido recogido');
    },
    [commit, trip, currentDriverId, showToast]
  );
  const completeDeliveryOrder = useCallback(
    (id: string, code: string, checked: boolean) => {
      if (partnerMode) {
        void trip('deliver', id, code, checked);
        return;
      }
      const ok = commit((s) =>
        transition(s, id, 'delivered', currentDriverId, '', code, checked)
      );
      showToast(
        ok
          ? 'Entrega pendiente de validación'
          : 'Revisa el código, la edad y el cobro'
      );
    },
    [commit, trip, currentDriverId, showToast]
  );

  const sendSupportMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const userMsg: ChatMessage = {
        id: `usr-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setChatMessages((prev) => [...prev, userMsg]);
      setIsBotTyping(true);

      const snapshot: BotContextSnapshot = {
        userName: profile.name,
        address: profile.address,
        cartCount,
        cartTotal: Math.max(0, cartSubtotal + cartDeliveryFee - cartDiscount),
        appliedCoupon,
        activeOrder: activeOrder
          ? {
              id: activeOrder.id,
              storeName: activeOrder.storeName,
              status: activeOrder.status,
              eta: activeOrder.eta,
              total: activeOrder.total,
              courierName: activeOrder.courierName,
            }
          : undefined,
        lastOrder: orders[0]
          ? {
              id: orders[0].id,
              storeName: orders[0].storeName,
              total: orders[0].total,
            }
          : undefined,
        geminiApiKey: profile.geminiApiKey,
      };

      await new Promise((res) => setTimeout(res, 520));
      const reply = await generateSmartSupportReply(trimmed, snapshot, [
        ...chatMessages,
        userMsg,
      ]);
      setIsBotTyping(false);
      setChatMessages((prev) => [...prev, reply]);
    },
    [
      profile,
      cartCount,
      cartSubtotal,
      cartDeliveryFee,
      cartDiscount,
      appliedCoupon,
      activeOrder,
      orders,
      chatMessages,
    ]
  );

  const resetSupportChat = useCallback(() => {
    setChatMessages([
      createInitialBotGreeting(profile.name, Boolean(activeOrder)),
    ]);
  }, [profile.name, activeOrder]);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      userRole,
      currentDriverId,
      accounts,
      registerAccount,
      loginWithEmail,
      switchAccountOrLogout,
      ageVerified,
      confirmAgeVerified,
      profile,
      updateProfile,
      favoriteProducts,
      isProductFavorite,
      toggleFavoriteProduct,
      followedStores,
      isStoreFollowed,
      toggleFollowStore,
      cart,
      cartCount,
      cartSubtotal,
      cartDeliveryFee,
      cartDiscount,
      appliedCoupon,
      applyCoupon,
      removeCoupon,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      orders,
      activeOrder,
      placeOrder,
      advanceOrderStatus,
      reorderToCart,
      availableDeliveries,
      myActiveDelivery,
      driverEarningsToday,
      driverCompletedCount,
      lastOtherDriverNotice,
      spawnIncomingDeliveryOrder,
      ops,
      commit,
      acceptDeliveryOrder,
      markDeliveryPickedUp,
      completeDeliveryOrder,
      chatMessages,
      isBotTyping,
      sendSupportMessage,
      resetSupportChat,
      toastMessage,
      showToast,
    }),
    [
      hydrated,
      userRole,
      currentDriverId,
      accounts,
      registerAccount,
      loginWithEmail,
      switchAccountOrLogout,
      ageVerified,
      confirmAgeVerified,
      profile,
      updateProfile,
      favoriteProducts,
      isProductFavorite,
      toggleFavoriteProduct,
      followedStores,
      isStoreFollowed,
      toggleFollowStore,
      cart,
      cartCount,
      cartSubtotal,
      cartDeliveryFee,
      cartDiscount,
      appliedCoupon,
      applyCoupon,
      removeCoupon,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      orders,
      activeOrder,
      placeOrder,
      advanceOrderStatus,
      reorderToCart,
      availableDeliveries,
      myActiveDelivery,
      driverEarningsToday,
      driverCompletedCount,
      lastOtherDriverNotice,
      spawnIncomingDeliveryOrder,
      ops,
      commit,
      acceptDeliveryOrder,
      markDeliveryPickedUp,
      completeDeliveryOrder,
      chatMessages,
      isBotTyping,
      sendSupportMessage,
      resetSupportChat,
      toastMessage,
      showToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}

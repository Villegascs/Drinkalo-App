import type {
  DeliveryOrderTicket as Ticket,
  OrderRecord,
} from '@/context/AppContext';
import type { Product, Store } from '@/data/catalog';
import type { GeoPoint } from '@/components/RouteMapView';

export interface Shop extends Store {
  owner: string;
  rif: string;
  contact: string;
  address: string;
  coords: GeoPoint;
  zone: string;
  payout: string;
  document: string;
  state: 'Pendiente' | 'Aprobada' | 'Suspendida' | 'Rechazada';
  open: boolean;
  commission: number;
}
export interface Stock extends Product {
  stock: number;
  promo: number;
}
export type Withdrawal = {
  id: string;
  owner: string;
  cents: number;
  method: string;
  destination: string;
  state: 'Pendiente' | 'Pagado' | 'Rechazado';
  time: number;
  receipt?: string;
};
export type Ops = {
  shops: Shop[];
  stock: Stock[];
  requests: Withdrawal[];
  blocked: string[];
  verified: string[];
  issues: {
    id: string;
    owner: string;
    order: string;
    reason: string;
    resolution?: string;
  }[];
  fee: number;
  commission: number;
  coupons: boolean;
  orders: OrderRecord[];
  tickets: Ticket[];
};
export const initialOps: Ops = {
  shops: [],
  stock: [],
  requests: [],
  blocked: [],
  verified: [],
  issues: [],
  fee: 50,
  commission: 12,
  coupons: true,
  orders: [],
  tickets: [],
};
export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const cents = (n: number) => Math.round(n * 100);
export const money = (n: number) => '$' + (n / 100).toFixed(2);
export function amount(text: string) {
  const value = text.trim().replace(',', '.');
  return /^\d{1,7}(\.\d{1,2})?$/.test(value) ? cents(Number(value)) : -1;
}
export function adult(text: string, now = new Date()) {
  const [d, m, y] = text.split('/').map(Number);
  const dob = new Date(y, m - 1, d);
  return (
    /^\d{2}\/\d{2}\/\d{4}$/.test(text) &&
    y >= 1900 &&
    dob.getDate() === d &&
    dob.getMonth() === m - 1 &&
    new Date(y + 18, m - 1, d) <= now
  );
}
export function priced(p: Stock): Product {
  const price = Math.round((cents(p.basePrice) * (100 - p.promo)) / 100) / 100;
  return {
    ...p,
    basePrice: price,
    originalPrice: p.promo ? p.basePrice : undefined,
    badge: p.promo ? '-' + p.promo + '%' : undefined,
    presentations: p.presentations.map((v) => ({ ...v, price })),
  };
}
export function wallet(s: Ops, owner: string) {
  let available = 0,
    pending = 0,
    paid = 0,
    held = 0,
    cash = 0;
  for (const t of s.tickets) {
    if (t.poolStatus !== 'delivered' || !t.completedAt) continue;
    const driver = t.assignedDriverId === owner;
    if (!driver && t.storeId !== owner) continue;
    const credit = driver ? cents(t.driverEarnings) : (t.shopNet ?? 0);
    if (driver && t.cash && !t.remitted) cash += cents(t.orderTotal);
    if (t.validated) available += credit;
    else pending += credit;
  }
  for (const r of s.requests.filter((r) => r.owner === owner)) {
    if (r.state === 'Pagado') paid += r.cents;
    if (r.state === 'Pendiente') held += r.cents;
  }
  return { available: available - paid - held, pending, paid, held, cash };
}
export function request(s: Ops, r: Withdrawal): Ops {
  const w = wallet(s, r.owner);
  if (
    w.cash ||
    s.blocked.includes(r.owner) ||
    !Number.isSafeInteger(r.cents) ||
    r.cents <= 0 ||
    r.cents > w.available ||
    !r.destination.trim() ||
    s.requests.some((v) => v.id === r.id)
  )
    return s;
  return { ...s, requests: [r, ...s.requests] };
}
export function settle(
  s: Ops,
  id: string,
  receipt: string,
  approve: boolean
): Ops {
  const r = s.requests.find((v) => v.id === id);
  if (
    !r ||
    r.state !== 'Pendiente' ||
    !receipt.trim() ||
    (approve &&
      (wallet(s, r.owner).cash > 0 ||
        s.requests.some((v) => v.state === 'Pagado' && v.receipt === receipt)))
  )
    return s;
  return {
    ...s,
    requests: s.requests.map((v) =>
      v.id === id
        ? { ...v, state: approve ? 'Pagado' : 'Rechazado', receipt }
        : v
    ),
  };
}

type Stage =
  | 'preparing'
  | 'available'
  | 'cancelled'
  | 'accepted'
  | 'picked_up'
  | 'delivered';
export function transition(
  s: Ops,
  id: string,
  stage: Stage,
  actor: string,
  name = '',
  code = '',
  checked = false,
  now = Date.now()
): Ops {
  const t = s.tickets.find((t) => t.id === id);
  if (!t || s.blocked.includes(actor)) return s;
  const shop = s.shops.find((v) => v.id === t.storeId);
  let patch: Partial<Ticket> = { poolStatus: stage };
  let order: Partial<OrderRecord> = {};
  let stock = s.stock;
  if (stage === 'preparing' || stage === 'available' || stage === 'cancelled') {
    if (
      !shop ||
      shop.owner !== actor ||
      (stage !== 'cancelled' && shop.state !== 'Aprobada')
    )
      return s;
    if (stage === 'cancelled') {
      if (!['submitted', 'preparing'].includes(t.poolStatus)) return s;
      const original = s.orders.find((o) => o.id === id);
      stock = s.stock.map((p) => ({
        ...p,
        stock:
          p.stock +
          (original?.items.find((i) => i.productId === p.id)?.quantity ?? 0),
      }));
      order = {
        status: 'Cancelado',
        eta: 'Pedido rechazado',
        payment: t.cash ? 'Anulado' : 'Reembolsado',
      };
    } else if (stage === 'preparing' && t.poolStatus === 'submitted') {
      order = { status: 'Preparando en negocio', eta: 'En preparación' };
    } else if (stage === 'available' && t.poolStatus === 'preparing') {
      order = { eta: 'Listo para recoger' };
    } else return s;
  } else if (stage === 'accepted') {
    if (
      t.poolStatus !== 'available' ||
      t.assignedDriverId ||
      s.tickets.some(
        (v) =>
          v.assignedDriverId === actor &&
          ['accepted', 'picked_up'].includes(v.poolStatus)
      )
    )
      return s;
    patch = {
      ...patch,
      assignedDriverId: actor,
      assignedDriverName: name,
      acceptedAt: now,
    };
    order = { courierName: name, eta: 'Repartidor asignado' };
  } else {
    if (t.assignedDriverId !== actor) return s;
    if (stage === 'picked_up' && t.poolStatus === 'accepted') {
      patch.pickedAt = now;
      order = { status: 'Repartidor en camino', eta: 'En camino' };
    } else if (
      stage === 'delivered' &&
      t.poolStatus === 'picked_up' &&
      checked &&
      code === (t.code ?? '1234')
    ) {
      patch.completedAt = now;
      order = {
        status: 'Entregado',
        eta: 'Entrega confirmada',
        payment: 'Pagado',
      };
    } else return s;
  }
  return {
    ...s,
    stock,
    tickets: s.tickets.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    orders: s.orders.map((o) => (o.id === id ? { ...o, ...order } : o)),
  };
}

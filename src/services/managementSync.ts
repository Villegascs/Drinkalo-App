import { client } from './online';
import type { Ops, Shop, Stock, Withdrawal } from './operations';
import { sampleBusiness } from './partnerDemo';
import { STORES, CATEGORIES, CategoryId } from '@/data/catalog';

export type Inventory = {
  id: string;
  shop: string;
  name: string;
  category: Exclude<CategoryId, 'all'>;
  price: number;
  stock: number;
  promo: number;
  unit: string;
  visible: boolean;
};
type StoreRow = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  fee: number;
  active: boolean;
  hidden: boolean;
  owner_id: string | null;
};
export function marketCatalog(rows: StoreRow[], inventory: Inventory[]) {
  const template = sampleBusiness();
  const stock: Stock[] = inventory
    .filter((i) => i.visible && i.stock > 0)
    .map((i) => {
      const category = CATEGORIES.find((c) => c.id === i.category)!;
      const price = i.price / 100;
      return {
        id: i.id,
        storeId: i.shop,
        categoryId: i.category,
        categoryLabel: category.title,
        name: i.name,
        subtitle: i.unit,
        description: i.name + ' · ' + i.unit,
        basePrice: price,
        stock: i.stock,
        promo: i.promo,
        rating: 0,
        requiresAgeCheck: true,
        image: category.image,
        gallery: [category.image],
        fallbackIcon: 'bag-outline',
        presentations: [
          { id: 'unit', price, label: i.unit, shortCode: i.unit },
        ],
      };
    });
  if (rows.some((s) => s.id === 'preview-store')) stock.push(...template.stock);
  const shops = rows
    .filter((r) => r.active && !r.hidden)
    .map((row): Shop => {
      const store = STORES.find((v) => v.id === row.id);
      const categories = [
        ...new Set(
          stock.filter((x) => x.storeId === row.id).map((x) => x.categoryId)
        ),
      ];
      return {
        ...template.shops[0],
        ...store,
        id: row.id,
        name: row.name,
        tagline: store?.tagline ?? row.address,
        owner: row.owner_id ?? 'management',
        address: row.address,
        coords: { lat: row.lat, lng: row.lng },
        deliveryFee: row.fee / 100,
        open: true,
        categories: store?.categories ?? categories,
        ...(!store && row.id !== 'preview-store'
          ? {
              rating: 0,
              reviewCount: 0,
              tags: [],
              distance: '',
              isOpen24h: false,
              schedule: 'Consultar horario',
              minOrder: 0,
            }
          : {}),
      };
    });
  return { shops, stock };
}

export async function dispatch(action: string, p: object = {}) {
  if (!client) throw Error('Sin conexión');
  const { data, error } = await client.rpc('drinkalo_dispatch', { action, p });
  if (error || !data)
    throw Error(error?.message || 'Verifica el código y la edad del cliente.');
  return data;
}

export async function loadMarket(
  account: string,
  driver: boolean
): Promise<Partial<Ops>> {
  if (!client) throw Error('Sin conexión');
  const [feed, shops, inventory, requests, decisions] = await Promise.all([
    dispatch('feed'),
    driver ? null : client.from('drinkalo_shops').select('*').order('id'),
    driver ? null : client.from('drinkalo_inventory').select('*'),
    driver
      ? client
          .from('drinkalo_activity')
          .select('*')
          .eq('account', account)
          .eq('kind', 'withdrawal')
          .order('created_at', { ascending: false })
      : null,
    driver
      ? client.from('drinkalo_decisions').select('*').eq('account', account)
      : null,
  ]);
  if (shops?.error || inventory?.error || requests?.error || decisions?.error)
    throw Error('Sin conexión');
  const payouts: Withdrawal[] = (requests?.data ?? []).map((r) => {
    const d = decisions?.data?.find((a) => a.id === r.id);
    const [method, ...alias] = r.label.split(' · ');
    return {
      id: r.id,
      owner: account,
      cents: r.cents,
      method,
      destination: alias.join(' · '),
      state: d?.result ?? 'Pendiente',
      time: Date.parse(r.created_at),
      receipt: d?.receipt,
    };
  });
  return {
    orders: feed.orders,
    tickets: feed.tickets,
    requests: payouts,
    ...(driver ? {} : marketCatalog(shops?.data ?? [], inventory?.data ?? [])),
  };
}

import { PRODUCTS, STORES } from '@/data/catalog';
import type { Ops, Shop, Stock } from './operations';

export const merchantId = 'preview-merchant';

export function sampleBusiness(): Pick<Ops, 'shops' | 'stock'> {
  const shop: Shop = {
    ...STORES[0],
    id: 'preview-store',
    name: 'Mercado Altamira',
    owner: merchantId,
    address: 'Plaza Altamira, Caracas',
    coords: { lat: 10.496, lng: -66.849 },
    rif: 'J-00000000-0',
    contact: '0000000',
    zone: 'Altamira',
    payout: 'Pendiente',
    document: 'Drinkalo',
    commission: 12,
    state: 'Aprobada',
    open: true,
    deliveryFee: 4,
    tagline: 'Tu mercado en el corazón de Altamira',
  };
  const stock: Stock[] = PRODUCTS.slice(0, 4).map((p) => ({
    ...p,
    id: 'preview-' + p.id,
    storeId: shop.id,
    stock: 20,
    promo: 0,
    basePrice: p.presentations[0].price,
    presentations: [p.presentations[0]],
  }));
  shop.categories = [...new Set(stock.map((p) => p.categoryId))];
  return { shops: [shop], stock };
}

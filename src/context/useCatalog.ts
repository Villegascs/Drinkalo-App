import {partnerMode} from '@/services/partnerMode';
import { useMemo } from 'react';
import { useApp } from './AppContext';
import { PRODUCTS, STORES } from '@/data/catalog';
import { priced } from '@/services/operations';

export function useCatalog() {
  const {
    ops: { stock, shops },
  } = useApp();
  return useMemo(() => {
    const live = shops.filter((s) => s.open && s.state === 'Aprobada');
    const stores = [
      ...live,
      ...(partnerMode?[]:STORES).filter((v) => !shops.some((x) => x.id === v.id)),
    ];
    const products = [
      ...stock
        .filter((p) => p.stock > 0 && live.some((s) => s.id === p.storeId))
        .map(priced),
      ...PRODUCTS.filter((p) => stores.some((x) => x.id === p.storeId)),
    ];
    return {
      STORES: stores,
      PRODUCTS: products,
      getStoreById: (id: string) => stores.find((s) => s.id === id),
      getProductById: (id: string) => products.find((p) => p.id === id),
    };
  }, [shops, stock]);
}

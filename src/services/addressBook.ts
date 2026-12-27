import type { GeoPoint } from '@/components/RouteMapView';

export type DeliveryAddress = {
  address: string;
  addressCoords?: GeoPoint;
  notes: string;
};

// The active entry stays in the existing profile fields, including on older installs.
export function addressBook(
  profile: DeliveryAddress & { otherAddresses?: DeliveryAddress[] }
) {
  const { address, addressCoords, notes } = profile;
  return [
    ...(address.trim() ? [{ address, addressCoords, notes }] : []),
    ...(profile.otherAddresses ?? []),
  ];
}

export function selectAddress(
  book: DeliveryAddress[],
  index: number,
  entry?: DeliveryAddress
) {
  const remaining = book.filter((_, i) => i !== index);
  const [active, ...otherAddresses] = entry ? [entry, ...remaining] : remaining;
  return {
    address: active?.address ?? '',
    addressCoords: active?.addressCoords,
    notes: active?.notes ?? '',
    otherAddresses,
  };
}

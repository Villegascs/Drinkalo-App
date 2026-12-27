import { useApp } from '@/context/AppContext';
import {
  addressBook,
  selectAddress,
  type DeliveryAddress,
} from '@/services/addressBook';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { searchPlaces, type Place } from '@/services/places';
import { COLORS as C } from '@/theme/colors';
import { DeliveryMap } from './DeliveryMap';
import { MotionButton } from './MotionButton';
import type { GeoPoint } from './RouteMapView';

type Props = {
  address: string;
  addressCoords?: GeoPoint;
  notes?: string;
  book?: DeliveryAddress[];
  index?: number;
  onSelect?: (index: number) => void;
  onDelete?: () => void;
  onSave: (value: DeliveryAddress) => void;
  onClose: () => void;
};

export function SavedAddressPicker({ onClose }: { onClose: () => void }) {
  const { profile, updateProfile } = useApp();
  const book = addressBook(profile);
  const [index, setIndex] = useState(0);
  const entry = book[index];
  return (
    <AddressPicker
      address={entry?.address ?? ''}
      addressCoords={entry?.addressCoords}
      notes={entry?.notes}
      book={book}
      index={index}
      onSelect={setIndex}
      onDelete={
        entry
          ? () => {
              updateProfile(selectAddress(book, index));
              onClose();
            }
          : undefined
      }
      onSave={(value) => updateProfile(selectAddress(book, index, value))}
      onClose={onClose}
    />
  );
}

export function AddressPicker(props: Props) {
  return (
    <Modal visible animationType="slide" onRequestClose={props.onClose}>
      <SafeAreaProvider>
        <AddressEditor key={props.index} {...props} />
      </SafeAreaProvider>
    </Modal>
  );
}

function AddressEditor({
  address,
  addressCoords,
  notes,
  book,
  index,
  onSelect,
  onSave,
  onDelete,
  onClose,
}: Props) {
  const [reference, setReference] = useState(notes ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [label, setLabel] = useState(address);
  const [point, setPoint] = useState(addressCoords);
  const [target, setTarget] = useState(addressCoords);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const task = useRef<AbortController | null>(null);
  useEffect(() => () => task.current?.abort(), []);
  const selectedAddress =
    label.trim() ||
    (point
      ? 'Punto de entrega (' +
        point.lat.toFixed(5) +
        ', ' +
        point.lng.toFixed(5) +
        ')'
      : '');
  const move = React.useCallback((next: GeoPoint) => {
    setPoint(next);
    setLabel((prev) => (prev.startsWith('Punto de entrega (') ? '' : prev));
  }, []);

  function choose(place: Place) {
    Keyboard.dismiss();
    setPoint(place.point);
    setTarget(place.point);
    setLabel(place.address);
    setResults([]);
    setError('');
    setQuery('');
  }

  async function find(gps: boolean) {
    Keyboard.dismiss();
    task.current?.abort();
    const controller = new AbortController();
    task.current = controller;
    setBusy(true);
    setError('');
    setResults([]);
    const timer = setTimeout(
      () => {
        controller.abort();
        setBusy(false);
        setError(
          'La consulta tardó demasiado. Mueve el mapa o vuelve a intentar.'
        );
      },
      gps ? 30000 : 12000
    );
    controller.signal.addEventListener('abort', () => clearTimeout(timer));
    try {
      if (!gps) {
        const places = await searchPlaces(query.trim(), controller.signal);
        if (controller.signal.aborted) return;
        setResults(places);
        if (!places.length)
          setError('Introduce la calle y la ciudad o mueve el mapa.');
        return;
      }
      const permission = await Location.requestForegroundPermissionsAsync();
      if (controller.signal.aborted) return;
      if (!permission.granted) {
        setError('Sin permiso de ubicación. Busca una calle o mueve el mapa.');
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      if (controller.signal.aborted) return;
      const position = { lat: coords.latitude, lng: coords.longitude };
      let name = '';
      if (Platform.OS !== 'web') {
        const [p] = await Location.reverseGeocodeAsync(coords).catch(() => []);
        name = [p?.street, p?.streetNumber, p?.district, p?.city]
          .filter(Boolean)
          .join(', ');
      }
      if (!controller.signal.aborted)
        choose({ point: position, address: name });
    } catch {
      if (!controller.signal.aborted)
        setError(
          gps
            ? 'No pudimos ubicarte. Comprueba el GPS.'
            : 'No se pudo buscar. Revisa tu conexión.'
        );
    } finally {
      clearTimeout(timer);
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <SafeAreaView style={s.page}>
      <KeyboardAvoidingView
        style={s.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={s.row}>
          <MotionButton
            accessibilityLabel="Cerrar"
            hitSlop={10}
            onPress={onClose}
          >
            <Ionicons name="close" size={25} color={C.ink} />
          </MotionButton>
          <Text style={[s.title, { flex: 1 }]}>Dirección de entrega</Text>
          {onDelete && (
            <MotionButton
              accessibilityLabel="Eliminar dirección"
              hitSlop={8}
              onPress={() => setConfirmDelete(!confirmDelete)}
            >
              <Ionicons
                name="trash-outline"
                size={21}
                color={C.textSecondary}
              />
            </MotionButton>
          )}
        </View>
        {confirmDelete && (
          <View style={s.row}>
            <MotionButton onPress={() => setConfirmDelete(false)}>
              <Text style={s.link}>Cancelar</Text>
            </MotionButton>
            <MotionButton onPress={onDelete}>
              <Text style={[s.link, { color: C.danger }]}>
                Eliminar esta dirección
              </Text>
            </MotionButton>
          </View>
        )}
        {book && book.length > 0 && onSelect && (
          <View style={s.row}>
            <MotionButton
              disabled={busy}
              onPress={() => onSelect(book.length)}
              style={s.chip}
            >
              <Text style={s.link}>＋ Nueva</Text>
            </MotionButton>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {book.map((entry, i) => (
                <MotionButton
                  key={i}
                  disabled={busy}
                  accessibilityState={{ selected: i === index }}
                  style={[
                    s.chip,
                    i === index && { backgroundColor: C.primarySoft },
                  ]}
                  onPress={() => onSelect(i)}
                >
                  <Text
                    numberOfLines={1}
                    style={{ maxWidth: 150, color: C.ink }}
                  >
                    {i === 0 ? '✓ ' : ''}
                    {entry.address}
                  </Text>
                </MotionButton>
              ))}
            </ScrollView>
          </View>
        )}
        <View style={s.row}>
          <TextInput
            placeholder="Calle, zona o lugar y ciudad"
            value={query}
            style={[s.input, { flex: 1 }]}
            editable={!busy}
            returnKeyType="search"
            onChangeText={(v) => {
              setQuery(v);
              setResults([]);
              setError('');
            }}
            onSubmitEditing={() => {
              if (query.trim()) void find(false);
            }}
          />
          <MotionButton
            accessibilityLabel="Buscar dirección"
            style={s.search}
            disabled={busy || !query.trim()}
            onPress={() => find(false)}
          >
            {busy ? (
              <ActivityIndicator />
            ) : (
              <Ionicons name="search" size={21} color={C.ink} />
            )}
          </MotionButton>
        </View>
        <MotionButton disabled={busy} style={s.row} onPress={() => find(true)}>
          <Ionicons name="locate" size={19} color="#2166AA" />
          <Text style={s.link}>Usar mi ubicación</Text>
        </MotionButton>
        {!!error && <Text style={s.note}>{error}</Text>}
        <View style={s.map}>
          <DeliveryMap target={target} onMove={move} />
          {results.length > 0 && (
            <View style={s.results}>
              <ScrollView keyboardShouldPersistTaps="handled">
                {results.map((place, i) => (
                  <MotionButton
                    key={i}
                    style={s.item}
                    onPress={() => choose(place)}
                  >
                    <Text numberOfLines={2} style={s.text}>
                      {place.address}
                    </Text>
                  </MotionButton>
                ))}
                <MotionButton style={s.item} onPress={() => setResults([])}>
                  <Text style={s.link}>Volver al mapa</Text>
                </MotionButton>
              </ScrollView>
            </View>
          )}
        </View>
        <Text style={s.note}>
          {point
            ? 'Punto marcado · Ajusta el mapa hasta la entrada'
            : 'Toca el mapa o arrástralo para marcar la entrada'}
        </Text>
        <TextInput
          style={s.input}
          placeholder="Dirección, edificio y piso"
          value={label}
          onChangeText={setLabel}
        />
        {book && (
          <TextInput
            style={s.input}
            value={reference}
            onChangeText={setReference}
            placeholder="Referencia para el repartidor (opcional)"
          />
        )}
        {point && (
          <MotionButton
            onPress={() => {
              setPoint(undefined);
              setTarget(undefined);
              if (label.startsWith('Punto de entrega (')) setLabel('');
            }}
          >
            <Text style={s.link}>Quitar punto y usar solo texto</Text>
          </MotionButton>
        )}
        <MotionButton
          style={[s.save, (!selectedAddress || busy) && { opacity: 0.5 }]}
          disabled={!selectedAddress || busy}
          onPress={() => {
            onSave({
              address: selectedAddress,
              addressCoords: point,
              notes: reference.trim(),
            });
            onClose();
          }}
        >
          <Text style={s.bold}>
            {book
              ? index === book.length
                ? 'Guardar y usar dirección'
                : 'Usar esta dirección'
              : 'Confirmar dirección'}
          </Text>
        </MotionButton>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    backgroundColor: C.background,
    borderRadius: 14,
    marginRight: 6,
  },
  page: { flex: 1, backgroundColor: C.surface },
  body: { flex: 1, padding: 14, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 34 },
  title: { fontSize: 20, fontWeight: '800', color: C.ink },
  input: {
    height: 48,
    backgroundColor: C.background,
    color: C.ink,
    fontSize: 15,
    borderRadius: 15,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: C.border,
  },
  search: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: C.primarySoft,
  },
  link: { fontSize: 14, fontWeight: '700', color: '#2166AA' },
  map: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: C.primaryTint,
  },
  results: { ...StyleSheet.absoluteFill, backgroundColor: C.surface },
  item: { paddingVertical: 14, borderBottomWidth: 1, borderColor: C.border },
  text: { fontSize: 15, color: C.ink },
  note: { fontSize: 13, color: C.textSecondary },
  save: {
    backgroundColor: C.primary,
    borderRadius: 17,
    padding: 16,
    alignItems: 'center',
  },
  bold: { fontWeight: '800', fontSize: 16, color: C.ink },
});

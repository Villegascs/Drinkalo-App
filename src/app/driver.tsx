import { dispatch } from '@/services/managementSync';
import { partnerMode } from '@/services/partnerMode';
import { DriverBar, DriverTools } from '@/components/DriverTools';
import { Field, Action, ui } from '@/components/OperationsUI';
import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeliveryOrderTicket, useApp } from '@/context/AppContext';
import { COLORS, SHADOWS } from '@/theme/colors';

export default function DriverDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    profile,
    availableDeliveries: offers,
    myActiveDelivery,
    driverEarningsToday,
    driverCompletedCount,
    lastOtherDriverNotice,
    spawnIncomingDeliveryOrder,
    acceptDeliveryOrder,
    markDeliveryPickedUp,
    completeDeliveryOrder,
    switchAccountOrLogout,
    showToast,
  } = useApp();

  const [passed, setPassed] = useState<string[]>([]);
  const availableDeliveries = offers.filter((t) => !passed.includes(t.id));
  async function decline(id: string) {
    try {
      if (partnerMode) await dispatch('decline', { id });
      setPassed((previous) => [...previous, id]);
      showToast('Oferta descartada');
    } catch {
      showToast('No se pudo descartar la oferta. Inténtalo de nuevo.');
    }
  }
  const [isOnline, setIsOnline] = useState(true);

  const [page, setPage] = useState('Inicio');
  const [code, setCode] = useState('');
  const [checked, setChecked] = useState(false);
  const bar = <DriverBar page={page} select={setPage} />;
  if (page !== 'Inicio')
    return (
      <View style={styles.screen}>
        <DriverTools page={page} />
        {bar}
      </View>
    );

  const openExternalGoogleMaps = async (ticket: DeliveryOrderTicket) => {
    const point =
      ticket.poolStatus === 'picked_up'
        ? ticket.customerCoords
        : ticket.storeCoords;
    const destination = point
      ? point.lat + ',' + point.lng
      : ticket.customerAddress;
    const url =
      'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' +
      encodeURIComponent(destination);
    try {
      await Linking.openURL(url);
    } catch {
      showToast('No se pudo abrir Google Maps. Intenta de nuevo.');
    }
  };

  const callCustomer = (phone: string) => {
    if (partnerMode) return showToast('Llamadas no disponibles');
    const clean = phone.replace(/[^\d+]/g, '');
    Linking.openURL(`tel:${clean}`).catch(() => {});
  };

  const whatsappCustomer = (ticket: DeliveryOrderTicket) => {
    if (partnerMode) return showToast('WhatsApp no disponible');
    const digits = ticket.customerPhone.replace(/\D/g, '');
    const msg = encodeURIComponent(
      `Hola ${ticket.customerFirstName}, soy ${profile.firstName}, tu repartidor de Drinkalo para el pedido #${ticket.id}. ¡Voy en camino!`
    );
    Linking.openURL(`https://wa.me/${digits}?text=${msg}`).catch(() => {});
  };

  // ============================================================================
  // PANTALLA DE ENTREGA ACTIVA
  // ============================================================================
  if (myActiveDelivery) {
    const customerFullName = `${myActiveDelivery.customerFirstName} ${myActiveDelivery.customerLastName}`;
    const isPickedUp = myActiveDelivery.poolStatus === 'picked_up';

    return (
      <View style={styles.activeRouteScreen}>
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.detailsSheetContent,
            { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 22 },
          ]}
        >
          <Text style={styles.orderHeading}>Pedido #{myActiveDelivery.id}</Text>

          {/* Estado actual y botón abrir Google Maps externo */}
          <View style={styles.routeSummaryBar}>
            <View style={{ flex: 1 }}>
              <Text style={styles.routeStageLabel}>
                {isPickedUp
                  ? 'PASO 2 · ENTREGAR AL CLIENTE'
                  : 'PASO 1 · RECOGER EN NEGOCIO'}
              </Text>
              <Text style={styles.routeEtaText}>
                {partnerMode
                  ? isPickedUp
                    ? 'Entrega en destino'
                    : myActiveDelivery.storeName
                  : myActiveDelivery.distanceKm}
                {myActiveDelivery.estimatedMinutes
                  ? ' · ' + myActiveDelivery.estimatedMinutes + ' estimados'
                  : ''}
              </Text>
            </View>
            <View style={styles.earningHighlight}>
              <Text style={styles.earningHighlightLabel}>Tu ganancia</Text>
              <Text style={styles.earningHighlightVal}>
                +${myActiveDelivery.driverEarnings.toFixed(2)}
              </Text>
            </View>
          </View>

          <MotionButton
            onPress={() => openExternalGoogleMaps(myActiveDelivery)}
            style={styles.fullGoogleMapsBtn}
          >
            <Ionicons name="map" size={18} color={COLORS.white} />
            <Text style={styles.fullGoogleMapsText}>
              {isPickedUp
                ? 'Google Maps · Ir al cliente'
                : 'Google Maps · Ir a la tienda'}
            </Text>
            <Ionicons name="open-outline" size={16} color={COLORS.white} />
          </MotionButton>

          {/* TARJETA PRINCIPAL: DETALLES DEL CLIENTE (Nombre, Apellido y Teléfono) */}
          <View style={styles.customerCard}>
            <View style={styles.sectionBadgeRow}>
              <Ionicons
                name="person-circle"
                size={18}
                color={COLORS.primaryDeep}
              />
              <Text style={styles.sectionBadgeText}>DETALLES DEL CLIENTE</Text>
            </View>

            <View style={styles.customerDataGrid}>
              <View style={styles.customerFieldBox}>
                <Text style={styles.customerFieldLabel}>Nombre y Apellido</Text>
                <Text style={styles.customerNameBig}>{customerFullName}</Text>
              </View>

              <View style={styles.customerFieldBox}>
                <Text style={styles.customerFieldLabel}>
                  Número de teléfono
                </Text>
                <Text style={styles.customerPhoneBig}>
                  {myActiveDelivery.customerPhone}
                </Text>
              </View>
            </View>

            <View style={styles.contactBtnsRow}>
              <MotionButton
                onPress={() => callCustomer(myActiveDelivery.customerPhone)}
                style={styles.callBtn}
              >
                <Ionicons name="call" size={17} color={COLORS.ink} />
                <Text style={styles.callBtnText}>Llamar al cliente</Text>
              </MotionButton>

              <MotionButton
                onPress={() => whatsappCustomer(myActiveDelivery)}
                style={styles.whatsappBtn}
              >
                <Ionicons name="logo-whatsapp" size={17} color={COLORS.white} />
                <Text style={styles.whatsappBtnText}>WhatsApp</Text>
              </MotionButton>
            </View>

            <View style={styles.addressBox}>
              <Ionicons name="location" size={18} color={COLORS.primaryDeep} />
              <View style={{ flex: 1 }}>
                <Text style={styles.addressTitle}>Dirección de entrega</Text>
                <Text style={styles.addressBody}>
                  {myActiveDelivery.customerAddress}
                </Text>
                {myActiveDelivery.customerNotes ? (
                  <Text style={styles.addressNotes}>
                    Referencia: {myActiveDelivery.customerNotes}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          {/* TARJETA DEL NEGOCIO Y PRODUCTOS DEL PEDIDO */}
          <View style={styles.storePickupCard}>
            <Text style={styles.pickupHeaderLabel}>
              RECOGER EN · {myActiveDelivery.storeName}
            </Text>
            <Text style={styles.pickupStoreAddr}>
              {myActiveDelivery.storeAddress}
            </Text>

            <View style={styles.itemsDivider} />

            {myActiveDelivery.itemsSummary.map((item, idx) => (
              <View key={idx} style={styles.itemLine}>
                <Text style={styles.itemQtyBadge}>{item.qty}x</Text>
                <Text style={styles.itemLineText}>
                  {item.name} ({item.presentation})
                </Text>
              </View>
            ))}

            <View style={styles.payStatusPill}>
              <Ionicons name="card-outline" size={15} color={COLORS.ink} />
              <Text style={styles.payStatusText}>
                {myActiveDelivery.paymentMethod} · Total pedido $
                {myActiveDelivery.orderTotal.toFixed(2)}
              </Text>
            </View>
          </View>

          {isPickedUp && (
            <View style={ui.panel}>
              <Field
                label={
                  partnerMode || myActiveDelivery.code
                    ? 'Código del cliente · 4 dígitos'
                    : 'Código de entrega · 1234'
                }
                value={code}
                set={(v) => setCode(v.replace(/\D/g, '').slice(0, 4))}
                type="number-pad"
              />
              <Action
                dark={checked}
                go={() => setChecked(!checked)}
                title={
                  (checked ? '✓ ' : '') +
                  'Verifiqué la mayoría de edad' +
                  (myActiveDelivery.cash ? ' y cobré el efectivo' : '')
                }
              />
            </View>
          )}
          {/* BOTÓN DE AVANCE DE ENTREGA */}
          {!isPickedUp ? (
            <MotionButton
              onPress={() => markDeliveryPickedUp(myActiveDelivery.id)}
              style={styles.stageActionBtn}
            >
              <Ionicons name="bag-check" size={20} color={COLORS.ink} />
              <Text style={styles.stageActionText}>
                Ya recogí el pedido en {myActiveDelivery.storeName}
              </Text>
            </MotionButton>
          ) : (
            <MotionButton
              onPress={() => {
                completeDeliveryOrder(myActiveDelivery.id, code, checked);
                setCode('');
                setChecked(false);
              }}
              style={[
                styles.stageActionBtn,
                { backgroundColor: COLORS.success },
              ]}
            >
              <Ionicons
                name="checkmark-done-circle"
                size={21}
                color={COLORS.white}
              />
              <Text style={[styles.stageActionText, { color: COLORS.white }]}>
                Confirmar entrega completada (+$
                {myActiveDelivery.driverEarnings.toFixed(2)})
              </Text>
            </MotionButton>
          )}
        </ScrollView>
        {bar}
      </View>
    );
  }

  // ============================================================================
  // RADAR DE ANUNCIOS DE PEDIDOS EN TIEMPO REAL PARA REPARTIDORES
  // ============================================================================
  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop:
              Math.max(insets.top, Platform.OS === 'web' ? 18 : 12) + 8,
          },
        ]}
      >
        {/* Cabecera del Repartidor */}
        <View style={styles.driverTopBar}>
          <View style={{ flex: 1 }}>
            <View style={styles.driverRoleChip}>
              <Ionicons
                name={
                  profile.vehicleType.toLowerCase().startsWith('carro')
                    ? 'car-sport'
                    : 'bicycle'
                }
                size={14}
                color={COLORS.ink}
              />
              <Text numberOfLines={1} style={styles.driverRoleChipText}>
                REPARTIDOR · {profile.vehicleType}
              </Text>
            </View>
            <Text style={styles.driverWelcome}>Hola, {profile.name}</Text>
          </View>

          <MotionButton
            onPress={() => {
              switchAccountOrLogout();
              router.replace('/onboarding');
            }}
            style={styles.switchRoleBtn}
          >
            <Ionicons name="swap-horizontal" size={16} color={COLORS.ink} />
            <Text style={styles.switchRoleText}>Cambiar rol</Text>
          </MotionButton>
        </View>

        {/* Tarjeta de Ganancias + Estado En Línea */}
        <View style={styles.earningsBanner}>
          <View style={styles.waveDeco} />
          <View style={styles.earningsRow}>
            <View>
              <Text style={styles.earningsLabel}>Hoy</Text>
              <Text style={styles.earningsAmount}>
                ${driverEarningsToday.toFixed(2)}
              </Text>
              <Text style={styles.earningsCount}>
                {driverCompletedCount} entregas completadas
              </Text>
            </View>

            <MotionButton
              onPress={() => setIsOnline((v) => !v)}
              style={[
                styles.onlineTogglePill,
                !isOnline && { backgroundColor: COLORS.chipBg },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: isOnline
                      ? COLORS.success
                      : COLORS.textMuted,
                  },
                ]}
              />
              <Text
                style={[
                  styles.onlineToggleText,
                  !isOnline && { color: COLORS.textSecondary },
                ]}
              >
                {isOnline ? 'En línea' : 'Pausado'}
              </Text>
            </MotionButton>
          </View>
        </View>

        {/* Aviso en tiempo real cuando OTRO repartidor acepta una orden y desaparece */}
        {lastOtherDriverNotice ? (
          <View style={styles.otherClaimBanner}>
            <Ionicons
              name="information-circle"
              size={18}
              color={COLORS.primaryDeep}
            />
            <Text style={styles.otherClaimText}>{lastOtherDriverNotice}</Text>
          </View>
        ) : null}

        {/* Encabezado de Bolsa de Anuncios de Pedidos */}
        <View style={styles.feedHeader}>
          <View>
            <Text style={styles.feedTitle}>
              Bandeja de ofertas ({availableDeliveries.length})
            </Text>
            <Text style={styles.feedSub}>
              Elige una entrega para ver los datos del cliente.
            </Text>
          </View>

          {!partnerMode && (
            <MotionButton
              onPress={spawnIncomingDeliveryOrder}
              style={styles.simIncomingBtn}
            >
              <Ionicons
                name="add-circle-outline"
                size={15}
                color={COLORS.ink}
              />
              <Text style={styles.simIncomingText}>Nueva orden</Text>
            </MotionButton>
          )}
        </View>

        {!isOnline ? (
          <View style={styles.offlineBox}>
            <Ionicons
              name="pause-circle-outline"
              size={40}
              color={COLORS.textMuted}
            />
            <Text style={styles.offlineTitle}>Estás en pausa</Text>
            <Text style={styles.offlineSub}>
              Activa el modo &quot;En línea&quot; arriba para recibir anuncios
              de nuevos pedidos.
            </Text>
          </View>
        ) : availableDeliveries.length === 0 ? (
          <View style={styles.offlineBox}>
            <Ionicons
              name="radio-outline"
              size={40}
              color={COLORS.primaryDeep}
            />
            <Text style={styles.offlineTitle}>Esperando nuevas ofertas…</Text>
            <Text style={styles.offlineSub}>
              Los nuevos pedidos de bebidas, cigarros y hielo aparecerán aquí en
              segundos.
            </Text>
          </View>
        ) : (
          availableDeliveries.map((ticket) => (
            <View key={ticket.id} style={styles.ticketCard}>
              {/* Cabecera del anuncio de pedido */}
              <View style={styles.ticketTopRow}>
                <View style={styles.newOrderBadge}>
                  <View style={styles.liveRedDot} />
                  <Text style={styles.newOrderBadgeText}>
                    PEDIDO #{ticket.id} · {ticket.createdAt}
                  </Text>
                </View>

                <View style={styles.ticketEarnPill}>
                  <Text style={styles.ticketEarnText}>
                    +${ticket.driverEarnings.toFixed(2)}
                  </Text>
                </View>
              </View>

              {/* Ruta resumida Negocio -> Zona Cliente */}
              <View style={styles.routePreviewBox}>
                <View style={styles.routeStopRow}>
                  <View style={styles.stopDotStore} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stopMiniLabel}>RECOGER EN NEGOCIO</Text>
                    <Text style={styles.stopMainText}>{ticket.storeName}</Text>
                    <Text numberOfLines={1} style={styles.stopSubText}>
                      {ticket.storeAddress}
                    </Text>
                  </View>
                </View>

                <View style={styles.verticalConnector} />

                <View style={styles.routeStopRow}>
                  <View style={styles.stopDotCustomer} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stopMiniLabel}>
                      {partnerMode
                        ? 'ENTREGA'
                        : 'ENTREGAR A · ' + ticket.distanceKm}
                      {ticket.estimatedMinutes
                        ? ' (' + ticket.estimatedMinutes + ')'
                        : ''}
                    </Text>
                    <Text numberOfLines={1} style={styles.stopMainText}>
                      {ticket.customerAddress}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Productos incluidos */}
              <View style={styles.ticketItemsWrap}>
                {ticket.itemsSummary.map((it, i) => (
                  <View key={i} style={styles.ticketItemChip}>
                    <Text numberOfLines={1} style={styles.ticketItemChipText}>
                      {it.qty}x {it.name}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Botón Aprobar / Aceptar Pedido */}
              <MotionButton
                onPress={() => {
                  setCode('');
                  setChecked(false);
                  acceptDeliveryOrder(ticket.id);
                }}
                style={styles.approveOrderBtn}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={COLORS.ink}
                />
                <Text style={styles.approveOrderBtnText}>Aceptar pedido</Text>
              </MotionButton>
              <MotionButton
                onPress={() => void decline(ticket.id)}
                style={{ paddingVertical: 12, alignItems: 'center' }}
              >
                <Text
                  style={{ fontWeight: '700', color: COLORS.textSecondary }}
                >
                  Rechazar oferta
                </Text>
              </MotionButton>
            </View>
          ))
        )}
      </ScrollView>
      {bar}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 40,
  },
  driverTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  driverRoleChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 4,
  },
  driverRoleChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.ink,
  },
  driverWelcome: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.ink,
  },
  switchRoleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 999,
    ...SHADOWS.soft,
  },
  switchRoleText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  earningsBanner: {
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
    ...SHADOWS.pastel,
  },
  waveDeco: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: COLORS.primaryWave,
    top: -60,
    right: -35,
    opacity: 0.7,
  },
  earningsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  earningsLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  earningsAmount: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.ink,
    marginTop: 2,
  },
  earningsCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
    marginTop: 2,
  },
  onlineTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 999,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  onlineToggleText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  otherClaimBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  otherClaimText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.ink,
  },
  feedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  feedTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  feedSub: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  simIncomingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  simIncomingText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  offlineBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    ...SHADOWS.soft,
  },
  offlineTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  offlineSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  ticketCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: COLORS.primarySoft,
    ...SHADOWS.soft,
  },
  ticketTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  newOrderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  liveRedDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#38BDF8',
  },
  newOrderBadgeText: {
    color: COLORS.white,
    fontSize: 10.5,
    fontWeight: '800',
  },
  ticketEarnPill: {
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  ticketEarnText: {
    color: '#065F46',
    fontSize: 14,
    fontWeight: '900',
  },
  routePreviewBox: {
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 12,
    marginBottom: 11,
  },
  routeStopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stopDotStore: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: COLORS.ink,
    marginTop: 4,
  },
  stopDotCustomer: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: COLORS.primaryDeep,
    marginTop: 4,
  },
  verticalConnector: {
    width: 2,
    height: 14,
    backgroundColor: COLORS.border,
    marginLeft: 4.5,
    marginVertical: 2,
  },
  stopMiniLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  stopMainText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  stopSubText: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  ticketItemsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 13,
  },
  ticketItemChip: {
    backgroundColor: COLORS.primaryTint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    maxWidth: '100%',
  },
  ticketItemChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.primaryDeep,
  },
  approveOrderBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.pastel,
  },
  approveOrderBtnText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: COLORS.ink,
  },

  // === ESTILOS DE ENTREGA ACTIVA ===
  activeRouteScreen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  detailsSheetContent: {
    paddingHorizontal: 18,
  },
  orderHeading: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.ink,
    marginBottom: 16,
  },
  routeSummaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  routeStageLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDeep,
  },
  routeEtaText: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.ink,
    marginTop: 1,
  },
  earningHighlight: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 16,
    alignItems: 'flex-end',
  },
  earningHighlightLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  earningHighlightVal: {
    fontSize: 16.5,
    fontWeight: '900',
    color: COLORS.ink,
  },
  fullGoogleMapsBtn: {
    minHeight: 52,
    backgroundColor: COLORS.ink,
    borderRadius: 16,
    paddingVertical: 11,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  fullGoogleMapsText: {
    flex: 1,
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  customerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    ...SHADOWS.soft,
  },
  sectionBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  sectionBadgeText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: COLORS.primaryDeep,
    letterSpacing: 0.4,
  },
  customerDataGrid: {
    gap: 10,
    marginBottom: 12,
  },
  customerFieldBox: {
    backgroundColor: COLORS.primaryTint,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  customerFieldLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  customerNameBig: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.ink,
    marginTop: 1,
  },
  customerPhoneBig: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primaryDeep,
    marginTop: 1,
  },
  contactBtnsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  callBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  callBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  whatsappBtn: {
    flex: 1,
    backgroundColor: '#10B981',
    borderRadius: 999,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  whatsappBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.white,
  },
  addressBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 11,
  },
  addressTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  addressBody: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 1,
  },
  addressNotes: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  storePickupCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 15,
    marginBottom: 14,
    ...SHADOWS.soft,
  },
  pickupHeaderLabel: {
    fontSize: 11.5,
    fontWeight: '900',
    color: COLORS.ink,
  },
  pickupStoreAddr: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemsDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 10,
  },
  itemLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  itemQtyBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  itemLineText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.ink,
  },
  payStatusPill: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.chipBg,
    padding: 9,
    borderRadius: 12,
  },
  payStatusText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  stageActionBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingVertical: 15,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.pastel,
  },
  stageActionText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.ink,
  },
});

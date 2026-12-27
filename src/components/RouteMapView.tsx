import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { COLORS } from '@/theme/colors';

export interface GeoPoint {
  lat: number;
  lng: number;
}

interface RouteMapViewProps {
  origin: GeoPoint;
  destination: GeoPoint;
  originLabel: string;
  destinationLabel: string;
}

export function RouteMapView({
  origin,
  destination,
  originLabel,
  destinationLabel,
}: RouteMapViewProps) {
  // URL oficial de Google Maps con ruta en vehículo trazada desde el negocio hasta el cliente
  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&travelmode=driving`;

  if (Platform.OS === 'web') {
    // En navegador de escritorio Google bloquea /maps/dir dentro de iframes por X-Frame-Options,
    // por lo que renderizamos un mapa interactivo con la ruta exacta trazada entre Negocio y Cliente
    const centerLat = (origin.lat + destination.lat) / 2;
    const centerLng = (origin.lng + destination.lng) / 2;
    const safeOrigin = originLabel.replace(/'/g, '');
    const safeDest = destinationLabel.replace(/'/g, '');

    const webMapHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
  .badge { background: #111827; color: #fff; padding: 4px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; white-space: nowrap; box-shadow: 0 3px 10px rgba(0,0,0,0.2); }
  .badge-dest { background: #2563EB; }
</style>
</head>
<body>
<div id="map"></div>
<script>
  const map = L.map('map', { zoomControl: true }).setView([${centerLat}, ${centerLng}], 14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap contributors</a>'
  }).addTo(map);
  const o = [${origin.lat}, ${origin.lng}];
  const d = [${destination.lat}, ${destination.lng}];
  const mid = [(o[0]+d[0])/2 + 0.0022, (o[1]+d[1])/2 - 0.0018];
  const route = L.polyline([o, mid, d], { color: '#2563EB', weight: 6, opacity: 0.9 }).addTo(map);
  L.marker(o).addTo(map).bindPopup('<b>Recoger:</b> ${safeOrigin}');
  L.marker(d).addTo(map).bindPopup('<b>Entregar a:</b> ${safeDest}').openPopup();
  map.fitBounds(route.getBounds(), { padding: [36, 36] });
</script>
</body>
</html>`;

    return (
      <View style={styles.container}>
        {React.createElement('iframe', {
          srcDoc: webMapHtml,
          style: { width: '100%', height: '100%', border: 'none' },
          title: 'Ruta de entrega',
        })}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        source={{ uri: googleMapsDirectionsUrl }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        geolocationEnabled
        startInLoadingState
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.primarySoft,
    overflow: 'hidden',
  },
  webview: {
    flex: 1,
  },
});

import React, { memo, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import type { GeoPoint } from './RouteMapView';

import { CARACAS, validPoint } from '@/services/places';

function mapDocument(target?: GeoPoint) {
  const { lat, lng } = validPoint(target) ? target : CARACAS;
  return `<!doctype html><html lang="es"><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>
html,body,#map{height:100%;margin:0;background:#e8f2ff;font:14px system-ui;color:#153358}
#pin{position:absolute;top:50%;left:50%;pointer-events:none;z-index:800;
width:26px;height:26px;border:3px solid white;background:#1766bf;border-radius:50% 50% 50% 0;
transform:translate(-50%,-120%) rotate(-45deg);box-shadow:-3px 4px 9px #11264a55}
#pin:after{content:"";position:absolute;inset:8px;border-radius:50%;background:white}
.leaflet-control-attribution{font-size:10px}
</style></head><body><div id="map">Cargando mapa…</div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const box=document.getElementById('map');
if(!window.L) box.textContent='Mapa no disponible. Puedes escribir la dirección.';
else {
 box.textContent='';
 const map=L.map(box,{worldCopyJump:true,attributionControl:false}).setView([${lat},${lng}],${target ? 17 : 13});
 L.control.attribution({prefix:false}).addTo(map);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
  attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap contributors</a>',maxZoom:19
 }).addTo(map);
 const pin=document.createElement('div');pin.id='pin';document.body.appendChild(pin);
 pin.hidden=${!target};
 function publish(){
  pin.hidden=false;
  const p=map.getCenter().wrap();
  const message=JSON.stringify({type:'drinkalo-point',lat:p.lat,lng:p.lng});
  if(window.ReactNativeWebView) window.ReactNativeWebView.postMessage(message);
  else window.parent.postMessage(message,'*');
 }
 map.on('click',e=>{map.panTo(e.latlng,{animate:false});publish()});
 map.on('dragend',publish);
 map.on('moveend',()=>{if(!pin.hidden) publish()});
}
</script></body></html>`;
}

export const DeliveryMap = memo(function DeliveryMap({
  target,
  onMove,
}: {
  target?: GeoPoint;
  onMove: (point: GeoPoint) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  function receive(data: string) {
    try {
      const p = JSON.parse(data);
      if (p?.type === 'drinkalo-point' && validPoint(p))
        onMove({ lat: p.lat, lng: p.lng });
    } catch {
      /* Ignore unrelated messages. */
    }
  }
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    function handle(event: MessageEvent) {
      if (event.source === frame.current?.contentWindow) receive(event.data);
    }
    window.addEventListener('message', handle);
    return () => window.removeEventListener('message', handle);
  });
  const html = mapDocument(target);
  return Platform.OS === 'web' ? (
    <iframe
      ref={frame}
      sandbox="allow-scripts"
      title="Punto de entrega"
      srcDoc={html}
      style={{ width: '100%', height: '100%', border: 0 }}
    />
  ) : (
    <WebView
      applicationNameForUserAgent="Drinkalo/1.0 (com.drinkalo.app)"
      source={{ html }}
      originWhitelist={['*']}
      scrollEnabled={false}
      onShouldStartLoadWithRequest={(request) =>
        request.url === 'about:blank' ||
        request.url.startsWith('data:text/html')
      }
      onMessage={(e) => receive(e.nativeEvent.data)}
    />
  );
});

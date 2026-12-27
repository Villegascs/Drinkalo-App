import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Action, ui } from './OperationsUI';

type InstallWindow = Window & {
  drinkaloInstall?: { prompt: () => Promise<unknown> };
  drinkaloInstalled?: boolean;
};

export function InstallDrinkalo() {
  const [visible, setVisible] = useState(false);
  const [guide, setGuide] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mode = window.matchMedia('(display-mode: standalone)');
    const update = () => setVisible(
      !mode.matches &&
      !(navigator as Navigator & { standalone?: boolean }).standalone &&
      !(window as InstallWindow).drinkaloInstalled
    );
    update();
    window.addEventListener('appinstalled', update);
    mode.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('appinstalled', update);
      mode.removeEventListener?.('change', update);
    };
  }, []);

  if (!visible) return null;

  async function install() {
    const host = window as InstallWindow;
    const request = host.drinkaloInstall;
    if (!request) return setGuide(!guide);
    delete host.drinkaloInstall;
    try {
      await request.prompt();
    } catch {
      setGuide(true);
    }
  }

  return (
    <View style={{ gap: 10 }}>
      <Action title={guide ? 'Cerrar instrucciones' : 'Instalar Drinkalo'} go={install} />
      {guide && (
        <View style={[ui.panel, { gap: 8, padding: 18 }]}>
          <Text style={ui.label}>iPhone y iPad</Text>
          <Text style={ui.sub}>Abre este enlace en Safari, toca Compartir y elige «Agregar a inicio». Si aparece «Abrir como app web», actívalo y toca Agregar.</Text>
          <Text style={ui.label}>Android</Text>
          <Text style={ui.sub}>Abre este enlace en Chrome, toca el menú ⋮ y elige «Agregar a la pantalla principal» o «Instalar aplicación».</Text>
          <Text style={ui.sub}>Necesitas conexión a internet para acceder a Drinkalo.</Text>
        </View>
      )}
    </View>
  );
}

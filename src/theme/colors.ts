export const COLORS = {
  // Azul Pastel — reemplaza el verde lima de la referencia conservando su frescura y limpieza
  primary: '#89BFF8',          // Azul pastel principal (banner hero, botón "Agregar al carrito", círculo Home, talla activa)
  primaryDeep: '#4B8FD6',      // Azul pastel intenso (textos "Ver todo", enlaces, iconos destacados)
  primarySoft: '#DCEEFF',      // Píldora suave del tab activo y fondos pastel claros
  primaryTint: '#EFF7FF',      // Tinte sutil para tarjetas seleccionadas y burbujas del bot
  primaryWave: '#A6D1FA',      // Onda decorativa dentro del banner azul pastel

  // Superficies minimalistas inspiradas en la imagen de referencia
  background: '#F7F9FC',       // Fondo general blanco-grisáceo ultra limpio
  surface: '#FFFFFF',          // Tarjetas flotantes, barra inferior tipo cápsula, botones circulares
  cardMedia: '#EDF1F6',        // Fondo gris suave redondeado detrás de las fotos de producto
  chipBg: '#F1F5F9',           // Cuadros de presentaciones inactivas y chips secundarios

  // Tipografía y botones oscuros de alto contraste (como "Shop Now" y "Following")
  ink: '#111827',              // Negro carbón suave para títulos, precios y píldoras oscuras
  textSecondary: '#64748B',    // Subtítulos, categorías y descripciones
  textMuted: '#94A3B8',        // Placeholders y textos auxiliares

  // Bordes y estados
  border: '#E2E8F0',
  divider: '#EEF2F6',
  heartActive: '#F43F5E',
  success: '#10B981',
  successSoft: '#D1FAE5',
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
  danger: '#EF4444',
  dangerSoft: '#FEE2E2',
  white: '#FFFFFF',
};

export const SHADOWS = {
  soft: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  floating: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  pastel: {
    shadowColor: '#5A9CE2',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 14,
    elevation: 5,
  },
};

# Drinkalo

Aplicación de Expo Router para clientes y repartidores, con portales de comercios y administración. El frontend usa un proyecto Supabase ya configurado. Las migraciones y la configuración privada se mantienen fuera de este repositorio público.

## Desarrollo

Instala las dependencias del archivo de bloqueo con `npm ci`. Copia `.env.example` en `.env.local` y completa la URL y la clave publicable de Supabase. Inicia el servidor con `npx @expo/agent-cli dev --web`.

## Vercel

Vercel compila solo los paneles de src/portals y la portada de site. La exportación normal de Expo conserva la app móvil en src/app. Importa la raíz del repositorio con el preset Other. Configura `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` antes de compilar. El archivo vercel.json configura la exportación web y las rutas del sitio.

| Ruta | Acceso |
| --- | --- |
| / | Página promocional con enlace a la app alojada en Expo |
| /merchant | Comercios |
| /admin | Administración autorizada |

Configura las redirecciones de Supabase Auth para el dominio publicado. No uses claves secretas en variables públicas.


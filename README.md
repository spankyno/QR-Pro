# QR Pro

Lector y generador de códigos QR profesional, **completamente gratuito y privado**.
Una sola versión con todo desbloqueado: sin planes de pago, sin paywalls, sin cuenta,
sin anuncios. Todo se procesa en el dispositivo del usuario.

Autor: Aitor Sánchez Gutiérrez. © 2026 - Todos los derechos reservados.

## Funcionalidades

### Escaneo
- Cámara en tiempo real con preferencia por la trasera, selector si hay varias cámaras,
  linterna, zoom y enfoque táctil cuando el dispositivo/navegador lo permite.
- Subida de imagen, captura de pantalla o PDF (arrastrar y soltar, botón, botón
  «Pegar del portapapeles» o Ctrl+V; el portapapeles solo se lee tras pulsar el botón
  y acepta imagen, PDF o texto, con prioridad de la imagen). En PDF se renderizan las
  páginas en el cliente y se busca el código en cada una, hasta un máximo de 20 páginas.
- Multi-formato: QR, DataMatrix, Aztec, PDF417 y códigos 1D comunes
  (EAN-13/8, UPC-A/E, Code 128/39/93, ITF, Codabar, RSS).
- Escaneo continuo opcional con deduplicación temporal (4 s) y marco de detección
  con indicador de búsqueda y resolución.
- Errores de cámara explicados en español (permiso denegado, cámara ocupada, etc.).

### Resultado seguro
- **Preview de seguridad obligatorio**: el contenido completo se muestra siempre antes
  de abrir nada. Nunca se abre nada automáticamente.
- Análisis de tipo: URL, Wi-Fi, vCard, correo, teléfono, SMS, evento, ubicación y texto,
  con acciones contextuales (abrir, copiar, compartir, favorito, generar QR desde el
  contenido, descargar `.txt`, `.vcf` o `.ics`, copiar la contraseña Wi-Fi…).
- Avisos para URL: HTTP sin cifrar, dominio con punycode, acortadores conocidos, URL muy
  larga, credenciales incrustadas o destino IP. Esquemas peligrosos
  (`javascript:`, `data:`, `file:`…) bloqueados sin botón de apertura.
- Modo Inspección: formato, fecha, longitud, bytes crudos en hexadecimal y nivel de
  corrección si el decodificador los facilita (si no, se dice «no disponible»).

### Historial local
- Ilimitado en IndexedDB (Dexie), solo en el dispositivo. Guardado automático con
  interruptor visible (activado por defecto).
- Búsqueda en tiempo real, filtros por tipo/carpeta/favoritos, carpetas, etiquetas y
  notas editables, selección múltiple y borrado en lote.
- Exportar a CSV (separador `;` y BOM, listo para Excel en español) y JSON; importar JSON.

### Generador
- Tipos: texto, URL, Wi-Fi, vCard, correo, SMS, teléfono, evento y ubicación, con los
  escapes correctos de cada formato.
- Personalización: colores, degradado, logo local, formas de ojos y módulos, nivel de
  corrección de errores y paletas.
- Exportación PNG en alta resolución (512–4096 px) y SVG vectorial real.
- Historial de QR generados reutilizable, guardado en local.

### Experiencia
- Dark/light con detección del sistema y selector manual, diseño responsive móvil-first,
  animaciones sutiles (Framer Motion), accesibilidad (foco visible, aria-labels, teclado,
  `prefers-reduced-motion`).
- PWA instalable: manifest con iconos 192/512 y maskable, shortcuts a
  Escanear/Generar/Historial, service worker propio con caché offline y aviso de
  actualización. Funciona sin conexión tras la primera visita.
- Páginas Acerca de, Privacidad y Licencia (textos provisionales a la espera de los
  documentos definitivos del autor).

## Tecnología

- Next.js 15 (App Router) + React 19 + TypeScript estricto.
- Tailwind CSS 3 + componentes estilo shadcn/ui en `components/ui`, Framer Motion, Lucide.
- Decodificación 100 % en cliente con `@zxing/browser` + `@zxing/library`
  (sin CDN ni WASM remoto: funciona offline).
- PDF en cliente con `pdfjs-dist` (worker local empaquetado).
- Generación con render propio desde la matriz de módulos (`qrcode` solo calcula la matriz).
- Historial con Dexie (IndexedDB) y estado con Zustand.
- Sin backend y sin variables de entorno obligatorias. Todo con cuentas/APIs gratuitas
  y sin claves.

## Desarrollo local

Requisitos: Node.js 20.19 o superior.

```bash
npm install
npm run dev        # http://localhost:3000
```

> La cámara requiere contexto seguro: `localhost` vale en desarrollo; en producción
> hace falta HTTPS (Vercel lo da por defecto).

Comprobaciones:

```bash
npm run typecheck  # TypeScript estricto
npm run lint       # ESLint
npm test           # Vitest: análisis, payloads, exportación y QR generar→decodificar
npm run build      # build de producción
```

## Despliegue en Vercel (plan gratuito)

1. Sube el proyecto a un repositorio de GitHub (incluye las carpetas ocultas `.github/`
   y `public/.well-known/`; si subes por la web, comprueba que no se pierden).
2. En [vercel.com](https://vercel.com) → **Add New → Project** → importa el repositorio.
3. Framework: **Next.js** (se detecta solo). No cambies los comandos por defecto:
   build `next build`, instalación `npm install`.
4. **No necesitas ninguna variable de entorno.** Opcional: cuando tengas el dominio
   definitivo, añade `NEXT_PUBLIC_SITE_URL=https://tu-dominio` (sin barra final) para
   que canonical, Open Graph, robots y sitemap usen ese dominio, y vuelve a desplegar.
5. Pulsa **Deploy**. Al terminar, abre la URL en el móvil y prueba la cámara (requiere
   HTTPS, que Vercel sirve por defecto) y la instalación como app desde el menú del
   navegador («Añadir a pantalla de inicio» / «Instalar aplicación»).

## Variables de entorno

| Variable | Obligatoria | Para qué |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | No | Dominio público para canonical/OG/robots/sitemap. Sin ella se usa (`https://qr-pro-online.vercel.app`) y la app funciona igual. |

## Estructura

```
app/                  Rutas (App Router): inicio, /acerca-de, /privacidad, /licencia,
                      robots, sitemap, layout con SEO y JSON-LD
components/           Scanner, ResultPanel, Generator, History, Header, Footer…
components/ui/        Componentes base estilo shadcn/ui
lib/                  Lógica pura y servicios: analyze, payloads, export, qr-render,
                      decode (ZXing + PDF), db (Dexie), store (Zustand), site
tests/                Tests Vitest de la lógica pura y del núcleo generar→decodificar
public/               manifest.webmanifest, iconos, og-image, .well-known/security.txt
scripts/              generate-icons.py (regenera iconos y OG con Pillow)
.github/              CI (typecheck, lint, tests, build) y Dependabot sin saltos mayores
```

## Privacidad

- La decodificación ocurre siempre en el cliente; ninguna imagen ni contenido escaneado
  sale del dispositivo.
- El historial y las preferencias se guardan solo en el navegador (IndexedDB y
  almacenamiento local). Borrar los datos del sitio los elimina.
- La cámara solo se activa con permiso explícito y se detiene al salir de la vista.
- Sin cuentas ni anuncios. Se carga el script de estadísticas del autor (ver `/privacidad`).

## Limitaciones conocidas (según navegador/dispositivo)

- **Linterna, zoom y enfoque táctil** dependen de las capacidades que exponga el
  navegador (`MediaTrackCapabilities`). En iOS Safari, por ejemplo, la linterna y el
  zoom por software suelen no estar disponibles; los controles solo aparecen si el
  dispositivo los anuncia.
- **Wi-Fi**: el navegador no puede conectar el dispositivo a una red; se muestran los
  datos y se puede copiar la contraseña para pegarla en los ajustes.
- **PDF**: se revisan hasta 20 páginas y solo códigos renderizados como imagen/vector
  visible en la página (no adjuntos ni capas ocultas). PDF protegidos con contraseña
  no se pueden leer.
- **Historial**: al ser local, no se sincroniza entre dispositivos; exporta JSON/CSV
  para hacer copia o migrar.
- Códigos muy densos, dañados o con poco contraste pueden no leerse; prueba siempre
  los QR generados antes de imprimir en serie.

## Cambiar nombre, dominio e iconos

- **Nombre**: busca «QR Pro» en `app/layout.tsx`, `lib/site.ts`,
  `public/manifest.webmanifest` y los componentes de cabecera/pie.
- **Dominio**: define `NEXT_PUBLIC_SITE_URL` en Vercel (ver arriba).
- **Iconos** (la imagen OG es `public/og-image.png`): edita `scripts/generate-icons.py` y ejecútalo
  (`python3 scripts/generate-icons.py`, requiere Pillow), o sustituye los PNG de
  `public/icons/` y `public/og-image.png` manteniendo tamaños y nombres.
- **Textos legales**: sustituye el contenido de `app/privacidad/page.tsx` y
  `app/licencia/page.tsx` por los documentos definitivos.

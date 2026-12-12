# Zoren's Place

Sitio personal (HTML + CSS + JS, sin dependencias ni paso de compilación) alojado en **Cloudflare Pages**, con unas pocas funciones de servidor (buzón y caricias de la mascota).
Tiene dos estilos del mismo sitio: **Moderno** (dibujo animado de los 2010, violeta y naranja pastel) y un **Retro años 20** secreto (tinta y sepia), ambos con modo claro y oscuro.

## Estructura

```
public/                  ← lo que se publica
  index.html             ← cascarón de la página (no suele tocarse)
  404.html · links.html · admin.html
  _headers · _redirects  ← seguridad, caché y enlaces cortos de Cloudflare
  manifest.webmanifest · sw.js · robots.txt
  data/calendar.js       ← fechas especiales (festivos de Colombia y otras) del widget Hoy
  data/content.js        ← ★ AQUÍ EDITAS TODO: secciones, textos, novedades, redes, libros, avances...
  css/                   ← theme (colores), style (componentes), original, cartoon (moderno) y retro, pet, hero (inicio y gato), dock
  js/                    ← core, cat, hero, dock, carousel, sections, library, boot, guestbook, skin, pet, extras
  assets/                ← fuentes, iconos, fondos pixel art; tú creas books/, gallery/, avances/
functions/               ← Pages Functions (servidor): api/guestbook, api/reactions, api/pet, api/admin/guestbook
schema.sql               ← tablas de la base de datos D1
wrangler.toml            ← configuración de Cloudflare
.github/workflows/ci.yml ← revisa los scripts en cada push
CHANGELOG.md             ← historial de cambios
```

## Añadir cosas

Todo en `public/data/content.js`:

| Quiero… | Qué hago |
|---|---|
| Una novedad | Añado un objeto arriba del mes actual en `updates` (o creo el mes) |
| Un avance suelto | Añado un objeto arriba en `feed` |
| Un proyecto | Añado un objeto en `projects` |
| Un libro en PDF | Subo el PDF a `public/assets/books/` y añado un objeto en `books` con `file` |
| Una imagen | La subo a `public/assets/gallery/` y añado `{ src, alt, caption }` en `gallery` |
| **Una sección nueva** | Añado un bloque en `sections` (ver el comentario al inicio de `content.js`). El menú se actualiza solo |

Tipos de sección: `updates`, `feed`, `projects`, `books`, `gallery`, `about`, `mailbox`, `cards`.
¿Necesitas algo distinto? Crea un tipo con `CP.registerType("mi-tipo", function (sec, body) { ... })` en un script nuevo.

## Tema Clásico años 20 (easter egg)

Se descubre con el código Konami (↑ ↑ ↓ ↓ ← → ← → B A), con 5 toques rápidos a la mascota, o añadiendo `?retro` a la dirección. Al descubrirlo aparece como tercer tema en Apariencia.

## Calendario de fechas especiales
- El widget «Hoy» del inicio tiene las pestañas **Hoy**, **Mes** y **Pronto**. En el mes se marcan con un punto las fechas especiales (punto grande = festivo en Colombia) y en «Pronto» aparecen las cinco siguientes.
- Los festivos móviles de Colombia (ley Emiliani, Semana Santa, Ascensión, Corpus Christi, Sagrado Corazón) se calculan solos cada año, igual que el Día de la Madre, del Padre, del Niño y del Amor y la Amistad.
- Para añadir o quitar fechas fijas, edita la lista `FIJAS` de `public/data/calendar.js` (mes, día, nombre, tipo e icono).
- Las temporadas (decoración y cambios de color por fecha) se retiraron en la v4.0.2; el calendario solo informa, no cambia el aspecto.

## Mascota

Un gatito pasea por el borde inferior: se sienta, camina, mira al cursor y se duerme. Clic o toque = caricia; arrastrarlo = cogerlo (al soltarlo cae y rebota). Se guarda el número de caricias en el navegador. Se apaga con el interruptor "Mascota" del pie de página. Desde otro script puedes usar `CP.pet.say("Hola")`.

## Publicar en Cloudflare Pages

1. En el panel de Cloudflare: **Workers & Pages → Create → Pages → Connect to Git** y elige este repositorio.
2. Configuración de compilación: **sin comando de compilación** y **directorio de salida: `public`**.
3. Cada push a `main` se publica solo, y cada rama o pull request genera una vista previa con su propia dirección.
4. Dominio propio (opcional): **Custom domains** dentro del proyecto. Con dominio propio conviene añadir `og:url`/`canonical` en `index.html` y un `sitemap.xml`.

Para probarlo en local sin las funciones: `cd public && python3 -m http.server` y abre `http://localhost:8000` (el buzón funciona en modo local). Con las funciones y la base de datos: `npx wrangler pages dev public`.

## Contenido vivo desde Cloudflare (novedades, avances, ruta)

`/api/contenido` sirve `public/data/content.js` y le añade lo que haya en D1, así las novedades se editan sin subir nada al repositorio.

Una sola vez (crea las tablas y carga los datos actuales):

```
npx wrangler d1 execute zorenkatt-db --remote --file=schema.sql
npx wrangler d1 execute zorenkatt-db --remote --file=seed-contenido.sql
```

Después, en el panel de Cloudflare: **Storage & Databases → D1 → zorenkatt-db → Console**:

```sql
INSERT INTO novedades (fecha, titulo, descripcion, categoria, icono)
VALUES ('2026-12-10', 'Título', 'Descripción corta', 'Sitio', 'sparkles');
UPDATE novedades SET titulo = 'Nuevo título' WHERE id = 3;
UPDATE novedades SET publicado = 0 WHERE id = 3;   -- ocultar
```

- Los cambios se ven en menos de 60 s; con **Ctrl+Shift+R** al instante.
- `ruta.tipo` es `ahora`, `siguiente` o `hecho`; `ajustes` guarda pares clave/valor (por ejemplo el estado actual).
- Si D1 no responde, el sitio usa `content.js` sin errores. Los secretos viven solo en Cloudflare, nunca en el repositorio.
- `npm run db:local` y `npm run dev` preparan y arrancan todo en local.

### Proyectos, redes y versiones (v4.2)
Tres tablas nuevas guardan lo que antes vivía en `data/content.js`: `proyectos`, `redes` y `versiones`
(más el ajuste `rol`). Si una tabla tiene filas, **manda D1** y se ignora la lista del archivo; si está vacía,
el sitio usa `data/content.js`. Las fuentes `fuente_proyectos`, `fuente_redes` y `fuente_versiones` pueden valer
`repo` (solo el archivo), `d1` (solo la base) o, solo en proyectos, `mezcla` (por identificador).
- **Proyectos:** el color de la tarjeta lo pone la página (paleta fija por posición). Los enlaces se escriben una línea
  por enlace: `Texto | URL | icono`. El identificador se genera solo a partir del título.
- **Redes:** nombre, URL, icono y una nota opcional. Solo se aceptan enlaces `https://`, `/`, `#` o `mailto:`.
- **Versiones:** `detalle` lleva una línea por punto (`V4 | Descripción`).
- `datos-iniciales.sql` (opcional) rellena redes, el proyecto de la página y la versión V4 si esas tablas están vacías.
  Aplícalo después de `schema.sql`; se puede repetir sin duplicar nada.

### Fuentes del contenido

En `public/data/content.js`, `fuentes` indica de dónde sale cada dato: `"repo"` (el propio archivo) o `"d1"` (la base de datos de Cloudflare, por defecto). Durante la 3.7 las novedades, la ruta y el estado están en `"repo"`; cuando salga la versión completa se cambia a `"d1"` para editarlos desde el panel de Cloudflare. El correo para mensajes importantes se activa con `contact.email`.

## Menú, modo ligero y móvil

- El menú lateral agrupa los ajustes en secciones plegables; el dock inferior existe solo en móvil.
- **Modo ligero:** automático en pantallas estrechas, con ahorro de datos o poco hardware; se cambia en *Animaciones y rendimiento*. Reduce partículas y efectos.
- **Reducir animaciones:** se activa solo si el sistema lo pide.
- El estilo Retro y el juego se cargan solo al usarse.

## Buzón real y caricias globales (funciones + D1)

Una sola vez:

```
npx wrangler d1 create zorenkatt-db                                  # copia el database_id en wrangler.toml
npx wrangler d1 execute zorenkatt-db --remote --file=schema.sql      # crea las tablas
```

Luego, en el proyecto de Pages: **Settings → Bindings → D1** → variable `DB` apuntando a la base `zorenkatt-db` (producción y vista previa). En **Settings → Variables and Secrets** crea:

| Nombre | Para qué | Obligatorio |
|---|---|---|
| `ADMIN_TOKEN` | contraseña del panel `/admin` | sí, para moderar |
| `TURNSTILE_SECRET` | clave secreta de Cloudflare Turnstile (anti-spam) | no |
| `HASH_SALT` | texto cualquiera para anonimizar las IP | no |
| `AUTO_APPROVE` = `1` | publicar los mensajes sin revisarlos | no |

- **Moderar:** entra a `/admin`, escribe tu `ADMIN_TOKEN` y aprueba, oculta o borra. Los mensajes nuevos quedan pendientes hasta que los apruebes.
- **Turnstile:** crea un widget en Cloudflare (Turnstile), pon la clave pública en `guestbook.turnstileSiteKey` de `content.js` y la secreta en `TURNSTILE_SECRET`.
- **Privacidad:** no se guarda la IP, solo una huella anónima para limitar el spam (un mensaje cada 30 s por persona).
- **Si algo falla** (sin base de datos, en local…), el buzón vuelve solo al modo local y la mascota simplemente no cuenta las caricias globales.

## Enlaces cortos, redes e instalación

- `public/_redirects`: `/discord`, `/github`, `/youtube`, `/tiktok`, `/instagram`, `/facebook`, `/x`, `/steam` y `/redes`.
- `/links`: página con todas las redes (sale de `social` en `content.js`, así que se actualiza sola).
- La página se puede **instalar** como app (manifest + service worker) y abre sin conexión con lo último que viste. Para desactivar el service worker al probar, añade `?nosw`.
- Analítica sin cookies: activa **Web Analytics** en Cloudflare y, si quieres, pon el token en `analyticsToken` de `content.js`.

## Seguridad y caché

`public/_headers` define una política de seguridad de contenido (CSP), `nosniff`, `Referrer-Policy`, etc. Si algún día añades un servicio externo (por ejemplo, otro script o iframe), tendrás que permitirlo ahí. El código se revalida siempre y las fuentes se guardan un año.

## Lector de PDF

En escritorio se abre dentro de la página. En móvil el PDF incrustado funciona mal, así que se abre en una pestaña nueva.

## Reacciones del buzón
Cada mensaje publicado tiene dos reacciones: corazón (positiva) y calavera (negativa). Cada visitante puede elegir **una sola** por mensaje; al tocar la otra se cambia, y al volver a tocar la suya se quita. Se guardan en D1 (tabla `guestbook_reacts`, endpoint `/api/reactions`).

Si ya tenías la base creada antes de la v4.0.2, aplica de nuevo el esquema (es seguro repetirlo, todo usa `IF NOT EXISTS`):
```
npx wrangler d1 execute zorenkatt-db --remote --file=schema.sql
```
Sin esa tabla el sitio sigue funcionando: las reacciones solo quedan guardadas en el navegador de quien las usa.

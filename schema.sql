-- Base de datos D1 de Copy's Place.
-- Créala y aplica este archivo (una sola vez):
--   npx wrangler d1 create copys-place-web
--   npx wrangler d1 execute copys-place-web --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS guestbook (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  message     TEXT    NOT NULL,
  created_at  INTEGER NOT NULL,           -- milisegundos
  approved    INTEGER NOT NULL DEFAULT 0, -- 0 = pendiente, 1 = publicado
  ip_hash     TEXT                         -- huella anónima, solo para limitar el spam
);
CREATE INDEX IF NOT EXISTS idx_guestbook_approved ON guestbook (approved, created_at);
CREATE INDEX IF NOT EXISTS idx_guestbook_ip ON guestbook (ip_hash, created_at);

-- Reacciones del buzón: cada visitante (identificador anónimo del navegador) tiene como máximo
-- UNA reacción por mensaje: "heart" (positiva) o "skull" (negativa). Cambiar de una a otra la reemplaza.
-- Si ya tenías la base creada, aplica solo este bloque (ver README, sección Reacciones).
CREATE TABLE IF NOT EXISTS guestbook_reacts (
  message_id  INTEGER NOT NULL,
  voter       TEXT    NOT NULL,
  kind        TEXT    NOT NULL CHECK (kind IN ('heart', 'skull')),
  created_at  INTEGER NOT NULL,
  PRIMARY KEY (message_id, voter)
);
CREATE INDEX IF NOT EXISTS idx_reacts_msg ON guestbook_reacts (message_id, kind);

CREATE TABLE IF NOT EXISTS counters (
  key   TEXT PRIMARY KEY,
  value INTEGER NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------------------
-- Contenido que se edita desde el dashboard de Cloudflare (D1 > copys-place-web).
-- La función /data/content.js lee estas tablas y las mezcla con data/content.js.
-- Si una tabla está vacía, el sitio usa lo que haya escrito en data/content.js.
-- ---------------------------------------------------------------------------

-- Novedades del slider y de la página /novedades. Lo más nuevo se ordena por fecha.
CREATE TABLE IF NOT EXISTS novedades (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha        TEXT    NOT NULL,                    -- AAAA-MM-DD; solo ordena y agrupa por mes
  titulo       TEXT    NOT NULL,
  descripcion  TEXT    NOT NULL DEFAULT '',
  categoria    TEXT    NOT NULL DEFAULT 'Sitio',    -- Sitio, Proyectos, Comunidad, Desarrollo...
  icono        TEXT    NOT NULL DEFAULT 'campaign', -- nombre de un icono de Material Symbols
  publicado    INTEGER NOT NULL DEFAULT 1           -- 1 = visible, 0 = borrador
);
CREATE INDEX IF NOT EXISTS idx_novedades_fecha ON novedades (publicado, fecha);

-- Avances: la línea de tiempo de la sección «Avances».
CREATE TABLE IF NOT EXISTS avances (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha         TEXT    NOT NULL,                   -- AAAA-MM-DD
  titulo        TEXT,
  texto         TEXT    NOT NULL,
  etiqueta      TEXT,                               -- Escritura, Código, Arte, Audio...
  proyecto      TEXT,                               -- id de un proyecto (opcional)
  imagen        TEXT,                               -- ruta, por ejemplo assets/avances/boceto.png
  imagen_alt    TEXT,
  enlace_texto  TEXT,
  enlace_url    TEXT,
  publicado     INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_avances_fecha ON avances (publicado, fecha);

-- Ruta: lo que estoy haciendo, lo que sigue y lo ya hecho.
CREATE TABLE IF NOT EXISTS ruta (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo      TEXT    NOT NULL CHECK (tipo IN ('ahora', 'siguiente', 'hecho')),
  texto     TEXT    NOT NULL,
  progreso  INTEGER NOT NULL DEFAULT 0,             -- 0 a 100 (se ignora en 'hecho')
  orden     INTEGER NOT NULL DEFAULT 0,             -- menor = primero
  publicado INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_ruta_tipo ON ruta (publicado, tipo, orden);

-- Ajustes sueltos: clave y valor. Claves usadas: estado_texto, estado_icono.
CREATE TABLE IF NOT EXISTS ajustes (
  clave  TEXT PRIMARY KEY,
  valor  TEXT NOT NULL
);

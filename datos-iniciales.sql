-- Datos iniciales de Zoren's Place (opcional).
-- Sirve para tener algo en la base de datos desde el primer día. Solo escribe en las tablas que están
-- VACÍAS, así que se puede aplicar más de una vez sin duplicar nada. Después edita todo desde /admin.
--
--   npx wrangler d1 execute zorenkatt-db --remote --file=schema.sql
--   npx wrangler d1 execute zorenkatt-db --remote --file=datos-iniciales.sql

WITH v(nombre, url, icono, nota, orden) AS (VALUES
  ('Discord',   'https://discord.gg/8v8NRPVcVD',               'headset_mic',     'Servidor «Zoren''s Place» · perfil: zorenkatt', 10),
  ('GitHub',    'https://github.com/ZorenKatt',                'code',            '', 20),
  ('YouTube',   'https://www.youtube.com/@gatocopy/',          'smart_display',   '', 30),
  ('TikTok',    'https://www.tiktok.com/@zorenkatt/',          'music_note',      '', 40),
  ('Instagram', 'https://www.instagram.com/alexander_jerrard/', 'photo_camera',   '', 50),
  ('Threads',   'https://www.threads.com/@alexander_jerrard',  'alternate_email', '', 60),
  ('Facebook',  'https://www.facebook.com/GatoCopy/',          'groups',          '', 70),
  ('Steam',     'https://steamcommunity.com/id/zorenkatt/',    'sports_esports',  '', 80))
INSERT INTO redes (nombre, url, icono, nota, orden)
SELECT nombre, url, icono, nota, orden FROM v WHERE NOT EXISTS (SELECT 1 FROM redes);

WITH v(slug, titulo, icono, categoria, descripcion, descripcion_larga, etiquetas, estado, actualizado, enlaces, orden) AS (VALUES
  ('zoren-place', 'Zoren''s Place', 'pets', 'Código',
   'Esta misma página: HTML, CSS y JavaScript a mano, en Cloudflare. Mi proyecto principal ahora mismo.',
   'El desarrollo de esta web: dos estilos (moderno y un retro secreto de los años 20), mascota, buzón y un panel para editarlo todo. Es una app instalable (PWA). Ahora mismo son cambios pequeños: corrección de errores y detalles.',
   'Web, PWA, Cloudflare, Cartoon', 'Proyecto principal', 'Diciembre 2026',
   'Ver en GitHub | https://github.com/ZorenKatt/zorenkatts-place | code' || char(10) || 'Cómo ha cambiado | #avances | schedule', 10))
INSERT INTO proyectos (slug, titulo, icono, categoria, descripcion, descripcion_larga, etiquetas, estado, actualizado, enlaces, orden)
SELECT slug, titulo, icono, categoria, descripcion, descripcion_larga, etiquetas, estado, actualizado, enlaces, orden FROM v WHERE NOT EXISTS (SELECT 1 FROM proyectos);

WITH v(version, nombre, cuando, actual, detalle, orden) AS (VALUES
  ('V4', 'Rediseño total y adecuación de la interfaz', '2026', 1,
   'V4 | Dos estilos de dibujos animados (moderno y retro de los años 20), inicio nuevo, buzón en bucle y menús por todas partes', 10))
INSERT INTO versiones (version, nombre, cuando, actual, detalle, orden)
SELECT version, nombre, cuando, actual, detalle, orden FROM v WHERE NOT EXISTS (SELECT 1 FROM versiones);

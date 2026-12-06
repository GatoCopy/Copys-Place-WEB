-- Actualización de contenido (estilo Cómic beta, proyectos archivados). Ejecútalo una vez en D1 (Console o wrangler).
-- No borra tus novedades anteriores: solo añade las nuevas y reemplaza la ruta y el estado.
DELETE FROM ruta;
DELETE FROM ajustes WHERE clave IN ('estado_texto','estado_icono');

INSERT INTO novedades (fecha, titulo, descripcion, categoria, icono) VALUES ('2026-12-06', 'Nace el estilo Cómic (beta)', 'Rediseño total en pruebas: contornos de tinta, sombras duras, grano de papel y paneles ligeramente irregulares, sin dejar Material Design. Puedes elegirlo en el menú, en Apariencia > Versión del sitio. Con el tiempo reemplazará a la versión moderna.', 'Sitio', 'brush');
INSERT INTO novedades (fecha, titulo, descripcion, categoria, icono) VALUES ('2026-12-05', 'Mi estado de proyectos', 'KAT Bot queda archivado, la novela El Príncipe de Berlín está en pausa indefinida y Copy''s Treasure se descontinúa: me quedé sin ideas y sin ganas de mantenerlos. Copy''s Place, esta página, es ahora mi proyecto principal.', 'Proyectos', 'inventory_2');
INSERT INTO novedades (fecha, titulo, descripcion, categoria, icono) VALUES ('2026-12-04', 'Secciones compactas y tipografía serif', 'Nuevo orden (Novedades, Proyectos, Libros, Galería, Avances, Ruta, Acerca y Buzón), menos espacios vacíos, un destello también en el modo claro y titulares con serif. Acerca de se abre ahora en una mini ventana.', 'Sitio', 'stars');
INSERT INTO novedades (fecha, titulo, descripcion, categoria, icono) VALUES ('2026-12-03', 'El color de énfasis también cambia en las temporadas', 'Elegir un color en el menú ahora tiñe los acentos incluso en Navidad y demás temporadas; los fondos y adornos siguen siendo de la temporada.', 'Sitio', 'palette');
INSERT INTO ruta (tipo, texto, progreso, orden) VALUES ('ahora', 'Rediseño estilo cómic (beta)', 30, 0);
INSERT INTO ruta (tipo, texto, progreso, orden) VALUES ('ahora', 'Pulir la interfaz y el rendimiento en móvil', 40, 1);
INSERT INTO ruta (tipo, texto, progreso, orden) VALUES ('siguiente', 'Galería y libros en PDF', 10, 0);
INSERT INTO ruta (tipo, texto, progreso, orden) VALUES ('siguiente', 'El estilo cómic pasa a ser la versión moderna', 0, 1);
INSERT INTO ruta (tipo, texto, progreso, orden) VALUES ('hecho', 'Menú ordenado y contenido editable desde Cloudflare', 100, 0);
INSERT INTO ruta (tipo, texto, progreso, orden) VALUES ('hecho', 'Secciones compactas y tipografía serif', 100, 1);
INSERT INTO ruta (tipo, texto, progreso, orden) VALUES ('hecho', 'Cat Runner', 100, 2);
INSERT INTO ruta (tipo, texto, progreso, orden) VALUES ('hecho', 'Lanzamiento público de la V3', 100, 3);

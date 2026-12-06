// Genera seed-contenido.sql a partir de public/data/content.js (novedades, ruta y estado).
// Se ejecuta una sola vez para pasar lo que ya tenías escrito a la base de datos D1:
//   node scripts/generar-seed.mjs
//   npx wrangler d1 execute copys-place-web --remote --file=seed-contenido.sql
// Las fechas de las novedades son aproximadas: solo sirven para ordenarlas y agruparlas por mes.
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const win = {};
vm.runInNewContext(readFileSync("public/data/content.js", "utf8"), { window: win });
const S = win.SITE;
const q = (v) => "'" + String(v == null ? "" : v).replace(/'/g, "''") + "'";
const out = [
  "-- Contenido inicial para D1, generado desde public/data/content.js (scripts/generar-seed.mjs).",
  "-- Ejecútalo una sola vez. Si lo repites, borra lo que hayas editado en esas tablas y vuelve a poner lo de content.js.",
  "DELETE FROM novedades;", "DELETE FROM ruta;", "DELETE FROM ajustes WHERE clave IN ('estado_texto','estado_icono');", ""
];

for (const [key, list] of Object.entries(S.updates || {})) {
  const [mes, anio] = key.split("-");
  const m = MESES.indexOf(mes) + 1;
  list.forEach((u, i) => {
    const dia = String(Math.max(1, 20 - i)).padStart(2, "0");
    const fecha = `${anio}-${String(m).padStart(2, "0")}-${dia}`;
    out.push(`INSERT INTO novedades (fecha, titulo, descripcion, categoria, icono) VALUES (${q(fecha)}, ${q(u.title)}, ${q(u.description)}, ${q(u.category || "Sitio")}, ${q(u.icon || "campaign")});`);
  });
}
out.push("");
const R = S.ruta || {};
(R.now || []).forEach((r, i) => out.push(`INSERT INTO ruta (tipo, texto, progreso, orden) VALUES ('ahora', ${q(r.t)}, ${r.p | 0}, ${i});`));
(R.next || []).forEach((r, i) => out.push(`INSERT INTO ruta (tipo, texto, progreso, orden) VALUES ('siguiente', ${q(r.t)}, ${r.p | 0}, ${i});`));
(R.done || []).forEach((t, i) => out.push(`INSERT INTO ruta (tipo, texto, progreso, orden) VALUES ('hecho', ${q(t)}, 100, ${i});`));
out.push("");
if (S.status && S.status.text) {
  out.push(`INSERT OR REPLACE INTO ajustes (clave, valor) VALUES ('estado_texto', ${q(S.status.text)});`);
  out.push(`INSERT OR REPLACE INTO ajustes (clave, valor) VALUES ('estado_icono', ${q(S.status.icon || "code")});`);
}
writeFileSync("seed-contenido.sql", out.join("\n") + "\n");
console.log("seed-contenido.sql listo:", out.filter((l) => l.startsWith("INSERT")).length, "filas");

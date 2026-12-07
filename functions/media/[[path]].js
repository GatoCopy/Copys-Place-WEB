// Sirve los archivos subidos desde /admin:  /media/<id>/<nombre>
// Con bucket R2 (MEDIA) salen de R2; sin él, de la tabla archivos de D1 (solo imágenes pequeñas).
// Son inmutables (el id nunca se reutiliza), así que se guardan un año en caché.
export async function onRequestGet({ request, env, params, waitUntil }) {
  const id = Number(String(Array.isArray(params.path) ? params.path[0] : params.path).split(".")[0]);
  if (!env.DB || !Number.isInteger(id)) return new Response("No encontrado", { status: 404 });

  const cache = typeof caches !== "undefined" ? caches.default : null;
  const key = new Request(new URL(request.url).origin + "/__media/" + id);
  if (cache) { const hit = await cache.match(key); if (hit) return hit; }

  let row;
  try { row = await env.DB.prepare("SELECT nombre, tipo, almacen, clave, datos FROM archivos WHERE id = ?").bind(id).first(); }
  catch (e) { return new Response("No encontrado", { status: 404 }); }
  if (!row) return new Response("No encontrado", { status: 404 });

  const headers = {
    "Content-Type": row.tipo,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": 'inline; filename="' + row.nombre.replace(/"/g, "") + '"'
  };
  if (row.almacen === "r2") {
    if (!env.MEDIA) return new Response("Almacén no disponible", { status: 503 });
    const obj = await env.MEDIA.get(row.clave);
    if (!obj) return new Response("No encontrado", { status: 404 });
    return new Response(obj.body, { headers });            // los PDF grandes no pasan por la caché del borde
  }
  const bytes = Uint8Array.from(atob(row.datos), (c) => c.charCodeAt(0));
  const res = new Response(bytes, { headers });
  if (cache) { const put = cache.put(key, res.clone()); if (waitUntil) waitUntil(put); else await put; }
  return res;
}

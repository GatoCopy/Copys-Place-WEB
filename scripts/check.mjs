// Revisa la sintaxis de los scripts del sitio y de las funciones, sin dependencias.
// Uso: npm run check
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith(".js")) out.push(p);
  }
  return out;
}

let bad = 0;
for (const f of [...walk("public"), ...walk("functions")]) {
  const isFn = f.startsWith("functions");
  const args = isFn ? ["--check", "--input-type=module"] : ["--check", f];
  const r = isFn
    ? spawnSync(process.execPath, args, { input: readFileSync(f) })
    : spawnSync(process.execPath, args);
  if (r.status !== 0) { bad++; console.error("Error de sintaxis en " + f + "\n" + r.stderr); }
}
if (bad) { console.error(bad + " archivo(s) con errores"); process.exit(1); }
console.log("Sintaxis correcta.");

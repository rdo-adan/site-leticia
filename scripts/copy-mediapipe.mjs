// Copia o runtime WebAssembly do MediaPipe para public/ (servido pelo próprio site,
// sem CDN de terceiros). Roda antes de `next dev` e `next build`.
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const dest = join(root, "public", "mediapipe", "wasm");

if (!existsSync(src)) {
  console.warn("[mediapipe] pacote não encontrado; medição por silhueta ficará desativada.");
  process.exit(0);
}
mkdirSync(dest, { recursive: true });
for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  cpSync(join(src, f), join(dest, f));
}
console.log("[mediapipe] runtime copiado para public/mediapipe/wasm");

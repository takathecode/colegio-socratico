// Folha com todas as capturas de public/telas (para conferir de uma vez): out/telas.png
//   node scripts/indice-telas.mjs            todas
//   node scripts/indice-telas.mjs c08        só as que começam com c08
import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { RAIZ, servir } from "./servidor.mjs";

const filtros = process.argv.slice(2);
const nomes = readdirSync(join(RAIZ, "public", "telas"))
  .filter((n) => n.endsWith(".png") && !n.includes("-pagina"))
  .filter((n) => filtros.length === 0 || filtros.some((f) => n.startsWith(f)))
  .sort();

const servidor = await servir();
const porta = servidor.address().port;
const navegador = await chromium.launch({ channel: "chrome" });
const pagina = await navegador.newPage({ viewport: { width: 1900, height: 600 } });
const celulas = nomes
  .map((n) => `<figure><img src="http://127.0.0.1:${porta}/public/telas/${n}"><figcaption>${n}</figcaption></figure>`)
  .join("");
await pagina.setContent(`<!doctype html><meta charset="utf-8"><style>
  body{margin:0;padding:10px;background:#111;color:#ddd;font:14px system-ui}
  .g{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start}
  figure{margin:0} img{height:260px;display:block;background:#fff}
</style><div class="g">${celulas}</div>`);
await pagina.waitForLoadState("networkidle");
mkdirSync(join(RAIZ, "out"), { recursive: true });
const sufixo = filtros.length ? `_${filtros.join("_")}` : "";
await pagina.screenshot({ path: join(RAIZ, "out", `telas${sufixo}.png`), fullPage: true });
await navegador.close();
servidor.close();
console.log(`out/telas${sufixo}.png (${nomes.length} capturas)`);

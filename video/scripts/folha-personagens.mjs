// Gera as folhas de modelos dos personagens (Etapa 3):
//   out/personagens.png  Marta, Ricardo, Sônia e Matheus
//   out/equipe.png       Felippe, Guilherme, Lucas, Gustavo e Nicolas
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { RAIZ, servir } from "./servidor.mjs";

const servidor = await servir();
const porta = servidor.address().port;
const navegador = await chromium.launch({ channel: "chrome" });
mkdirSync(join(RAIZ, "out"), { recursive: true });

for (const [grupo, arquivo] of [["principais", "personagens.png"], ["equipe", "equipe.png"]]) {
  const pagina = await navegador.newPage({ viewport: { width: 1540, height: 900 } });
  pagina.on("pageerror", (e) => console.error("Erro na página:", e.message));
  await pagina.goto(`http://127.0.0.1:${porta}/personagens.html?grupo=${grupo}`);
  await pagina.waitForFunction(() => window.pronta);
  await pagina.screenshot({ path: join(RAIZ, "out", arquivo), fullPage: true });
  console.log(`out/${arquivo}`);
  await pagina.close();
}
await navegador.close();
servidor.close();

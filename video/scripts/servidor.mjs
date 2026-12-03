// Servidor estático mínimo da pasta video/ (o Chrome não carrega módulos JS abertos por file://).
// Usado pelo render.mjs e pela pré-visualização: node scripts/servidor.mjs  →  http://127.0.0.1:5173
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ = resolve(fileURLToPath(new URL("..", import.meta.url)));

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
};

export function servir(porta = 0) {
  const servidor = createServer(async (req, res) => {
    const caminho = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const arquivo = normalize(join(RAIZ, caminho === "/" ? "index.html" : caminho));
    // Não deixa sair da pasta video/.
    if (arquivo !== RAIZ && !arquivo.startsWith(RAIZ + sep)) {
      res.writeHead(403).end();
      return;
    }
    try {
      const dados = await readFile(arquivo);
      res.writeHead(200, {
        "Content-Type": TIPOS[extname(arquivo).toLowerCase()] ?? "application/octet-stream",
        "Cache-Control": "no-store",
      });
      res.end(dados);
    } catch {
      res.writeHead(404).end("não encontrado");
    }
  });
  return new Promise((ok) => {
    servidor.listen(porta, "127.0.0.1", () => ok(servidor));
  });
}

// Rodando direto: pré-visualização no navegador.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const servidor = await servir(Number(process.env.PORTA) || 5173);
  const { port } = servidor.address();
  console.log(`Pré-visualização: http://127.0.0.1:${port}/   (espaço toca/pausa, setas ±1 s, ?t=93 começa em 1:33)`);
}

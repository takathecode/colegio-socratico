// Renderiza o filme quadro a quadro: abre o index.html no Chrome, chama window.seek(t) e manda
// cada captura para o ffmpeg (H.264, yuv420p, CRF 16, 30 fps).
//
//   node render.mjs                    filme inteiro       → out/instituto-socratico.mp4
//   node render.mjs --cena 7           só a cena 7         → out/cena07.mp4
//   node render.mjs --de 90 --ate 100  um trecho (segundos)
//   node render.mjs --folha            folha de contato    → out/contact_sheet.png
//   node render.mjs --folha --cena 7   folha de uma cena   → out/contact_sheet_cena07.png
//   node render.mjs --legendas         tempos das legendas → out/legendas.json (scripts/locucao.py)
//   node render.mjs --quadro 95.5      um quadro só        → out/quadro.png
//   node render.mjs --quadros 20,32.5  vários quadros em grade de 2 colunas (meia resolução)
//                                                          → out/quadros.png
//
// Folha de contato: um quadro por batida (beats.json). Sem beats.json, um quadro a cada
// --passo segundos (padrão 3). --por-compasso usa uma batida a cada 4 (filme inteiro).
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { RAIZ, servir } from "./scripts/servidor.mjs";

// ---------- Argumentos ----------
const args = process.argv.slice(2);
const opcao = (nome) => {
  const i = args.indexOf(`--${nome}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const tem = (nome) => args.includes(`--${nome}`);

const SAIDA = join(RAIZ, "out");
mkdirSync(SAIDA, { recursive: true });

// ---------- Navegador ----------
async function abrirFilme() {
  const servidor = await servir();
  const { port } = servidor.address();
  let navegador;
  // Usa o Chrome (ou o Edge) já instalado: não precisa baixar navegador do Playwright.
  for (const channel of ["chrome", "msedge"]) {
    try {
      navegador = await chromium.launch({ channel, args: ["--force-color-profile=srgb", "--hide-scrollbars"] });
      break;
    } catch (erro) {
      if (channel === "msedge") throw erro;
    }
  }
  const pagina = await navegador.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  pagina.on("pageerror", (e) => console.error("Erro na página:", e.message));
  pagina.on("console", (m) => m.type() === "error" && console.error("console:", m.text()));
  await pagina.goto(`http://127.0.0.1:${port}/index.html?render`);
  await pagina.evaluate(() => window.pronto);
  const info = await pagina.evaluate(() => ({ fps: window.FPS, duracao: window.DURACAO, cenas: window.CENAS }));
  const fechar = async () => {
    await navegador.close();
    servidor.close();
  };
  return { navegador, pagina, info, fechar };
}

async function capturar(pagina, t, tipo = "png") {
  await pagina.evaluate((tempo) => window.seek(tempo), t);
  return pagina.screenshot({ type: tipo, quality: tipo === "jpeg" ? 85 : undefined });
}

// Intervalo [de, ate) pedido na linha de comando.
function intervalo(info) {
  const numero = opcao("cena");
  if (numero) {
    const cena = info.cenas.find((c) => c.numero === Number(numero));
    if (!cena) throw new Error(`Cena ${numero} não existe.`);
    return { de: cena.inicio, ate: cena.inicio + cena.dur, sufixo: `cena${String(cena.numero).padStart(2, "0")}` };
  }
  const de = Number(opcao("de") ?? 0);
  const ate = Number(opcao("ate") ?? info.duracao);
  const parcial = opcao("de") || opcao("ate");
  return { de, ate, sufixo: parcial ? `trecho_${de}-${ate}` : null };
}

const relogio = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

// ---------- Folha de contato ----------
async function folhaDeContato() {
  const { navegador, pagina, info, fechar } = await abrirFilme();
  const { de, ate, sufixo } = intervalo(info);

  // Tempos: as batidas do beats.json (ou uma a cada 4, com --por-compasso), senão a cada --passo s.
  let tempos;
  let origem;
  const arquivoBatidas = join(RAIZ, "beats.json");
  if (existsSync(arquivoBatidas) && !opcao("passo")) {
    const { batidas } = JSON.parse(readFileSync(arquivoBatidas, "utf8"));
    const salto = tem("por-compasso") ? 4 : 1;
    tempos = batidas.filter((_, i) => i % salto === 0);
    origem = salto === 4 ? "um quadro por compasso" : "um quadro por batida";
  } else {
    const passo = Number(opcao("passo") ?? 3);
    tempos = [];
    for (let t = 0; t < info.duracao; t += passo) tempos.push(t);
    origem = `um quadro a cada ${passo} s (ainda sem beats.json)`;
  }
  // Um pouco depois da batida, para pegar o que a batida disparou.
  tempos = tempos.map((t) => t + 0.1).filter((t) => t >= de && t < ate);

  const miniaturas = [];
  for (const t of tempos) {
    const imagem = await capturar(pagina, t, "jpeg");
    const cena = info.cenas.findLast((c) => t >= c.inicio);
    miniaturas.push({ t, cena: cena.numero, src: `data:image/jpeg;base64,${imagem.toString("base64")}` });
  }

  // Monta a grade numa página separada e fotografa a página inteira.
  const colunas = Number(opcao("colunas") ?? 6);
  const largura = 400;
  const celulas = miniaturas
    .map((m, i) => {
      const novaCena = i === 0 || miniaturas[i - 1].cena !== m.cena;
      return `<figure class="${novaCena ? "corte" : ""}"><img src="${m.src}">
        <figcaption><b>cena ${m.cena}</b> · ${relogio(m.t)}</figcaption></figure>`;
    })
    .join("");
  const folha = await navegador.newPage({ viewport: { width: colunas * (largura + 12) + 12, height: 400 } });
  await folha.setContent(`<!doctype html><meta charset="utf-8"><style>
      body{margin:0;padding:12px;background:#111;font:15px system-ui,sans-serif;color:#ddd}
      h1{font-size:18px;margin:0 0 10px}
      .grade{display:grid;grid-template-columns:repeat(${colunas},${largura}px);gap:12px}
      figure{margin:0;border-top:4px solid transparent}
      figure.corte{border-top-color:#3F72B8}
      img{width:${largura}px;height:${(largura * 9) / 16}px;display:block}
      figcaption{padding:4px 2px}
    </style><h1>Folha de contato · ${sufixo ?? "filme inteiro"} · ${origem} · ${miniaturas.length} quadros
      (faixa azul em cima = começo de cena)</h1><div class="grade">${celulas}</div>`);
  const nome = sufixo ? `contact_sheet_${sufixo}.png` : "contact_sheet.png";
  await folha.screenshot({ path: join(SAIDA, nome), fullPage: true });
  await fechar();
  console.log(`Folha de contato: out/${nome} (${miniaturas.length} quadros, ${origem})`);
}

// ---------- Um quadro ----------
async function umQuadro(t) {
  const { pagina, fechar } = await abrirFilme();
  writeFileSync(join(SAIDA, "quadro.png"), await capturar(pagina, t));
  await fechar();
  console.log(`Quadro de ${relogio(t)}: out/quadro.png`);
}

// ---------- Vários quadros (para conferir detalhes em tamanho quase real) ----------
async function variosQuadros(tempos) {
  const { navegador, pagina, fechar } = await abrirFilme();
  const imagens = [];
  for (const t of tempos) imagens.push((await capturar(pagina, t, "jpeg")).toString("base64"));
  const grade = await navegador.newPage({ viewport: { width: 1932, height: 100 } });
  await grade.setContent(`<!doctype html><body style="margin:0;padding:4px;background:#111;display:grid;
      grid-template-columns:960px 960px;gap:4px;font:15px system-ui;color:#ddd">${imagens
        .map((img, i) => `<figure style="margin:0"><img style="width:960px;display:block" src="data:image/jpeg;base64,${img}">
          <figcaption>${relogio(tempos[i])}</figcaption></figure>`)
        .join("")}</body>`);
  await grade.screenshot({ path: join(SAIDA, "quadros.png"), fullPage: true });
  await fechar();
  console.log(`Quadros (${tempos.length}): out/quadros.png`);
}

// ---------- Vídeo ----------
async function video() {
  const { pagina, info, fechar } = await abrirFilme();
  const { de, ate, sufixo } = intervalo(info);
  const fps = info.fps;
  const primeiro = Math.round(de * fps);
  const ultimo = Math.round(ate * fps); // exclusivo
  const total = ultimo - primeiro;
  const nome = sufixo ? `${sufixo}.mp4` : "instituto-socratico.mp4";

  // Áudio mixado (Etapa 8): entra só se existir e se o trecho for o filme inteiro.
  const audio = join(SAIDA, "mix.wav");
  const comAudio = !sufixo && existsSync(audio);

  const ffmpeg = spawn(
    "ffmpeg",
    [
      "-y", "-loglevel", "error",
      "-f", "image2pipe", "-framerate", String(fps), "-c:v", "png", "-i", "-",
      ...(comAudio ? ["-i", audio, "-c:a", "aac", "-b:a", "256k", "-shortest"] : []),
      "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
      "-r", String(fps), "-movflags", "+faststart",
      join(SAIDA, nome),
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const terminou = new Promise((ok, erro) =>
    ffmpeg.on("close", (codigo) => (codigo === 0 ? ok() : erro(new Error(`ffmpeg saiu com código ${codigo}`)))),
  );

  const inicio = Date.now();
  for (let q = primeiro; q < ultimo; q++) {
    const imagem = await capturar(pagina, q / fps);
    if (!ffmpeg.stdin.write(imagem)) await new Promise((ok) => ffmpeg.stdin.once("drain", ok));
    const feitos = q - primeiro + 1;
    if (feitos % fps === 0 || feitos === total) {
      const restante = ((Date.now() - inicio) / feitos) * (total - feitos) / 1000;
      process.stdout.write(`\r${feitos}/${total} quadros · faltam ~${Math.ceil(restante)} s   `);
    }
  }
  ffmpeg.stdin.end();
  await terminou;
  await fechar();
  console.log(`\nVídeo: out/${nome}${comAudio ? " (com áudio)" : " (sem áudio)"}`);
}

// ---------- Tempos das legendas (para o scripts/locucao.py) ----------
async function exportarLegendas() {
  const { pagina, fechar } = await abrirFilme();
  const legendas = await pagina.evaluate(() => window.LEGENDAS);
  writeFileSync(join(SAIDA, "legendas.json"), JSON.stringify(legendas, null, 1));
  await fechar();
  console.log(`Legendas (${legendas.length} frases): out/legendas.json`);
}

if (tem("legendas")) await exportarLegendas();
else if (tem("folha")) await folhaDeContato();
else if (opcao("quadros") !== undefined) await variosQuadros(opcao("quadros").split(",").map(Number));
else if (opcao("quadro") !== undefined) await umQuadro(Number(opcao("quadro")));
else await video();

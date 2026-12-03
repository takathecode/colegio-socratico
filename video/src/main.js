// Monta o filme e expõe window.seek(t), que pinta o quadro do tempo t (em segundos).
// Regra da skill motion-studio: o quadro depende SÓ de t. Nada de transição CSS, setTimeout,
// requestAnimationFrame (fora da pré-visualização) ou estado guardado de um quadro para outro.
import { CENAS, DURACAO, FPS, cenaEm, relogio } from "./linha-do-tempo.js";
import { DURACAO_TRANSICAO, TRANSICOES } from "./sons.js";
import { entraSaiCubica } from "./util/anima.js";
import cena01 from "./cenas/cena01.js";
import cena02 from "./cenas/cena02.js";
import cena03 from "./cenas/cena03.js";
import cena04 from "./cenas/cena04.js";
import cena05 from "./cenas/cena05.js";
import cena06 from "./cenas/cena06.js";
import cena07 from "./cenas/cena07.js";
import cena08 from "./cenas/cena08.js";
import cena09 from "./cenas/cena09.js";
import cena10 from "./cenas/cena10.js";
import cena11 from "./cenas/cena11.js";
import cena12 from "./cenas/cena12.js";
import cena13 from "./cenas/cena13.js";

const MODULOS = [cena01, cena02, cena03, cena04, cena05, cena06, cena07, cena08, cena09, cena10, cena11, cena12, cena13];
const palco = document.getElementById("palco");

// Cada cena ganha a sua <div class="cena"> e monta os elementos uma vez só.
const raizes = CENAS.map((cena, i) => {
  const raiz = document.createElement("div");
  raiz.className = "cena";
  raiz.dataset.cena = String(cena.numero);
  raiz.style.display = "none";
  palco.appendChild(raiz);
  MODULOS[i].montar(raiz, cena);
  return raiz;
});

// Transições (Etapa 8): nos cortes listados em TRANSICOES (sons.js), a cena nova entra por cima da
// anterior, que fica parada no último quadro. "cortina" = uma borda inclinada com uma faixa azul
// atravessa a tela (da esquerda para a direita, ou ao contrário em "cortina-esquerda"); "iris" =
// a cena nova abre num círculo a partir do centro. Os outros cortes são secos, porque a cena nova
// já começa onde a anterior terminou (2→3, 3→4, 4→5 e 7→8). Tudo depende só de t.
const faixa = document.createElement("div");
faixa.style.cssText = "position:absolute;top:-80px;height:1240px;width:46px;background:var(--primaria-clara);z-index:40;display:none";
palco.appendChild(faixa);
const INCLINACAO = 220; // px que a borda da cortina anda de cima para baixo

function limparTransicao(raiz) {
  raiz.style.clipPath = "";
  raiz.style.transform = "";
  raiz.style.zIndex = "";
}

function seek(t) {
  t = Math.min(Math.max(t, 0), DURACAO - 1 / FPS);
  const atual = cenaEm(t);
  const iAtual = CENAS.indexOf(atual);
  const dt = t - atual.inicio;
  const tipo = TRANSICOES[atual.numero];
  const emTransicao = tipo && iAtual > 0 && dt < DURACAO_TRANSICAO;
  const anterior = emTransicao ? CENAS[iAtual - 1] : null;

  CENAS.forEach((cena, i) => {
    const ativa = cena === atual || cena === anterior;
    raizes[i].style.display = ativa ? "block" : "none";
    limparTransicao(raizes[i]);
    if (cena === atual) MODULOS[i].desenhar(dt, t);
    else if (cena === anterior) MODULOS[i].desenhar(cena.dur - 1 / FPS, cena.inicio + cena.dur - 1 / FPS);
  });
  faixa.style.display = "none";
  if (!emTransicao) return;

  const p = entraSaiCubica(dt / DURACAO_TRANSICAO);
  const nova = raizes[iAtual];
  const velha = raizes[iAtual - 1];
  nova.style.zIndex = "2";
  velha.style.zIndex = "1";
  if (tipo === "iris") {
    nova.style.clipPath = `circle(${p * 1150}px at 960px 540px)`;
    velha.style.transform = `scale(${1 + 0.06 * p})`;
    return;
  }
  // Cortina: a borda vai de fora da tela de um lado até fora do outro.
  const paraDireita = tipo === "cortina";
  const x = -INCLINACAO + p * (1920 + 2 * INCLINACAO); // posição da borda no meio da altura
  const topo = x + INCLINACAO / 2;
  const base = x - INCLINACAO / 2;
  nova.style.clipPath = paraDireita
    ? `polygon(0 0, ${topo}px 0, ${base}px 1080px, 0 1080px)`
    : `polygon(${1920 - topo}px 0, 1920px 0, 1920px 1080px, ${1920 - base}px 1080px)`;
  velha.style.transform = `translateX(${(paraDireita ? 1 : -1) * 90 * p}px)`;
  nova.style.transform = `translateX(${(paraDireita ? -1 : 1) * 60 * (1 - p)}px)`;
  faixa.style.display = "block";
  const xf = paraDireita ? x - 23 : 1920 - x - 23;
  const giro = (Math.atan2(INCLINACAO, 1080) * 180) / Math.PI;
  faixa.style.transform = `translateX(${xf}px) rotate(${paraDireita ? giro : -giro}deg)`;
}

// Promessa que o render.mjs espera antes do primeiro quadro: fontes e imagens carregadas.
async function carregar() {
  await Promise.all([
    document.fonts.load('600 100px "Fraunces"'),
    document.fonts.load('400 40px "Inter"'),
    document.fonts.load('600 40px "Inter"'),
  ]);
  await document.fonts.ready;
  const imagens = [...document.images].filter((img) => img.src);
  await Promise.all(imagens.map((img) => img.decode().catch(() => {})));
  seek(0);
}

window.FPS = FPS;
window.DURACAO = DURACAO;
window.CENAS = CENAS.map(({ numero, titulo, inicio, dur }) => ({ numero, titulo, inicio, dur }));
window.seek = seek;
window.pronto = carregar();

// ---------- Pré-visualização no navegador (não roda na renderização: ?render) ----------
const parametros = new URLSearchParams(location.search);
if (!parametros.has("render")) {
  window.pronto.then(() => iniciarPrevisualizacao(Number(parametros.get("t")) || 0));
}

function iniciarPrevisualizacao(tInicial) {
  // Encaixa o palco de 1920×1080 na janela.
  const encaixar = () => {
    const escala = Math.min(innerWidth / 1920, (innerHeight - 48) / 1080);
    palco.style.transformOrigin = "0 0";
    palco.style.transform = `scale(${escala})`;
    document.body.style.width = "100vw";
    document.body.style.height = "100vh";
  };
  encaixar();
  addEventListener("resize", encaixar);

  const barra = document.createElement("div");
  barra.id = "controle";
  barra.innerHTML = `<button data-tocar>▶</button>
    <input type="range" min="0" max="${DURACAO}" step="${1 / FPS}" value="${tInicial}">
    <span data-tempo></span>`;
  document.body.appendChild(barra);
  const botao = barra.querySelector("[data-tocar]");
  const faixa = barra.querySelector("input");
  const rotulo = barra.querySelector("[data-tempo]");

  let t = tInicial;
  let tocando = false;
  let ultimo = 0;
  const mostrar = () => {
    seek(t);
    faixa.value = String(t);
    const cena = cenaEm(t);
    rotulo.textContent = `${relogio(t)} / ${relogio(DURACAO)} · cena ${cena.numero}: ${cena.titulo}`;
  };
  const passo = (agora) => {
    if (!tocando) return;
    t += (agora - ultimo) / 1000;
    ultimo = agora;
    if (t >= DURACAO) { t = DURACAO; tocando = false; botao.textContent = "▶"; }
    mostrar();
    requestAnimationFrame(passo);
  };
  const alternar = () => {
    tocando = !tocando;
    botao.textContent = tocando ? "❚❚" : "▶";
    if (tocando) { ultimo = performance.now(); requestAnimationFrame(passo); }
  };
  botao.addEventListener("click", alternar);
  faixa.addEventListener("input", () => { t = Number(faixa.value); mostrar(); });
  addEventListener("keydown", (e) => {
    if (e.code === "Space") { e.preventDefault(); alternar(); }
    if (e.code === "ArrowRight") { t = Math.min(DURACAO, t + 1); mostrar(); }
    if (e.code === "ArrowLeft") { t = Math.max(0, t - 1); mostrar(); }
  });
  mostrar();
}

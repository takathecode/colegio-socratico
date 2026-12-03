// Cena 6 — O aluno no celular (1:15–1:33).
// O celular do Matheus vibra com o aviso do sino. Depois ele passa pelas telas do portal no celular
// (capturas reais em 390 × 844, conta aluno14): notas por disciplina, frequência, calendário, baixa o
// boletim em PDF e justifica uma falta com anexo. À direita, a lista do que o aluno faz (as palavras
// da locução) vai sendo marcada, e o boletim sai do celular como uma folha de papel.
//
// Batidas (b = 0,633 s; a cena tem 28):
//   b0   o celular vibra (o aviso)        · b1.6 toque no sino · b2 avisos abertos
//   b5   Notas: painel, gráfico de notas  · b8 Frequência (66%) · b10.6 Calendário
//   b13  Boletim: toque em "Baixar boletim (PDF)" (b14.2), a folha sai do celular (b14.6)
//   b18  Justificativa: toque em "Justificar ausência" (b18.8), janela com o atestado (b19.3),
//        "Enviar justificativa" (b23), mensagem verde (b23.6) · b26 tudo marcado
import { CENAS, b } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { criarAtor } from "../componentes/ator.js";
import { criarCelular, criarPrincipal, criarRealce } from "../componentes/aparelhos.js";
import { desenharManchas } from "./cena03.js";
import { MATHEUS } from "../personagens/elenco.js";
import { piscada, poseCelular, respiracao } from "../personagens/rig.js";
import { entraSaiCubica, entraSaiExpo, janela, limitar, misturar, progresso, saiCubica, saiExpo, saiVolta } from "../util/anima.js";
import { ruido } from "../util/rng.js";

const CENA = CENAS[5];
const T_FUNDO = CENAS[2].dur + CENAS[3].dur + CENAS[4].dur;

const CEL = { x: 730, y: 40, largura: 430 };
const L = 1170; // largura das capturas do celular

// Mensagem verde no celular (3×): texto pequeno do portal, em três linhas.
const MSG_CELULAR = { esq: 48, topo: 30, altura: 250, fonte: 42, desce: 300, raio: 30, borda: 3, pad: 48 };

// Itens da lista à direita (as palavras da locução) e a batida em que cada um começa.
const ITENS = [
  { texto: "Notas", inicio: 5 },
  { texto: "Frequência", inicio: 8 },
  { texto: "Calendário", inicio: 10.6 },
  { texto: "Boletim em PDF", inicio: 13 },
  { texto: "Justificar uma falta", inicio: 18 },
];
const FIM_LISTA = 26;

export default {
  montar(raiz) {
    raiz.innerHTML = `
      <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
      <div data-mancha class="peca" style="width:900px;height:900px;border-radius:50%;background:#1F4E8C;filter:blur(120px);opacity:.55"></div>
      <div data-mancha class="peca" style="width:760px;height:760px;border-radius:50%;background:#16406F;filter:blur(110px);opacity:.6"></div>
      <div data-matheus></div>
      <svg data-vibra class="peca" width="560" height="980" style="overflow:visible">
        ${[0, 1].map((k) => `<g data-onda="${k}" fill="none" stroke="#8FB0DA" stroke-width="10" stroke-linecap="round">
          <path d="M -30 380 Q -60 450 -30 520"/><path d="M -62 350 Q -104 450 -62 550"/>
          <path d="M 470 380 Q 500 450 470 520"/><path d="M 502 350 Q 544 450 502 550"/></g>`).join("")}
      </svg>
      <div data-celular></div>
      <div data-lista class="peca" style="width:640px"></div>
      <div data-papel class="peca" style="width:540px;height:764px;border-radius:10px;background:#fff;overflow:hidden;
           box-shadow:0 40px 80px -30px rgba(3,10,25,.8)">
        <img src="public/telas/c06-boletim-pdf.png" alt="" style="width:540px;height:764px;display:block">
        <div style="position:absolute;left:0;right:0;bottom:0;height:96px;background:linear-gradient(transparent,rgba(11,37,69,.08))"></div>
      </div>
      <div data-arquivo class="vidro peca" style="width:640px;padding:22px 30px;display:flex;align-items:center;gap:20px">
        <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none">
          <path d="M12 15V3"/><path d="m7 10 5 5 5-5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>
        <div style="font-size:36px;font-weight:600;white-space:nowrap">boletim-aluno14-2026-2.pdf</div>
      </div>
      <div data-enviada class="vidro peca" style="width:620px;padding:22px 30px;font-size:34px;font-weight:600;line-height:1.3">
        Justificativa enviada. Acompanhe a resposta em Minhas justificativas.</div>
      <div data-aviso class="peca" style="width:640px;padding:30px 34px;border-radius:28px;background:#fff;color:#0B2545;
           box-shadow:0 30px 60px -28px rgba(3,10,25,.7);display:flex;gap:24px">
        <div style="flex:none;width:84px;height:84px;border-radius:50%;background:#EAF0F8;display:flex;align-items:center;justify-content:center">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#1F4E8C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></div>
        <div><div style="font-size:42px;font-weight:700;line-height:1.15">Sua média está abaixo de 6</div>
          <div style="font-size:30px;line-height:1.3;color:#3B4A63;margin-top:10px">Sua média geral é 4,7, abaixo de 6.</div></div>
      </div>`;
    this.manchas = [...raiz.querySelectorAll("[data-mancha]")];
    // Tudo (menos o fundo) vai para uma "câmera", que aproxima devagar durante a cena.
    this.camera = document.createElement("div");
    this.camera.className = "peca";
    this.camera.style.cssText += ";width:1920px;height:1080px";
    for (const filho of [...raiz.children]) if (!filho.matches("[data-mancha]") && filho.style.inset !== "0px") this.camera.appendChild(filho);
    raiz.appendChild(this.camera);
    this.vibra = raiz.querySelector("[data-vibra]");
    this.ondas = [...raiz.querySelectorAll("[data-onda]")];
    this.papel = raiz.querySelector("[data-papel]");
    this.arquivo = raiz.querySelector("[data-arquivo]");
    this.aviso = raiz.querySelector("[data-aviso]");
    this.enviada = raiz.querySelector("[data-enviada]");
    this.matheus = criarAtor(raiz.querySelector("[data-matheus]"), MATHEUS);

    const cel = criarCelular(raiz.querySelector("[data-celular]"), CEL.largura);
    this.cel = cel;
    // Páginas do celular, na ordem em que aparecem.
    this.painel = cel.pagina(L, 2532, "c06-celular-painel.png");
    this.sino = cel.pagina(L, 2532, "c06-celular-sino.png");
    this.painelInteiro = cel.pagina(L, 7782, "c06-celular-painel-pagina.png");
    this.frequencia = cel.pagina(L, 6597, "c06-celular-frequencia-pagina.png");
    this.calendario = cel.pagina(L, 2532, "c06-celular-calendario.png");
    this.notas = cel.pagina(L, 9555, "c06-celular-notas-pagina.png");
    this.justificar = cel.pagina(L, 2532, "c06-celular-justificar.png");
    this.freqFim = cel.pagina(L, 6597);
    this.pf = criarPrincipal(this.freqFim, "c06-celular-frequencia-pagina.png", L, 6597, 0, 240, MSG_CELULAR);
    this.paginas = [this.painel, this.sino, this.painelInteiro, this.frequencia, this.calendario, this.notas, this.justificar, this.freqFim];

    // Badge do sino: o número de avisos sobe com a vibração (o "7" da captura é o total).
    this.realceAviso = criarRealce(this.sino, 50, 400, 1070, 370, 30, 10);
    this.realceGrafico = criarRealce(this.painelInteiro, 24, 2092, 1122, 982, 36, 10);
    this.realceFreq = criarRealce(this.frequencia, 24, 1040, 1122, 690, 36, 10);
    this.realceCalendario = criarRealce(this.calendario, 24, 920, 1122, 240, 36, 10);
    this.realceBoletim = criarRealce(this.notas, 34, 480, 600, 140, 30, 10);
    this.realceJustificar = criarRealce(this.frequencia, 30, 870, 580, 140, 30, 10);
    this.realceAnexo = criarRealce(this.justificar, 100, 1470, 960, 380, 30, 10);

    // Lista à direita
    const lista = raiz.querySelector("[data-lista]");
    this.lista = lista;
    this.itens = ITENS.map((item) => {
      const linha = document.createElement("div");
      linha.style.cssText = "position:relative;height:104px;display:flex;align-items:center;gap:24px;padding:0 28px;border-radius:24px;margin-bottom:14px";
      linha.innerHTML = `
        <span data-marca style="flex:none;width:52px;height:52px;border-radius:50%;border:4px solid rgba(255,255,255,.45);display:flex;align-items:center;justify-content:center">
          <svg data-check width="30" height="30" viewBox="0 0 30 30"><path d="M6 15 L12.5 21.5 L24 9" fill="none" stroke="#1F4E8C" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
        <span data-texto style="font-size:46px;font-weight:600;white-space:nowrap">${item.texto}</span>`;
      lista.appendChild(linha);
      return { ...item, linha, marca: linha.querySelector("[data-marca]"), check: linha.querySelector("[data-check]"), texto: linha.querySelector("[data-texto]") };
    });

    this.legenda = criarLegenda(raiz, [
      [0.15, b(13.8), "O aluno acompanha notas, frequência e calendário,"],
      [b(14), CENA.dur - 0.1, "baixa o boletim e justifica uma falta pelo próprio celular."],
    ]);
  },

  desenhar(t) {
    desenharManchas(this.manchas, t + T_FUNDO);
    const cel = this.cel;
    const zc = misturar(1, 1.06, progresso(t, 0, CENA.dur, entraSaiCubica));
    this.camera.style.transform = `translate(${1400 - 1400 * zc}px, ${500 - 500 * zc}px) scale(${zc})`;

    // ---------- Celular: entra subindo e vibra com o aviso ----------
    const entra = progresso(t, 0, b(1.4), saiExpo);
    const vibrando = t < b(1.6);
    const tremor = vibrando ? Math.sin(t * 70) * 3.2 * (t > 0.08 ? 1 : 0) : 0;
    cel.colocar(CEL.x + tremor * 2, CEL.y + (1 - entra) * 260, 1, 1, tremor);
    this.vibra.style.transform = `translate(${CEL.x - 10}px, ${CEL.y - 20}px)`;
    this.ondas.forEach((o, k) => {
      const fase = ((t * 2.4 + k * 0.5) % 1);
      o.style.opacity = String(vibrando ? (1 - fase) * 0.9 : 0);
      o.setAttribute("transform", `translate(${(k ? 1 : -1) * 0} 0) scale(${1 + fase * 0.12})`);
      o.style.transformOrigin = "220px 450px";
    });

    // ---------- Qual página está na tela ----------
    // [batida em que entra, página, como entra: "corta" | "desliza" | "sobe"]
    const roteiro = [
      [0, this.painel, "corta"], [2, this.sino, "corta"], [5, this.painelInteiro, "desliza"],
      [8, this.frequencia, "desliza"], [10.6, this.calendario, "desliza"], [13, this.notas, "desliza"],
      [18, this.frequencia, "desliza"], [19.3, this.justificar, "sobe"], [23.5, this.freqFim, "corta"],
    ];
    let atual = 0;
    for (let i = 0; i < roteiro.length; i++) if (t >= b(roteiro[i][0])) atual = i;
    const [inicioAtual, paginaAtual, modo] = roteiro[atual];
    const anterior = atual > 0 ? roteiro[atual - 1][1] : null;
    const troca = progresso(t, b(inicioAtual), modo === "corta" ? 0.12 : b(1), entraSaiExpo);
    const W = cel.largura;
    const H = cel.altura;

    // Foco (rolagem) de cada página no tempo t.
    // Cada tela tem um zoom (o texto do celular fica pequeno no projetor) e a sua rolagem.
    // Com zoom, o foco fica à esquerda (X): o texto do portal é alinhado à esquerda.
    const X = 440;
    const focoDe = (pagina) => {
      if (pagina === this.sino) return [X, 640, 1.3];
      if (pagina === this.painelInteiro) {
        const rola = progresso(t, b(5.6), b(1.4), entraSaiCubica);
        return [X, misturar(1266, 2583, rola), misturar(1, 1.3, rola)];
      }
      if (pagina === this.frequencia && t < b(13)) {
        // Primeiro o card de 66%, depois o calendário de novembro.
        return [X, misturar(1380, 2330, progresso(t, b(9.3), b(1), entraSaiCubica)), 1.3];
      }
      if (pagina === this.frequencia) return [X, 1100, 1.3];
      if (pagina === this.calendario) return [X, 900, 1.3];
      if (pagina === this.notas) return [X, 700, 1.35];
      if (pagina === this.justificar) return [X, misturar(1266, 1600, progresso(t, b(20), b(1), entraSaiCubica)), misturar(1, 1.25, progresso(t, b(20), b(1), entraSaiCubica))];
      if (pagina === this.freqFim) return [X, 600, 1.3];
      return [X, 1266, 1];
    };
    for (const p of this.paginas) p.mostrar(false);
    const desenharPagina = (pagina, dx, dy) => {
      const [fx, fy, fz] = focoDe(pagina);
      pagina.focar(fx, fy, fz, dx, dy);
      pagina.mostrar(true);
    };
    if (anterior && troca < 1 && modo !== "corta") {
      if (modo === "desliza") desenharPagina(anterior, -W * troca, 0);
      else desenharPagina(anterior, 0, 0);
    }
    if (modo === "desliza") desenharPagina(paginaAtual, W * (1 - troca), 0);
    else if (modo === "sobe") desenharPagina(paginaAtual, 0, H * (1 - troca));
    else desenharPagina(paginaAtual, 0, 0);
    // A página que sai fica por baixo da que entra.
    if (anterior) anterior.el.style.zIndex = "0";
    paginaAtual.el.style.zIndex = "1";

    // Realces
    this.realceAviso(progresso(t, b(2.6), 0.5, saiCubica), progresso(t, b(4.8), 0.25));
    this.realceGrafico(progresso(t, b(7), 0.5, saiCubica), progresso(t, b(7.9), 0.25));
    this.realceFreq(progresso(t, b(8.7), 0.5, saiCubica), progresso(t, b(9.3), 0.25));
    this.realceCalendario(progresso(t, b(11.6), 0.5, saiCubica), progresso(t, b(12.9), 0.25));
    this.realceBoletim(progresso(t, b(13.6), 0.4, saiCubica), progresso(t, b(14.6), 0.25));
    this.realceJustificar(progresso(t, b(18.2), 0.4, saiCubica), progresso(t, b(19.2), 0.25));
    this.realceAnexo(progresso(t, b(20.4), 0.5, saiCubica), progresso(t, b(22.6), 0.25));
    this.pf.mensagem("Justificativa enviada. Acompanhe a resposta em Minhas justificativas.", progresso(t, b(23.7), 0.35, saiCubica));

    // Toques (posição na captura da página que está na tela)
    const toques = [
      [1.6, this.painel, 877, 132], [14.2, this.notas, 330, 550], [18.8, this.frequencia, 316, 940], [23, this.justificar, 580, 2100],
    ];
    let tocou = false;
    for (const [bt, pagina, x, y] of toques) {
      const p = limitar((t - b(bt) + 0.15) / 0.55);
      if (p > 0 && p < 1) {
        const d = pagina.paraTela(x, y);
        cel.tocar(d.x, d.y, p);
        tocou = true;
      }
    }
    if (!tocou) cel.tocar(0, 0, 0);

    // ---------- Matheus ----------
    const levanta = progresso(t, b(0.6), b(1.2), saiVolta);
    const alegre = t > b(24);
    this.matheus.posar({
      ...poseCelular(),
      bracoD: { ombro: misturar(10, -6, levanta), cotovelo: misturar(-6, -96, levanta) },
      celular: true,
      expressao: alegre || (t > b(15) && t < b(17.5)) ? "feliz" : "neutro",
      piscar: piscada(t, 71),
      respirar: respiracao(t, 4),
      // Olha o celular; na folha do boletim, olha para ela; balança a cabeça de leve; e acena
      // com a cabeça ("sim") quando a justificativa é enviada.
      olhar: t > b(14.8) && t < b(17.4) ? { x: 12, y: -2 } : { x: 6, y: 9 },
      cabeca: {
        rot: -4 + ruido(11, t * 0.5) * 3 + (t > b(14.8) && t < b(17.4) ? 5 : 0),
        y: 4 + 9 * Math.max(0, Math.sin(Math.min(1, Math.max(0, (t - b(23.8)) / 0.9)) * Math.PI * 2)),
      },
      sobrancelha: t < b(2.5) ? -10 * janela(t, b(0.3), b(2.4), 0.2) : 0,
    });
    this.matheus.colocar(360, 1130 + Math.sin(t * 1.4) * 3, 1.25);

    // ---------- Lista à direita ----------
    const pl = progresso(t, b(4.6), b(1), saiExpo);
    const somePapel = janela(t, b(14.4), b(17.8), b(0.8), entraSaiExpo); // a folha passa por cima da lista
    this.lista.style.display = pl > 0 ? "block" : "none";
    this.lista.style.opacity = String(pl * (1 - 0.82 * somePapel));
    this.lista.style.transform = `translate(${1230 + (1 - pl) * 120}px, 196px)`;
    this.itens.forEach((it, i) => {
      const prox = ITENS[i + 1]?.inicio ?? FIM_LISTA;
      const ativo = t >= b(it.inicio) && t < b(prox);
      const feito = t >= b(prox);
      const pa = janela(t, b(it.inicio), b(prox), 0.3);
      it.linha.style.background = `rgba(63,114,184,${0.9 * pa})`;
      it.texto.style.opacity = String(ativo || feito ? 1 : 0.55);
      const pc = progresso(t, b(prox) - 0.05, 0.35, saiVolta);
      it.marca.style.background = feito ? "#fff" : "transparent";
      it.marca.style.borderColor = feito ? "#fff" : ativo ? "#fff" : "rgba(255,255,255,.45)";
      it.check.style.transform = `scale(${feito ? pc : 0})`;
      it.check.style.transformOrigin = "15px 15px";
    });

    // ---------- Boletim: a folha sai do celular ----------
    const sai = progresso(t, b(14.6), b(1.4), saiExpo);
    const volta = progresso(t, b(17.2), b(0.9), entraSaiExpo);
    const vis = sai > 0 && volta < 1;
    this.papel.style.display = vis ? "block" : "none";
    if (vis) {
      const x = misturar(CEL.x + 30, 1310, sai) + volta * 900;
      const y = misturar(CEL.y + 300, 80, sai);
      const escala = misturar(0.4, 0.86, sai);
      const giro = misturar(-8, 3, sai) + ruido(5, t * 0.6) * 1.2;
      this.papel.style.transform = `translate(${x}px, ${y}px) scale(${escala}) rotate(${giro}deg)`;
      this.papel.style.opacity = String(limitar(sai * 3));
    }
    const pa = janela(t, b(15.2), b(17.4), 0.4, saiVolta);
    this.arquivo.style.display = pa > 0 ? "flex" : "none";
    this.arquivo.style.opacity = String(limitar(pa));
    this.arquivo.style.transform = `translate(${1250}px, ${770 + (1 - pa) * 40}px)`;

    // A mensagem verde da justificativa, grande, embaixo da lista.
    const pe = progresso(t, b(23.9), 0.5, saiExpo);
    this.enviada.style.display = pe > 0 ? "block" : "none";
    this.enviada.style.opacity = String(pe);
    this.enviada.style.transform = `translate(${1230 + (1 - pe) * 80}px, 786px)`;

    // Aviso do sino, grande, à direita (antes da lista).
    const pv = janela(t, b(2.4), b(4.9), 0.45, saiExpo);
    this.aviso.style.display = pv > 0 ? "flex" : "none";
    this.aviso.style.opacity = String(pv);
    this.aviso.style.transform = `translate(${1250 + (1 - pv) * 80}px, 330px)`;

    this.legenda(t);
  },
};

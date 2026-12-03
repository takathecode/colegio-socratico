// Cena 9 — Mensagens com arquivos (2:21–2:31, 10,1 s).
// O Matheus, no celular, abre Mensagens, começa uma "Nova conversa" com o Prof. Ricardo, anexa a
// lista de exercícios resolvida (PDF) e envia. A câmera corre para a direita: o Ricardo, no
// notebook (o mesmo da cena 5), vê o aviso no sino, abre a conversa e baixa o arquivo.
// Tudo o que aparece nas telas é captura real (c09-msg-*.png, scripts/capturar.mjs): a mensagem e o
// anexo foram enviados de verdade pelo portal, com as contas aluno14 e prof01.
//
// Batidas (b = 0,633 s; a cena tem 16):
//   b0    o celular entra com a caixa de entrada      · b1.2 toque em "Nova conversa" · b1.6 a janela sobe
//   b3.2  a folha do PDF aparece ao lado              · b4.2 toque em "Selecionar arquivo"
//   b4.3  a folha voa para dentro do celular          · b4.9 o arquivo escolhido (42 KB)
//   b6.2  toque em "Enviar mensagem" · b6.6 a conversa com o anexo e "Mensagem enviada."
//   b8.2  a câmera corre até o Ricardo · b9.8 clique no sino · b10.2 "Nova mensagem de Matheus Correia"
//   b11.4 clique no aviso · b11.8 a conversa abre (corte seco: deslizar mostraria a caixa de entrada) · b13.2 clique no anexo · b13.6 a folha sai do notebook
import { CENAS, b } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { criarAtor } from "../componentes/ator.js";
import { criarCelular, criarNotebook, criarRealce } from "../componentes/aparelhos.js";
import { icone } from "../componentes/recorte.js";
import { desenharManchas } from "./cena03.js";
import { MATHEUS, RICARDO } from "../personagens/elenco.js";
import { piscada, poseCelular, respiracao } from "../personagens/rig.js";
import { entraSaiCubica, entraSaiExpo, janela, limitar, misturar, progresso, saiCubica, saiExpo, saiVolta } from "../util/anima.js";
import { ruido } from "../util/rng.js";

const CENA = CENAS[8];
const L = 1170; // largura das capturas do celular (390 × 844 em 3×)
const CEL = { x: 730, y: 50, largura: 430 };
const NB = { x: 640, y: 96, largura: 1180 }; // o mesmo notebook da cena 5
const ARQUIVO = "lista_resolvida_matheus.pdf";

// Folha do PDF (c09-msg-pdf.png, A4 em 3×: 1785 × 2526) mostrada com esta largura no palco.
const FOLHA = { l: 440, a: Math.round((440 * 2526) / 1785) };

export default {
  montar(raiz) {
    raiz.innerHTML = `
      <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
      <div data-mancha class="peca" style="width:900px;height:900px;border-radius:50%;background:#1F4E8C;filter:blur(120px);opacity:.55"></div>
      <div data-mancha class="peca" style="width:760px;height:760px;border-radius:50%;background:#16406F;filter:blur(110px);opacity:.6"></div>
      <div data-lado="a" class="peca" style="width:1920px;height:1080px">
        <div data-matheus></div>
        <div data-celular></div>
        <div data-dica class="vidro peca" style="width:560px;padding:24px 30px;display:flex;align-items:center;gap:20px">
          ${icone("arquivo", 50, "#fff", 2)}
          <div><div style="font-size:38px;font-weight:600;line-height:1.15">PDF, JPG ou PNG</div>
            <div style="font-size:30px;opacity:.85;margin-top:4px">Máximo de 5 MB</div></div>
        </div>
        <div data-folha-a class="peca" style="width:${FOLHA.l}px;height:${FOLHA.a}px;border-radius:10px;overflow:hidden;background:#fff;
             box-shadow:0 40px 80px -30px rgba(3,10,25,.8)">
          <img src="public/telas/c09-msg-pdf.png" alt="" style="display:block;width:${FOLHA.l}px;height:${FOLHA.a}px"></div>
      </div>
      <div data-lado="b" class="peca" style="width:1920px;height:1080px">
        <div data-ricardo></div>
        <div data-notebook></div>
        <div data-folha-b class="peca" style="width:${FOLHA.l}px;height:${FOLHA.a}px;border-radius:10px;overflow:hidden;background:#fff;
             box-shadow:0 40px 80px -30px rgba(3,10,25,.8)">
          <img src="public/telas/c09-msg-pdf.png" alt="" style="display:block;width:${FOLHA.l}px;height:${FOLHA.a}px"></div>
        <div data-baixado class="vidro peca" style="width:640px;padding:22px 30px;display:flex;align-items:center;gap:20px">
          <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none">
            <path d="M12 15V3"/><path d="m7 10 5 5 5-5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>
          <div style="font-size:36px;font-weight:600;white-space:nowrap">${ARQUIVO}</div>
        </div>
      </div>`;
    this.manchas = [...raiz.querySelectorAll("[data-mancha]")];
    this.ladoA = raiz.querySelector('[data-lado="a"]');
    this.ladoB = raiz.querySelector('[data-lado="b"]');
    this.dica = raiz.querySelector("[data-dica]");
    this.folhaA = raiz.querySelector("[data-folha-a]");
    this.folhaB = raiz.querySelector("[data-folha-b]");
    this.baixado = raiz.querySelector("[data-baixado]");

    // ---- Lado A: o Matheus e o celular ----
    this.matheus = criarAtor(raiz.querySelector("[data-matheus]"), MATHEUS);
    const cel = criarCelular(raiz.querySelector("[data-celular]"), CEL.largura);
    this.cel = cel;
    this.caixa = cel.pagina(L, 2532, "c09-msg-celular-caixa.png");
    this.nova = cel.pagina(L, 2532, "c09-msg-celular-nova.png");
    this.anexo = cel.pagina(L, 2532, "c09-msg-celular-anexo.png");
    this.enviada = cel.pagina(L, 2532, "c09-msg-celular-enviada.png");
    this.paginasCel = [this.caixa, this.nova, this.anexo, this.enviada];
    this.realceArquivo = criarRealce(this.anexo, 78, 1528, 1014, 352, 30, 10);
    this.realceEnviada = criarRealce(this.enviada, 126, 1690, 790, 140, 30, 10);

    // ---- Lado B: o Ricardo e o notebook ----
    this.ricardo = criarAtor(raiz.querySelector("[data-ricardo]"), RICARDO);
    const nb = criarNotebook(raiz.querySelector("[data-notebook]"), NB.largura);
    this.nb = nb;
    this.painel = nb.pagina(3072, 1728, "c09-msg-prof-painel.png");
    this.sino = nb.pagina(3072, 1728, "c09-msg-prof-sino.png");
    this.conversa = nb.pagina(3072, 1728, "c09-msg-prof-conversa.png");
    this.paginasNb = [this.painel, this.sino, this.conversa];
    this.realceAviso = criarRealce(this.sino, 1760, 236, 760, 168, 20, 8);
    this.realceAnexo = criarRealce(this.conversa, 1272, 752, 534, 96, 20, 8);

    this.legenda = criarLegenda(raiz, [
      [0.15, b(4.4), "Aluno e professor conversam pelo portal"],
      [b(4.6), CENA.dur - 0.1, "e mandam arquivos em PDF ou imagem, direto na conversa."],
    ]);
  },

  desenhar(t) {
    desenharManchas(this.manchas, t + CENA.inicio);

    // A câmera corre do celular do Matheus para o notebook do Ricardo.
    const corre = progresso(t, b(8.2), b(1.2), entraSaiExpo);
    this.ladoA.style.display = corre < 1 ? "block" : "none";
    this.ladoB.style.display = corre > 0 ? "block" : "none";
    this.ladoA.style.transform = `translateX(${-1920 * corre}px)`;
    this.ladoB.style.transform = `translateX(${1920 * (1 - corre)}px)`;

    if (corre < 1) this.desenharCelular(t);
    if (corre > 0) this.desenharNotebook(t);
    this.legenda(t);
  },

  // ---------------------------------------------------------------- lado A
  desenharCelular(t) {
    const cel = this.cel;
    const entra = progresso(t, 0, b(1.2), saiExpo);
    cel.colocar(CEL.x, CEL.y + (1 - entra) * 260);

    // [batida, página, como entra]
    const roteiro = [[0, this.caixa, "corta"], [1.6, this.nova, "sobe"], [4.9, this.anexo, "corta"], [6.6, this.enviada, "corta"]];
    let atual = 0;
    for (let i = 0; i < roteiro.length; i++) if (t >= b(roteiro[i][0])) atual = i;
    const [inicio, pagina, modo] = roteiro[atual];
    const anterior = atual > 0 ? roteiro[atual - 1][1] : null;
    const troca = progresso(t, b(inicio), modo === "corta" ? 0.12 : b(1), entraSaiExpo);

    // Zoom de cada tela (o texto do celular fica pequeno no projetor).
    const aproxima = progresso(t, b(2.6), b(1), entraSaiCubica);
    const focoDe = (p) => {
      if (p === this.nova) return [585, misturar(1266, 1420, aproxima), misturar(1, 1.22, aproxima)];
      if (p === this.anexo) return [585, 1560, 1.22];
      if (p === this.enviada) return [440, 1240, 1.2]; // texto alinhado à esquerda
      return [585, 1266, 1];
    };
    for (const p of this.paginasCel) p.mostrar(false);
    const desenhar = (p, dy) => {
      const [fx, fy, fz] = focoDe(p);
      p.focar(fx, fy, fz, 0, dy);
      p.mostrar(true);
    };
    if (anterior && modo === "sobe" && troca < 1) desenhar(anterior, 0);
    desenhar(pagina, modo === "sobe" ? cel.altura * (1 - troca) : 0);
    if (anterior) anterior.el.style.zIndex = "0";
    pagina.el.style.zIndex = "1";

    this.realceArquivo(progresso(t, b(5.1), 0.5, saiCubica), progresso(t, b(6.1), 0.25));
    this.realceEnviada(progresso(t, b(7), 0.5, saiCubica));

    // Toques: [batida, página, x, y] (px da captura)
    const toques = [[1.2, this.caixa, 270, 615], [4.2, this.nova, 560, 1640], [6.2, this.anexo, 585, 1990]];
    let tocou = false;
    for (const [bt, p, x, y] of toques) {
      const pt = limitar((t - b(bt) + 0.15) / 0.55);
      if (pt > 0 && pt < 1) {
        const d = p.paraTela(x, y);
        cel.tocar(d.x, d.y, pt);
        tocou = true;
      }
    }
    if (!tocou) cel.tocar(0, 0, 0);

    // A folha do PDF aparece ao lado e voa para dentro do celular quando ele escolhe o arquivo.
    const aparece = progresso(t, b(3.2), b(1), saiVolta);
    const voa = progresso(t, b(4.3), b(1), entraSaiExpo);
    const visivel = aparece > 0 && voa < 1;
    this.folhaA.style.display = visivel ? "block" : "none";
    if (visivel) {
      const alvo = this.nova.paraTela(560, 1660);
      const ax = CEL.x + 16 + alvo.x - (FOLHA.l * 0.08) / 2;
      const ay = CEL.y + 16 + alvo.y - (FOLHA.a * 0.08) / 2;
      const x = misturar(1300, ax, voa);
      const y = misturar(70 + (1 - aparece) * 80, ay, voa) + ruido(3, t * 0.6) * 5 * (1 - voa);
      const escala = misturar(misturar(0.8, 1, aparece), 0.08, voa);
      const giro = misturar(4, -10, voa) + ruido(8, t * 0.5) * 1.2;
      this.folhaA.style.transform = `translate(${x}px, ${y}px) rotate(${giro}deg) scale(${escala})`;
      this.folhaA.style.opacity = String(limitar(aparece * 2) * (1 - limitar((voa - 0.75) * 4)));
    }
    const pd = janela(t, b(3.6), b(6.4), 0.4, saiExpo);
    this.dica.style.display = pd > 0 ? "flex" : "none";
    this.dica.style.opacity = String(pd);
    this.dica.style.transform = `translate(${1240 + (1 - pd) * 60}px, 820px)`;

    // Matheus: olha o celular; sorri quando a mensagem sai.
    const levanta = progresso(t, b(0.4), b(1.2), saiVolta);
    const enviou = t > b(6.7);
    this.matheus.posar({
      ...poseCelular(),
      bracoD: { ombro: misturar(10, -6, levanta), cotovelo: misturar(-6, -96, levanta) },
      celular: true,
      expressao: enviou ? "feliz" : "neutro",
      piscar: piscada(t, 91),
      respirar: respiracao(t, 6),
      olhar: t > b(3.3) && t < b(4.4) ? { x: 12, y: -2 } : { x: 6, y: 9 },
      cabeca: {
        rot: -4 + ruido(21, t * 0.5) * 3 + (t > b(3.3) && t < b(4.4) ? 5 : 0),
        y: 4 + 9 * Math.max(0, Math.sin(limitar((t - b(6.8)) / 0.9) * Math.PI * 2)),
      },
    });
    this.matheus.colocar(360, 1130 + Math.sin(t * 1.4) * 3, 1.25);
  },

  // ---------------------------------------------------------------- lado B
  desenharNotebook(t) {
    const nb = this.nb;
    nb.colocar(NB.x, NB.y);

    // [batida, página, como entra]
    const roteiro = [[0, this.painel, "corta"], [10.2, this.sino, "corta"], [11.8, this.conversa, "corta"]];
    let atual = 0;
    for (let i = 0; i < roteiro.length; i++) if (t >= b(roteiro[i][0])) atual = i;
    const [inicio, pagina, modo] = roteiro[atual];
    const anterior = atual > 0 ? roteiro[atual - 1][1] : null;
    const troca = progresso(t, b(inicio), modo === "corta" ? 0.12 : b(1), entraSaiExpo);

    // O painel aproxima do sino; o sino e a conversa ficam em zoom (a caixa de entrada à esquerda,
    // com as conversas de teste da equipe, fica fora da tela).
    const vaiAoSino = progresso(t, b(9), b(1), entraSaiCubica);
    const focoDe = (p) => {
      if (p === this.sino) return [2150, 520, 1.75];
      if (p === this.conversa) return [2050, 760, 1.85];
      return [misturar(1536, 2150, vaiAoSino), misturar(864, 520, vaiAoSino), misturar(1, 1.75, vaiAoSino)];
    };
    for (const p of this.paginasNb) p.mostrar(false);
    const desenhar = (p, dx) => {
      const [fx, fy, fz] = focoDe(p);
      p.focar(fx, fy, fz, dx, 0);
      p.mostrar(true);
    };
    if (anterior && modo === "desliza" && troca < 1) desenhar(anterior, -nb.largura * troca);
    desenhar(pagina, modo === "desliza" ? nb.largura * (1 - troca) : 0);
    if (anterior) anterior.el.style.zIndex = "0";
    pagina.el.style.zIndex = "1";

    this.realceAviso(progresso(t, b(10.4), 0.5, saiCubica), progresso(t, b(11.6), 0.25));
    this.realceAnexo(progresso(t, b(12.6), 0.5, saiCubica), progresso(t, b(14), 0.3));

    // Cursor: [batida, página, x, y, clica?] (px da captura)
    const roteiroCursor = [
      [9.0, this.painel, 2250, 520, false], [9.8, this.painel, 2474, 86, true],
      [10.6, this.sino, 2350, 520, false], [11.4, this.sino, 2130, 318, true],
      [12.4, this.conversa, 1900, 1100, false], [13.2, this.conversa, 1530, 802, true], [13.9, this.conversa, 1760, 1000, false],
    ];
    let cursor = null;
    for (let i = 0; i < roteiroCursor.length; i++) {
      const [bt, pag, x, y, clica] = roteiroCursor[i];
      const ant = roteiroCursor[i - 1];
      if (t < b(bt) && ant && ant[1] === pag) {
        const p = progresso(t, b(ant[0]) + 0.1, b(bt) - b(ant[0]) - 0.1, entraSaiCubica);
        const a = pag.paraTela(ant[2], ant[3]);
        const d = pag.paraTela(x, y);
        cursor = { x: misturar(a.x, d.x, p), y: misturar(a.y, d.y, p), clique: 0 };
        break;
      }
      if (t >= b(bt) && (!roteiroCursor[i + 1] || t < b(roteiroCursor[i + 1][0]))) {
        const d = pag.paraTela(x, y);
        cursor = { x: d.x, y: d.y, clique: clica ? limitar((t - b(bt)) / 0.45) : 0 };
      }
    }
    const vis = janela(t, b(8.9), b(14.6), 0.25);
    if (cursor && vis > 0) nb.cursor(cursor.x, cursor.y, vis, cursor.clique);
    else nb.cursor(0, 0, 0);

    // O arquivo baixado: a folha sai do notebook e o nome aparece embaixo.
    const sai = progresso(t, b(13.6), b(1.3), saiExpo);
    this.folhaB.style.display = sai > 0 ? "block" : "none";
    if (sai > 0) {
      const x = misturar(1100, 1330, sai);
      const y = misturar(420, 40, sai) + ruido(4, t * 0.6) * 5;
      const escala = misturar(0.2, 1, sai);
      const giro = misturar(-8, 3, sai) + ruido(6, t * 0.5) * 1.2;
      this.folhaB.style.transform = `translate(${x}px, ${y}px) rotate(${giro}deg) scale(${escala})`;
      this.folhaB.style.opacity = String(limitar(sai * 3));
    }
    const pb = progresso(t, b(14.1), b(0.8), saiVolta);
    this.baixado.style.display = pb > 0 ? "flex" : "none";
    this.baixado.style.opacity = String(limitar(pb));
    this.baixado.style.transform = `translate(${1240}px, ${800 + (1 - pb) * 40}px)`;

    // Ricardo: olha a tela; sorri quando o arquivo chega.
    this.ricardo.posar({
      expressao: t > b(12) ? "feliz" : "neutro",
      piscar: piscada(t, 57),
      respirar: respiracao(t, 3),
      olhar: t > b(13.8) ? { x: 12, y: -4 } : { x: 9, y: 2 },
      cabeca: { rot: -3 + (t > b(13.8) ? 3 : 0) },
      bracoE: { ombro: 10, cotovelo: -6 },
      bracoD: { ombro: 10, cotovelo: -6 },
    });
    this.ricardo.colocar(330, 1150, 1.15);
  },
};

// Cena 9 — Mensagens e relatórios (2:21–2:29, 7,6 s).
// Mosaico rápido com as capturas reais: a conversa de demonstração (prof01, "Orientações para a
// prova de Cálculo II") chega mensagem por mensagem, o relatório de alunos em risco em PDF cai ao
// lado e a mesma lista sai em Excel (as linhas são as do .xlsx baixado na Etapa 2). No fim, os três
// voam para a tela Relatórios da coordenação: "tudo no mesmo lugar".
//
// Batidas (b = 0,633 s; a cena tem 12):
//   b0    card Mensagens entra · b1, b2, b3 as três mensagens aparecem
//   b4    a folha do PDF cai     · b6 a planilha do Excel entra (linhas em cascata)
//   b8.4  a tela Relatórios abre por trás e os três cards voam para dentro dela
//   b10   realce nos botões "Baixar PDF" e "Baixar Excel"
import { CENAS, b } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { criarRecorte, icone } from "../componentes/recorte.js";
import { desenharManchas } from "./cena03.js";
import { entraSaiCubica, entraSaiExpo, limitar, misturar, progresso, saiCubica, saiExpo, saiVolta } from "../util/anima.js";
import { ruido } from "../util/rng.js";

const CENA = CENAS[8];

// Linhas reais de c09-relatorio-risco.xlsx (aba "Alunos em risco"), como o Excel mostra em pt-BR.
const COLUNAS = ["Aluno", "RA", "Turma", "Probab. (%)", "Nível", "Freq. (%)", "Média"];
const LINHAS = [
  ["Vinícius Freitas", "aluno18", "CC-6A", "95,98", "Risco alto", "60,99", "4,43"],
  ["Aline Batista", "aluno23", "CC-6B", "94,42", "Risco alto", "61,43", "4,65"],
  ["Julia Cardoso", "aluno09", "CC-6A", "94,23", "Risco alto", "60,99", "4,83"],
  ["Patrícia Melo", "aluno27", "CC-6B", "93,05", "Risco alto", "62,14", "4,73"],
  ["Igor Macedo", "aluno38", "CC-6B", "92,45", "Risco alto", "62,86", "4,64"],
  ["André Coelho", "aluno32", "CC-6B", "91,95", "Risco alto", "65", "4,82"],
];

// Recorte da conversa em c09-mensagens.png (3072 × 1728) e as três mensagens (y de cima e de baixo).
const CONVERSA = { x: 1247, y: 353, l: 1751, a: 953 };
const BOLHAS = [[622, 949], [977, 1126], [1152, 1303]];

// Tela Relatórios (c09-relatorios.png) na janela do fim, e para onde cada card voa (px da captura).
const JANELA = { x: 210, y: 70, largura: 1500 };
const DESTINOS = { mensagens: [150, 1200], pdf: [1972, 762], excel: [2259, 762] };

function rotulo(nomeIcone, texto) {
  return `<div style="display:inline-flex;align-items:center;gap:16px;padding:12px 26px 12px 20px;border-radius:22px;margin-bottom:18px;background:rgba(14,45,84,.88);border:1px solid rgba(255,255,255,.18)">
    ${icone(nomeIcone, 44, "#fff", 2.2)}<span style="font-size:44px;font-weight:600;white-space:nowrap">${texto}</span></div>`;
}

export default {
  montar(raiz) {
    raiz.innerHTML = `
      <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
      <div data-mancha class="peca" style="width:900px;height:900px;border-radius:50%;background:#1F4E8C;filter:blur(120px);opacity:.55"></div>
      <div data-mancha class="peca" style="width:760px;height:760px;border-radius:50%;background:#16406F;filter:blur(110px);opacity:.6"></div>
      <div data-janela class="peca" style="width:${JANELA.largura}px;border-radius:22px;overflow:hidden;background:#F5F7FA;
           box-shadow:0 50px 90px -40px rgba(3,10,25,.85)"></div>
      <div data-card="mensagens" class="peca" style="width:900px">${rotulo("conversa", "Mensagens")}<div data-corpo></div></div>
      <div data-card="pdf" class="peca" style="width:680px">${rotulo("arquivo", "PDF")}
        <div style="border-radius:10px;overflow:hidden;background:#fff;box-shadow:0 40px 80px -30px rgba(3,10,25,.8)">
          <img src="public/telas/c09-relatorio-risco-pdf.png" alt="" style="display:block;width:680px;height:${Math.round((680 * 1785) / 2525)}px"></div></div>
      <div data-card="excel" class="peca" style="width:860px">${rotulo("planilha", "Excel")}
        <div data-planilha style="border-radius:10px;overflow:hidden;background:#fff;color:#1E2433;box-shadow:0 40px 80px -30px rgba(3,10,25,.8)"></div></div>`;

    this.manchas = [...raiz.querySelectorAll("[data-mancha]")];
    this.cards = Object.fromEntries([...raiz.querySelectorAll("[data-card]")].map((c) => [c.dataset.card, c]));

    // Conversa: recorte da captura com uma capa branca sobre cada mensagem (sai na batida dela).
    const conversa = criarRecorte(this.cards.mensagens.querySelector("[data-corpo]"), "c09-mensagens.png",
      CONVERSA.x, CONVERSA.y, CONVERSA.l, CONVERSA.a, 900, "border-radius:16px;background:#fff;box-shadow:0 40px 80px -30px rgba(3,10,25,.8)");
    // No banco das capturas a conta aluno01 foi renomeada para um colega da equipe, mas a conversa
    // do popular_demo é com a aluna dele, Mariana Alves ("Olá, Mariana!", "Obrigada"). O nome volta
    // a ser o do popular_demo no cabeçalho e no autor da resposta (antes das capas, que ficam por cima).
    conversa.peca(1291, 444, 470, 44, "background:#fff;font-size:24px;line-height:44px;color:#56677F;white-space:nowrap",
      "Mariana Alves · Cálculo Diferencial II");
    conversa.peca(1280, 1003, 240, 42, "background:#F5F7FA;font-size:24px;line-height:42px;font-weight:600;color:#0B2545;white-space:nowrap",
      "Mariana Alves");
    this.capas = BOLHAS.map(([y0, y1]) => conversa.peca(CONVERSA.x, y0 - 8, CONVERSA.l, y1 - y0 + 16, "background:#fff"));

    // Planilha: grade com letras das colunas e números das linhas, com os dados reais.
    const grade = this.cards.excel.querySelector("[data-planilha]");
    const larguras = [190, 98, 88, 118, 128, 100, 82];
    const celula = (conteudo, l, extra = "") =>
      `<div style="flex:none;width:${l}px;padding:0 10px;height:40px;line-height:40px;border-right:1px solid #D9DEE6;white-space:nowrap;overflow:hidden;${extra}">${conteudo}</div>`;
    const linha = (num, conteudos, extra = "") =>
      `<div data-linha style="display:flex;border-bottom:1px solid #D9DEE6;font-size:19px">
        ${celula(num, 44, "text-align:center;background:#EEF1F5;color:#56677F;font-size:17px")}
        ${conteudos.map((c, i) => celula(c, larguras[i], (i >= 3 && i !== 4 ? "text-align:right;" : "") + extra)).join("")}</div>`;
    grade.innerHTML =
      linha("", "ABCDEFG".split(""), "text-align:center;background:#EEF1F5;color:#56677F;font-size:17px") +
      linha("1", COLUNAS, "font-weight:700;background:#EAF0F8") +
      LINHAS.map((l, i) => linha(String(i + 2), l)).join("");
    this.linhasPlanilha = [...grade.querySelectorAll("[data-linha]")].slice(2);

    // Tela Relatórios, com o realce nos botões do card "Alunos em risco de evasão".
    const janela = raiz.querySelector("[data-janela]");
    this.janela = janela;
    const relatorios = criarRecorte(janela, "c09-relatorios.png", 0, 0, 3072, 1728, JANELA.largura);
    this.relatorios = relatorios;
    this.realce = relatorios.peca(1832, 708, 586, 108, "border:10px solid #1F4E8C;border-radius:26px;box-sizing:border-box");

    this.legenda = criarLegenda(raiz, [
      [0.15, CENA.dur - 0.1, "Mensagens com os alunos e relatórios em PDF e Excel, tudo no mesmo lugar."],
    ]);
  },

  desenhar(t) {
    desenharManchas(this.manchas, t + CENA.inicio);

    // Ida para a tela Relatórios: os cards encolhem e voam para o lugar deles na tela.
    const junta = progresso(t, b(8.4), b(1.2), entraSaiExpo);
    const pj = progresso(t, b(8.2), b(1.2), saiExpo);
    this.janela.style.display = pj > 0 ? "block" : "none";
    this.janela.style.opacity = String(pj);
    const ej = misturar(0.86, 1, pj);
    this.janela.style.transform = `translate(${JANELA.x + (JANELA.largura * (1 - ej)) / 2}px, ${JANELA.y + 60 * (1 - pj)}px) scale(${ej})`;

    // Posição de repouso de cada card (x, y, giro) e o instante em que entra.
    const cards = [
      { nome: "mensagens", x: 70, y: 110, giro: -2, entra: 0, de: [-700, 60] },
      { nome: "pdf", x: 1110, y: 40, giro: 4, entra: b(4), de: [500, -500] },
      { nome: "excel", x: 960, y: 500, giro: -3, entra: b(6), de: [600, 400] },
    ];
    for (const c of cards) {
      const el = this.cards[c.nome];
      const p = progresso(t, c.entra, b(1.1), saiVolta);
      if (p <= 0) { el.style.display = "none"; continue; }
      el.style.display = "block";
      const flutua = ruido(c.x, t * 0.4) * 6;
      let x = c.x + c.de[0] * (1 - p);
      let y = c.y + c.de[1] * (1 - p) + flutua;
      let giro = c.giro * p + ruido(c.y, t * 0.3) * 0.8;
      let escala = 1;
      // A conversa chega grande e no centro (para dar para ler as mensagens) e encolhe para o
      // lugar dela quando a folha do PDF cai.
      if (c.nome === "mensagens") {
        const foco = 1 - progresso(t, b(3.5), b(1.1), entraSaiCubica);
        x = misturar(x, 300 + c.de[0] * (1 - p), foco);
        y = misturar(y, 60 + c.de[1] * (1 - p), foco);
        escala = misturar(1, 1.45, foco);
      }
      if (junta > 0) {
        // Ponto de destino na tela (px do palco) = janela + ponto da captura na escala da janela.
        const [dx, dy] = DESTINOS[c.nome];
        const alvo = { x: JANELA.x + dx * this.relatorios.escala, y: JANELA.y + dy * this.relatorios.escala };
        x = misturar(x, alvo.x, junta);
        y = misturar(y, alvo.y, junta);
        giro = misturar(giro, 0, junta);
        escala = misturar(escala, 0.04, junta);
      }
      el.style.transform = `translate(${x}px, ${y}px) rotate(${giro}deg) scale(${escala})`;
      el.style.transformOrigin = "0 0";
      el.style.opacity = String(limitar(p * 2) * (1 - progresso(t, b(8.8), b(0.7))));
    }
    // Mais recente na frente.
    this.cards.excel.style.zIndex = "3";
    this.cards.pdf.style.zIndex = "2";

    // Mensagens chegando, uma por batida.
    this.capas.forEach((capa, i) => {
      const p = progresso(t, b(1 + i), 0.35, saiCubica);
      capa.style.opacity = String(1 - p);
    });

    // Linhas da planilha em cascata.
    this.linhasPlanilha.forEach((l, i) => {
      const p = progresso(t, b(6.4) + i * 0.07, 0.3, saiCubica);
      l.style.opacity = String(p);
      l.style.transform = `translateX(${(1 - p) * 24}px)`;
    });

    // Realce dos botões PDF e Excel na tela Relatórios.
    const pr = progresso(t, b(10), 0.4, saiVolta);
    this.realce.style.opacity = String(limitar(pr * 1.5));
    this.realce.style.transform = `scale(${misturar(1.15, 1, entraSaiCubica(limitar(pr)))})`;

    this.legenda(t);
  },
};

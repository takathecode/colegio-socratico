// Cena 11 — Segurança (2:29–2:36, 7,6 s).
// Três cartões, um por compasso, cada um com o ícone e um recorte da tela real:
//   1. Senha forte (b0): "Alterar minha senha" — a senha é digitada e a lista de regras vai marcando
//      (a mesma lista ao vivo do portal: 10 a 128 caracteres, maiúscula, minúscula, número, especial).
//   2. Bloqueio contra invasão (b4): 5 senhas erradas seguidas, o cadeado fecha e aparece o aviso
//      real "Acesso bloqueado temporariamente" (aluno40, capturado na Etapa 2).
//   3. Registro de cada ação (b8): "Últimas ações nas contas" da Secretaria, linha por linha.
//      Os IPs da captura são de verdade (da rede da equipe), então ficam escondidos.
import { CENAS, b } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { criarRecorte, icone } from "../componentes/recorte.js";
import { desenharManchas } from "./cena03.js";
import { limitar, misturar, progresso, saiCubica, saiExpo, saiVolta } from "../util/anima.js";

const CENA = CENAS[10];
const LARGURA_CARTAO = 560;
const LARGURA_TELA = 496; // recorte dentro do cartão

// Cartões: título, ícone, batida em que acendem e o recorte da captura (px da captura).
const CARTOES = [
  { titulo: "Senha forte", icone: "chave", acende: 0, imagem: "c10-alterar-senha.png", r: [1736, 900, 860, 828] },
  { titulo: "Bloqueio contra invasão", icone: "cadeadoAberto", acende: 4, imagem: "c10-login-bloqueado.png", r: [1720, 380, 891, 720] },
  { titulo: "Registro de cada ação", icone: "historico", acende: 8, imagem: "c10-secretaria-auditoria.png", r: [540, 1100, 1160, 628] },
];

// Cartão 1: campos "Nova senha" e "Confirmar nova senha" (y do centro) e as bolinhas da lista.
const CAMPOS = [1004, 1204];
const REGRAS_Y = [1401, 1453, 1505, 1557, 1610, 1662];
// Cartão 3: as 4 linhas da auditoria (y de cima, y de baixo) e onde começa o IP em cada uma.
const ACOES = [[1245, 1330, 776], [1363, 1448, 811], [1481, 1566, 776], [1600, 1685, 776]];

export default {
  montar(raiz) {
    raiz.innerHTML = `
      <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
      <div data-mancha class="peca" style="width:900px;height:900px;border-radius:50%;background:#1F4E8C;filter:blur(120px);opacity:.55"></div>
      <div data-mancha class="peca" style="width:760px;height:760px;border-radius:50%;background:#16406F;filter:blur(110px);opacity:.6"></div>`;
    this.manchas = [...raiz.querySelectorAll("[data-mancha]")];

    this.cartoes = CARTOES.map((c, i) => {
      const el = document.createElement("div");
      el.className = "vidro peca";
      el.style.cssText += `;width:${LARGURA_CARTAO}px;padding:30px 32px 32px`;
      el.innerHTML = `
        <div style="display:flex;align-items:center;gap:22px;height:104px">
          <div data-icone style="position:relative;flex:none;width:96px;height:96px;border-radius:50%;background:rgba(255,255,255,.14);
               display:flex;align-items:center;justify-content:center">${icone(c.icone, 52, "#fff", 2.2)}</div>
          <div style="font-size:42px;font-weight:700;line-height:1.08">${c.titulo}</div>
        </div>
        <div data-tela style="margin-top:24px"></div>`;
      raiz.appendChild(el);
      const [x, y, l, a] = c.r;
      const tela = criarRecorte(el.querySelector("[data-tela]"), c.imagem, x, y, l, a, LARGURA_TELA,
        "border-radius:16px;background:#fff;box-shadow:0 30px 60px -30px rgba(3,10,25,.7)");
      return { ...c, el, tela, icone: el.querySelector("[data-icone]") };
    });

    // ---- Cartão 1: pontinhos da senha nos dois campos e as marcas verdes da lista ----
    const [c1, c2, c3] = this.cartoes;
    this.pontos = CAMPOS.map((y) =>
      c1.tela.peca(1843, y - 22, 700, 44, "font-size:52px;line-height:44px;letter-spacing:6px;color:#0B2545;overflow:hidden;white-space:nowrap"));
    this.marcas = REGRAS_Y.map((y) =>
      c1.tela.peca(1784, y - 17, 34, 34, "border-radius:50%;background:#fff",
        `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#15803D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/><path d="m8.5 12.5 2.5 2.5 5-5.5"/></svg>`));

    // ---- Cartão 2: 5 tentativas erradas (bolinhas) e o aviso vermelho, que entra depois ----
    // As bolinhas ficam na capa branca do aviso (somem junto quando o aviso aparece).
    this.capaAviso = c2.tela.peca(1740, 395, 860, 290, "background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px");
    this.capaAviso.innerHTML = `
      <div style="font-size:44px;font-weight:600;color:#56677F">Senha errada</div>
      <div data-bolinhas style="display:flex;gap:26px">${Array.from({ length: 5 }, () =>
        `<span style="width:56px;height:56px;border-radius:50%;background:#E5E9F0"></span>`).join("")}</div>`;
    this.bolinhas = [...this.capaAviso.querySelector("[data-bolinhas]").children];
    // Cadeado fechado por cima do aberto (troca na batida do bloqueio).
    this.fechado = document.createElement("div");
    this.fechado.style.cssText = "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#C62828";
    this.fechado.innerHTML = icone("cadeado", 52, "#fff", 2.2);
    c2.icone.appendChild(this.fechado);

    // ---- Cartão 3: as ações entram uma a uma; os IPs ficam escondidos ----
    for (const [, y1, xIp] of ACOES) {
      c3.tela.peca(xIp - 6, y1 - 46, 420, 40, "background:#fff;color:#56677F;font-size:24px;line-height:40px;padding-left:6px",
        "IP oculto no vídeo");
    }
    this.capasAcoes = ACOES.map(([y0, y1]) => c3.tela.peca(560, y0, 1140, y1 - y0, "background:#fff"));

    this.legenda = criarLegenda(raiz, [
      [0.15, CENA.dur - 0.1, "Com senha forte, bloqueio contra invasão\ne o registro de cada ação da secretaria."],
    ]);
  },

  desenhar(t) {
    desenharManchas(this.manchas, t + CENA.inicio);

    // Cartões: entram em cascata no começo (todos visíveis), e o da vez fica aceso e um pouco maior.
    this.cartoes.forEach((c, i) => {
      const entra = progresso(t, i * 0.12, b(1.2), saiExpo);
      const aceso = progresso(t, b(c.acende) - 0.1, 0.35, saiCubica);
      const proximo = CARTOES[i + 1] ? progresso(t, b(CARTOES[i + 1].acende) - 0.1, 0.35, saiCubica) : 0;
      const destaque = aceso * (1 - proximo);
      const x = 80 + i * (LARGURA_CARTAO + 40);
      const y = 110 + (1 - entra) * 140 - 16 * destaque;
      const escala = 1 + 0.03 * destaque;
      c.el.style.transform = `translate(${x}px, ${y}px) scale(${escala})`;
      c.el.style.transformOrigin = "50% 50%";
      c.el.style.opacity = String(entra * (0.5 + 0.5 * Math.max(aceso, i === 0 ? 1 : 0) * (0.75 + 0.25 * destaque)));
      c.el.style.background = `rgba(255,255,255,${0.1 + 0.08 * destaque})`;
    });

    // ---- 1. Senha forte: digita (16 caracteres) e cada regra marca no seu caractere ----
    const total = 16;
    const digitados = Math.floor(limitar((t - b(0.8)) / b(2.2)) * total);
    const confirmados = Math.floor(limitar((t - b(2.4)) / b(1)) * total);
    this.pontos[0].textContent = "•".repeat(digitados);
    this.pontos[1].textContent = "•".repeat(confirmados);
    // Em que caractere cada regra fica cumprida (senha do tipo "Estudo!Forte2026").
    const cumpre = [10, 1, 2, 13, 7, total + 1];
    this.marcas.forEach((m, i) => {
      const ok = i < 5 ? digitados >= cumpre[i] : confirmados >= total;
      m.style.display = ok ? "block" : "none";
    });

    // ---- 2. Bloqueio: as 5 tentativas acendem em vermelho, o cadeado fecha e o aviso aparece ----
    this.bolinhas.forEach((bola, i) => {
      const p = progresso(t, b(4.4) + i * 0.16, 0.12);
      bola.style.background = p > 0 ? "#C62828" : "#E5E9F0";
      bola.style.transform = `scale(${1 + 0.4 * Math.sin(p * Math.PI)})`;
    });
    const tranca = progresso(t, b(6), 0.3, saiVolta);
    this.fechado.style.opacity = String(limitar(tranca * 2));
    this.fechado.style.transform = `scale(${misturar(1.4, 1, limitar(tranca))})`;
    const treme = t > b(6) && t < b(6) + 0.35 ? Math.sin((t - b(6)) * 60) * 6 * (1 - (t - b(6)) / 0.35) : 0;
    this.cartoes[1].tela.el.style.transform = `translateX(${treme}px)`;
    this.capaAviso.style.opacity = String(1 - progresso(t, b(6), 0.3, saiCubica));

    // ---- 3. Registro: uma ação por meia batida ----
    this.capasAcoes.forEach((capa, i) => {
      capa.style.opacity = String(1 - progresso(t, b(8.6 + i * 0.6), 0.3, saiCubica));
    });

    this.legenda(t);
  },
};

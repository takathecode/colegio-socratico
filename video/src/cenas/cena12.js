// Cena 12 — Esqueci minha senha (2:36–2:49, 12,7 s).
// O Matheus tenta entrar no portal pelo celular e não lembra a senha. Capturas reais do fluxo
// (conta aluno14, Etapa 8): login → "Esqueci minha senha" com a matrícula → e-mail mascarado →
// "Verifique seu e-mail" (link de 10 minutos) → caixa de entrada genérica com o e-mail real
// "[Instituto Socrático] Criar nova senha" → nova senha com a lista de regras marcando → "Senha
// alterada" no login (sem entrar sozinho). À direita, os passos vão sendo marcados.
//
// Batidas (b = 0,633 s; a cena tem 20):
//   b0    celular sobe no login; o Matheus coça a cabeça ("?")  · b2.4 toque em "Esqueci minha senha"
//   b3    matrícula · b4.6 "Continuar" · b5.1 e-mail mascarado (realce) · b7.2 "Enviar link"
//   b7.7  "Verifique seu e-mail" (realce no prazo de 10 minutos)
//   b9.8  caixa de entrada: o e-mail chega (b10.3) · b11.3 abre · b12.6 "Criar nova senha"
//   b13.1 nova senha sendo digitada · b14.8 lista toda marcada · b16.4 "Salvar nova senha"
//   b17   "Senha alterada. Entre no portal com a nova senha." · b17.6 o Matheus sorri
import { CENAS, b } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { criarAtor } from "../componentes/ator.js";
import { criarCelular, criarRealce } from "../componentes/aparelhos.js";
import { desenharManchas } from "./cena03.js";
import { MATHEUS } from "../personagens/elenco.js";
import { piscada, poseCelular, respiracao } from "../personagens/rig.js";
import { entraSaiCubica, entraSaiExpo, janela, limitar, misturar, progresso, saiCubica, saiExpo, saiVolta } from "../util/anima.js";
import { ruido } from "../util/rng.js";

const CENA = CENAS[11];
const CEL = { x: 730, y: 40, largura: 430 };
const L = 1170; // largura das capturas do celular (390 px em 3×)

// Passos à direita (as ideias da locução) e a batida em que cada um começa.
const PASSOS = [
  { texto: "Matrícula", inicio: 3 },
  { texto: "E-mail cadastrado", inicio: 5.1 },
  { texto: "Link de 10 minutos", inicio: 7.7 },
  { texto: "Senha nova", inicio: 13.1 },
];
const FIM_PASSOS = 17.2;

// Caixa de entrada genérica (sem marca de nenhum serviço de e-mail), no tamanho de uma captura
// do celular (1170 × 2532). Só o e-mail do sistema tem texto; as outras linhas são só traços.
function caixaDeEntrada() {
  const traco = (l, cor = "#E5E9F0") => `<div style="height:30px;width:${l}px;border-radius:15px;background:${cor}"></div>`;
  const vazia = (y, larguras) => `
    <div style="position:absolute;left:0;top:${y}px;width:1170px;height:250px;border-bottom:3px solid #EEF1F5;display:flex;gap:40px;padding:50px 60px">
      <div style="flex:none;width:120px;height:120px;border-radius:50%;background:#E5E9F0"></div>
      <div style="display:flex;flex-direction:column;gap:26px;padding-top:6px">${larguras.map((l) => traco(l)).join("")}</div>
    </div>`;
  return `
    <div style="position:absolute;inset:0;background:#fff;font-family:var(--fonte-ui);color:#0B2545">
      <div style="position:absolute;left:0;top:0;width:1170px;height:150px;background:#F5F7FA"></div>
      <div style="position:absolute;left:60px;top:190px;font-size:96px;font-weight:700;letter-spacing:-0.02em">Caixa de entrada</div>
      <div style="position:absolute;left:60px;top:340px;width:1050px;height:130px;border-radius:65px;background:#F1F4F8;
           display:flex;align-items:center;padding:0 50px;gap:30px;font-size:48px;color:#7A889C">
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#7A889C" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        Pesquisar</div>
      <div data-caixa-lista style="position:absolute;left:0;top:540px;width:1170px;height:1992px;overflow:hidden">
        <div data-antigas style="position:absolute;left:0;top:0;width:1170px">
          ${vazia(0, [420, 640, 560])}${vazia(250, [360, 700, 500])}${vazia(500, [480, 600, 620])}
          ${vazia(750, [400, 680, 540])}${vazia(1000, [440, 620, 580])}${vazia(1250, [380, 660, 520])}
        </div>
        <div data-nova style="position:absolute;left:0;top:0;width:1170px;height:300px;background:#EAF0F8;border-bottom:3px solid #DCE5F1;
             display:flex;gap:40px;padding:48px 60px">
          <div style="flex:none;width:130px;height:130px;border-radius:50%;background:#0B2545;display:flex;align-items:center;justify-content:center">
            <img src="public/img/socrates.png" alt="" style="width:84px;height:110px;object-fit:contain"></div>
          <div style="min-width:0;flex:1">
            <div style="display:flex;justify-content:space-between;align-items:baseline">
              <span style="font-size:50px;font-weight:700">Instituto Socrático</span>
              <span style="font-size:42px;font-weight:600;color:#1F4E8C">agora</span></div>
            <div style="font-size:46px;font-weight:600;margin-top:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">[Instituto Socrático] Criar nova senha</div>
            <div style="font-size:42px;color:#56677F;margin-top:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Olá, Matheus. Recebemos um pedido para criar uma nova senha</div>
          </div>
          <div style="position:absolute;left:22px;top:136px;width:24px;height:24px;border-radius:50%;background:#1F4E8C"></div>
        </div>
      </div>
    </div>`;
}

export default {
  montar(raiz) {
    raiz.innerHTML = `
      <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
      <div data-mancha class="peca" style="width:900px;height:900px;border-radius:50%;background:#1F4E8C;filter:blur(120px);opacity:.55"></div>
      <div data-mancha class="peca" style="width:760px;height:760px;border-radius:50%;background:#16406F;filter:blur(110px);opacity:.6"></div>
      <div data-matheus></div>
      <div data-duvida class="peca" style="width:150px;height:150px;border-radius:50%;background:#fff;color:#1F4E8C;
           display:flex;align-items:center;justify-content:center;font:700 104px var(--fonte-destaque);box-shadow:0 20px 40px -20px rgba(3,10,25,.7)">?</div>
      <svg data-vibra class="peca" width="560" height="980" style="overflow:visible">
        ${[0, 1].map((k) => `<g data-onda="${k}" fill="none" stroke="#8FB0DA" stroke-width="10" stroke-linecap="round">
          <path d="M -30 380 Q -60 450 -30 520"/><path d="M -62 350 Q -104 450 -62 550"/>
          <path d="M 470 380 Q 500 450 470 520"/><path d="M 502 350 Q 544 450 502 550"/></g>`).join("")}
      </svg>
      <div data-celular></div>
      <div data-lista class="peca" style="width:640px"></div>
      <div data-sucesso class="vidro peca" style="width:640px;padding:24px 32px;font-size:40px;font-weight:600;line-height:1.3">
        Senha alterada. Entre no portal com a nova senha.</div>`;
    this.manchas = [...raiz.querySelectorAll("[data-mancha]")];
    this.duvida = raiz.querySelector("[data-duvida]");
    this.vibra = raiz.querySelector("[data-vibra]");
    this.ondas = [...raiz.querySelectorAll("[data-onda]")];
    this.sucesso = raiz.querySelector("[data-sucesso]");
    this.matheus = criarAtor(raiz.querySelector("[data-matheus]"), MATHEUS);

    const cel = criarCelular(raiz.querySelector("[data-celular]"), CEL.largura);
    this.cel = cel;
    this.login = cel.pagina(L, 2532, "c11-celular-login.png");
    this.esqueci = cel.pagina(L, 2532, "c11-celular-esqueci.png");
    this.confirmar = cel.pagina(L, 2532, "c11-celular-confirmar.png");
    this.enviada = cel.pagina(L, 2532, "c11-celular-enviada.png");
    this.caixa = cel.pagina(L, 2532);
    this.caixa.el.innerHTML += caixaDeEntrada();
    this.email = cel.pagina(L, 2532, "c11-email.png");
    this.parcial = cel.pagina(L, 2532, "c11-celular-nova-senha-parcial.png");
    this.completa = cel.pagina(L, 3165, "c11-celular-nova-senha-pagina.png");
    this.fim = cel.pagina(L, 2532, "c11-celular-sucesso.png");
    this.paginas = [this.login, this.esqueci, this.confirmar, this.enviada, this.caixa, this.email, this.parcial, this.completa, this.fim];
    this.novoEmail = this.caixa.el.querySelector("[data-nova]");
    this.antigas = this.caixa.el.querySelector("[data-antigas]");

    this.realceEmail = criarRealce(this.confirmar, 73, 1082, 1023, 232, 30, 10);
    this.realcePrazo = criarRealce(this.enviada, 73, 1190, 1023, 507, 30, 10);
    this.realceRegras = criarRealce(this.completa, 73, 1765, 1024, 752, 30, 10);
    this.realceSucesso = criarRealce(this.fim, 73, 481, 1023, 196, 30, 10);

    // Passos à direita (mesmo desenho da lista da cena 6).
    const lista = raiz.querySelector("[data-lista]");
    this.lista = lista;
    this.passos = PASSOS.map((passo) => {
      const linha = document.createElement("div");
      linha.style.cssText = "position:relative;height:104px;display:flex;align-items:center;gap:24px;padding:0 28px;border-radius:24px;margin-bottom:14px";
      linha.innerHTML = `
        <span data-marca style="flex:none;width:52px;height:52px;border-radius:50%;border:4px solid rgba(255,255,255,.45);display:flex;align-items:center;justify-content:center">
          <svg data-check width="30" height="30" viewBox="0 0 30 30"><path d="M6 15 L12.5 21.5 L24 9" fill="none" stroke="#1F4E8C" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
        <span data-texto style="font-size:46px;font-weight:600;white-space:nowrap">${passo.texto}</span>`;
      lista.appendChild(linha);
      return { ...passo, linha, marca: linha.querySelector("[data-marca]"), check: linha.querySelector("[data-check]"), texto: linha.querySelector("[data-texto]") };
    });

    this.legenda = criarLegenda(raiz, [
      [0.15, b(9.6), "E o aluno que esqueceu a senha? Temos solução também."],
      [b(9.8), CENA.dur - 0.1, "Ele pede o link pelo e-mail e cria uma senha nova em instantes."],
    ]);
  },

  desenhar(t) {
    desenharManchas(this.manchas, t + CENA.inicio);
    const cel = this.cel;

    // ---------- Celular: sobe no começo e vibra quando o e-mail chega ----------
    const entra = progresso(t, 0, b(1.4), saiExpo);
    const vibrando = t > b(9.8) && t < b(10.9);
    const tremor = vibrando ? Math.sin(t * 70) * 3.2 : 0;
    cel.colocar(CEL.x + tremor * 2, CEL.y + (1 - entra) * 260, 1, 1, tremor);
    this.vibra.style.transform = `translate(${CEL.x - 10}px, ${CEL.y - 20}px)`;
    this.ondas.forEach((o, k) => {
      const fase = (t * 2.4 + k * 0.5) % 1;
      o.style.opacity = String(vibrando ? (1 - fase) * 0.9 : 0);
      o.setAttribute("transform", `scale(${1 + fase * 0.12})`);
      o.style.transformOrigin = "220px 450px";
    });

    // ---------- Página na tela: [batida, página, como entra] ----------
    const roteiro = [
      [0, this.login, "corta"], [2.9, this.esqueci, "desliza"], [5.1, this.confirmar, "desliza"],
      [7.7, this.enviada, "desliza"], [9.8, this.caixa, "sobe"], [11.8, this.email, "desliza"],
      [13.1, this.parcial, "desliza"], [14.8, this.completa, "corta"], [17, this.fim, "desliza"],
    ];
    let atual = 0;
    for (let i = 0; i < roteiro.length; i++) if (t >= b(roteiro[i][0])) atual = i;
    const [inicioAtual, paginaAtual, modo] = roteiro[atual];
    const anterior = atual > 0 ? roteiro[atual - 1][1] : null;
    const troca = progresso(t, b(inicioAtual), modo === "corta" ? 0.12 : b(1), entraSaiExpo);
    const W = cel.largura;
    const H = cel.altura;

    // Foco (x, y, zoom) de cada página: o texto do celular fica pequeno no projetor, então aproxima.
    const X = 470;
    const focoDe = (pagina) => {
      if (pagina === this.login) return [X, 1300, 1.2];
      if (pagina === this.esqueci) return [X, 1250, 1.2];
      if (pagina === this.confirmar) return [X, 1200, 1.25];
      if (pagina === this.enviada) return [X, 1250, 1.2];
      if (pagina === this.email) return [X, 800, 1.2];
      if (pagina === this.parcial) return [X, 1750, 1.2];
      if (pagina === this.completa) return [X, misturar(2000, 2350, progresso(t, b(15.8), b(0.6), entraSaiCubica)), 1.2];
      if (pagina === this.fim) return [X, 1000, 1.2];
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
    if (anterior) anterior.el.style.zIndex = "0";
    paginaAtual.el.style.zIndex = "1";

    // Caixa de entrada: o e-mail novo desce no topo e empurra as outras linhas.
    const chega = progresso(t, b(10.3), 0.5, saiVolta);
    this.novoEmail.style.transform = `translateY(${(chega - 1) * 300}px)`;
    this.antigas.style.transform = `translateY(${300 * limitar(chega)}px)`;

    // Realces
    this.realceEmail(progresso(t, b(5.7), 0.5, saiCubica), progresso(t, b(7), 0.25));
    this.realcePrazo(progresso(t, b(8.3), 0.5, saiCubica), progresso(t, b(9.6), 0.25));
    this.realceRegras(progresso(t, b(15), 0.5, saiCubica), progresso(t, b(15.8), 0.25));
    this.realceSucesso(progresso(t, b(17.6), 0.5, saiCubica), 0);

    // Toques (posição na captura da página que está na tela)
    const toques = [
      [2.4, this.login, 914, 1553], [4.6, this.esqueci, 585, 1599], [7.2, this.confirmar, 585, 1461],
      [11.3, this.caixa, 585, 690], [12.6, this.email, 377, 813], [16.4, this.completa, 586, 2652],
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
    // Não lembra a senha: sobrancelha franzida e coça a cabeça; sorri no fim.
    const coca = janela(t, b(0.6), b(2.6), 0.35, saiCubica);
    const alegre = t > b(17.6);
    const levanta = progresso(t, b(0.4), b(1), saiVolta);
    this.matheus.posar({
      ...poseCelular(),
      bracoE: { ombro: misturar(10, 150, coca), cotovelo: misturar(-6, -130 + 10 * Math.sin(t * 18), coca) },
      bracoD: { ombro: misturar(10, -6, levanta), cotovelo: misturar(-6, -96, levanta) },
      celular: true,
      expressao: alegre ? "feliz" : "neutro",
      piscar: piscada(t, 83),
      respirar: respiracao(t, 7),
      olhar: { x: 6, y: 9 },
      cabeca: {
        rot: -4 + ruido(17, t * 0.5) * 3 + 5 * coca,
        y: 4 + 9 * Math.max(0, Math.sin(limitar((t - b(17.8)) / 0.9) * Math.PI * 2)),
      },
      sobrancelha: -12 * coca,
    });
    this.matheus.colocar(360, 1130 + Math.sin(t * 1.4) * 3, 1.25);
    const pd = janela(t, b(0.8), b(2.8), 0.3, saiVolta);
    this.duvida.style.display = pd > 0 ? "flex" : "none";
    this.duvida.style.opacity = String(limitar(pd));
    this.duvida.style.transform = `translate(${470}px, ${150 - 20 * pd}px) scale(${misturar(0.4, 1, pd)}) rotate(${ruido(3, t) * 6}deg)`;

    // ---------- Passos à direita ----------
    const pl = progresso(t, b(2.6), b(1), saiExpo);
    this.lista.style.display = pl > 0 ? "block" : "none";
    this.lista.style.opacity = String(pl);
    this.lista.style.transform = `translate(${1230 + (1 - pl) * 120}px, 230px)`;
    this.passos.forEach((it, i) => {
      const prox = PASSOS[i + 1]?.inicio ?? FIM_PASSOS;
      const ativo = t >= b(it.inicio) && t < b(prox);
      const feito = t >= b(prox);
      const pa = janela(t, b(it.inicio), b(prox), 0.3);
      it.linha.style.background = `rgba(63,114,184,${0.9 * pa})`;
      it.texto.style.opacity = String(ativo || feito ? 1 : 0.55);
      const pc = progresso(t, b(prox) - 0.05, 0.35, saiVolta);
      it.marca.style.background = feito ? "#fff" : "transparent";
      it.marca.style.borderColor = feito || ativo ? "#fff" : "rgba(255,255,255,.45)";
      it.check.style.transform = `scale(${feito ? pc : 0})`;
      it.check.style.transformOrigin = "15px 15px";
    });

    // A mensagem de sucesso, grande, embaixo dos passos.
    const ps = progresso(t, b(17.6), 0.5, saiExpo);
    this.sucesso.style.display = ps > 0 ? "block" : "none";
    this.sucesso.style.opacity = String(ps);
    this.sucesso.style.transform = `translate(${1230 + (1 - ps) * 80}px, 730px)`;

    this.legenda(t);
  },
};

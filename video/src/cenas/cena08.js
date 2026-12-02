// Cena 8 — Videochamada (1:58–2:20). O destaque do vídeo.
// Continua da cena 7: a Marta (coordenação) clicou em "Chamar professor" e a tela Videochamadas
// abriu com o Prof. Ricardo e o assunto já preenchidos. Ela clica em "Chamar agora", a sala abre
// com a mensagem verde do sistema e a prévia da câmera dela, e o convite voa até a sala dos
// professores. No Painel do Ricardo o sino passa de 2 para 3 e a janela "Marta Oliveira está te
// chamando" aparece com Recusar e Atender. Ele atende, a tela se divide nas duas câmeras e os dois
// conversam (balões com o desempenho do Matheus em Cálculo II e o "vamos conversar com ele"). Ela
// clica em "Encerrar para os dois" e o histórico mostra a chamada como Atendida.
//
// Interface = capturas reais (c08-coord-nova-chamada, c08-coord-pre-sala, c08-coord-sala,
// c08-coord-historico, c08-prof-chamando-janela e o Painel do professor, c04-professor-painel).
// A janela de convite é a captura recortada (c08-prof-chamando-janela.png) por cima do Painel com
// o mesmo fundo escurecido que o portal usa (marinho a 40%). Os vídeos de câmera da captura são
// a câmera falsa do Chrome (verde), então no lugar deles entram os personagens.
// Números do balão: linha "Cálculo Diferencial II" do perfil do Matheus (c07-perfil-matheus-pagina:
// média 5,2, frequência 68%, Em risco) e os limites do selo (média 6, frequência 75%).
//
// Batidas (b = 0,633 s; a cena tem 36):
//   b0  Nova chamada preenchida · b1 realce nos campos · b2.4 cursor · b3.7 "Chamar agora"
//   b4.3 a sala abre · b5 realce na mensagem verde · b5.8 o convite sai · b6.6 a câmera vai ao Ricardo
//   b8.8 sino 3 · b9 a janela aparece · b9.4 zoom · b10.5 ele sorri · b12.5 "Atender"
//   b13.2 a tela se divide · b14.6 "Conectado" · b16 balão da Marta (gráfico) · b22 balão do Ricardo
//   b25.2 "Combinado!" · b26.5 cursor · b28.6 "Encerrar para os dois" · b29.4 volta ao histórico
//   b31 realce na chamada · b31.6 selo "Atendida"
import { CENAS, b } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { criarAtor } from "../componentes/ator.js";
import { criarNotebook, criarRealce } from "../componentes/aparelhos.js";
import { desenharManchas } from "./cena03.js";
import { MARTA, RICARDO } from "../personagens/elenco.js";
import { piscada, respiracao } from "../personagens/rig.js";
import { ruido } from "../util/rng.js";
import { entraSaiCubica, entraSaiExpo, janela, limitar, misturar, progresso, saiCubica, saiExpo, saiVolta } from "../util/anima.js";

const CENA = CENAS[7];
const T_FUNDO = CENAS[2].dur + CENAS[3].dur + CENAS[4].dur + CENAS[5].dur + CENAS[6].dur;

// Mundo: a sala da Marta (x 0 a 1920) e, à direita, a sala dos professores (x 1920 a 3840).
const NB_MARTA = { x: 70, y: 96, largura: 1180 };
const NB_RICARDO = { x: 1920 + 640, y: 96, largura: 1180 };

// Tela dividida (palco)
const PAINEL = { y: 100, l: 880, a: 600, xE: 60, xD: 980 };
const BOTOES = { x: 674, y: 808, escala: 0.72, cx: 561, cy: 1596, l: 794, a: 104 }; // recorte "Sair / Encerrar"

const ICONES = {
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
  video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  tela: '<path d="m9 10 3-3 3 3"/><path d="M12 13V7"/><rect width="20" height="14" x="2" y="3" rx="2"/><path d="M12 17v4"/><path d="M8 21h8"/>',
  cheia: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  fone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
};
const icone = (nome, tam, cor = "#fff", traco = 2) =>
  `<svg width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="${traco}" stroke-linecap="round" stroke-linejoin="round">${ICONES[nome]}</svg>`;

// Fala: formato de boca (0, 1, 2) enquanto o personagem fala, mudando umas 8 vezes por segundo.
function fala(t, inicio, fim, semente) {
  if (t < inicio || t > fim) return 0;
  const v = ruido(semente, t * 8);
  return v > 0.25 ? 2 : v > -0.35 ? 1 : 0;
}

// Pedaço de uma captura (px da captura) como fundo de uma peça da página.
function recorte(pagina, imagem, cl, ca, x, y, l, a, estilo = "") {
  return pagina.peca(x, y, l, a,
    `background:url(public/telas/${imagem}) ${-x}px ${-y}px / ${cl}px ${ca}px no-repeat;${estilo}`);
}

// Cursor solto no palco (o do notebook fica preso à tela dele).
function criarCursor(pai) {
  const c = document.createElement("div");
  c.className = "peca";
  c.style.zIndex = "40";
  c.innerHTML = `
    <div data-anel style="position:absolute;left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;border:5px solid #fff"></div>
    <svg width="44" height="56" viewBox="0 0 22 28" style="position:absolute;left:-4px;top:-3px;overflow:visible">
      <path d="M2 2 L2 22 L7.5 17 L11 25.5 L14.5 24 L11 16 L18.5 16 Z" fill="#fff" stroke="#0B2545" stroke-width="2" stroke-linejoin="round"/></svg>`;
  pai.appendChild(c);
  const anel = c.querySelector("[data-anel]");
  return (x, y, visivel, clique = 0) => {
    c.style.display = visivel > 0 ? "block" : "none";
    c.style.opacity = String(visivel);
    const aperta = Math.sin(Math.min(1, clique * 2.5) * Math.PI);
    c.style.transform = `translate(${x}px, ${y}px) scale(${1 - 0.15 * aperta})`;
    anel.style.opacity = String(clique > 0 && clique < 1 ? 1 - clique : 0);
    anel.style.transform = `scale(${0.4 + clique * 1.4})`;
  };
}

export default {
  montar(raiz) {
    const balao = (lado) => `position:absolute;background:#fff;color:#0B2545;border-radius:30px;box-shadow:0 24px 40px -22px rgba(3,10,25,.6);
      transform-origin:${lado === "e" ? "0% 100%" : "100% 100%"}`;
    const rabo = (lado) => `<div style="position:absolute;bottom:-18px;${lado === "e" ? "left:40px" : "right:40px"};width:0;height:0;
      border-left:20px solid transparent;border-right:20px solid transparent;border-top:24px solid #fff"></div>`;
    const barra = (rotulo, valor, minimo, pct, pctMin) => `
      <div style="margin-top:18px">
        <div style="display:flex;justify-content:space-between;align-items:baseline;font-size:29px">
          <span>${rotulo} <b style="font-size:34px">${valor}</b></span><span style="color:#56677F;font-size:26px">mínimo ${minimo}</span></div>
        <div style="position:relative;height:22px;border-radius:11px;background:#EAF0F8;margin-top:10px">
          <div data-barra data-pct="${pct}" style="position:absolute;left:0;top:0;height:22px;border-radius:11px;background:#C62828;width:0"></div>
          <div style="position:absolute;left:${pctMin}%;top:-7px;width:5px;height:36px;border-radius:3px;background:#0B2545"></div>
        </div>
      </div>`;

    raiz.innerHTML = `
      <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
      <div data-mancha class="peca" style="width:900px;height:900px;border-radius:50%;background:#1F4E8C;filter:blur(120px);opacity:.55"></div>
      <div data-mancha class="peca" style="width:760px;height:760px;border-radius:50%;background:#16406F;filter:blur(110px);opacity:.6"></div>
      <div data-mundo class="peca" style="width:3840px;height:1080px">
        <!-- Parede entre as duas salas -->
        <div style="position:absolute;left:1850px;top:-200px;width:140px;height:1060px;background:#0A2244;box-shadow:inset -14px 0 0 #081C38"></div>
        <!-- Encosto da cadeira da Marta -->
        <div style="position:absolute;left:1375px;top:520px;width:330px;height:420px;border-radius:40px;background:#3B4A63;box-shadow:inset 0 -18px 0 #2E3A50"></div>
        <div data-marta></div>
        <div data-ricardo></div>
        <div data-nb-marta></div>
        <div data-nb-ricardo></div>
        <div style="position:absolute;left:-600px;top:846px;width:5000px;height:36px;border-radius:10px;background:#C8D3E2;box-shadow:inset 0 -9px 0 #9FB0C8"></div>
        <div style="position:absolute;left:-600px;top:880px;width:5000px;height:400px;background:#7F93AF"></div>
      </div>

      <!-- Convite voando de uma sala para a outra -->
      <div data-convite class="vidro peca" style="padding:20px 30px;display:flex;align-items:center;gap:18px;white-space:nowrap">
        <div style="width:64px;height:64px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center">${icone("video", 36, "#1F4E8C", 2.2)}</div>
        <span style="font-size:40px;font-weight:600">Convite de videochamada</span>
      </div>

      <!-- Tela dividida -->
      <div data-dividida class="peca" style="width:1920px;height:1080px">
        <div data-escuro style="position:absolute;inset:0;background:#0B2545"></div>
        <div data-conectado class="peca" style="padding:12px 30px;border-radius:40px;background:#fff;color:#0B2545;display:flex;align-items:center;gap:14px;font-size:32px;font-weight:600;white-space:nowrap">
          <span style="width:18px;height:18px;border-radius:50%;background:#16A34A"></span>Conectado</div>
        <div data-painel="e" class="peca" style="width:${PAINEL.l}px;height:${PAINEL.a}px;border-radius:30px;overflow:hidden;background:#D3DCE8;box-shadow:0 30px 60px -28px rgba(3,10,25,.8)">
          <div style="position:absolute;left:520px;top:70px;width:260px;height:180px;border-radius:10px;background:#B9C6D8;box-shadow:inset 0 0 0 12px #A3B3C9"></div>
          <div style="position:absolute;left:0;top:470px;width:880px;height:130px;background:#C2CDDC"></div>
          <div data-ator></div>
          <div data-nome style="position:absolute;left:24px;bottom:24px;padding:8px 20px;border-radius:14px;background:rgba(11,37,69,.72);color:#fff;font-size:30px;font-weight:600">Marta Oliveira</div>
          <div data-balao="grafico" style="${balao("e")};left:392px;top:40px;width:468px;padding:26px 30px 30px">
            <div style="font-size:36px;font-weight:700;line-height:1.15">Matheus Correia</div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:6px">
              <span style="font-size:27px;color:#56677F">Cálculo Diferencial II</span>
            </div>
            ${barra("Média", "5,2", "6", 52, 60)}
            ${barra("Frequência", "68%", "75%", 68, 75)}
            <div data-selo style="display:inline-flex;align-items:center;gap:10px;margin-top:20px;padding:6px 18px;border-radius:12px;background:#FEF2F2;color:#C62828;font-size:29px;font-weight:600">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#C62828" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>Em risco</div>
            <div style="position:absolute;left:-24px;bottom:70px;width:0;height:0;border-top:18px solid transparent;border-bottom:18px solid transparent;border-right:26px solid #fff"></div>
          </div>
          <div data-balao="combinado" style="${balao("e")};left:440px;top:120px;padding:22px 34px;font-size:44px;font-weight:700;white-space:nowrap">Combinado!${rabo("e")}</div>
        </div>
        <div data-painel="d" class="peca" style="width:${PAINEL.l}px;height:${PAINEL.a}px;border-radius:30px;overflow:hidden;background:#DCE3EC;box-shadow:0 30px 60px -28px rgba(3,10,25,.8)">
          <div style="position:absolute;left:70px;top:60px;width:360px;height:220px;border-radius:12px;background:#F5F7FA;box-shadow:inset 0 0 0 10px #B9C6D8"></div>
          <div style="position:absolute;left:0;top:470px;width:880px;height:130px;background:#C8D2DF"></div>
          <div data-ator></div>
          <div data-nome style="position:absolute;left:24px;bottom:24px;padding:8px 20px;border-radius:14px;background:rgba(11,37,69,.72);color:#fff;font-size:30px;font-weight:600">Prof. Ricardo Almeida</div>
          <div data-balao="conversar" style="${balao("d")};left:30px;top:96px;width:450px;padding:24px 32px;font-size:44px;font-weight:700;line-height:1.15">Vamos conversar com ele.${rabo("d")}</div>
        </div>
        <div data-controles class="peca" style="display:flex;gap:16px">
          ${["mic", "video", "tela", "cheia"].map((n) => `<div style="width:68px;height:68px;border-radius:50%;background:#1F4E8C;display:flex;align-items:center;justify-content:center">${icone(n, 32)}</div>`).join("")}
        </div>
        <div data-sair class="peca" style="width:${BOTOES.l * BOTOES.escala}px;height:${BOTOES.a * BOTOES.escala}px;border-radius:14px;
          background:url(public/telas/c08-coord-sala.png) ${-BOTOES.cx * BOTOES.escala}px ${-BOTOES.cy * BOTOES.escala}px / ${3072 * BOTOES.escala}px ${1728 * BOTOES.escala}px no-repeat"></div>
      </div>

      <!-- Selo "Atendida" grande, no fim -->
      <div data-atendida class="vidro peca" style="width:600px;padding:28px 34px">
        <div style="display:flex;align-items:center;gap:20px">
          <div style="flex:none;width:76px;height:76px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center">${icone("fone", 40, "#1F4E8C", 2.2)}</div>
          <span style="font-size:50px;font-weight:700">Atendida</span>
        </div>
        <div style="font-size:31px;line-height:1.35;color:rgba(255,255,255,.88);margin-top:14px">Prof. Ricardo Almeida · menos de 1 min · Matheus Correia em risco de evasão</div>
      </div>`;

    this.manchas = [...raiz.querySelectorAll("[data-mancha]")];
    this.mundo = raiz.querySelector("[data-mundo]");
    this.marta = criarAtor(raiz.querySelector("[data-marta]"), MARTA);
    this.ricardo = criarAtor(raiz.querySelector("[data-ricardo]"), RICARDO);
    this.convite = raiz.querySelector("[data-convite]");
    this.atendida = raiz.querySelector("[data-atendida]");

    // ---------- Notebook da Marta: Nova chamada → sala (pré-sala) → histórico ----------
    const nbM = criarNotebook(raiz.querySelector("[data-nb-marta]"), NB_MARTA.largura);
    this.nbM = nbM;
    this.nova = nbM.pagina(3072, 1728, "c08-coord-nova-chamada.png");
    this.sala = nbM.pagina(3072, 1728, "c08-coord-pre-sala.png");
    this.hist = nbM.pagina(3072, 1728, "c08-coord-historico.png");
    this.realceProfessor = criarRealce(this.nova, 553, 580, 745, 95, 16, 8);
    this.realceAssunto = criarRealce(this.nova, 553, 757, 745, 97, 16, 8);
    this.realceMensagem = criarRealce(this.sala, 519, 194, 2527, 89, 16, 8);
    this.realceLinha = criarRealce(this.hist, 1410, 488, 1602, 84, 16, 8);
    // Prévia da câmera da Marta no lugar da câmera falsa (verde) da captura.
    const previa = this.sala.peca(561, 571, 1772, 996, "border-radius:25px;overflow:hidden;background:#D3DCE8");
    previa.innerHTML = `<div style="position:absolute;left:1050px;top:120px;width:520px;height:360px;border-radius:16px;background:#B9C6D8;box-shadow:inset 0 0 0 22px #A3B3C9"></div>
      <div style="position:absolute;left:0;top:780px;width:1772px;height:216px;background:#C2CDDC"></div>`;
    this.previaMarta = criarAtor(previa, MARTA);
    for (const cx of [1395, 1499]) recorte(this.sala, "c08-coord-pre-sala.png", 3072, 1728, cx - 44, 1455, 88, 88, "border-radius:50%");

    // ---------- Notebook do Ricardo: Painel + janela "está te chamando" ----------
    const nbR = criarNotebook(raiz.querySelector("[data-nb-ricardo]"), NB_RICARDO.largura);
    this.nbR = nbR;
    this.painel = nbR.pagina(3072, 1728, "c04-professor-painel.png");
    this.sino = this.painel.peca(2478, 52, 32, 32,
      "border-radius:50%;background:#E7000B;color:#fff;font-family:var(--fonte-ui);font-size:22px;font-weight:700;line-height:32px;text-align:center;transform-origin:50% 50%", "3");
    this.anelSino = this.painel.peca(2430, 50, 80, 80, "border-radius:50%;border:5px solid #1F4E8C;transform-origin:50% 50%");
    this.fundoJanela = this.painel.peca(0, 0, 3072, 1728, "background:rgba(11,37,69,.4)");
    this.janela = this.painel.peca(1152, 504, 768, 720, "border-radius:30px;overflow:hidden;transform-origin:50% 50%;box-shadow:0 40px 80px -30px rgba(3,10,25,.6)",
      '<img src="public/telas/c08-prof-chamando-janela.png" alt="" style="width:768px;height:720px;display:block">');

    // ---------- Tela dividida ----------
    this.dividida = raiz.querySelector("[data-dividida]");
    this.escuro = raiz.querySelector("[data-escuro]");
    this.conectado = raiz.querySelector("[data-conectado]");
    this.painelE = raiz.querySelector('[data-painel="e"]');
    this.painelD = raiz.querySelector('[data-painel="d"]');
    this.camMarta = criarAtor(this.painelE.querySelector("[data-ator]"), MARTA);
    this.camRicardo = criarAtor(this.painelD.querySelector("[data-ator]"), RICARDO);
    this.balaoGrafico = raiz.querySelector('[data-balao="grafico"]');
    this.balaoCombinado = raiz.querySelector('[data-balao="combinado"]');
    this.balaoConversar = raiz.querySelector('[data-balao="conversar"]');
    this.barras = [...raiz.querySelectorAll("[data-barra]")];
    this.selo = raiz.querySelector("[data-selo]");
    this.controles = raiz.querySelector("[data-controles]");
    this.sair = raiz.querySelector("[data-sair]");
    this.cursor = criarCursor(this.dividida);

    this.legenda = criarLegenda(raiz, [
      [0.15, b(3.3), "Viu um aluno em risco?"],
      [b(3.5), b(9.5), "A coordenação chama o professor por vídeo, direto no portal."],
      [b(9.7), b(18), "Ele atende de qualquer tela, sem instalar nada,"],
      [b(18.2), CENA.dur - 0.1, "e os dois combinam juntos como ajudar o aluno."],
    ]);
  },

  desenhar(t) {
    desenharManchas(this.manchas, t + T_FUNDO);

    // ---------- Câmera do mundo: sala da Marta → sala do Ricardo → (depois da chamada) Marta ----------
    const vai = progresso(t, b(6.6), b(1.6), entraSaiExpo);
    const volta = t >= b(29.4) ? 1 : 0; // volta escondida atrás da tela dividida
    const pan = vai * (1 - volta);
    const z = 1.0185 * misturar(1, 1.03, progresso(t, 0, b(6), entraSaiCubica) * (1 - vai)) *
      misturar(1, 1.03, progresso(t, b(8), b(5), entraSaiCubica) * (1 - volta)) *
      (volta ? misturar(1, 1.03, progresso(t, b(29.4), b(6), entraSaiCubica)) : 1);
    const cx = 960 + 1920 * pan;
    const mx = 960 - cx * z;
    const my = 540 - 540 * z;
    this.mundo.style.transform = `translate(${mx}px, ${my}px) scale(${z})`;
    const noPalco = (wx, wy) => ({ x: mx + wx * z, y: my + wy * z });
    this.nbM.colocar(NB_MARTA.x, NB_MARTA.y);
    this.nbR.colocar(NB_RICARDO.x, NB_RICARDO.y);

    // ---------- Notebook da Marta ----------
    const naSala = progresso(t, b(4.3), 0.3);
    const noHist = t >= b(29.4);
    this.nova.mostrar(naSala < 1 && !noHist);
    this.sala.mostrar(naSala > 0 && !noHist);
    this.sala.el.style.opacity = String(naSala);
    this.hist.mostrar(noHist);
    // Foco na Nova chamada: tela inteira → formulário
    const pf = progresso(t, b(0.3), b(1.3), entraSaiCubica);
    this.nova.focar(misturar(1536, 1000, pf), misturar(864, 720, pf), misturar(1, 1.75, pf));
    this.realceProfessor(progresso(t, b(1), 0.5, saiCubica), progresso(t, b(3.2), 0.3));
    this.realceAssunto(progresso(t, b(1.6), 0.5, saiCubica), progresso(t, b(3.2), 0.3));
    // Sala: começa olhando a mensagem e a prévia, depois chega perto da mensagem verde
    const ps = progresso(t, b(4.8), b(1.4), entraSaiCubica);
    this.sala.focar(misturar(1300, 1150, ps), misturar(800, 640, ps), misturar(1.2, 1.4, ps));
    this.realceMensagem(progresso(t, b(5.1), 0.5, saiCubica));
    // Histórico: primeira linha (a chamada de agora)
    const ph = progresso(t, b(29.8), b(1.5), entraSaiCubica);
    this.hist.focar(misturar(1700, 2150, ph), misturar(800, 560, ph), misturar(1.05, 1.8, ph));
    this.realceLinha(progresso(t, b(31), 0.5, saiCubica));

    // Cursor até "Chamar agora"
    const curM = janela(t, b(2.4), b(4.4), 0.25);
    if (curM > 0) {
      const de = this.nova.paraTela(1500, 1250);
      const ate = this.nova.paraTela(960, 935);
      const pm = progresso(t, b(2.4), b(1.2), entraSaiCubica);
      this.nbM.cursor(misturar(de.x, ate.x, pm), misturar(de.y, ate.y, pm), curM, limitar((t - b(3.7)) / 0.45));
    } else this.nbM.cursor(0, 0, 0);

    // Prévia da câmera da Marta (dentro da sala)
    this.previaMarta.posar({
      expressao: "feliz", piscar: piscada(t, 83), respirar: respiracao(t, 4),
      olhar: { x: 0, y: 2 }, bracoE: { ombro: -14, cotovelo: -70 }, bracoD: { ombro: -14, cotovelo: -70 },
    });
    this.previaMarta.colocar(760, 1560, 2.3);

    // ---------- Marta na mesa ----------
    const segueConvite = janela(t, b(5.8), b(7.5), 0.3);
    const fimFeliz = progresso(t, b(31.6), 0.4, saiVolta);
    this.marta.posar({
      expressao: "feliz",
      piscar: piscada(t, 81),
      respirar: respiracao(t, 5),
      cabeca: { y: -4 - 6 * Math.sin(Math.PI * fimFeliz), rot: misturar(0, 5, segueConvite) },
      olhar: { x: misturar(-10, 10, segueConvite), y: misturar(6, -4, segueConvite) },
      bracoE: { ombro: -14, cotovelo: -70 },
      bracoD: { ombro: -14, cotovelo: -70 },
    });
    this.marta.colocar(1540, 1150, 1.12);

    // ---------- Ricardo na sala dos professores ----------
    const susto = janela(t, b(9.1), b(11), 0.25);
    const mao = janela(t, b(11.4), b(13.4), 0.4);
    this.ricardo.posar({
      expressao: t > b(10.5) ? "feliz" : "neutro",
      piscar: piscada(t, 51),
      respirar: respiracao(t, 2),
      sobrancelha: -10 * susto,
      cabeca: { rot: -3, y: -6 * susto },
      olhar: { x: 9, y: misturar(6, -2, susto) },
      bracoE: { ombro: 10, cotovelo: -6 },
      bracoD: { ombro: misturar(10, 72, mao), cotovelo: misturar(-6, -24, mao) },
    });
    this.ricardo.colocar(1920 + 330, 1150, 1.15);

    // Painel do Ricardo: sino 2 → 3, janela de convite, zoom, cursor em "Atender"
    const pz = progresso(t, b(9.4), b(1.2), entraSaiCubica);
    this.painel.focar(misturar(1536, 1536, pz), misturar(864, 864, pz), misturar(1, 1.8, pz));
    const psino = progresso(t, b(8.8), 0.35, saiVolta);
    this.sino.style.display = psino > 0 ? "block" : "none";
    this.sino.style.transform = `scale(${psino})`;
    const anel = progresso(t, b(8.8), 0.9);
    this.anelSino.style.display = anel > 0 && anel < 1 ? "block" : "none";
    this.anelSino.style.opacity = String(1 - anel);
    this.anelSino.style.transform = `scale(${0.5 + anel * 1.2})`;
    const pj = progresso(t, b(9), 0.35, saiExpo);
    this.fundoJanela.style.opacity = String(pj);
    this.fundoJanela.style.display = pj > 0 ? "block" : "none";
    this.janela.style.display = pj > 0 ? "block" : "none";
    this.janela.style.opacity = String(limitar(pj * 3));
    this.janela.style.transform = `scale(${misturar(1.08, 1, progresso(t, b(9), 0.4, saiVolta))})`;
    const curR = janela(t, b(10.8), b(13.6), 0.25);
    if (curR > 0) {
      const de = this.painel.paraTela(2050, 1350);
      const ate = this.painel.paraTela(1703, 1020);
      const pm = progresso(t, b(10.8), b(1.5), entraSaiCubica);
      this.nbR.cursor(misturar(de.x, ate.x, pm), misturar(de.y, ate.y, pm), curR, limitar((t - b(12.5)) / 0.45));
    } else this.nbR.cursor(0, 0, 0);

    // ---------- Convite voando ----------
    const pc = progresso(t, b(5.8), b(2.8), entraSaiCubica);
    const vc = janela(t, b(5.8), b(8.7), 0.3);
    this.convite.style.display = vc > 0 ? "flex" : "none";
    if (vc > 0) {
      const msg = this.sala.paraTela(1500, 1000);
      const de = noPalco(NB_MARTA.x + 22 + msg.x, NB_MARTA.y + 22 + msg.y);
      const sinoTela = this.painel.paraTela(2493, 68);
      const ate = noPalco(NB_RICARDO.x + 22 + sinoTela.x, NB_RICARDO.y + 22 + sinoTela.y);
      const x = misturar(de.x, ate.x, pc);
      const y = misturar(de.y, ate.y, pc) - Math.sin(pc * Math.PI) * 160;
      const s = misturar(1, 0.35, progresso(t, b(7.6), b(1.1), entraSaiCubica));
      this.convite.style.opacity = String(vc);
      this.convite.style.transform = `translate(${x}px, ${y}px) scale(${s}) translate(-50%, -50%)`;
    }

    // ---------- Tela dividida ----------
    const abre = progresso(t, b(13.2), b(1.4), entraSaiExpo);
    const fecha = progresso(t, b(29.2), b(1.2), entraSaiExpo);
    const div = abre * (1 - fecha);
    this.dividida.style.display = div > 0 ? "block" : "none";
    if (div > 0) {
      this.escuro.style.opacity = String(div);
      const enc = misturar(1, 0.85, fecha);
      this.painelE.style.transform = `translate(${misturar(-PAINEL.l - 80, PAINEL.xE, abre) + (480 - PAINEL.xE) * fecha * 0.2}px, ${PAINEL.y + 40 * fecha}px) scale(${enc})`;
      this.painelD.style.transform = `translate(${misturar(1920 + 80, PAINEL.xD, abre) - 60 * fecha}px, ${PAINEL.y + 40 * fecha}px) scale(${enc})`;
      this.painelE.style.opacity = this.painelD.style.opacity = String(1 - fecha);
      const pcn = progresso(t, b(14.6), 0.4, saiVolta);
      this.conectado.style.opacity = String(limitar(pcn) * (1 - fecha));
      this.conectado.style.transform = `translate(960px, 26px) translate(-50%, 0) scale(${pcn})`;
      const pctl = progresso(t, b(15), 0.5, saiCubica);
      this.controles.style.opacity = String(pctl * (1 - fecha));
      this.controles.style.transform = `translate(${960 - 164}px, ${722 + (1 - pctl) * 30}px)`;
      const psr = progresso(t, b(15.3), 0.5, saiCubica);
      this.sair.style.opacity = String(psr * (1 - fecha));
      this.sair.style.transform = `translate(${BOTOES.x}px, ${BOTOES.y + (1 - psr) * 30}px)`;

      // Balões
      const pop = (el, entra, sai) => {
        const p = progresso(t, entra, 0.45, saiVolta);
        const q = progresso(t, sai - 0.3, 0.3);
        el.style.display = p > 0 && q < 1 ? "block" : "none";
        el.style.opacity = String(limitar(p * 2) * (1 - q));
        el.style.transform = `scale(${misturar(0.6, 1, p) * misturar(1, 0.9, q)})`;
      };
      pop(this.balaoGrafico, b(16), b(22.4));
      pop(this.balaoConversar, b(21.8), b(28.6));
      pop(this.balaoCombinado, b(24.8), b(28.8));
      this.barras.forEach((el, i) => {
        const p = progresso(t, b(17 + i * 0.8), b(1.4), saiCubica);
        el.style.width = `${Number(el.dataset.pct) * p}%`;
      });
      const pse = progresso(t, b(18.9), 0.4, saiVolta);
      this.selo.style.opacity = String(limitar(pse * 2));
      this.selo.style.transform = `scale(${misturar(0.6, 1, pse)})`;

      // Personagens nas câmeras: quem fala mexe a boca e gesticula; quem ouve concorda com a cabeça.
      const bocaM = Math.max(fala(t, b(16.2), b(21.2), 11), fala(t, b(25), b(26.4), 12));
      const bocaR = fala(t, b(22), b(24.6), 21);
      const gestoM = janela(t, b(16.4), b(20.8), 0.4);
      const gestoR = janela(t, b(22), b(24.6), 0.4);
      const ouveR = janela(t, b(17), b(21), 0.4) * Math.sin(t * 5.5);
      const ouveM = janela(t, b(22.4), b(24.6), 0.4) * Math.sin(t * 5.5 + 1);
      this.camMarta.posar({
        expressao: t > b(21.5) ? "feliz" : "neutro",
        boca: bocaM, piscar: piscada(t, 84), respirar: respiracao(t, 6),
        cabeca: { rot: 3 * ouveM, y: 4 * Math.abs(ouveM) },
        olhar: { x: 3, y: 0 },
        bracoE: { ombro: 10, cotovelo: -6 },
        bracoD: { ombro: misturar(10, 48, gestoM), cotovelo: misturar(-6, -70 + 10 * Math.sin(t * 4), gestoM) },
      });
      this.camMarta.colocar(225, 1090, 1.5);
      this.camRicardo.posar({
        expressao: t > b(22) ? "feliz" : "neutro",
        boca: bocaR, piscar: piscada(t, 53), respirar: respiracao(t, 3),
        cabeca: { rot: -2 + 3 * ouveR, y: 4 * Math.abs(ouveR) },
        olhar: { x: -3, y: 0 },
        bracoE: { ombro: misturar(10, 48, gestoR), cotovelo: misturar(-6, -70 + 10 * Math.sin(t * 4), gestoR) },
        bracoD: { ombro: 10, cotovelo: -6 },
      });
      this.camRicardo.colocar(630, 1090, 1.5);

      // Cursor até "Encerrar para os dois" (recorte: o botão vai de x 937 a 1355 da captura)
      const curD = janela(t, b(26.5), b(29.6), 0.25);
      const alvo = { x: BOTOES.x + (1146 - BOTOES.cx) * BOTOES.escala, y: BOTOES.y + (1648 - BOTOES.cy) * BOTOES.escala };
      const pm = progresso(t, b(26.5), b(1.6), entraSaiCubica);
      this.cursor(misturar(1500, alvo.x, pm), misturar(980, alvo.y, pm), curD * (1 - fecha), limitar((t - b(28.6)) / 0.45));
    }

    // ---------- Selo "Atendida" ----------
    const pa = progresso(t, b(31.6), 0.6, saiVolta);
    this.atendida.style.display = pa > 0 ? "block" : "none";
    this.atendida.style.opacity = String(limitar(pa * 2));
    this.atendida.style.transform = `translate(${1250 + (1 - pa) * 80}px, 70px)`;

    this.legenda(t);
  },
};

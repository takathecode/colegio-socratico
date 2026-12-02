// Cena 5 — Chamada e notas (0:55–1:15).
// Continua o mergulho da cena 4 no card do professor: a câmera sai de dentro da tela e mostra o
// Prof. Ricardo ao lado do notebook. Na Chamada da Cinemática ele liga o reconhecimento facial: o
// Guilherme aparece na câmera, o contorno marca o rosto, a comparação com o cadastro dá 97% e ele
// fica Presente; o Felippe é marcado à mão e a chamada é salva. Depois, em Lançar notas, ele
// digita três notas, clica em "Salvar notas", e os avisos "Nota publicada" saem para os alunos.
//
// Tudo o que aparece na tela é a captura real (c05-*.png); por cima só vai o que muda com a ação
// (botões marcados, rótulos, números do resumo, notas digitadas e as mensagens verdes do Django),
// com os textos do próprio sistema (static/js/reconhecimento.js, apps/professor/views.py e
// apps/alertas/regras.py).
//
// Batidas (b = 0,633 s; c = 4 batidas):
//   b0   a câmera sai da tela (mergulho da cena 4 ao contrário)  · b2.2 clique em Iniciar reconhecimento
//   b2.6 a câmera liga e o Guilherme aparece                       · b3.2 zoom na câmera e na comparação
//   b4.5 contorno no rosto · b5 webcam · b5.5 cadastro · b6 97%   · b7.5 a lista da chamada
//   b8.7 Guilherme presente · b10.2 Felippe (manual)              · b11.6 Salvar chamada · b12 mensagem verde
//   b13.5 Lançar notas · b15 zoom nos campos · b15.6–b19 três notas digitadas · b20.5 Salvar notas
//   b21 mensagem verde · b23.5 o aviso sai do notebook · b25 três avisos, um por aluno · b30.5 saem
import { CENAS, b } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { criarAtor } from "../componentes/ator.js";
import { criarNotebook, criarPrincipal, criarRealce } from "../componentes/aparelhos.js";
import { desenharManchas } from "./cena03.js";
import { FELIPPE, GUILHERME, RICARDO } from "../personagens/elenco.js";
import { piscada, poseDigitando, respiracao } from "../personagens/rig.js";
import { entraSaiCubica, entraSaiExpo, janela, limitar, misturar, progresso, saiCubica, saiExpo, saiVolta } from "../util/anima.js";

const CENA = CENAS[4];
const T_FUNDO = CENAS[2].dur + CENAS[3].dur; // as manchas continuam de onde a cena 4 parou

// Notebook no palco
const NB = { x: 640, y: 96, largura: 1180 };
const TELA = { x: NB.x + 22, y: NB.y + 22 }; // canto da tela no palco
const CAMERA = { x: 561, y: 742, l: 1207, a: 906 }; // caixa preta "Câmera desligada" (px da captura)

// Notas digitadas: [linha, texto digitado, texto depois de salvar, batida do 1º caractere]
const NOTAS = [
  { y: 874, digitado: "7,5", salvo: "7,50", inicio: 15.6 },
  { y: 996, digitado: "8", salvo: "8,00", inicio: 16.9 },
  { y: 1118, digitado: "6,5", salvo: "6,50", inicio: 17.9 },
];
const CAMPO = { x: 2816, l: 189, a: 78 };

// Alunos avisados (os três que receberam nota). Avatar com as iniciais, como no portal.
const AVISADOS = [
  { nome: "Beatriz Souza", iniciais: "BS" },
  { nome: "Bruno Monteiro", iniciais: "BM" },
  { nome: "Camila Nunes", iniciais: "CN" },
];

const UI = "font-family:var(--fonte-ui);";
const RA = `${UI}font-size:22px;color:#56677F;line-height:42px;background:#fff`;

export default {
  montar(raiz) {
    raiz.innerHTML = `
      <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
      <div data-mancha class="peca" style="width:900px;height:900px;border-radius:50%;background:#1F4E8C;filter:blur(120px);opacity:.55"></div>
      <div data-mancha class="peca" style="width:760px;height:760px;border-radius:50%;background:#16406F;filter:blur(110px);opacity:.6"></div>
      <div data-camera class="peca" style="width:1920px;height:1080px">
        <div data-ricardo></div>
        <div data-nb></div>
        <!-- Mesa (na frente do Ricardo, embaixo do notebook) -->
        <div style="position:absolute;left:-1400px;top:846px;width:4800px;height:36px;border-radius:10px;background:#C8D3E2;box-shadow:inset 0 -9px 0 #9FB0C8"></div>
        <div style="position:absolute;left:-1400px;top:880px;width:4800px;height:400px;background:#7F93AF"></div>
      </div>
      <div data-chip class="vidro peca" style="width:430px;padding:30px 36px">
        <div style="display:flex;align-items:baseline;gap:16px">
          <span style="font-size:96px;font-weight:700;letter-spacing:-0.03em;line-height:1">97%</span>
          <span style="font-size:40px;font-weight:600">confiança</span>
        </div>
        <div style="font-size:30px;line-height:1.3;color:rgba(255,255,255,.82);margin-top:14px">Presença só com 95% ou mais</div>
      </div>
      <div data-salvo class="vidro peca" style="width:560px;padding:30px 36px;display:flex;gap:22px;align-items:flex-start">
        <svg width="64" height="64" viewBox="0 0 64 64" style="flex:none"><circle cx="32" cy="32" r="30" fill="#fff"/>
          <path d="M18 33 L28 43 L46 23" fill="none" stroke="#1F4E8C" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <div data-texto style="font-size:38px;font-weight:600;line-height:1.25"></div>
      </div>
      <div data-avisos></div>`;
    this.manchas = [...raiz.querySelectorAll("[data-mancha]")];
    this.camera = raiz.querySelector("[data-camera]");
    this.chip = raiz.querySelector("[data-chip]");
    this.salvo = raiz.querySelector("[data-salvo]");
    this.salvoTexto = raiz.querySelector("[data-salvo] [data-texto]");
    this.ricardo = criarAtor(raiz.querySelector("[data-ricardo]"), RICARDO);

    const nb = criarNotebook(raiz.querySelector("[data-nb]"), NB.largura);
    this.nb = nb;

    // ---------- Página 1: Chamada da Cinemática (página inteira, 3072 × 2702) ----------
    const chamada = nb.pagina(3072, 2702, "c05-chamada-cinematica-pagina.png");
    const pc = criarPrincipal(chamada, "c05-chamada-cinematica-pagina.png", 3072, 2702);
    this.chamada = chamada;
    this.pc = pc;

    // Câmera ligada: parede clarinha e o Guilherme (cartunizado) de frente.
    this.webcam = pc.peca(CAMERA.x, CAMERA.y, CAMERA.l, CAMERA.a,
      "border-radius:19px;overflow:hidden;background:linear-gradient(#D5DFEC,#B9C8DC)",
      `<div style="position:absolute;left:80px;top:90px;width:300px;height:380px;border-radius:12px;background:#E5ECF5;box-shadow:inset 0 0 0 14px #C8D3E2"></div>
       <div style="position:absolute;left:0;right:0;top:640px;height:14px;background:#A9BAD0"></div>
       <div data-ator></div>
       <svg data-contorno width="${CAMERA.l}" height="${CAMERA.a}" style="position:absolute;left:0;top:0;overflow:visible"></svg>`);
    this.guilherme = criarAtor(this.webcam.querySelector("[data-ator]"), GUILHERME);
    const contorno = this.webcam.querySelector("[data-contorno]");
    contorno.innerHTML = `<g data-cantos fill="none" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">
      ${[[-1, -1], [1, -1], [1, 1], [-1, 1]]
        .map(([sx, sy]) => `<path d="M ${sx * 230} ${sy * 160} L ${sx * 230} ${sy * 230} L ${sx * 160} ${sy * 230}"/>`)
        .join("")}</g>`;
    this.cantos = contorno.querySelector("[data-cantos]");

    // Texto de estado embaixo da câmera ("Pronto para iniciar." na captura).
    this.estado = pc.peca(552, 1668, 700, 48, `${UI}font-size:25px;color:#0B2545;background:#fff;line-height:48px;padding-left:9px`);

    // Comparação com a turma: foto da webcam, confiança e foto do cadastro.
    const miniatura = (x, fundo) => {
      const m = pc.peca(x, 840, 224, 223, `border-radius:18px;overflow:hidden;background:${fundo}`);
      const ator = criarAtor(m, GUILHERME);
      ator.colocar(112, 118 + 517 * 0.62, 0.62);
      return { el: m, ator };
    };
    this.miniWebcam = miniatura(2074, "linear-gradient(#D5DFEC,#B9C8DC)");
    this.miniCadastro = miniatura(2507, "#EAF0F8");
    this.confianca = pc.peca(2330, 950, 145, 60, `${UI}background:#fff;color:#15803D;font-size:34px;font-weight:700;text-align:center;line-height:60px`, "97%");
    this.nomeCadastro = pc.peca(2440, 1070, 360, 40, `${UI}background:#fff;color:#56677F;font-size:23px;text-align:center;line-height:40px`, "Guilherme Araujo");
    // Ranking dos candidatos (lista que o reconhecimento.js monta embaixo da comparação).
    this.ranking = [["Guilherme Araujo", 97, "#16A34A"], ["Felippe Gomes", 38, "#1F4E8C"]].map(([nome, v, cor], i) => {
      const linha = pc.peca(1834, 1196 + i * 74, 1090, 60, `${UI}display:flex;align-items:center;gap:16px;font-size:20px;color:#0B2545`,
        `<span style="width:51px;height:51px;border-radius:50%;background:#EAF0F8;color:#1F4E8C;font-weight:600;display:flex;align-items:center;justify-content:center">${nome.split(" ").map((p) => p[0]).join("")}</span>
         <span style="flex:1"><span style="display:block">${nome}</span>
           <span style="display:block;height:8px;border-radius:4px;background:#E5E9F0;margin-top:6px"><span style="display:block;height:8px;border-radius:4px;width:${v}%;background:${cor}"></span></span></span>
         <span style="width:70px;text-align:right;font-weight:600">${v}%</span>`);
      return linha;
    });

    // Lista da chamada: botões ainda não marcados por cima dos verdes da captura.
    const naoMarcado = (y) =>
      pc.peca(2614, y, 220, 76, `${UI}background:#fff;border:2px solid #E5E9F0;border-radius:14px 0 0 14px;color:#56677F;font-size:25px;
        display:flex;align-items:center;justify-content:center;gap:10px`, "✓&nbsp;Presente");
    this.botaoFelippe = naoMarcado(2276);
    this.botaoGuilherme = naoMarcado(2402);
    this.raFelippe = pc.peca(1240, 2314, 900, 42, RA, "RA taka01");
    this.raGuilherme = pc.peca(1240, 2440, 1100, 42, RA, "RA Guilherme01");
    // Resumo: Presentes e A marcar mudam com cada marcação.
    const numero = (x, fundo, cor) => pc.peca(x, 2066, 150, 60, `${UI}background:${fundo};color:${cor};font-size:38px;font-weight:600;text-align:center;line-height:60px`);
    this.presentes = numero(572, "#F0FDF4", "#15803D");
    this.aMarcar = numero(953, "#F5F7FA", "#56677F");
    this.realceLinha = criarRealce({ el: pc.dentro }, 1232, 2392, 1782, 104, 16, 7);

    // ---------- Página 2: Lançar notas (montagem: 4 alunos + o rodapé com "Salvar notas") ----------
    // A lista real tem 21 alunos; aqui ficam os quatro primeiros e, logo abaixo, o rodapé do
    // cartão recortado da captura da página inteira (assim a linha "daniel gomes", um cadastro
    // de teste, não aparece).
    const notas = nb.pagina(3072, 1728, "c05-notas.png");
    const pn = criarPrincipal(notas, "c05-notas.png", 3072, 1728);
    pn.peca(500, 1218, 2572, 168, "overflow:hidden",
      `<img src="public/telas/c05-notas-pagina.png" alt="" style="position:absolute;left:-500px;top:-3292px;width:3072px">`);
    pn.peca(500, 1386, 2572, 400, "background:#F5F7FA");
    this.notas = notas;
    this.pn = pn;
    this.campos = NOTAS.map((n) => {
      const campo = pn.peca(CAMPO.x, n.y, CAMPO.l, CAMPO.a,
        `${UI}border-radius:13px;font-size:26px;color:#0B2545;display:flex;align-items:center;justify-content:center`);
      return { ...n, campo };
    });
    this.realceCampos = criarRealce({ el: pn.dentro }, 2800, 860, 221, 350, 18, 7);

    // ---------- Avisos para os alunos (fora do notebook) ----------
    const avisos = raiz.querySelector("[data-avisos]");
    const sino = `<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#1F4E8C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`;
    this.avisos = AVISADOS.map((a) => {
      const card = document.createElement("div");
      card.className = "peca";
      card.style.cssText += `;width:820px;height:196px;border-radius:28px;background:#fff;color:#0B2545;
        box-shadow:0 30px 60px -28px rgba(3,10,25,.7);${UI}`;
      card.innerHTML = `
        <div style="position:absolute;left:30px;top:30px;width:84px;height:84px;border-radius:50%;background:#EAF0F8;display:flex;align-items:center;justify-content:center">${sino}</div>
        <div style="position:absolute;left:138px;top:24px;right:30px">
          <div style="display:flex;justify-content:space-between;align-items:baseline">
            <span style="font-size:40px;font-weight:700">Nota publicada: A3</span>
            <span style="display:flex;align-items:center;gap:10px;font-size:26px;color:#56677F">
              <span style="width:44px;height:44px;border-radius:50%;background:#1F4E8C;color:#fff;font-size:18px;font-weight:600;display:flex;align-items:center;justify-content:center">${a.iniciais}</span>${a.nome.split(" ")[0]}</span>
          </div>
          <div style="font-size:29px;line-height:1.3;color:#3B4A63;margin-top:8px">Sua nota na avaliação A3 de Cálculo Diferencial II já está no boletim.</div>
        </div>`;
      avisos.appendChild(card);
      return card;
    });

    this.legenda = criarLegenda(raiz, [
      [0.15, b(13.3), "O professor faz a chamada com reconhecimento facial,"],
      [b(13.5), b(23.8), "lança as notas e salva com um clique."],
      [b(24), CENA.dur - 0.1, "Na mesma hora, os alunos são avisados."],
    ]);
  },

  desenhar(t) {
    desenharManchas(this.manchas, t + T_FUNDO);
    const nb = this.nb;

    // ---------- Câmera do palco ----------
    // Começa dentro da tela (continuação do mergulho da cena 4) e abre para a mesa. No fim, recua
    // para dar lugar aos avisos à direita.
    const abre = progresso(t, 0, b(2.6), entraSaiExpo);
    const recua = progresso(t, b(23.2), b(2), entraSaiExpo);
    const foco = { x: TELA.x + nb.largura / 2, y: TELA.y + nb.altura / 2 };
    let zoom = misturar(1.62, 1, abre);
    let cx = misturar(foco.x, 960, abre);
    let cy = misturar(foco.y, 540, abre);
    // Enquanto ele digita, a câmera chega perto dos campos de nota (lado direito da tela).
    const empurra = janela(t, b(14.8), b(19.8), b(1.2), entraSaiCubica);
    zoom *= 1 + 0.32 * empurra;
    cx = misturar(cx, 1380, empurra);
    cy = misturar(cy, 470, empurra);
    zoom *= misturar(1, 0.55, recua);
    cx = misturar(cx, 1800, recua);
    cy = misturar(cy, 560, recua);
    this.camera.style.transform = `translate(${960 - cx * zoom}px, ${540 - cy * zoom}px) scale(${zoom})`;
    nb.colocar(NB.x, NB.y);

    // ---------- Ricardo ----------
    const digitando = t > b(15) && t < b(19.4);
    const aponta = janela(t, b(3.4), b(7.4), 0.4) + janela(t, b(21), b(23.5), 0.4);
    const pose = {
      expressao: t > b(6) ? "feliz" : "neutro",
      piscar: piscada(t, 51),
      respirar: respiracao(t, 2),
      olhar: { x: 9, y: 2 },
      cabeca: { rot: -3 },
      bracoE: { ombro: 10, cotovelo: -6 },
      bracoD: { ombro: misturar(10, 72, aponta), cotovelo: misturar(-6, -24, aponta) },
    };
    if (digitando) Object.assign(pose, poseDigitando(t), { olhar: { x: 10, y: 8 } });
    // Fala enquanto a legenda corre (a boca de verdade vem da locução na Etapa 8).
    this.ricardo.posar(pose);
    this.ricardo.colocar(330, 1150, 1.15);

    // ---------- Página da chamada ----------
    const trocaNotas = progresso(t, b(13.5), b(1.2), entraSaiExpo);
    const ch = this.chamada;
    // Foco: tela quase inteira (com o botão Iniciar) → câmera e comparação → lista → topo.
    const pZoom = progresso(t, b(3.2), b(1.5), entraSaiCubica);
    const pLista = progresso(t, b(7.3), b(1.5), entraSaiCubica);
    const pTopo = progresso(t, b(11.9), b(0.6), entraSaiCubica);
    let fx = misturar(1536, 1660, pZoom);
    let fy = misturar(980, 1080, pZoom);
    let fz = misturar(1, 1.55, pZoom);
    fx = misturar(fx, 1900, pLista);
    fy = misturar(fy, 2330, pLista);
    fz = misturar(fz, 1.3, pLista);
    fx = misturar(fx, 1536, pTopo);
    fy = misturar(fy, 0, pTopo);
    fz = misturar(fz, 1, pTopo);
    ch.focar(fx, fy, fz, -nb.largura * trocaNotas);
    ch.mostrar(trocaNotas < 1);

    // Câmera ligando e o Guilherme entrando no quadro
    const liga = progresso(t, b(2.6), 0.3);
    this.webcam.style.display = liga > 0 ? "block" : "none";
    this.webcam.style.opacity = String(liga);
    const sobe = progresso(t, b(2.8), b(1), saiVolta);
    this.guilherme.colocar(603, 430 + 517 * 1.55 + (1 - sobe) * 700, 1.55);
    this.guilherme.posar({
      expressao: t > b(6.2) ? "feliz" : "neutro",
      piscar: piscada(t, 61),
      respirar: respiracao(t, 3),
      olhar: { x: 0, y: 0 },
    });
    // Contorno do rosto: fecha sobre o rosto e fica verde quando reconhece.
    const trava = progresso(t, b(4.5), 0.45, saiVolta);
    const verde = t > b(5.8);
    this.cantos.setAttribute("stroke", verde ? "#22C55E" : "#8FB0DA");
    this.cantos.setAttribute("transform", `translate(603 420) scale(${misturar(1.5, 1, trava)})`);
    this.cantos.style.opacity = String(limitar(trava * 2) * (1 - progresso(t, b(7.6), 0.3)));
    const estado = t < b(2.2) ? null : t < b(3.4) ? "Ligando a câmera..." : t < b(5.8) ? "Analisando..." : null;
    this.estado.style.display = estado ? "block" : "none";
    this.estado.textContent = estado ?? "";

    const pop = (el, inicio) => {
      const p = progresso(t, b(inicio), 0.35, saiVolta);
      el.style.visibility = p > 0 ? "visible" : "hidden";
      el.style.transform = `scale(${misturar(0.6, 1, p)})`;
      el.style.transformOrigin = "50% 50%";
      el.style.opacity = String(limitar(p * 2));
    };
    pop(this.miniWebcam.el, 5);
    pop(this.miniCadastro.el, 5.5);
    pop(this.confianca, 6);
    pop(this.nomeCadastro, 5.5);
    this.ranking.forEach((r, i) => pop(r, 6.3 + i * 0.3));
    for (const m of [this.miniWebcam, this.miniCadastro]) {
      m.ator.posar({ expressao: "feliz", piscar: piscada(t, 62), olhar: { x: 0, y: 0 } });
    }

    // Marcações: Guilherme pela câmera, Felippe à mão.
    const guilhermeOk = t > b(8.7);
    const felippeOk = t > b(10.2);
    this.botaoGuilherme.style.opacity = String(1 - progresso(t, b(8.7), 0.25));
    this.botaoFelippe.style.opacity = String(1 - progresso(t, b(10.2), 0.25));
    this.raGuilherme.textContent = guilhermeOk ? "RA Guilherme01 · Reconhecimento facial · 97% às 07:24 (a confirmar)" : "RA Guilherme01";
    this.raFelippe.textContent = felippeOk ? "RA taka01 · Manual" : "RA taka01";
    const nPresentes = (guilhermeOk ? 1 : 0) + (felippeOk ? 1 : 0);
    this.presentes.textContent = String(nPresentes);
    this.aMarcar.textContent = String(2 - nPresentes);
    this.realceLinha(progresso(t, b(8.5), 0.5, saiCubica), progresso(t, b(9.6), 0.3));
    this.pc.mensagem("Chamada de 01/12/2026 salva: 2 presente(s) e 0 falta(s).", progresso(t, b(12.1), 0.35, saiCubica));

    // ---------- Página de notas ----------
    const no = this.notas;
    no.mostrar(trocaNotas > 0);
    const zCampos = janela(t, b(15), b(19.6), b(1.2), entraSaiCubica);
    const pSalvar = progresso(t, b(19.4), b(1), entraSaiCubica);
    const pTopoN = progresso(t, b(20.9), b(0.6), entraSaiCubica);
    let nx = misturar(1536, 1790, zCampos);
    let ny = misturar(700, 820, zCampos);
    let nz = misturar(1, 1.25, zCampos);
    nx = misturar(nx, 2400, pSalvar * (1 - pTopoN));
    ny = misturar(ny, 1100, pSalvar * (1 - pTopoN));
    nz = misturar(nz, 1.25, pSalvar * (1 - pTopoN));
    no.focar(nx, ny, nz, nb.largura * (1 - trocaNotas));
    const salvo = t > b(21);
    for (const c of this.campos) {
      const n = Math.floor(limitar((t - b(c.inicio)) / b(0.45) + 1, 0, c.digitado.length + 0.999));
      const ativo = t > b(c.inicio - 0.3) && n >= 0 && t < b(c.inicio) + b(0.45) * c.digitado.length + b(0.5) && !salvo;
      const texto = salvo ? c.salvo : c.digitado.slice(0, Math.max(0, t >= b(c.inicio) ? n : 0));
      const caret = ativo && Math.sin(t * 14) > -0.2 ? `<span style="display:inline-block;width:3px;height:32px;background:#0B2545;margin-left:2px"></span>` : "";
      c.campo.innerHTML = `${texto}${caret}`;
      c.campo.style.boxShadow = ativo ? "inset 0 0 0 3px #1F4E8C" : "none";
    }
    this.realceCampos(progresso(t, b(15.3), 0.5, saiCubica), progresso(t, b(19.2), 0.3));
    this.pn.mensagem("Notas da A3 salvas: 3 alterações.", progresso(t, b(21.1), 0.35, saiCubica));

    // ---------- Cursor (posição na captura da página ativa) ----------
    // [batida, página, x, y, clique?]
    const roteiro = [
      [1.2, ch, 1300, 1500, false], [2.2, ch, 773, 1790, true], [3.0, ch, 900, 1700, false],
      [9.3, ch, 2200, 2500, false], [10.2, ch, 2724, 2314, true], [11.6, ch, 2840, 2572, true],
      [12.4, ch, 2840, 2400, false],
      [19.6, no, 2600, 1500, false], [20.5, no, 2863, 1292, true], [21.2, no, 2700, 1300, false],
    ];
    let cursor = null;
    for (let i = 0; i < roteiro.length; i++) {
      const [bt, pag, x, y, clica] = roteiro[i];
      const ant = roteiro[i - 1];
      if (t < b(bt) && ant && ant[1] === pag) {
        const p = progresso(t, b(ant[0]) + 0.1, b(bt) - b(ant[0]) - 0.1, entraSaiCubica);
        const a = pag.paraTela(ant[2], ant[3]);
        const d = pag.paraTela(x, y);
        cursor = { x: misturar(a.x, d.x, p), y: misturar(a.y, d.y, p), clique: 0 };
        break;
      }
      if (t >= b(bt) && (!roteiro[i + 1] || t < b(roteiro[i + 1][0]))) {
        const d = pag.paraTela(x, y);
        cursor = { x: d.x, y: d.y, clique: clica ? limitar((t - b(bt)) / 0.45) : 0 };
      }
    }
    const visivel = janela(t, b(1.2), b(12.6), 0.25) + janela(t, b(19.4), b(21.6), 0.25);
    if (cursor) nb.cursor(cursor.x, cursor.y, limitar(visivel), cursor.clique);
    else nb.cursor(0, 0, 0);

    // ---------- Chip "97% confiança" ----------
    const pc = janela(t, b(6.1), b(8.4), 0.45, saiExpo);
    this.chip.style.display = pc > 0 ? "block" : "none";
    this.chip.style.opacity = String(pc);
    this.chip.style.transform = `translate(${70 - (1 - pc) * 60}px, 96px)`;

    // ---------- A mensagem verde do sistema, grande, ao lado (para ler no projetor) ----------
    const sChamada = janela(t, b(12.2), b(15), 0.45, saiExpo);
    const sNotas = janela(t, b(21.2), b(23.6), 0.45, saiExpo);
    const ps = Math.max(sChamada, sNotas);
    this.salvo.style.display = ps > 0 ? "flex" : "none";
    this.salvo.style.opacity = String(ps);
    this.salvo.style.transform = `translate(${70 - (1 - ps) * 60}px, 96px)`;
    this.salvoTexto.textContent = sChamada > 0 ? "Chamada de 01/12/2026 salva: 2 presente(s) e 0 falta(s)." : "Notas da A3 salvas: 3 alterações.";

    // ---------- Avisos para os alunos ----------
    const sai = progresso(t, b(30.5), b(1.3), entraSaiExpo);
    this.avisos.forEach((card, i) => {
      const p = progresso(t, b(24.6 + i * 0.7), 0.6, saiExpo);
      // Sai de dentro da tela do notebook (pequeno) e vai para a sua linha à direita.
      const origem = { x: 515, y: 446 };
      const destino = { x: 1040, y: 150 + i * 228 };
      const x = misturar(origem.x, destino.x, p) + sai * (1200 + i * 120);
      const y = misturar(origem.y, destino.y, p);
      const escala = misturar(0.35, 1, p);
      card.style.display = p > 0 ? "block" : "none";
      card.style.opacity = String(limitar(p * 3));
      card.style.transform = `translate(${x}px, ${y}px) scale(${escala}) rotate(${(1 - p) * -6}deg)`;
      // O sino balança quando o aviso chega.
      const sinoEl = card.firstElementChild;
      const bal = progresso(t, b(24.6 + i * 0.7) + 0.4, 0.8);
      sinoEl.style.transform = `rotate(${Math.sin(bal * Math.PI * 6) * 16 * (1 - bal)}deg)`;
    });

    this.legenda(t);
  },
};

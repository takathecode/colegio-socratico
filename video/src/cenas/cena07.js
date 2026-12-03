// Cena 7 — Risco de evasão (1:33–1:58).
// A Marta (coordenação) está na mesa, meio largada na cadeira, com a tela "Alunos em risco" aberta.
// As quatro variáveis que o modelo usa (frequência, média, tendência das notas e justificativas
// pendentes) entram na tela, os números dos cards sobem, as barras de probabilidade crescem uma a
// uma e os selos "Risco alto" aparecem com os motivos. A busca leva ao Matheus (91%), e os três
// motivos dele aparecem grandes ao lado. Chega o e-mail de alerta, ela se endireita na cadeira e
// vai até o "Chamar professor" (que leva à videochamada da cena 8).
//
// Tudo na tela é a captura real (c07-risco.png e c07-risco-matheus.png): as barras, os selos e os
// números aparecem tirando uma capa branca de cima deles. O e-mail usa o assunto e o texto que o
// apps/alertas/tasks.py manda ("[Instituto Socrático] Risco alto de evasão: ...").
//
// Batidas (b = 0,633 s; a cena tem 40):
//   b0  Marta na mesa · b1.5 realce em "modelo preditivo" · b4.2 card do modelo · b9.5 as quatro variáveis, uma por batida
//   b15.5 elas entram na tela · b16 os números dos cards · b17.5 barras e selos, linha a linha
//   b21 zoom nos motivos · b23 busca "Matheus" · b24 os motivos dele, grandes, um por batida
//   b29.5 chega o e-mail · b30.5 ela se endireita · b34 "Chamar professor" · b37.5 clique
import { CENAS, b } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { criarAtor } from "../componentes/ator.js";
import { criarNotebook, criarRealce } from "../componentes/aparelhos.js";
import { desenharManchas } from "./cena03.js";
import { MARTA } from "../personagens/elenco.js";
import { piscada, respiracao } from "../personagens/rig.js";
import { entraSaiCubica, entraSaiExpo, janela, limitar, misturar, progresso, saiCubica, saiExpo, saiVolta } from "../util/anima.js";

const CENA = CENAS[6];
const T_FUNDO = CENAS[2].dur + CENAS[3].dur + CENAS[4].dur + CENAS[5].dur;

const NB = { x: 70, y: 96, largura: 1180 };

// Linhas da tabela (centro da barra, px da captura) e cards dos números.
const LINHAS = [921, 1107, 1293, 1479, 1665];
const KPIS = [8, 5, 27, 3];
const VARIAVEIS = ["Frequência", "Média", "Tendência das notas", "Justificativas pendentes"];
const MOTIVOS = [
  "Frequência de 65,9%, abaixo do mínimo de 75%",
  "Média 4,7, abaixo de 6",
  "Notas em queda: 0,9 ponto(s) a menos da primeira para a última avaliação",
];

export default {
  montar(raiz) {
    raiz.innerHTML = `
      <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
      <div data-mancha class="peca" style="width:900px;height:900px;border-radius:50%;background:#1F4E8C;filter:blur(120px);opacity:.55"></div>
      <div data-mancha class="peca" style="width:760px;height:760px;border-radius:50%;background:#16406F;filter:blur(110px);opacity:.6"></div>
      <div data-camera class="peca" style="width:1920px;height:1080px">
        <!-- Encosto da cadeira (atrás da Marta) -->
        <div style="position:absolute;left:1375px;top:520px;width:330px;height:420px;border-radius:40px;background:#3B4A63;box-shadow:inset 0 -18px 0 #2E3A50"></div>
        <div data-marta></div>
        <div data-nb></div>
        <div style="position:absolute;left:-600px;top:846px;width:3200px;height:36px;border-radius:10px;background:#C8D3E2;box-shadow:inset 0 -9px 0 #9FB0C8"></div>
        <div style="position:absolute;left:-600px;top:880px;width:3200px;height:400px;background:#7F93AF"></div>
      </div>
      <div data-variaveis class="peca" style="width:600px"></div>
      <div data-modelo class="vidro peca" style="width:540px;padding:30px 34px">
        <div style="display:flex;align-items:center;gap:18px">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none">
            <path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><rect x="6" y="6" width="12" height="12" rx="3"/><path d="M10 10h4v4h-4z"/></svg>
          <span style="font-size:46px;font-weight:700">Modelo preditivo</span>
        </div>
        <div style="font-size:31px;line-height:1.35;color:rgba(255,255,255,.88);margin-top:14px">Random Forest com 200 árvores de decisão, treinado com 2.000 alunos simulados.</div>
      </div>
      <div data-motivos class="peca" style="width:800px;padding:30px 36px;border-radius:28px;background:rgba(11,37,69,.95);box-shadow:0 30px 60px -28px rgba(3,10,25,.75)">
        <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap">
          <span style="font-size:44px;font-weight:700">Matheus Correia</span>
          <span style="font-size:44px;font-weight:700;color:#fff">91%</span>
          <span style="font-size:30px;font-weight:600;color:#C62828;background:#FEF2F2;border-radius:12px;padding:4px 16px">Risco alto</span>
        </div>
        <div data-lista style="margin-top:18px"></div>
      </div>
      <div data-email class="peca" style="width:820px;border-radius:28px;background:#fff;color:#0B2545;box-shadow:0 30px 60px -28px rgba(3,10,25,.75);padding:28px 34px">
        <div style="display:flex;align-items:center;gap:20px">
          <div style="flex:none;width:80px;height:80px;border-radius:50%;background:#EAF0F8;display:flex;align-items:center;justify-content:center">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#1F4E8C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg></div>
          <div style="font-size:30px;color:#56677F">Novo e-mail · Instituto Socrático</div>
        </div>
        <div style="font-size:40px;font-weight:700;line-height:1.2;margin-top:18px">[Instituto Socrático] Risco alto de evasão: Matheus Correia</div>
        <div style="font-size:30px;line-height:1.35;color:#3B4A63;margin-top:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Olá, Marta. Matheus Correia (RA aluno14, turma CC-6A) tem…</div>
      </div>`;
    this.manchas = [...raiz.querySelectorAll("[data-mancha]")];
    this.camera = raiz.querySelector("[data-camera]");
    this.marta = criarAtor(raiz.querySelector("[data-marta]"), MARTA);
    this.email = raiz.querySelector("[data-email]");
    this.modelo = raiz.querySelector("[data-modelo]");
    this.cardMotivos = raiz.querySelector("[data-motivos]");
    this.linhasMotivos = MOTIVOS.map((m) => {
      const li = document.createElement("div");
      li.style.cssText = "display:flex;gap:16px;font-size:33px;line-height:1.3;margin-top:12px";
      li.innerHTML = `<span style="flex:none;width:14px;height:14px;border-radius:50%;background:#fff;margin-top:15px"></span><span>${m}</span>`;
      this.cardMotivos.querySelector("[data-lista]").appendChild(li);
      return li;
    });

    // Variáveis do modelo (pílulas à direita)
    const vars = raiz.querySelector("[data-variaveis]");
    this.variaveis = VARIAVEIS.map((v) => {
      const p = document.createElement("div");
      p.className = "vidro";
      p.style.cssText += ";position:absolute;left:0;top:0;padding:14px 30px;border-radius:40px;font-size:42px;font-weight:600;white-space:nowrap";
      p.textContent = v;
      vars.appendChild(p);
      return p;
    });

    const nb = criarNotebook(raiz.querySelector("[data-nb]"), NB.largura);
    this.nb = nb;
    const risco = nb.pagina(3072, 1728, "c07-risco.png");
    const matheus = nb.pagina(3072, 1728, "c07-risco-matheus.png");
    this.risco = risco;
    this.matheusPag = matheus;

    // Capas brancas (tiradas na hora certa) por cima dos números, barras e selos.
    this.kpis = KPIS.map((n, i) =>
      risco.peca(548 + i * 640.5, 420, 170, 72,
        "background:#fff;font-family:var(--fonte-ui);font-size:46px;font-weight:600;color:#0B2545;line-height:72px;padding-left:12px"));
    const capas = (pagina, ys) =>
      ys.map((y) => ({
        barra: pagina.peca(1140, y - 30, 300, 60, "background:#fff;transform-origin:100% 50%"),
        selo: pagina.peca(1462, y - 34, 210, 72, "background:#fff;transform-origin:50% 50%"),
      }));
    this.capasRisco = capas(risco, LINHAS);
    this.capasMatheus = capas(matheus, [921]);
    this.realceSubtitulo = criarRealce(risco, 510, 262, 1260, 62, 14, 7);
    this.realceMotivos = criarRealce(risco, 1716, 888, 830, 176, 16, 7);
    this.realceMatheus = criarRealce(matheus, 1716, 888, 830, 176, 16, 7);
    this.realceChamar = criarRealce(matheus, 2618, 890, 370, 66, 14, 7);

    this.legenda = criarLegenda(raiz, [
      [0.15, b(9), "E a coordenação ganha um aliado: inteligência artificial."],
      [b(9.2), b(17), "O sistema analisa frequência e desempenho,"],
      [b(17.2), b(29), "estima o risco de evasão de cada aluno e explica o motivo."],
      [b(29.2), CENA.dur - 0.1, "Quando o risco é alto, o alerta chega sozinho."],
    ]);
  },

  desenhar(t) {
    desenharManchas(this.manchas, t + T_FUNDO);
    const nb = this.nb;

    // ---------- Câmera do palco: aproxima devagar; recua um pouco quando chega o e-mail ----------
    const aproxima = progresso(t, 0, b(20), entraSaiCubica);
    const recua = progresso(t, b(29.2), b(1.5), entraSaiExpo);
    const z = misturar(1, 1.05, aproxima) * misturar(1, 0.97, recua);
    const cx = 960;
    this.camera.style.transform = `translate(${960 - cx * z}px, ${540 - 540 * z}px) scale(${z})`;
    nb.colocar(NB.x, NB.y);

    // ---------- Páginas ----------
    const busca = t >= b(23);
    this.risco.mostrar(!busca);
    this.matheusPag.mostrar(busca);
    // Foco: tela inteira → motivos da 1ª linha → (busca) linha do Matheus → "Chamar professor".
    // Sequência de focos na lista: título e cards → linhas da tabela → motivos da 1ª linha.
    const focos = [
      [0, 1536, 864, 1],
      [b(1), 1250, 400, 1.7],
      [b(17), 1350, 1250, 1.45],
      [b(21), 1950, 1000, 1.9],
    ];
    let [, rx, ry, rz] = focos[0];
    for (let i = 1; i < focos.length; i++) {
      const p = progresso(t, focos[i][0], b(1.2), entraSaiCubica);
      rx = misturar(rx, focos[i][1], p);
      ry = misturar(ry, focos[i][2], p);
      rz = misturar(rz, focos[i][3], p);
    }
    this.risco.focar(rx, ry, rz);
    const zM = progresso(t, b(23), 0.01) * (1 - progresso(t, b(33.6), b(1), entraSaiCubica));
    const zC = progresso(t, b(33.6), b(1.2), entraSaiCubica);
    const fx = misturar(misturar(1536, 1800, zM), 2500, zC);
    const fy = misturar(misturar(864, 900, zM), 950, zC);
    const fz = misturar(misturar(1, 1.45, zM), 1.9, zC);
    this.matheusPag.focar(fx, fy, fz);

    // Números dos cards: sobem de 0 até o valor da captura.
    this.kpis.forEach((el, i) => {
      const p = progresso(t, b(16 + i * 0.3), b(1.6), saiCubica);
      el.textContent = p > 0 ? String(Math.round(KPIS[i] * p)) : "";
      el.style.display = p >= 1 ? "none" : "block";
    });
    // Barras (a capa encolhe para a direita, mostrando a barra e o número) e selos.
    const tirar = (capa, inicio) => {
      const pb = progresso(t, b(inicio), b(1.2), entraSaiCubica);
      capa.barra.style.transform = `scaleX(${1 - pb})`;
      capa.barra.style.display = pb >= 1 ? "none" : "block";
      const ps = progresso(t, b(inicio + 1), 0.3, saiCubica);
      capa.selo.style.opacity = String(1 - ps);
      capa.selo.style.transform = `scale(${misturar(1, 0.6, ps)})`;
      capa.selo.style.display = ps >= 1 ? "none" : "block";
    };
    this.capasRisco.forEach((capa, i) => tirar(capa, 17.5 + i * 0.5));
    this.capasMatheus.forEach((capa) => tirar(capa, 23.3));

    this.realceSubtitulo(progresso(t, b(1.5), 0.6, saiCubica), progresso(t, b(5), 0.4));
    this.realceMotivos(progresso(t, b(21.4), 0.5, saiCubica), progresso(t, b(22.8), 0.2));
    this.realceMatheus(progresso(t, b(24), 0.5, saiCubica), progresso(t, b(33.4), 0.3));
    this.realceChamar(progresso(t, b(35), 0.5, saiCubica));

    // Cursor até "Chamar professor"
    const cur = janela(t, b(35.4), CENA.dur + 1, 0.25);
    if (cur > 0) {
      const de = this.matheusPag.paraTela(2400, 1250);
      const ate = this.matheusPag.paraTela(2760, 921);
      const pm = progresso(t, b(35.4), b(1.6), entraSaiCubica);
      nb.cursor(misturar(de.x, ate.x, pm), misturar(de.y, ate.y, pm), cur, limitar((t - b(37.5)) / 0.45));
    } else nb.cursor(0, 0, 0);

    // ---------- Variáveis do modelo: entram uma por batida e depois "entram" na tela ----------
    const somem = progresso(t, b(15.5), b(1.2), entraSaiExpo);
    this.variaveis.forEach((v, i) => {
      const p = progresso(t, b(9.5 + i), 0.5, saiVolta);
      const x = misturar(1345, 640, somem) + (1 - p) * 60;
      const y = misturar(70 + i * 92, 420, somem);
      v.style.display = p > 0 && somem < 1 ? "block" : "none";
      v.style.opacity = String(limitar(p * 2) * (1 - somem));
      v.style.transform = `translate(${x}px, ${y}px) scale(${misturar(1, 0.4, somem)})`;
    });

    // ---------- Card do modelo preditivo (o "aliado") ----------
    const pmod = janela(t, b(4.2), b(9), 0.5, saiExpo);
    this.modelo.style.display = pmod > 0 ? "block" : "none";
    this.modelo.style.opacity = String(pmod);
    this.modelo.style.transform = `translate(${1345 + (1 - pmod) * 80}px, 80px)`;

    // ---------- Motivos do Matheus, grandes ----------
    const pm = janela(t, b(23.6), b(29.6), 0.5, saiExpo);
    this.cardMotivos.style.display = pm > 0 ? "block" : "none";
    this.cardMotivos.style.opacity = String(pm);
    this.cardMotivos.style.transform = `translate(${1090 + (1 - pm) * 80}px, 70px)`;
    this.linhasMotivos.forEach((li, i) => {
      const p = progresso(t, b(24.6 + i * 1.2), 0.4, saiCubica);
      li.style.opacity = String(p);
      li.style.transform = `translateX(${(1 - p) * 30}px)`;
    });

    // ---------- E-mail de alerta ----------
    const pe = progresso(t, b(29.6), 0.6, saiVolta);
    const se = progresso(t, b(35), b(1), entraSaiExpo);
    this.email.style.display = pe > 0 && se < 1 ? "block" : "none";
    this.email.style.opacity = String(limitar(pe * 2) * (1 - se));
    this.email.style.transform = `translate(${1060 + se * 200}px, ${misturar(-260, 70, pe)}px) rotate(${(1 - pe) * 3}deg)`;

    // ---------- Marta ----------
    // Largada (inclinada e com a cabeça baixa) até o e-mail; depois se endireita, atenta.
    const endireita = progresso(t, b(30.3), 0.5, saiVolta);
    const surpresa = janela(t, b(30.3), b(33.5), 0.3);
    const olhaEmail = janela(t, b(30), b(34.5), 0.3);
    this.marta.posar({
      expressao: t > b(34.5) ? "feliz" : "neutro",
      piscar: piscada(t, 81),
      respirar: respiracao(t, 5),
      inclinar: misturar(5, 0, endireita),
      cabeca: { y: misturar(14, -4, endireita), rot: misturar(-6, 0, endireita) },
      olhar: { x: misturar(-10, -2, olhaEmail), y: misturar(8, -6, olhaEmail) },
      sobrancelha: -10 * surpresa,
      bracoE: { ombro: -14, cotovelo: -70 },
      bracoD: { ombro: misturar(-6, -14, endireita), cotovelo: misturar(-40, -70, endireita) },
    });
    this.marta.colocar(1540, misturar(1180, 1150, endireita), 1.12);

    this.legenda(t);
  },
};

// Cena 1 — O aluno some (0:00–0:12).
// Matheus na carteira, cada vez mais desanimado: uma falta no calendário, a nota de Física caindo,
// mais faltas, e ele se levanta e vai embora, deixando a carteira vazia.
//
// Batidas (b = 0,633 s): a trilha tem 3 tempos de anacruse, então o 1º compasso forte é b(3).
//   b(0)   close no rosto do Matheus, que abre para a sala; card de frequência entra em b(1.6)
//   b(3)   1ª falta carimbada (o "Uma falta aqui")
//   b(7)   card de notas entra, a linha cai até 4,2 (nota real do Matheus em Física, popular_demo)
//   b(11)  mais duas faltas; começa o "coração" da trilha; Matheus se encolhe
//   b(13)  ele se levanta
//   b(15)  vai embora andando para a esquerda; as faltas continuam caindo no calendário
//   b(17)  a sala escurece de leve sobre a carteira vazia
import { CENAS, b } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { criarAtor } from "../componentes/ator.js";
import { MATHEUS } from "../personagens/elenco.js";
import { piscada, poseAndando, respiracao } from "../personagens/rig.js";
import { entraSaiCubica, limitar, misturar, progresso, saiCubica, saiExpo, saiVolta } from "../util/anima.js";

const CENA = CENAS[0];

// Dias úteis de novembro/2026 no calendário e o momento (batida) em que cada falta é marcada.
const DIAS = [9, 10, 11, 12, 13, 16, 17, 18, 19, 20];
const FALTAS = { 10: b(3), 13: b(11), 17: b(11.5), 18: b(15), 19: b(15.5), 20: b(16) };

// Linha da nota (pontos x, y no SVG 420×150), terminando em 4,2.
const NOTAS = [7.0, 6.3, 5.4, 4.2];
const PONTOS = NOTAS.map((n, i) => [20 + i * 104, 140 - (n - 3) * 26]);

export default {
  montar(raiz) {
    raiz.innerHTML = `
      <div data-camera class="peca" style="width:1920px;height:1080px">
        <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
        <div style="position:absolute;left:0;right:0;top:840px;bottom:0;background:#0A2140"></div>

        <!-- Quadro com a matéria (giz) -->
        <div style="position:absolute;left:150px;top:110px;width:860px;height:370px;border-radius:14px;
                    background:#123A63;box-shadow:inset 0 0 0 10px #17406E">
          <div style="position:absolute;left:52px;top:44px;font-size:42px;font-weight:600;color:rgba(255,255,255,.62)">Física Experimental</div>
          <div class="destaque" style="position:absolute;left:52px;top:118px;font-size:64px;font-style:italic;color:rgba(255,255,255,.42)">v = Δs / Δt</div>
          <svg style="position:absolute;left:56px;top:200px" width="320" height="150" viewBox="0 0 320 180">
            <path d="M10 170 L10 10 M10 170 L310 170" stroke="rgba(255,255,255,.4)" stroke-width="5" fill="none" stroke-linecap="round"/>
            <path d="M14 160 C 90 150 150 90 300 24" stroke="rgba(255,255,255,.5)" stroke-width="5" fill="none" stroke-linecap="round"/>
          </svg>
        </div>

        <!-- Cadeira (encosto fica atrás do Matheus) -->
        <div style="position:absolute;left:672px;top:548px;width:216px;height:120px;border-radius:18px;background:#56677F;
                    box-shadow:inset 0 -14px 0 #46566C"></div>
        <div style="position:absolute;left:700px;top:660px;width:16px;height:60px;background:#46566C"></div>
        <div style="position:absolute;left:844px;top:660px;width:16px;height:60px;background:#46566C"></div>
        <div data-ator></div>
        <!-- Carteira (na frente dele) -->
        <div style="position:absolute;left:548px;top:676px;width:464px;height:34px;border-radius:10px;background:#C8D3E2;
                    box-shadow:inset 0 -8px 0 #9FB0C8"></div>
        <div style="position:absolute;left:590px;top:708px;width:380px;height:176px;background:#7F93AF;border-radius:0 0 8px 8px"></div>
        <div style="position:absolute;left:606px;top:880px;width:20px;height:24px;background:#3B4A63"></div>
        <div style="position:absolute;left:934px;top:880px;width:20px;height:24px;background:#3B4A63"></div>
        <div style="position:absolute;left:560px;top:888px;width:440px;height:16px;border-radius:8px;background:rgba(0,0,0,.25)"></div>

        <div data-escuro style="position:absolute;inset:0;background:#061428;opacity:0"></div>
      </div>

      <!-- Card de frequência -->
      <div data-freq class="vidro peca" style="width:610px;height:330px;padding:30px 34px">
        <div style="font-size:38px;font-weight:600">Frequência</div>
        <div style="font-size:26px;color:rgba(255,255,255,.72);margin-top:4px">Física Experimental · novembro</div>
        <div data-dias style="display:grid;grid-template-columns:repeat(5,98px);gap:12px;margin-top:24px"></div>
      </div>

      <!-- Card de notas -->
      <div data-nota class="vidro peca" style="width:610px;height:290px;padding:30px 34px">
        <div style="font-size:38px;font-weight:600">Notas</div>
        <div style="font-size:26px;color:rgba(255,255,255,.72);margin-top:4px">Física Experimental</div>
        <svg data-grafico style="position:absolute;left:24px;top:120px;overflow:visible" width="420" height="150" viewBox="0 0 420 150">
          <path d="M20 148 L340 148" stroke="rgba(255,255,255,.2)" stroke-width="3"/>
          <polyline data-linha points="${PONTOS.map((p) => p.join(",")).join(" ")}" fill="none"
                    stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
          ${PONTOS.map((p, i) => `<circle data-ponto="${i}" cx="${p[0]}" cy="${p[1]}" r="11" fill="#fff"/>`).join("")}
        </svg>
        <div data-valor style="position:absolute;right:40px;top:150px;display:flex;align-items:center;gap:10px">
          <svg width="44" height="54" viewBox="0 0 44 54"><path d="M22 4 L22 46 M6 30 L22 48 L38 30" stroke="#8FB0DA"
               stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span style="font-size:84px;font-weight:700;letter-spacing:-0.02em">4,2</span>
        </div>
      </div>`;

    this.camera = raiz.querySelector("[data-camera]");
    this.escuro = raiz.querySelector("[data-escuro]");
    this.freq = raiz.querySelector("[data-freq]");
    this.nota = raiz.querySelector("[data-nota]");
    this.linha = raiz.querySelector("[data-linha]");
    this.pontos = [...raiz.querySelectorAll("[data-ponto]")];
    this.valor = raiz.querySelector("[data-valor]");
    this.comprimento = PONTOS.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - PONTOS[i][0], p[1] - PONTOS[i][1]), 0);

    const grade = raiz.querySelector("[data-dias]");
    this.dias = DIAS.map((d) => {
      const cel = document.createElement("div");
      cel.style.cssText = "position:relative;height:72px;border-radius:14px;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:600";
      cel.innerHTML = `<span>${d}</span><div data-x style="position:absolute;inset:0;border-radius:14px;background:var(--primaria-clara);
        display:flex;align-items:center;justify-content:center"><svg width="40" height="40" viewBox="0 0 40 40">
        <path d="M8 8 L32 32 M32 8 L8 32" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg></div>`;
      grade.appendChild(cel);
      return { dia: d, x: cel.querySelector("[data-x]") };
    });

    this.matheus = criarAtor(raiz.querySelector("[data-ator]"), MATHEUS);
    this.legenda = criarLegenda(raiz, [
      [0.2, b(5.6), "Uma falta aqui."],
      [b(6), b(11), "Uma nota mais baixa ali."],
      [b(11.4), CENA.dur - 0.15, "Quando a escola percebe, o aluno já foi embora."],
    ]);
  },

  desenhar(t) {
    // Câmera (o gancho): começa num close do rosto do Matheus, no meio da tela, e abre para a sala
    // até a batida da 1ª falta, b(3). O ponto do rosto (780, 410) vai do centro ao lugar dele.
    const abre = progresso(t, 0, b(3), entraSaiCubica);
    const zoom = misturar(1.9, 1, abre);
    const tela = { x: misturar(960, 780, abre), y: misturar(470, 410, abre) };
    this.camera.style.transform = `translate(${tela.x - 780 * zoom}px, ${tela.y - 410 * zoom}px) scale(${zoom})`;
    this.escuro.style.opacity = String(0.32 * progresso(t, b(17), b(2.5), entraSaiCubica));

    // ---------- Cards ----------
    const pf = progresso(t, b(1.6), 0.55, saiExpo);
    this.freq.style.transform = `translate(${1192 + (1 - pf) * 120}px, ${112}px)`;
    this.freq.style.opacity = String(pf);
    for (const d of this.dias) {
      const quando = FALTAS[d.dia];
      const p = quando === undefined ? 0 : progresso(t, quando, 0.3, saiVolta);
      d.x.style.display = p > 0 ? "flex" : "none";
      d.x.style.transform = `scale(${misturar(1.7, 1, p)})`;
      d.x.style.opacity = String(limitar(p * 2));
    }

    const pn = progresso(t, b(7), 0.55, saiExpo);
    this.nota.style.transform = `translate(${1192 + (1 - pn) * 120}px, ${470}px)`;
    this.nota.style.opacity = String(pn);
    const desenho = progresso(t, b(7) + 0.3, b(2.4), entraSaiCubica);
    this.linha.style.strokeDasharray = String(this.comprimento);
    this.linha.style.strokeDashoffset = String(this.comprimento * (1 - desenho));
    this.pontos.forEach((c, i) => {
      const p = progresso(t, b(7) + 0.3 + (i / 3) * b(2.4) - 0.05, 0.25, saiVolta);
      c.setAttribute("r", String(11 * p));
    });
    const pv = progresso(t, b(10), 0.35, saiVolta);
    this.valor.style.opacity = String(limitar(pv * 1.5));
    this.valor.style.transform = `translateY(${(1 - pv) * -30}px)`;

    // ---------- Matheus ----------
    // Sentado: os pés (escondidos pela carteira) ficam em y = 856, o quadril logo abaixo do tampo.
    const levanta = progresso(t, b(13), 0.55, entraSaiCubica);
    const anda = t - b(15);
    const saida = progresso(t, b(15), b(3.6), (x) => x * x * (3 - 2 * x) * 0.4 + x * 0.6);
    const x = misturar(780, -330, saida);
    const y = 856 - 64 * levanta;

    // Expressão: neutro → olha a falta → desanimado; encolhe com as faltas.
    const triste = t >= b(8);
    const encolhe = progresso(t, b(11), 0.6, saiCubica) * (1 - levanta);
    const pose = {
      expressao: triste ? "desanimado" : "neutro",
      piscar: piscada(t, 14),
      respirar: respiracao(t, 1),
      olhar: { x: t < b(3) ? 0 : t < b(8) ? 8 : -2, y: t < b(3) ? 0 : 6 },
      cabeca: { y: 8 * encolhe, rot: -3 * encolhe },
      inclinar: 0,
      // Braços apoiados na carteira enquanto está sentado.
      bracoE: { ombro: -16, cotovelo: -64 },
      bracoD: { ombro: -16, cotovelo: -64 },
    };
    if (levanta > 0) {
      const solta = levanta;
      pose.bracoE = { ombro: misturar(-16, 10, solta), cotovelo: misturar(-64, -6, solta) };
      pose.bracoD = { ombro: misturar(-16, 10, solta), cotovelo: misturar(-64, -6, solta) };
      pose.olhar = { x: -10, y: 6 };
    }
    if (anda > 0 && saida < 1) Object.assign(pose, poseAndando(anda, 2.6), { olhar: { x: -12, y: 6 } });
    this.matheus.posar(pose);
    this.matheus.colocar(x, y + (pose.y ?? 0) * 0, 0.92, saida >= 1 ? 0 : 1);

    this.legenda(t);
  },
};

// Cena 13 — De volta à carteira (2:49–2:59, 10,1 s).
// A mesma sala da cena 1, agora com o Matheus sorrindo na carteira e a Marta ao lado. A câmera
// entra no quadro-negro, a matéria é apagada e o logo se forma ali, em giz: o Sócrates se revela a
// partir dos livros e o nome sobe letra por letra (não é "logo centralizado com fade"). Depois a
// frase final, grande, e a equipe (os mesmos personagens da cena 5) com o SENAI Morvan Figueiredo.
//
// Batidas (b = 0,633 s; a cena tem 16):
//   b0    a Marta chega ao lado do Matheus; os dois conversam   · b4 a câmera entra no quadro
//   b4.6  o apagador passa                                     · b5.8 o Sócrates se revela no quadro
//   b8    acorde final da trilha: o nome sobe letra por letra  · b9 "gestão acadêmica inteligente"
//   b10.2 o logo sobe e a frase final aparece                  · b11.2 a equipe entra, um por um
import { CENAS, b } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { criarAtor } from "../componentes/ator.js";
import { criarMarca, LIVROS } from "../componentes/marca.js";
import { htmlSala, QUADRO } from "../componentes/sala.js";
import { EQUIPE, MARTA, MATHEUS } from "../personagens/elenco.js";
import { piscada, poseAcenando, poseAndando, respiracao } from "../personagens/rig.js";
import { entraSaiCubica, entraSaiExpo, limitar, misturar, progresso, saiCubica, saiExpo, saiVolta } from "../util/anima.js";

const CENA = CENAS[12];
const FRASE = "Antes que o aluno desista, o Socrático avisa.";
// Ponto do quadro onde a câmera para e o zoom: a parte de cima, à esquerda, para a tela ficar só
// com o quadro (sem a moldura e sem a cabeça do Matheus, que fica na frente do canto de baixo).
const CENTRO_QUADRO = { x: QUADRO.x + 262, y: QUADRO.y + 155 };
const ZOOM_QUADRO = 3.9;

export default {
  montar(raiz) {
    raiz.innerHTML = `
      <div data-camera class="peca" style="width:1920px;height:1080px">
        <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
        <div style="position:absolute;left:0;right:0;top:840px;bottom:0;background:#0A2140"></div>
        ${htmlSala()}
        <div data-marta></div>
      </div>
      <div data-palco class="peca" style="width:1920px;height:1080px"></div>
      <div data-frase-final class="destaque peca" style="width:1920px;text-align:center;font-size:70px;font-weight:600;line-height:1.1"></div>
      <div data-equipe class="peca" style="width:1920px;height:1080px"></div>
      <div data-senai class="peca" style="width:1920px;text-align:center;font-size:40px;font-weight:600;color:rgba(255,255,255,.86);letter-spacing:.01em">
        SENAI Morvan Figueiredo</div>`;

    this.camera = raiz.querySelector("[data-camera]");
    const quadro = raiz.querySelector("[data-quadro]");
    this.giz = raiz.querySelector("[data-giz]");
    // Apagador: uma faixa da cor do quadro que cobre o giz da esquerda para a direita, com o pó
    // de giz na borda.
    this.apagado = document.createElement("div");
    this.apagado.style.cssText = "position:absolute;left:10px;top:10px;bottom:10px;width:0;background:#123A63";
    this.po = document.createElement("div");
    this.po.style.cssText = "position:absolute;top:10px;bottom:10px;width:60px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.16),rgba(255,255,255,0))";
    quadro.append(this.apagado, this.po);

    this.matheus = criarAtor(raiz.querySelector("[data-ator]"), MATHEUS);
    this.marta = criarAtor(raiz.querySelector("[data-marta]"), MARTA);

    // O logo, em giz, por cima do quadro (que nessa hora cobre a tela).
    this.marca = criarMarca(raiz.querySelector("[data-palco]"));

    // Frase final, palavra por palavra.
    const frase = raiz.querySelector("[data-frase-final]");
    this.frase = frase;
    this.palavras = FRASE.split(" ").map((p) => {
      const s = document.createElement("span");
      s.textContent = p;
      s.style.cssText = "display:inline-block;margin:0 0.13em";
      frase.appendChild(s);
      return s;
    });

    // Equipe: personagens e nomes (os nomes ficam no elenco.js).
    const equipe = raiz.querySelector("[data-equipe]");
    this.equipe = EQUIPE.map((cfg) => {
      const ator = criarAtor(equipe, cfg);
      const nome = document.createElement("div");
      nome.className = "peca";
      nome.style.cssText += ";width:360px;text-align:center;font-size:40px;font-weight:600;white-space:nowrap";
      nome.textContent = cfg.nome;
      equipe.appendChild(nome);
      return { ator, nome };
    });
    this.senai = raiz.querySelector("[data-senai]");

    this.legenda = criarLegenda(raiz, [
      [0.15, b(3.2), "Instituto Socrático."],
      [b(3.4), b(10), FRASE],
    ]);
  },

  desenhar(t) {
    // ---------- Câmera: abre devagar na sala e depois entra no quadro ----------
    const abre = progresso(t, 0, b(3), entraSaiCubica);
    const entra = progresso(t, b(4), b(2.4), entraSaiExpo);
    const zSala = misturar(1.12, 1, abre);
    const foco = { x: misturar(900, 960, abre), y: misturar(600, 540, abre) }; // ponto do mundo no centro
    const z = misturar(zSala, ZOOM_QUADRO, entra);
    const fx = misturar(foco.x, CENTRO_QUADRO.x, entra);
    const fy = misturar(foco.y, CENTRO_QUADRO.y, entra);
    this.camera.style.transform = `translate(${960 - fx * z}px, ${540 - fy * z}px) scale(${z})`;

    // Apagador
    const apaga = progresso(t, b(4.6), b(2), entraSaiCubica);
    const largura = (QUADRO.l - 20) * apaga;
    this.apagado.style.width = `${largura}px`;
    this.po.style.left = `${largura - 20}px`;
    this.po.style.opacity = String(apaga > 0 && apaga < 1 ? 1 : 0);

    // ---------- Matheus e Marta ----------
    const fala = (t2, sem) => (Math.sin(t2 * 13 + sem) > 0.2 ? (Math.sin(t2 * 7 + sem) > 0 ? 2 : 1) : 0);
    this.matheus.posar({
      expressao: "feliz",
      piscar: piscada(t, 23),
      respirar: respiracao(t, 2),
      olhar: { x: 9, y: 0 },
      cabeca: { rot: 3, y: 0 },
      boca: t > b(2) && t < b(3.6) ? fala(t, 1) : 0,
      bracoE: { ombro: -16, cotovelo: -64 },
      bracoD: { ombro: -16, cotovelo: -64 },
    });
    this.matheus.colocar(780, 856, 0.92);

    const chega = progresso(t, 0, b(2.2), saiCubica);
    const andando = t < b(2.2);
    const poseMarta = andando ? poseAndando(t, 2.4) : poseAcenando(t);
    if (!andando && t < b(2.4)) Object.assign(poseMarta, { bracoD: { ombro: 10, cotovelo: -6 } });
    this.marta.posar({
      ...poseMarta,
      expressao: "feliz",
      piscar: piscada(t, 31),
      respirar: respiracao(t, 5),
      olhar: { x: -10, y: 2 },
      boca: t > b(0.6) && t < b(2) ? fala(t, 4) : 0,
    });
    this.marta.colocar(misturar(1560, 1220, chega), 900, 0.92);

    // ---------- O logo se forma no quadro ----------
    const subir = progresso(t, b(10.2), b(1.2), entraSaiExpo);
    this.marca.colocar(960, misturar(500, 205, subir), misturar(1, 0.48, subir), t >= b(6) ? 1 : 0);
    const revela = progresso(t, b(5.8), b(2.2), saiCubica);
    this.marca.logo.style.clipPath = `circle(${revela * 560}px at ${LIVROS.x}px ${LIVROS.y}px)`;
    this.marca.logo.style.opacity = String(limitar(revela * 4));
    for (const { s, linha, i } of this.marca.letras) {
      const p = progresso(t, b(8) + linha * 0.18 + i * 0.035, 0.45, saiExpo);
      s.style.transform = `translateY(${(1 - p) * 115}%)`;
    }
    const traco = progresso(t, b(9), 0.4, saiCubica);
    this.marca.traco.style.transform = `scaleX(${traco})`;
    this.marca.frase.style.clipPath = `inset(0 ${100 - 100 * progresso(t, b(9.1), 0.6, saiCubica)}% 0 0)`;

    // ---------- Frase final ----------
    const pf = progresso(t, b(10.4), 0.01);
    this.frase.style.display = pf > 0 ? "block" : "none";
    this.frase.style.transform = "translate(0px, 372px)";
    this.palavras.forEach((s, i) => {
      const p = progresso(t, b(10.4) + i * 0.07, 0.45, saiVolta);
      s.style.opacity = String(limitar(p * 2));
      s.style.transform = `translateY(${(1 - p) * 40}px)`;
    });

    // ---------- Equipe e SENAI ----------
    this.equipe.forEach(({ ator, nome }, i) => {
      const p = progresso(t, b(11.2) + i * 0.12, 0.55, saiVolta);
      const x = 960 + (i - 2) * 352;
      const visivel = p > 0;
      ator.posar({
        ...(t > b(12.4) + i * 0.15 && t < b(14.2) + i * 0.15 ? poseAcenando(t + i * 0.3) : {}),
        expressao: "feliz",
        // Sem piscar no último meio segundo: se o projetor parar no último quadro, ninguém fica de olho fechado.
        piscar: t > CENA.dur - 0.5 ? 0 : piscada(t, 41 + i * 7),
        respirar: respiracao(t, i),
      });
      ator.colocar(x, 862 + (1 - p) * 160, 0.36, visivel ? limitar(p * 2) : 0);
      nome.style.display = visivel ? "block" : "none";
      nome.style.opacity = String(limitar(p * 2));
      nome.style.transform = `translate(${x - 180}px, ${880 + (1 - p) * 30}px)`;
    });
    const ps = progresso(t, b(12.4), 0.5, saiCubica);
    this.senai.style.display = ps > 0 ? "block" : "none";
    this.senai.style.opacity = String(ps);
    this.senai.style.transform = `translate(0px, ${972 + (1 - ps) * 20}px)`;

    this.legenda(t);
  },
};

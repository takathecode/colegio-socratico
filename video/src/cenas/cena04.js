// Cena 4 — Quatro olhares (0:35–0:55).
// A marca está no alto (onde a cena 3 terminou) e dela saem quatro "olhares": os rostos dos quatro
// perfis. Depois cada personagem entra andando, acena e ganha o seu card de vidro com a captura do
// painel do seu perfil: Sônia (Secretaria), Marta (Coordenação), Ricardo (Professor) e Matheus
// (Aluno). No fim os quatro ficam lado a lado, cada card mostrando o menu do seu perfil (cada um vê
// só o que precisa), e a câmera mergulha no card do professor, que leva à chamada da cena 5.
//
// Compassos (c = 2,53 s): c(0) marca + rostos · c(1) Sônia · c(2) Marta · c(3) Ricardo · c(4) Matheus
//                         c(5) os quatro lado a lado · c(6) os menus rolam · c(7) mergulho no professor
import { CENAS, b, c } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { criarAtor } from "../componentes/ator.js";
import { criarMarca } from "../componentes/marca.js";
import { MARCA_TOPO, desenharManchas } from "./cena03.js";
import { MARTA, MATHEUS, RICARDO, SONIA } from "../personagens/elenco.js";
import { piscada, poseAcenando, poseAndando, respiracao } from "../personagens/rig.js";
import { entraCubica, entraSaiExpo, misturar, progresso, saiCubica, saiExpo, saiVolta } from "../util/anima.js";

const CENA = CENAS[3];
const T_CENA3 = CENAS[2].dur; // as manchas do fundo continuam do ponto em que a cena 3 parou

const PERFIS = [
  { cfg: SONIA, papel: "Secretaria", tela: "c04-secretaria-painel.png", semente: 21 },
  { cfg: MARTA, papel: "Coordenação", tela: "c04-coordenacao-painel.png", semente: 22 },
  { cfg: RICARDO, papel: "Professor", tela: "c04-professor-painel.png", semente: 23 },
  { cfg: MATHEUS, papel: "Aluno", tela: "c04-aluno-painel.png", semente: 24 },
];

// Card do "solo": 1100 × 619 (16:9, como a captura).
const CARD = { x: 700, y: 120, l: 1100, a: 619 };
// Lado a lado: centro x de cada coluna e tamanho dos cards.
const COLUNA_X = (i) => 960 + (i - 1.5) * 445;
const MINI = { l: 400, a: 640, y: 150 };
// Recorte do menu lateral na captura (px da imagem de 3072 × 1728).
const MENU = { x: 30, y: 190, l: 440 };

const solo = (i) => c(1 + i); // início do solo de cada perfil

export default {
  montar(raiz) {
    raiz.innerHTML = `
      <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
      <div data-mancha class="peca" style="width:900px;height:900px;border-radius:50%;background:#1F4E8C;filter:blur(120px);opacity:.55"></div>
      <div data-mancha class="peca" style="width:760px;height:760px;border-radius:50%;background:#16406F;filter:blur(110px);opacity:.6"></div>
      <div data-camera class="peca" style="width:1920px;height:1080px">
        <svg data-fios width="1920" height="1080" style="position:absolute;inset:0;overflow:visible"></svg>
        <div data-marca></div>
        <div data-solos></div>
        <div data-mini></div>
        <div data-rostos></div>
      </div>`;
    this.manchas = [...raiz.querySelectorAll("[data-mancha]")];
    this.camera = raiz.querySelector("[data-camera]");
    this.marca = criarMarca(raiz.querySelector("[data-marca]"));
    // A marca já chega pronta da cena 3.
    for (const { s } of this.marca.letras) s.style.transform = "none";
    this.marca.traco.style.transform = "none";

    // Fios da marca até cada rosto.
    const fios = raiz.querySelector("[data-fios]");
    this.fios = PERFIS.map((_, i) => {
      const x = 960 + (i - 1.5) * 330;
      const caminho = document.createElementNS("http://www.w3.org/2000/svg", "path");
      caminho.setAttribute("d", `M 960 210 C 960 320 ${x} 300 ${x} 420`);
      caminho.setAttribute("fill", "none");
      caminho.setAttribute("stroke", "rgba(143,176,218,.7)");
      caminho.setAttribute("stroke-width", "4");
      caminho.setAttribute("stroke-linecap", "round");
      fios.appendChild(caminho);
      return { caminho, comprimento: 0 };
    });

    // ---------- Solos: personagem + card com a captura + nome do perfil ----------
    const solos = raiz.querySelector("[data-solos]");
    this.solos = PERFIS.map((perfil) => {
      const grupo = document.createElement("div");
      grupo.className = "peca";
      grupo.style.cssText += ";width:1920px;height:1080px";
      grupo.innerHTML = `
        <div class="vidro" style="position:absolute;left:${CARD.x - 14}px;top:${CARD.y - 14}px;width:${CARD.l + 28}px;height:${CARD.a + 28}px"></div>
        <div style="position:absolute;left:${CARD.x}px;top:${CARD.y}px;width:${CARD.l}px;height:${CARD.a}px;border-radius:16px;overflow:hidden;background:#F5F7FA">
          <img data-tela src="public/telas/${perfil.tela}" alt="" style="position:absolute;left:0;top:0;width:${CARD.l}px;height:${CARD.a}px;transform-origin:0% 12%">
        </div>
        <div style="position:absolute;left:${CARD.x}px;top:${CARD.y + CARD.a + 40}px;display:flex;align-items:baseline;gap:22px">
          <span class="destaque" style="font-size:72px;font-weight:600;line-height:1">${perfil.papel}</span>
          <span style="font-size:36px;color:rgba(255,255,255,.78)">${perfil.cfg.nome}</span>
        </div>
        <div data-ator></div>`;
      solos.appendChild(grupo);
      return { grupo, tela: grupo.querySelector("[data-tela]"), ator: criarAtor(grupo.querySelector("[data-ator]"), perfil.cfg) };
    });

    // ---------- Cards pequenos (lado a lado), com o menu de cada perfil ----------
    const mini = raiz.querySelector("[data-mini]");
    const escalaMenu = (MINI.l - 40) / MENU.l;
    this.minis = PERFIS.map((perfil) => {
      const card = document.createElement("div");
      card.className = "vidro peca";
      card.style.cssText += `;width:${MINI.l}px;height:${MINI.a}px`;
      card.innerHTML = `
        <div class="destaque" style="position:absolute;left:0;right:0;top:96px;text-align:center;font-size:48px;font-weight:600">${perfil.papel}</div>
        <div style="position:absolute;left:20px;right:20px;top:172px;bottom:20px;border-radius:16px;overflow:hidden;background:#F5F7FA">
          <img data-menu src="public/telas/${perfil.tela}" alt="" style="position:absolute;left:0;top:0;width:${3072 * escalaMenu}px;
               transform-origin:0 0;transform:translate(${-MENU.x * escalaMenu}px, ${-MENU.y * escalaMenu}px)">
        </div>`;
      mini.appendChild(card);
      return { card, menu: card.querySelector("[data-menu]"), escala: escalaMenu };
    });

    // ---------- Rostos (círculos com a cabeça do personagem) ----------
    const rostos = raiz.querySelector("[data-rostos]");
    this.rostos = PERFIS.map((perfil) => {
      const circulo = document.createElement("div");
      circulo.className = "peca";
      circulo.style.cssText += ";width:170px;height:170px;border-radius:50%;overflow:hidden;background:#EAF0F8;box-shadow:0 0 0 6px rgba(255,255,255,.22)";
      rostos.appendChild(circulo);
      const ator = criarAtor(circulo, perfil.cfg);
      ator.colocar(85, 85 + 14 + 517 * 0.54, 0.54);
      const rotulo = document.createElement("div");
      rotulo.className = "peca";
      rotulo.style.cssText += ";width:300px;text-align:center;font-size:40px;font-weight:600";
      rotulo.textContent = perfil.papel;
      rostos.appendChild(rotulo);
      return { circulo, ator, rotulo };
    });

    this.legenda = criarLegenda(raiz, [
      [0.2, c(3) - 0.1, "Um só sistema, quatro olhares."],
      [c(3), CENA.dur - 0.1, "Cada pessoa vê exatamente o que precisa, e nada além disso."],
    ]);
  },

  desenhar(t) {
    desenharManchas(this.manchas, t + T_CENA3);

    // ---------- Marca: fica no topo e sai para cima quando os solos começam ----------
    const saiMarca = progresso(t, c(1) - b(1), b(1.5), entraSaiExpo);
    this.marca.colocar(MARCA_TOPO.x, MARCA_TOPO.y - 340 * saiMarca, MARCA_TOPO.escala);
    this.marca.frase.style.clipPath = "none";

    // ---------- Rostos: aparecem um por batida, ligados à marca por um fio ----------
    this.rostos.forEach((r, i) => {
      const entra = progresso(t, b(0.6 + i * 0.8), 0.45, saiVolta);
      const sai = progresso(t, c(1) - b(0.8), b(1), entraCubica);
      // No fim, cada rosto só aparece (já no topo do seu card) depois que o card pequeno pousou:
      // antes, o rosto subia enquanto o card subia e passava por cima do título ("Sec…", "Pro…sor").
      const volta = progresso(t, c(5) + i * b(0.5) + b(1.4), b(1.2), saiVolta);
      const escala = t < c(3) ? entra * (1 - sai) : volta * 0.82;
      const cx = t < c(3) ? 960 + (i - 1.5) * 330 : COLUNA_X(i);
      const cy = t < c(3) ? 505 : MINI.y;
      r.circulo.style.transform = `translate(${cx - 85 * escala}px, ${cy - 85 * escala}px) scale(${escala})`;
      r.circulo.style.display = escala > 0.01 ? "block" : "none";
      r.ator.posar({ expressao: "feliz", piscar: piscada(t, 40 + i), respirar: 0 });
      // Rótulo: só embaixo da marca (no fim o nome está dentro do card).
      const pr = t < c(3) ? progresso(t, b(0.9 + i * 0.8), 0.4, saiCubica) * (1 - sai) : 0;
      r.rotulo.style.transform = `translate(${960 + (i - 1.5) * 330 - 150}px, ${612 + (1 - pr) * 20}px)`;
      r.rotulo.style.opacity = String(pr);
      const fio = this.fios[i];
      if (!fio.comprimento) fio.comprimento = fio.caminho.getTotalLength();
      const pf = progresso(t, b(0.3 + i * 0.8), 0.5, saiCubica) * (1 - sai);
      fio.caminho.style.strokeDasharray = String(fio.comprimento);
      fio.caminho.style.strokeDashoffset = String(fio.comprimento * (1 - pf));
    });

    // ---------- Solos: cada perfil empurra o anterior para fora (da direita para a esquerda) ----------
    this.solos.forEach((s, i) => {
      const inicio = solo(i);
      const entra = progresso(t, inicio - 0.05, 0.75, saiExpo);
      const sai = progresso(t, solo(i + 1) - 0.1, 0.7, entraSaiExpo);
      const visivel = entra > 0 && sai < 1;
      s.grupo.style.display = visivel ? "block" : "none";
      if (!visivel) return;
      s.grupo.style.transform = `translateX(${(1 - entra) * 1400 - sai * 1900}px)`;
      // A captura aproxima devagar da saudação ("Boa noite, ...").
      const zoom = misturar(1, 1.12, progresso(t, inicio, c(1) + 0.6, saiCubica));
      s.tela.style.transform = `scale(${zoom})`;

      // O personagem chega andando (atrasado em relação ao card), acena e fica feliz.
      const local = t - inicio;
      const chega = progresso(t, inicio, 0.9, saiCubica);
      const pose = { expressao: "feliz", piscar: piscada(t, PERFIS[i].semente), respirar: respiracao(t, i) };
      if (local < 0.9) Object.assign(pose, poseAndando(local, 2.8));
      else if (local < 2.1) Object.assign(pose, poseAcenando(local), { boca: local < 1.6 ? 1 : 0 });
      s.ator.posar(pose);
      s.ator.colocar(370 + (1 - chega) * 500, 960, 1.02);
    });

    // ---------- Os quatro lado a lado: cards sobem em cascata e os menus rolam ----------
    this.minis.forEach((m, i) => {
      const p = progresso(t, c(5) + i * b(0.5), b(1.4), saiVolta);
      m.card.style.display = p > 0 ? "block" : "none";
      m.card.style.transform = `translate(${COLUNA_X(i) - MINI.l / 2}px, ${MINI.y + (1 - p) * 700}px)`;
      // O menu desce mostrando os itens de cada perfil (a Secretaria tem só três).
      const rola = progresso(t, c(6), c(1.4), entraSaiExpo) * 220;
      m.menu.style.transform = `translate(${-MENU.x * m.escala}px, ${-(MENU.y * m.escala) - rola}px)`;
    });

    // ---------- Mergulho no card do professor (leva à chamada da cena 5) ----------
    const z = progresso(t, c(7) + b(0.5), CENA.dur - c(7) - b(0.5), (x) => x * x * x);
    const zoom = 1 + 2.4 * z;
    const alvo = { x: COLUNA_X(2), y: MINI.y + MINI.a / 2 };
    this.camera.style.transform = `translate(${alvo.x * (1 - zoom) + (960 - alvo.x) * z}px, ${alvo.y * (1 - zoom) + (540 - alvo.y) * z}px) scale(${zoom})`;

    this.legenda(t);
  },
};

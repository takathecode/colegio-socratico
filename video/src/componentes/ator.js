// Personagem do rig colocado no palco. O SVG tem 400×720 e os pés ficam em y = 700, então o
// "ponto de apoio" do ator é o meio dos pés: colocar(x, y) põe os pés do personagem em (x, y).
//
//   const matheus = criarAtor(raiz, MATHEUS);
//   matheus.colocar(780, 900, 0.9);
//   matheus.posar({ expressao: "feliz", piscar: piscada(t, 3) });
import { criarPersonagem } from "../personagens/rig.js";

export function criarAtor(pai, cfg) {
  const p = criarPersonagem(cfg);
  const caixa = document.createElement("div");
  caixa.className = "peca";
  caixa.style.width = "400px";
  caixa.style.height = "720px";
  caixa.appendChild(p.el);
  pai.appendChild(caixa);
  return {
    el: caixa,
    posar: p.posar,
    colocar(x, y, escala = 1, opacidade = 1) {
      caixa.style.transform = `translate(${x - 200 * escala}px, ${y - 700 * escala}px) scale(${escala})`;
      caixa.style.opacity = String(opacidade);
      caixa.style.display = opacidade <= 0 ? "none" : "block";
    },
  };
}

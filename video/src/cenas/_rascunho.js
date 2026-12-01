// Cena provisória (Etapa 1): só número, título, duração e locução, com uma barra que mostra o
// andamento da cena. Cada cenaXX.js troca isto pela animação de verdade nas etapas seguintes.
import { progresso, saiCubica } from "../util/anima.js";
import { relogio } from "../linha-do-tempo.js";

export function cenaRascunho(cena) {
  return {
    montar(raiz) {
      raiz.innerHTML = `
        <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
        <div class="vidro" style="position:absolute;left:120px;top:120px;width:1280px;padding:64px 72px">
          <div class="destaque" data-numero style="font-size:200px;line-height:0.9;font-weight:600"></div>
          <div class="destaque" style="font-size:72px;font-weight:500;margin-top:24px">${cena.titulo}</div>
          <div style="font-size:32px;color:rgba(255,255,255,.7);margin-top:20px">
            ${cena.dur} s · ${relogio(cena.inicio)} – ${relogio(cena.inicio + cena.dur)}
          </div>
        </div>
        <div style="position:absolute;left:120px;right:120px;bottom:150px;font-size:var(--legenda);
                    line-height:1.3;font-weight:500">${cena.locucao}</div>
        <div style="position:absolute;left:0;bottom:0;height:12px;width:100%;background:rgba(255,255,255,.12)">
          <div data-barra style="height:100%;background:var(--primaria-clara);transform-origin:left"></div>
        </div>`;
      this.numero = raiz.querySelector("[data-numero]");
      this.barra = raiz.querySelector("[data-barra]");
    },
    desenhar(t) {
      // O número "sobe" no começo da cena só para a folha de contato mostrar o corte.
      const p = progresso(t, 0, 0.6, saiCubica);
      this.numero.textContent = String(cena.numero).padStart(2, "0");
      this.numero.style.transform = `translateY(${(1 - p) * 40}px)`;
      this.numero.style.opacity = String(p);
      this.barra.style.transform = `scaleX(${t / cena.dur})`;
    },
  };
}

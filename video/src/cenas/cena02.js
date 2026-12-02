// Cena 2 — Papéis demais (0:12–0:25).
// Vista de cima de uma mesa: planilhas, listas de chamada, avisos e mensagens caem um a um, cada
// vez mais rápido e mais tortos, até virar bagunça. Dois avisos escorregam para fora da mesa
// ("avisos perdidos") e um relógio dispara ("chega tarde"). No fim tudo fica suspenso no ar: a
// cena 3 começa com os mesmos papéis no mesmo lugar e os organiza.
//
// Batidas: c(0) planilhas · c(1) chamadas · c(2) avisos e mensagens (dois se perdem)
//          c(3) a pilha treme e o relógio aparece · b(19) tudo para e sobe (a trilha "some")
import { CENAS, b } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { PAPEIS, aplicar, criarPapel, estadoNaMesa } from "../componentes/papeis.js";
import { progresso, saiCubica, saiVolta, tween } from "../util/anima.js";
import { ruido } from "../util/rng.js";

const CENA = CENAS[1];

export default {
  montar(raiz) {
    raiz.innerHTML = `
      <div data-camera class="peca" style="width:1920px;height:1080px">
        <div style="position:absolute;inset:-80px;background:radial-gradient(ellipse at 50% 45%, #3A5580 0%, #2B4268 55%, #1D3152 100%)"></div>
        <!-- Caneca e lápis, para a mesa parecer mesa -->
        <div style="position:absolute;left:150px;top:770px;width:170px;height:170px;border-radius:50%;background:#C8D3E2;
                    box-shadow:0 10px 24px rgba(5,15,35,.4), inset 0 0 0 16px #DCE5F0"></div>
        <div style="position:absolute;left:176px;top:796px;width:118px;height:118px;border-radius:50%;background:#4A3426"></div>
        <div style="position:absolute;left:306px;top:832px;width:56px;height:44px;border-radius:0 22px 22px 0;border:12px solid #C8D3E2;border-left:none"></div>
        <div style="position:absolute;left:1500px;top:850px;width:300px;height:22px;border-radius:4px 11px 11px 4px;background:#E8B04A;
                    transform:rotate(-16deg);box-shadow:0 8px 16px rgba(5,15,35,.35)">
          <div style="position:absolute;right:-30px;top:0;border-left:30px solid #F1D2A8;border-top:11px solid transparent;border-bottom:11px solid transparent"></div>
        </div>
        <div data-papeis style="position:absolute;left:0;top:0"></div>
      </div>

      <!-- Relógio: aparece quando a informação "chega tarde" -->
      <div data-relogio class="vidro peca" style="width:250px;height:250px;border-radius:50%">
        <svg width="250" height="250" viewBox="0 0 250 250" style="position:absolute;inset:0">
          ${Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return `<line x1="${125 + Math.sin(a) * 92}" y1="${125 - Math.cos(a) * 92}" x2="${125 + Math.sin(a) * 104}" y2="${125 - Math.cos(a) * 104}"
                      stroke="rgba(255,255,255,.75)" stroke-width="${i % 3 === 0 ? 8 : 4}" stroke-linecap="round"/>`;
          }).join("")}
          <line data-hora x1="125" y1="125" x2="125" y2="70" stroke="#fff" stroke-width="12" stroke-linecap="round"/>
          <line data-minuto x1="125" y1="125" x2="125" y2="40" stroke="#8FB0DA" stroke-width="8" stroke-linecap="round"/>
          <circle cx="125" cy="125" r="11" fill="#fff"/>
        </svg>
      </div>`;

    this.camera = raiz.querySelector("[data-camera]");
    this.relogio = raiz.querySelector("[data-relogio]");
    this.hora = raiz.querySelector("[data-hora]");
    this.minuto = raiz.querySelector("[data-minuto]");
    const pai = raiz.querySelector("[data-papeis]");
    this.papeis = PAPEIS.map((p) => ({ p, e: criarPapel(pai, p) }));
    this.legenda = criarLegenda(raiz, [
      [0.15, b(11.6), "Notas numa planilha, chamada no papel, avisos perdidos."],
      [b(12), CENA.dur - 0.1, "A informação existe, mas chega tarde."],
    ]);
  },

  desenhar(t) {
    // A câmera desce devagar sobre a mesa; na bagunça ela treme junto com a pilha.
    const zoom = tween(t, 0, CENA.dur, 1, 1.07, (x) => x);
    const treme = progresso(t, b(12), b(6)) * (t < b(19) ? 1 : 0);
    const dx = ruido(91, t * 6) * 6 * treme;
    const dy = ruido(92, t * 6) * 6 * treme;
    this.camera.style.transform = `translate(${960 * (1 - zoom) + dx}px, ${520 * (1 - zoom) + dy}px) scale(${zoom})`;

    for (const { p, e } of this.papeis) aplicar(e, estadoNaMesa(p, t));

    // Relógio: entra no 4º compasso e os ponteiros disparam cada vez mais rápido.
    const pr = progresso(t, b(12), 0.45, saiVolta);
    const s = Math.max(0, t - b(12));
    this.relogio.style.transform = `translate(${1590}px, ${70}px) scale(${0.6 + 0.4 * pr}) rotate(${(1 - pr) * -20}deg)`;
    this.relogio.style.transformOrigin = "125px 125px";
    this.relogio.style.opacity = String(Math.min(1, pr * 1.5));
    this.relogio.style.display = pr > 0 ? "block" : "none";
    const minutos = 360 * (0.8 * s + 0.9 * s * s);
    this.minuto.setAttribute("transform", `rotate(${minutos} 125 125)`);
    this.hora.setAttribute("transform", `rotate(${100 + minutos / 12} 125 125)`);

    this.legenda(t);
  },
};

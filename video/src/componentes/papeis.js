// Papéis da mesa: aparecem caindo na cena 2 ("papéis demais") e, na cena 3, se organizam e viram a
// pilha de livros do logo. As duas cenas usam a MESMA lista, então o último quadro da cena 2 e o
// primeiro da cena 3 mostram os papéis no mesmo lugar.
//
// Cada papel tem: tipo, tamanho (l × a), batida em que cai na cena 2, posição final (centro x, y),
// giro final e, para alguns avisos, um "perdido" (escorrega para fora da mesa depois de cair).
import { b } from "../linha-do-tempo.js";
import { entraSaiCubica, limitar, saiCubica, saiVolta } from "../util/anima.js";
import { mulberry32, ruido } from "../util/rng.js";

const TAMANHOS = {
  planilha: [440, 310],
  chamada: [330, 430],
  folha: [320, 400],
  aviso: [200, 200],
  mensagem: [330, 130],
  envelope: [280, 180],
};

// [tipo, batida da queda]. A queda acelera: no começo uma por compasso, no fim duas por batida.
const ROTEIRO = [
  ["planilha", 0], ["planilha", 2], ["folha", 3],
  ["chamada", 4], ["chamada", 5.5], ["folha", 6.5], ["chamada", 7],
  ["aviso", 8], ["aviso", 8.5], ["mensagem", 9], ["aviso", 9.5], ["envelope", 10], ["mensagem", 10.5], ["aviso", 11], ["aviso", 11.5],
  ["planilha", 12], ["folha", 12.5], ["mensagem", 13], ["chamada", 13.5], ["aviso", 14], ["envelope", 14.5],
  ["folha", 15], ["planilha", 15.5], ["mensagem", 16], ["aviso", 16.25], ["chamada", 16.5], ["aviso", 16.75],
];

// Os avisos que escorregam para fora da mesa ("avisos perdidos").
const PERDIDOS = { 7: [-520, 260], 10: [470, 330] };

const sorteio = mulberry32(2024);
export const PAPEIS = ROTEIRO.map(([tipo, batida], i) => {
  const [l, a] = TAMANHOS[tipo];
  // Quanto mais tarde, mais espalhado e mais torto (a bagunça cresce).
  const bagunca = 0.45 + 0.55 * (i / (ROTEIRO.length - 1));
  const x = 960 + (sorteio() * 2 - 1) * 560 * bagunca;
  const y = 470 + (sorteio() * 2 - 1) * 250 * bagunca;
  const giro = (sorteio() * 2 - 1) * (8 + 26 * bagunca);
  const deCima = sorteio() * 2 - 1; // de que lado ele entra
  return { i, tipo, l, a, cai: b(batida), x, y, giro, deCima, perdido: PERDIDOS[i] ?? null };
});

// ---------- Desenho de cada tipo (HTML simples, só para "parecer" papel) ----------
const barra = (largura, cor = "#CBD5E1", altura = 10) =>
  `<span style="display:block;height:${altura}px;width:${largura}%;border-radius:5px;background:${cor}"></span>`;

function conteudo(p, r) {
  switch (p.tipo) {
    case "planilha": {
      // Grade de planilha com o cabeçalho azul-claro e células preenchidas por barras.
      let celulas = "";
      for (let lin = 0; lin < 7; lin++) {
        for (let col = 0; col < 5; col++) {
          const larg = col === 0 ? 70 + r() * 25 : r() < 0.82 ? 30 + r() * 40 : 0;
          celulas += `<div style="border-right:1px solid #E5E9F0;border-bottom:1px solid #E5E9F0;padding:9px 8px">
            ${barra(larg, col === 0 ? "#94A3B8" : "#CBD5E1", 9)}</div>`;
        }
      }
      return `<div style="height:44px;background:#EAF0F8;border-bottom:2px solid #C8D3E2;display:flex;align-items:center;
                padding:0 16px;font:600 20px var(--fonte-ui);color:#0B2545">Notas</div>
              <div style="display:grid;grid-template-columns:1.6fr repeat(4,1fr)">${celulas}</div>`;
    }
    case "chamada": {
      // Lista pautada, com marcas de presença feitas à mão.
      let linhas = "";
      for (let k = 0; k < 9; k++) {
        const marca = r() < 0.78
          ? `<path d="M2 11 L8 17 L20 3" stroke="#1F4E8C" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
          : `<path d="M3 3 L19 17 M19 3 L3 17" stroke="#0B2545" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
        linhas += `<div style="display:flex;align-items:center;gap:12px;height:36px;border-bottom:2px solid #DCE6F2">
          <svg width="22" height="20" viewBox="0 0 22 20">${marca}</svg>${barra(40 + r() * 45, "#94A3B8", 9)}</div>`;
      }
      return `<div style="padding:22px 24px 0">
                <div style="font:italic 600 24px var(--fonte-ui);color:#0B2545;margin-bottom:10px">Chamada</div>${linhas}</div>`;
    }
    case "folha": {
      let linhas = "";
      for (let k = 0; k < 10; k++) linhas += `<div style="height:32px;border-bottom:2px solid #DCE6F2;display:flex;align-items:flex-end;padding-bottom:6px">${k < 7 ? barra(35 + r() * 60, "#A8B6C8", 8) : ""}</div>`;
      return `<div style="padding:30px 26px 0;border-left:3px solid #B9CBE4;margin-left:34px;height:100%">${linhas}</div>`;
    }
    case "aviso": {
      const textos = ["Aviso!", "Reunião", "Prova?", "Entregar", "Lembrar"];
      return `<div style="padding:24px 20px;font:700 30px var(--fonte-ui);color:#0B2545;transform:rotate(-3deg)">
                ${textos[Math.floor(r() * textos.length)]}</div>
              <div style="padding:0 20px">${barra(80, "#9FB0C8", 8)}<div style="height:12px"></div>${barra(55, "#9FB0C8", 8)}</div>`;
    }
    case "mensagem":
      return `<div style="padding:24px 26px;display:flex;gap:16px;align-items:center">
                <div style="width:60px;height:60px;border-radius:50%;background:#C8D3E2;flex:none"></div>
                <div style="flex:1">${barra(85, "#94A3B8", 11)}<div style="height:12px"></div>${barra(60, "#CBD5E1", 11)}</div></div>`;
    case "envelope":
      return `<svg width="100%" height="100%" viewBox="0 0 280 180" preserveAspectRatio="none">
                <path d="M4 6 L140 104 L276 6" fill="none" stroke="#B7C4D6" stroke-width="5" stroke-linejoin="round"/>
                <path d="M4 176 L110 84 M276 176 L170 84" fill="none" stroke="#D3DCE8" stroke-width="4"/></svg>`;
    default:
      return "";
  }
}

const FUNDO = {
  planilha: "#FFFFFF", chamada: "#FFFFFF", folha: "#FFFFFF",
  aviso: "#DCE7F5", mensagem: "#FFFFFF", envelope: "#EEF2F7",
};

// Cria o elemento do papel (posicionado pelo centro: transform-origin no meio).
export function criarPapel(pai, p) {
  const r = mulberry32(900 + p.i * 31);
  const e = document.createElement("div");
  e.style.cssText = `position:absolute;left:${-p.l / 2}px;top:${-p.a / 2}px;width:${p.l}px;height:${p.a}px;
    background:${FUNDO[p.tipo]};border-radius:${p.tipo === "mensagem" ? 26 : p.tipo === "aviso" ? 4 : 8}px;
    overflow:hidden;will-change:transform;color:#0B2545`;
  e.innerHTML = conteudo(p, r);
  pai.appendChild(e);
  return e;
}

// Sombra de papel sobre a mesa: maior quando ele está no ar.
export const sombraPapel = (altura) =>
  `0 ${6 + altura * 30}px ${14 + altura * 40}px rgba(5, 15, 35, ${0.35 - altura * 0.12})`;

// ---------- Estado de cada papel na cena 2, em função do tempo da cena ----------

export const FIM_DA_QUEDA = b(19); // a trilha "some" aqui: os papéis param e sobem um pouco

export function estadoNaMesa(p, t) {
  if (t < p.cai) return null;
  // Queda: vem de cima e de lado, maior (mais perto da câmera), e assenta girando.
  const q = limitar((t - p.cai) / 0.34);
  const pos = saiCubica(q);
  const esc = saiVolta(q, 1.2);
  let x = p.x + p.deCima * 320 * (1 - pos);
  let y = p.y - 300 * (1 - pos);
  let giro = p.giro + p.deCima * 35 * (1 - pos);
  let escala = 1.35 - 0.35 * esc;
  let altura = 1 - pos;

  // Avisos perdidos: escorregam para fora da mesa.
  if (p.perdido) {
    const e = entraSaiCubica(limitar((t - p.cai - 0.55) / 1.1));
    x += p.perdido[0] * e;
    y += p.perdido[1] * e;
    giro += 24 * e * Math.sign(p.perdido[0]);
  }

  // Bagunça: a partir do 4º compasso a pilha treme cada vez mais.
  const tremor = limitar((t - b(12)) / b(7)) * (t < FIM_DA_QUEDA ? 1 : 0);
  x += ruido(p.i * 3 + 1, t * 9) * 7 * tremor;
  y += ruido(p.i * 3 + 2, t * 9) * 7 * tremor;
  giro += ruido(p.i * 3 + 3, t * 7) * 2.2 * tremor;

  // Fim da cena 2: tudo fica suspenso um instante, subindo de leve.
  const sobe = saiCubica(limitar((t - FIM_DA_QUEDA) / 0.6));
  escala *= 1 + 0.05 * sobe;
  altura = Math.max(altura, 0.35 * sobe);
  return { x, y, giro, escala, altura };
}

export function aplicar(e, s) {
  if (!s) {
    e.style.display = "none";
    return;
  }
  e.style.display = "block";
  e.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${s.giro}deg) scale(${s.escala})`;
  e.style.boxShadow = sombraPapel(s.altura);
  e.style.opacity = String(s.opacidade ?? 1);
}

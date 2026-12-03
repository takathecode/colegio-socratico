// Legenda da locução: toda frase falada aparece embaixo, em pílula de vidro escuro (lê bem sobre
// fundo claro ou escuro, no projetor e no celular). Fonte de 46 px (mínimo do briefing: 40 px).
//
//   const legenda = criarLegenda(raiz, [[0.2, 3.8, "Uma falta aqui."], ...]);
//   legenda(t);  // dentro do desenhar(t) da cena
//
// Os tempos são da cena (segundos). Na Etapa 8, com a locução gravada, eles são acertados pela fala.
import { limitar, saiCubica } from "../util/anima.js";

export function criarLegenda(raiz, frases) {
  // Tempos de todas as frases, para o scripts/locucao.py pôr cada pedaço da fala junto da sua
  // legenda (node render.mjs --legendas → out/legendas.json).
  const cena = Number(raiz.dataset.cena);
  (window.LEGENDAS ??= []).push(...frases.map(([entra, sai, texto]) => ({ cena, entra, sai, texto })));

  const caixa = document.createElement("div");
  caixa.className = "legenda";
  raiz.appendChild(caixa);
  const linhas = frases.map(([entra, sai, texto]) => {
    const span = document.createElement("div");
    span.className = "legenda-frase";
    span.textContent = texto;
    caixa.appendChild(span);
    return { entra, sai, span };
  });

  return function desenhar(t) {
    for (const { entra, sai, span } of linhas) {
      const dentro = t >= entra && t < sai;
      span.style.display = dentro ? "block" : "none";
      if (!dentro) continue;
      // Entra subindo 14 px em 0,25 s e sai descendo em 0,2 s (a leitura não espera a animação).
      const pe = saiCubica(limitar((t - entra) / 0.25));
      const ps = limitar((sai - t) / 0.2);
      span.style.opacity = String(Math.min(pe, ps));
      span.style.transform = `translateY(${(1 - pe) * 14 + (1 - ps) * 8}px)`;
    }
  };
}

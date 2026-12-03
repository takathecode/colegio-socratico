// Marca do Instituto Socrático: o Sócrates com os livros (static/img/socrates.png, branco com
// fundo transparente) e o nome em Fraunces, em duas linhas, com a frase "gestão acadêmica
// inteligente" embaixo. Usada na virada (cena 3), no topo da cena 4 e no fim (cena 11).
//
// Medidas em escala 1 (a cena aumenta ou diminui tudo junto com colocar):
//   logo 292×380 em (0, 0); nome a partir de x = 348; largura total LARGURA × 380.
export const LOGO_L = 292;
export const LOGO_A = 380;
export const LARGURA = 1030;
export const ALTURA = 380;
// Centro da pilha de livros dentro do logo (de onde a revelação começa, na cena 3).
export const LIVROS = { x: 150, y: 300 };

export function criarMarca(pai) {
  const grupo = document.createElement("div");
  grupo.className = "peca";
  grupo.style.width = `${LARGURA}px`;
  grupo.style.height = `${ALTURA}px`;
  grupo.innerHTML = `
    <img data-logo src="public/img/socrates.png" alt=""
         style="position:absolute;left:0;top:0;width:${LOGO_L}px;height:${LOGO_A}px">
    <div class="destaque" style="position:absolute;left:348px;top:6px;font-size:136px;font-weight:600;line-height:1">
      <div data-linha style="overflow:hidden;padding:4px 8px 10px 0">Instituto</div>
      <div data-linha style="overflow:hidden;padding:0 8px 14px 0;margin-top:-10px">Socrático</div>
    </div>
    <div data-traco style="position:absolute;left:352px;top:300px;width:96px;height:6px;border-radius:3px;
         background:var(--primaria-clara);transform-origin:0 50%"></div>
    <div data-frase style="position:absolute;left:470px;top:282px;font-size:40px;font-weight:500;
         color:rgba(255,255,255,.86);white-space:nowrap;overflow:hidden">gestão acadêmica inteligente</div>`;
  pai.appendChild(grupo);

  // Cada letra do nome num <span>, para subirem uma a uma de dentro da "máscara" da linha.
  const letras = [];
  grupo.querySelectorAll("[data-linha]").forEach((linha, l) => {
    const texto = linha.textContent;
    linha.textContent = "";
    [...texto].forEach((ch, i) => {
      const s = document.createElement("span");
      s.textContent = ch;
      s.style.display = "inline-block";
      linha.appendChild(s);
      letras.push({ s, linha: l, i });
    });
  });

  return {
    el: grupo,
    logo: grupo.querySelector("[data-logo]"),
    letras,
    traco: grupo.querySelector("[data-traco]"),
    frase: grupo.querySelector("[data-frase]"),
    // Põe o CENTRO da marca em (cx, cy), com a escala dada.
    colocar(cx, cy, escala = 1, opacidade = 1) {
      grupo.style.transform = `translate(${cx - (LARGURA * escala) / 2}px, ${cy - (ALTURA * escala) / 2}px) scale(${escala})`;
      grupo.style.opacity = String(opacidade);
      grupo.style.display = opacidade <= 0 ? "none" : "block";
    },
  };
}

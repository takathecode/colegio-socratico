// Cena 3 — A virada: o logo (0:25–0:35).
// Começa com os papéis exatamente onde a cena 2 os deixou. No impacto da trilha o fundo muda, os
// papéis se endireitam numa grade organizada e depois cada um voa para um ponto DENTRO do desenho
// do Sócrates, encolhendo e ficando branco. Os pedaços brancos se desfocam e se fundem enquanto o
// logo aparece por baixo, saindo do desfoque para o nítido, até o sino da trilha. Depois o nome
// sobe letra a letra e, no fim, a marca vai para o alto da tela, onde a cena 4 começa.
//
// Batidas: b(0) impacto, fundo azul · b(0)–b(4) grade organizada · b(4)–b(6.2) papéis voam para o
//          desenho e ficam brancos · b(6.2)–c(2) viram o logo (sino em c(2)) · b(8.5) nome
//          b(10.5) frase
//          b(14)–b(16) a marca sobe para o topo (cena 4)
import { CENAS, b, c } from "../linha-do-tempo.js";
import { criarLegenda } from "../componentes/legenda.js";
import { PAPEIS, aplicar, criarPapel, estadoNaMesa } from "../componentes/papeis.js";
import { ALTURA, LARGURA, criarMarca } from "../componentes/marca.js";
import { entraSaiCubica, entraSaiExpo, misturar, progresso, saiCubica, saiExpo, saiVolta } from "../util/anima.js";

const CENA = CENAS[2];
const FIM_CENA2 = CENAS[1].dur;

// Onde a marca fica (centro) durante a cena e onde ela termina (topo, como a cena 4 começa).
export const MARCA_CENTRO = { x: 960, y: 450, escala: 1 };
export const MARCA_TOPO = { x: 960, y: 118, escala: 0.4 };

// Grade organizada: 7 colunas × 4 linhas, células de 230 × 190.
const COLUNAS = 7;
const celula = (i) => ({
  x: 960 + ((i % COLUNAS) - (COLUNAS - 1) / 2) * 236,
  y: 440 + (Math.floor(i / COLUNAS) - 1.5) * 196,
});
// Pontos dentro do desenho do logo (coordenadas do logo, 292 × 380), um por papel. Sorteados por
// "ponto mais distante" sobre a parte branca da imagem (com uma margem para dentro dos traços),
// para os papéis se espalharem pelo rosto, pela barba, pela chama e pelos livros.
const PONTOS_LOGO = [
  [18, 351], [135, 297], [177, 297], [39, 261], [87, 261], [18, 225], [60, 210], [117, 210], [90, 183],
  [162, 177], [9, 171], [48, 171], [132, 156], [249, 150], [78, 147], [183, 129], [51, 126], [141, 117],
  [243, 108], [99, 105], [24, 102], [63, 93], [180, 87], [144, 78], [216, 78], [81, 60], [204, 21],
];
const LOGO_NO_PALCO = { x: MARCA_CENTRO.x - LARGURA / 2, y: MARCA_CENTRO.y - ALTURA / 2 };
const PEDACO = 78; // tamanho (lado maior) de cada papel quando vira pedaço do logo

export default {
  montar(raiz) {
    raiz.innerHTML = `
      <div style="position:absolute;inset:0;background:var(--marinho-fundo)"></div>
      <div data-mancha="0" class="peca" style="width:900px;height:900px;border-radius:50%;background:#1F4E8C;filter:blur(120px);opacity:.55"></div>
      <div data-mancha="1" class="peca" style="width:760px;height:760px;border-radius:50%;background:#16406F;filter:blur(110px);opacity:.6"></div>
      <div data-papeis style="position:absolute;left:0;top:0"></div>
      <div data-marca></div>`;
    this.manchas = [...raiz.querySelectorAll("[data-mancha]")];
    const pai = raiz.querySelector("[data-papeis]");
    this.papeis = PAPEIS.map((p) => {
      const e = criarPapel(pai, p);
      // Camada branca por cima do conteúdo: o papel "vira" um pedaço branco do logo.
      const branco = document.createElement("div");
      branco.style.cssText = "position:absolute;inset:0;background:#fff;opacity:0";
      e.appendChild(branco);
      return { p, e, branco, inicio: estadoNaMesa(p, FIM_CENA2) };
    });
    // Cada papel vai para o ponto do logo da mesma "ordem da esquerda para a direita" que a sua
    // célula na grade, para os caminhos quase não se cruzarem.
    const porColuna = [...this.papeis].sort((a, z) => celula(a.p.i).x - celula(z.p.i).x || celula(a.p.i).y - celula(z.p.i).y);
    const pontos = [...PONTOS_LOGO].sort((a, z) => a[0] - z[0] || a[1] - z[1]);
    porColuna.forEach((papel, k) => {
      papel.alvo = { x: LOGO_NO_PALCO.x + pontos[k][0], y: LOGO_NO_PALCO.y + pontos[k][1] };
    });
    this.marca = criarMarca(raiz.querySelector("[data-marca]"));
    this.legenda = criarLegenda(raiz, [[0.2, CENA.dur - 0.1, "Conheça o Instituto Socrático: gestão acadêmica inteligente."]]);
  },

  desenhar(t) {
    desenharManchas(this.manchas, t);

    // ---------- Papéis: mesa → grade → pedaços do logo → logo ----------
    const n = this.papeis.length;
    // Fusão: os pedaços brancos se desfocam e somem enquanto o logo sai do desfoque (até o sino).
    const funde = progresso(t, b(6.2), c(2) - b(6.2), entraSaiCubica);
    for (const { p, e, branco, inicio, alvo } of this.papeis) {
      const ordem = p.i / (n - 1);
      // 1) Grade: cada papel endireita e vai para a sua célula (em cascata).
      const g = progresso(t, 0.05 + ordem * 0.5, 1.1, saiExpo);
      const cel = celula(p.i);
      const escGrade = Math.min(200 / p.l, 150 / p.a);
      // 2) Voo até o seu ponto no desenho, encolhendo e ficando branco (em cascata).
      const k = progresso(t, b(4) + ordem * 0.45, 1.0, entraSaiCubica);
      const escPedaco = PEDACO / Math.max(p.l, p.a);
      branco.style.opacity = String(progresso(t, b(4) + ordem * 0.45 + 0.35, 0.75, entraSaiCubica));

      let x = misturar(inicio.x, cel.x, g);
      let y = misturar(inicio.y, cel.y, g);
      let giro = misturar(inicio.giro, 0, g);
      let escala = misturar(inicio.escala, escGrade, g);
      let altura = misturar(inicio.altura, 0.15, g);
      x = misturar(x, alvo.x, k);
      y = misturar(y, alvo.y, k);
      giro = misturar(giro, ((p.i % 5) - 2) * 6, k);
      escala = misturar(escala, escPedaco, k) * (1 + 0.35 * funde);
      altura = misturar(altura, 0, k);
      aplicar(e, funde >= 1 ? null : { x, y, giro, escala, altura, opacidade: 1 - funde });
      e.style.filter = funde > 0 ? `blur(${funde * 14}px)` : "none";
    }

    // ---------- Marca ----------
    const m = this.marca;
    // O logo aparece por baixo dos pedaços, do desfocado ao nítido, e assenta no sino (c(2)).
    const surge = progresso(t, b(6), c(2) - b(6), saiCubica);
    m.logo.style.opacity = String(surge);
    m.logo.style.filter = surge < 1 ? `blur(${(1 - surge) * 16}px)` : "none";
    m.logo.style.transformOrigin = "50% 50%";
    m.logo.style.transform = `scale(${misturar(0.96, 1, surge)})`;
    // Nome: cada letra sobe de dentro da sua linha, uma depois da outra.
    for (const { s, linha, i } of m.letras) {
      const p = progresso(t, b(8.5) + linha * 0.22 + i * 0.035, 0.5, saiVolta);
      s.style.transform = `translateY(${(1 - p) * 110}%)`;
    }
    const tr = progresso(t, b(10.5), 0.5, saiExpo);
    m.traco.style.transform = `scaleX(${tr})`;
    const fr = progresso(t, b(10.8), 0.8, saiCubica);
    m.frase.style.clipPath = `inset(-10px ${(1 - fr) * 100}% -10px 0)`;

    // Respira um pouco e, no fim, sobe e diminui até a posição do topo da cena 4.
    const sobe = progresso(t, b(14), b(2), entraSaiExpo);
    const respiro = 1 + 0.015 * progresso(t, c(2), b(6), saiCubica);
    m.colocar(
      misturar(MARCA_CENTRO.x, MARCA_TOPO.x, sobe),
      misturar(MARCA_CENTRO.y, MARCA_TOPO.y, sobe),
      misturar(MARCA_CENTRO.escala * respiro, MARCA_TOPO.escala, sobe),
    );

    this.legenda(t);
  },
};

// Duas manchas azuis grandes e desfocadas que andam devagar no fundo (dão profundidade ao vidro).
// Usadas também na cena 4, com o tempo contínuo entre as duas cenas.
export function desenharManchas(manchas, t) {
  const [a, bb] = manchas;
  a.style.transform = `translate(${-120 + Math.sin(t * 0.25) * 80}px, ${-260 + Math.cos(t * 0.2) * 60}px)`;
  bb.style.transform = `translate(${1260 + Math.cos(t * 0.22) * 90}px, ${420 + Math.sin(t * 0.18) * 70}px)`;
}

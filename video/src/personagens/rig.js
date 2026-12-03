// Rig dos personagens: um SVG montado em partes (cabeça, olhos, boca, tronco, braços, mãos) que
// a cena move com posar(pose). Estilo 2D cartunizado: cabeça grande e redonda, contorno escuro
// grosso, cores chapadas com UM tom de sombra. Tudo depende só da pose (função do tempo).
//
// Uso:
//   const p = criarPersonagem(MATHEUS);         // MATHEUS vem de elenco.js
//   palco.appendChild(p.el);                     // <svg viewBox="0 0 400 720">, pés em y = 700
//   p.posar({ expressao: "feliz", boca: 1, piscar: piscada(t, 3), ...poseAcenando(t) });

import { mulberry32 } from "../util/rng.js";

const NS = "http://www.w3.org/2000/svg";
const CONTORNO = "#1E2433";
const LINHA = 6;
const ESCALA_CABECA = 1.16;
let contador = 0; // ids únicos para os clipPath de cada cópia

// Escurece uma cor (#rrggbb) para o tom de sombra.
export function sombra(hex, fator = 0.8) {
  const n = parseInt(hex.slice(1), 16);
  const c = (d) => Math.round(((n >> d) & 255) * fator).toString(16).padStart(2, "0");
  return `#${c(16)}${c(8)}${c(0)}`;
}

// ---------- Expressões ----------
// sobrancelha: [desloc. da ponta de dentro, desloc. da ponta de fora, arco] (px, negativo = sobe)
// palpebra: quanto a pálpebra de cima (e a de baixo) cobre o olho, de 0 a 1
// boca: meia largura, canto (positivo = sorriso), abertura base
export const EXPRESSOES = {
  neutro:     { sobrancelha: [0, 0, 4],    palpebra: [0.14, 0],    boca: { w: 20, c: 3, o: 0 },  olhar: 0,  rubor: 0,   cabeca: 0 },
  feliz:      { sobrancelha: [-8, -6, 8],  palpebra: [0.06, 0.30], boca: { w: 28, c: 9, o: 9 },  olhar: 0,  rubor: 0.5, cabeca: -2 },
  desanimado: { sobrancelha: [-12, 7, 0],  palpebra: [0.46, 0],    boca: { w: 17, c: -7, o: 0 }, olhar: 7,  rubor: 0,   cabeca: 7 },
};
const ABERTURAS = [0, 14, 30]; // formatos de boca da fala: fechada, meio aberta, aberta

// ---------- Desenhos de cabelo (coordenadas da cabeça: centro 200,200) ----------
const CABELOS = {
  // Curto e bagunçado, com franja em pontas.
  bagunca: {
    frente: "M 84 206 C 68 118 122 66 202 68 C 286 70 336 122 316 206 C 308 178 300 162 292 150 L 272 162 L 256 136 L 232 154 L 212 130 L 188 152 L 166 132 L 144 156 L 120 144 C 106 160 94 182 84 206 Z",
  },
  // Corte social: risca do lado e topete baixo.
  social: {
    frente: "M 84 200 C 70 116 126 64 206 66 C 290 68 336 122 316 200 C 312 168 304 148 292 138 C 254 128 206 128 168 150 C 150 160 138 152 130 140 C 108 152 94 174 84 200 Z",
    detalhe: "M 168 150 C 190 120 236 104 272 110",
  },
  // Liso com franja reta (Felippe).
  franja: {
    frente: "M 82 212 C 68 118 120 62 200 62 C 280 62 332 118 318 212 L 308 172 C 302 162 296 160 292 160 L 266 150 L 242 163 L 216 150 L 192 163 L 166 150 L 140 162 L 110 160 C 104 160 98 164 92 172 Z",
    detalhe: "M 150 90 C 160 110 164 130 166 150 M 230 88 C 236 110 240 130 242 162",
  },
  // Bem curto, quase raspado.
  raspado: {
    frente: "M 86 192 C 80 114 128 74 200 74 C 272 74 320 114 314 192 C 304 158 284 126 200 120 C 116 126 96 158 86 192 Z",
  },
  // Curto penteado para trás (Ricardo, grisalho).
  penteado: {
    frente: "M 86 196 C 74 118 128 68 202 68 C 280 70 330 118 314 196 C 306 166 296 146 284 134 C 250 116 206 112 168 120 C 140 126 118 136 108 150 C 98 164 90 180 86 196 Z",
    detalhe: "M 140 104 C 180 92 230 92 270 108 M 128 122 C 170 108 226 106 280 124",
  },
  // Chanel com franja de lado (Marta).
  chanel: {
    tras: "M 72 236 C 52 120 110 58 200 58 C 290 58 348 120 328 236 C 334 290 332 326 316 338 L 84 338 C 68 326 66 290 72 236 Z",
    frente: "M 84 216 C 72 120 126 64 206 66 C 292 70 334 126 316 216 C 312 180 300 150 282 136 C 240 154 178 150 138 126 C 114 140 94 172 84 216 Z",
  },
  // Cacheado preso em coque (Sônia).
  coque: {
    tras: "M 158 70 C 150 30 176 12 200 12 C 224 12 250 30 242 70 Z",
    frente: "M 84 206 C 74 122 124 74 200 74 C 276 74 326 122 316 206 C 300 162 272 134 200 132 C 128 134 100 162 84 206 Z",
    detalhe: "M 120 120 q 10 -12 20 0 M 160 100 q 10 -12 20 0 M 220 100 q 10 -12 20 0 M 260 120 q 10 -12 20 0 M 176 40 q 12 -10 24 0 M 204 34 q 12 -10 24 0",
  },
};

// ---------- Montagem ----------
function el(tag, atributos = {}, pai = null) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  if (pai) pai.appendChild(e);
  return e;
}

// Membro (braço/perna) como linha grossa com contorno: linha escura por baixo, cor por cima.
function membro(pai, x1, y1, x2, y2, cor, espessura) {
  el("line", { x1, y1, x2, y2, stroke: CONTORNO, "stroke-width": espessura + LINHA * 2, "stroke-linecap": "round" }, pai);
  el("line", { x1, y1, x2, y2, stroke: cor, "stroke-width": espessura, "stroke-linecap": "round" }, pai);
}

export function criarPersonagem(cfg) {
  const id = `p${++contador}`;
  const L = cfg.largura ?? 1; // 1 = normal, 1.3 = gordinho
  const pele = cfg.pele;
  const peleSombra = sombra(pele, 0.84);
  const roupa = cfg.roupa;
  const cabeloCor = cfg.cabelo;
  const cabelo = CABELOS[cfg.penteado];
  const rx = 118 * (L > 1.1 ? 1.05 : 1); // rosto um pouco mais largo no gordinho
  const ry = 112;

  const svg = el("svg", { viewBox: "0 0 400 720", width: "400", height: "720", overflow: "visible" });
  svg.style.overflow = "visible";
  const defs = el("defs", {}, svg);
  el("ellipse", { cx: 200, cy: 200, rx, ry }, el("clipPath", { id: `${id}-cabeca` }, defs));

  // Tudo dentro de "inteiro", que recebe a altura do personagem (escala a partir dos pés).
  const alt = cfg.altura ?? 1;
  const inteiro = el("g", { transform: `translate(200 700) scale(${alt}) translate(-200 -700)` }, svg);
  const corpo = el("g", {}, inteiro); // balanço da respiração

  // Geometria do tronco
  const ombro = 76 * L;
  const cintura = 66 * L * (L > 1.1 ? 1.12 : 1);
  const topo = 318;
  const base = 540;
  const troncoD = `M ${200 - ombro} ${topo + 18} Q ${200 - ombro} ${topo} ${200 - ombro + 22} ${topo} L ${200 + ombro - 22} ${topo} Q ${200 + ombro} ${topo} ${200 + ombro} ${topo + 18} C ${200 + ombro + 6 * L} 420 ${200 + cintura + (L - 1) * 60} 500 ${200 + cintura} ${base} Q ${200 + cintura} ${base + 8} ${200 + cintura - 14} ${base + 8} L ${200 - cintura + 14} ${base + 8} Q ${200 - cintura} ${base + 8} ${200 - cintura} ${base} C ${200 - cintura - (L - 1) * 60} 500 ${200 - ombro - 6 * L} 420 ${200 - ombro} ${topo + 18} Z`;
  el("path", { d: troncoD }, el("clipPath", { id: `${id}-tronco` }, defs));

  // Cabelo de trás (chanel, coque): atrás do tronco, mas com a mesma escala e o mesmo
  // movimento da cabeça (o posar() aplica nos dois grupos).
  const escalaCabeca = `translate(200 304) scale(${ESCALA_CABECA}) translate(-200 -304)`;
  const cabeloTras = el("g", {}, el("g", { transform: escalaCabeca }, corpo));
  if (cabelo.tras) el("path", { d: cabelo.tras, fill: cabeloCor, stroke: CONTORNO, "stroke-width": LINHA, "stroke-linejoin": "round" }, cabeloTras);

  // Mochila (atrás de tudo)
  if (cfg.mochila) {
    el("rect", { x: 200 - ombro - 18, y: 340, width: ombro * 2 + 36, height: 190, rx: 40, fill: cfg.mochila, stroke: CONTORNO, "stroke-width": LINHA }, corpo);
  }

  // Pernas e sapatos (um grupo por perna, para o passo da caminhada levantar cada uma)
  const pernas = el("g", {}, corpo);
  const calca = cfg.calca ?? "#3B4A63";
  const pernasG = [-1, 1].map((lado) => {
    const g = el("g", {}, pernas);
    membro(g, 200 + lado * 28 * L, 520, 200 + lado * 30 * L, 664, calca, 36 * Math.min(L, 1.25));
    el("ellipse", { cx: 200 + lado * 34 * L, cy: 684, rx: 32, ry: 15, fill: cfg.sapato ?? "#2A2F3A", stroke: CONTORNO, "stroke-width": LINHA }, g);
    return g;
  });

  // Tronco com um tom de sombra no lado direito
  el("path", { d: troncoD, fill: roupa, stroke: CONTORNO, "stroke-width": LINHA, "stroke-linejoin": "round" }, corpo);
  const detalhesTronco = el("g", { "clip-path": `url(#${id}-tronco)` }, corpo);
  desenharRoupa(detalhesTronco, cfg, ombro, topo, base);
  el("rect", { x: 200 + ombro * 0.5, y: topo - 10, width: ombro, height: 260, fill: sombra(roupa, 0.82), opacity: 0.55 }, detalhesTronco);
  el("path", { d: troncoD, fill: "none", stroke: CONTORNO, "stroke-width": LINHA, "stroke-linejoin": "round" }, corpo);
  if (cfg.mochila) {
    for (const lado of [-1, 1]) {
      el("path", { d: `M ${200 + lado * (ombro - 26)} ${topo + 2} C ${200 + lado * (ombro - 20)} 380 ${200 + lado * (ombro - 16)} 430 ${200 + lado * (ombro - 10)} 470`, fill: "none", stroke: sombra(cfg.mochila, 0.85), "stroke-width": 16, "stroke-linecap": "round" }, corpo);
    }
  }

  // Pescoço
  el("rect", { x: 180, y: 290, width: 40, height: 40, rx: 10, fill: pele, stroke: CONTORNO, "stroke-width": LINHA }, corpo);
  el("rect", { x: 183, y: 293, width: 34, height: 14, fill: peleSombra }, corpo);
  desenharGola(corpo, cfg, ombro, topo);

  // ---------- Cabeça ----------
  // Cabeça grande (estilo do vídeo): aumentada a partir do pescoço.
  const cabecaFixa = el("g", { transform: escalaCabeca }, corpo);
  const cabeca = el("g", {}, cabecaFixa);
  for (const lado of [-1, 1]) {
    el("circle", { cx: 200 + lado * (rx - 2), cy: 222, r: 22, fill: pele, stroke: CONTORNO, "stroke-width": LINHA }, cabeca);
    el("path", { d: `M ${200 + lado * (rx + 4)} 214 q ${lado * 8} 8 0 16`, fill: "none", stroke: peleSombra, "stroke-width": 5, "stroke-linecap": "round" }, cabeca);
  }
  el("ellipse", { cx: 200, cy: 200, rx, ry, fill: peleSombra }, cabeca);
  el("ellipse", { cx: 188, cy: 190, rx, ry, fill: pele, "clip-path": `url(#${id}-cabeca)` }, cabeca);
  el("ellipse", { cx: 200, cy: 200, rx, ry, fill: "none", stroke: CONTORNO, "stroke-width": LINHA }, cabeca);

  // Bochechas (aparecem na expressão feliz)
  const rubor = el("g", { opacity: 0 }, cabeca);
  for (const lado of [-1, 1]) el("ellipse", { cx: 200 + lado * 66, cy: 252, rx: 17, ry: 9, fill: "#E8806E", opacity: 0.55 }, rubor);

  // Olhos
  const olhoRx = cfg.olhos?.rx ?? 25;
  const olhoRy = cfg.olhos?.ry ?? 30;
  const olhos = [-1, 1].map((lado) => {
    const cx = 200 + lado * 45;
    const cy = 212;
    const g = el("g", {}, cabeca);
    const clip = `${id}-olho${lado}`;
    el("ellipse", { cx, cy, rx: olhoRx, ry: olhoRy }, el("clipPath", { id: clip }, defs));
    el("ellipse", { cx, cy, rx: olhoRx, ry: olhoRy, fill: "#FFFFFF" }, g);
    const dentro = el("g", { "clip-path": `url(#${clip})` }, g);
    const iris = el("g", {}, dentro);
    el("circle", { cx, cy: cy + 2, r: olhoRy * 0.55, fill: cfg.iris ?? "#4A2E1F" }, iris);
    el("circle", { cx, cy: cy + 2, r: olhoRy * 0.26, fill: "#111318" }, iris);
    el("circle", { cx: cx + 6, cy: cy - 6, r: 5, fill: "#FFFFFF" }, iris);
    const tampaCima = el("rect", { x: cx - olhoRx - 2, y: cy - olhoRy - 2, width: olhoRx * 2 + 4, height: 0, fill: pele }, dentro);
    const bordaCima = el("line", { x1: cx - olhoRx, x2: cx + olhoRx, stroke: CONTORNO, "stroke-width": 5 }, dentro);
    const tampaBaixo = el("rect", { x: cx - olhoRx - 2, y: cy + olhoRy + 2, width: olhoRx * 2 + 4, height: 0, fill: pele }, dentro);
    const bordaBaixo = el("line", { x1: cx - olhoRx, x2: cx + olhoRx, stroke: CONTORNO, "stroke-width": 4 }, dentro);
    el("ellipse", { cx, cy, rx: olhoRx, ry: olhoRy, fill: "none", stroke: CONTORNO, "stroke-width": 5 }, g);
    // Olho fechado (fim da piscada): um tracinho curvo.
    const fechado = el("path", { d: `M ${cx - olhoRx} ${cy + 2} Q ${cx} ${cy + 12} ${cx + olhoRx} ${cy + 2}`, fill: "none", stroke: CONTORNO, "stroke-width": 6, "stroke-linecap": "round", display: "none" }, cabeca);
    const sobrancelha = el("path", { fill: "none", stroke: cfg.sobrancelha ?? sombra(cabeloCor, 0.9), "stroke-width": 10, "stroke-linecap": "round" }, cabeca);
    return { lado, cx, cy, g, fechado, iris, tampaCima, bordaCima, tampaBaixo, bordaBaixo, sobrancelha };
  });

  // Nariz
  el("path", { d: "M 194 238 Q 200 250 207 239", fill: "none", stroke: sombra(pele, 0.62), "stroke-width": 5, "stroke-linecap": "round" }, cabeca);

  // Barba (Ricardo) fica por baixo da boca
  if (cfg.barba) {
    el("path", { d: "M 98 236 C 104 300 150 320 200 320 C 250 320 296 300 302 236 C 292 262 270 276 248 282 C 236 292 220 298 200 298 C 180 298 164 292 152 282 C 130 276 108 262 98 236 Z", fill: cfg.barba, stroke: CONTORNO, "stroke-width": 4, "stroke-linejoin": "round" }, cabeca);
  }

  // Boca: uma linha (fechada) ou uma forma escura com língua (aberta)
  const boca = el("g", { transform: "translate(200 270)" }, cabeca);
  const bocaLinha = el("path", { fill: "none", stroke: CONTORNO, "stroke-width": 6, "stroke-linecap": "round" }, boca);
  const bocaForma = el("path", { fill: "#6B1F2A", stroke: CONTORNO, "stroke-width": 5, "stroke-linejoin": "round" }, boca);
  const lingua = el("ellipse", { rx: 12, ry: 6, fill: "#E86A6A" }, boca);
  if (cfg.barba) {
    el("path", { d: "M 166 256 C 182 244 194 248 200 253 C 206 248 218 244 234 256 C 220 262 208 261 200 258 C 192 261 180 262 166 256 Z", fill: cfg.barba, stroke: CONTORNO, "stroke-width": 4, "stroke-linejoin": "round" }, cabeca);
  }

  // Cabelo da frente
  el("path", { d: cabelo.frente, fill: cabeloCor, stroke: CONTORNO, "stroke-width": LINHA, "stroke-linejoin": "round" }, cabeca);
  if (cabelo.detalhe) el("path", { d: cabelo.detalhe, fill: "none", stroke: sombra(cabeloCor, 0.7), "stroke-width": 4, "stroke-linecap": "round" }, cabeca);

  desenharAcessoriosCabeca(cabeca, cfg);

  // ---------- Braços (por último: ficam na frente do tronco) ----------
  const grossura = 28 * Math.min(L, 1.25);
  const bracos = [-1, 1].map((lado) => {
    const ombroG = el("g", {}, corpo);
    membro(ombroG, 0, 0, 0, 90, cfg.manga ?? roupa, grossura);
    const antebraco = el("g", {}, ombroG);
    membro(antebraco, 0, 0, 0, 78, cfg.manga ?? roupa, grossura);
    el("circle", { cx: 0, cy: 90, r: 19, fill: pele, stroke: CONTORNO, "stroke-width": LINHA }, antebraco);
    // Celular na mão (só no braço do lado direito da tela)
    let celular = null;
    if (lado === 1) {
      celular = el("g", { transform: "translate(0 96) rotate(-8)", display: "none" }, antebraco);
      el("rect", { x: -17, y: -34, width: 34, height: 60, rx: 7, fill: "#1E2433", stroke: CONTORNO, "stroke-width": 4 }, celular);
      el("rect", { x: -12, y: -28, width: 24, height: 46, rx: 4, fill: "#EAF0F8" }, celular);
      el("rect", { x: -8, y: -22, width: 16, height: 5, rx: 2, fill: "#1F4E8C" }, celular);
      el("circle", { cx: 0, cy: 4, r: 17, fill: pele, stroke: CONTORNO, "stroke-width": LINHA }, celular); // polegar por cima
    }
    return { lado, ombroG, antebraco, celular, x: 200 + lado * (ombro - 12), y: 344 };
  });

  // ---------- Pose ----------
  function posar(pose = {}) {
    const ex = EXPRESSOES[pose.expressao ?? "neutro"];
    const respira = pose.respirar ?? 0; // -1 a 1
    corpo.setAttribute("transform", `translate(${pose.x ?? 0} ${(pose.y ?? 0) + respira * 2}) rotate(${pose.inclinar ?? 0} 200 690)`);
    // Passo: de -1 a 1; positivo levanta a perna da esquerda da tela, negativo a da direita.
    const passo = pose.passo ?? 0;
    pernasG[0].setAttribute("transform", `translate(0 ${-Math.max(0, passo) * 26})`);
    pernasG[1].setAttribute("transform", `translate(0 ${-Math.max(0, -passo) * 26})`);
    const rotCabeca = (pose.cabeca?.rot ?? 0) + (pose.expressao === "desanimado" ? 4 : 0);
    const yCabeca = (pose.cabeca?.y ?? 0) + ex.cabeca - respira * 1.5;
    const transformaCabeca = `translate(0 ${yCabeca}) rotate(${rotCabeca} 200 300)`;
    cabeca.setAttribute("transform", transformaCabeca);
    cabeloTras.setAttribute("transform", transformaCabeca);
    rubor.setAttribute("opacity", String(pose.rubor ?? ex.rubor));

    const piscar = pose.piscar ?? 0;
    const olhar = { x: pose.olhar?.x ?? 0, y: (pose.olhar?.y ?? 0) + ex.olhar };
    for (const o of olhos) {
      o.iris.setAttribute("transform", `translate(${olhar.x} ${olhar.y})`);
      const altura = olhoRy * 2 + 4;
      // Piscar: o olho achata na vertical; quase fechado, vira um tracinho curvo.
      const achata = 1 - 0.9 * piscar;
      o.g.setAttribute("transform", `translate(${o.cx} ${o.cy}) scale(1 ${achata}) translate(${-o.cx} ${-o.cy})`);
      o.g.setAttribute("display", piscar > 0.7 ? "none" : "inline");
      o.fechado.setAttribute("display", piscar > 0.7 ? "inline" : "none");
      const cima = ex.palpebra[0];
      const baixo = ex.palpebra[1];
      const yCima = o.cy - olhoRy - 2 + altura * cima;
      o.tampaCima.setAttribute("height", String(altura * cima));
      o.bordaCima.setAttribute("y1", String(yCima));
      o.bordaCima.setAttribute("y2", String(yCima));
      o.bordaCima.setAttribute("opacity", cima > 0.03 ? "1" : "0");
      const yBaixo = o.cy + olhoRy + 2 - altura * baixo;
      o.tampaBaixo.setAttribute("y", String(yBaixo));
      o.tampaBaixo.setAttribute("height", String(altura * baixo));
      o.bordaBaixo.setAttribute("y1", String(yBaixo));
      o.bordaBaixo.setAttribute("y2", String(yBaixo));
      o.bordaBaixo.setAttribute("opacity", baixo > 0.03 ? "1" : "0");
      // Sobrancelha: ponta de dentro, meio e ponta de fora
      const [dIn, dOut, arco] = ex.sobrancelha;
      const yb = 166 + (pose.sobrancelha ?? 0);
      const xin = o.cx - o.lado * 20;
      const xout = o.cx + o.lado * 26;
      o.sobrancelha.setAttribute("d", `M ${xin} ${yb + dIn} Q ${o.cx} ${yb - arco + (dIn + dOut) / 2} ${xout} ${yb + dOut}`);
    }

    // Boca: formato da fala (0, 1, 2) somado à abertura da expressão
    const { w, c, o: o0 } = ex.boca;
    const abre = o0 + ABERTURAS[pose.boca ?? 0];
    if (abre < 1) {
      bocaLinha.setAttribute("d", `M ${-w} ${-c} Q 0 ${c * 1.6} ${w} ${-c}`);
      bocaLinha.setAttribute("display", "inline");
      bocaForma.setAttribute("display", "none");
      lingua.setAttribute("display", "none");
    } else {
      // Forma arredondada: lábio de cima quase reto, de baixo em "U". Abre mais, alarga um pouco.
      const largura = w * (1 + Math.min(abre, 40) / 90);
      const fundo = -c + abre * 1.35;
      bocaForma.setAttribute("d", `M ${-largura} ${-c} Q 0 ${-c * 0.4 - abre * 0.2} ${largura} ${-c} C ${largura * 0.95} ${fundo} ${-largura * 0.95} ${fundo} ${-largura} ${-c} Z`);
      bocaForma.setAttribute("display", "inline");
      bocaLinha.setAttribute("display", "none");
      lingua.setAttribute("cx", "0");
      lingua.setAttribute("cy", String(-c + abre * 0.82));
      lingua.setAttribute("rx", String(Math.max(6, largura * 0.45)));
      lingua.setAttribute("ry", String(Math.max(4, abre * 0.22)));
      lingua.setAttribute("display", abre > 8 ? "inline" : "none");
    }

    // Braços: ângulo do ombro e do cotovelo em graus (positivo abre para fora do corpo)
    const caido = pose.expressao === "desanimado" ? 4 : 0;
    for (const b of bracos) {
      const p = (b.lado === -1 ? pose.bracoE : pose.bracoD) ?? { ombro: 10, cotovelo: -6 };
      const rotOmbro = -b.lado * p.ombro;
      const rotCotovelo = -b.lado * p.cotovelo;
      b.ombroG.setAttribute("transform", `translate(${b.x} ${b.y + caido}) rotate(${rotOmbro})`);
      b.antebraco.setAttribute("transform", `translate(0 90) rotate(${rotCotovelo})`);
      if (b.celular) {
        b.celular.setAttribute("display", pose.celular ? "inline" : "none");
        // Desfaz a rotação do braço: o celular fica sempre em pé, virado para quem segura.
        b.celular.setAttribute("transform", `translate(0 92) rotate(${-(rotOmbro + rotCotovelo) - 6})`);
      }
    }
  }

  posar({});
  return { el: svg, posar, cfg };
}

// ---------- Roupas ----------
function desenharRoupa(g, cfg, ombro, topo, base) {
  const escuro = sombra(cfg.roupa, 0.7);
  switch (cfg.traje) {
    case "moletom": // bolso canguru e cordões
      el("path", { d: `M ${200 - ombro * 0.6} 470 Q 200 450 ${200 + ombro * 0.6} 470 L ${200 + ombro * 0.7} 528 L ${200 - ombro * 0.7} 528 Z`, fill: "none", stroke: escuro, "stroke-width": 5, "stroke-linejoin": "round" }, g);
      el("path", { d: `M 186 ${topo + 14} L 182 ${topo + 70} M 214 ${topo + 14} L 218 ${topo + 70}`, stroke: "#EAF0F8", "stroke-width": 5, "stroke-linecap": "round" }, g);
      break;
    case "cardiga": // cardigã aberto com camisa clara no meio
    case "blazer": {
      const meio = cfg.traje === "blazer" ? 26 : 22;
      el("path", { d: `M ${200 - meio} ${topo} L 200 ${topo + 110} L ${200 + meio} ${topo} Z M ${200 - 14} ${topo + 100} L ${200 + 14} ${topo + 100} L ${200 + 10} ${base + 10} L ${200 - 10} ${base + 10} Z`, fill: cfg.camisa ?? "#F5F7FA" }, g);
      el("path", { d: `M ${200 - meio} ${topo} L 200 ${topo + 110} L 200 ${base + 10} M ${200 + meio} ${topo} L 200 ${topo + 110}`, fill: "none", stroke: escuro, "stroke-width": 5, "stroke-linejoin": "round" }, g);
      for (const y of [topo + 140, topo + 180]) el("circle", { cx: 212, cy: y, r: 5, fill: escuro }, g);
      if (cfg.traje === "blazer") {
        el("path", { d: `M ${200 - meio - 4} ${topo} L ${200 - 40} ${topo + 70} L ${200 - 8} ${topo + 104} M ${200 + meio + 4} ${topo} L ${200 + 40} ${topo + 70} L ${200 + 8} ${topo + 104}`, fill: "none", stroke: escuro, "stroke-width": 5, "stroke-linejoin": "round" }, g);
      }
      break;
    }
    case "blusa": // decote redondo e uma prega
      el("path", { d: `M 170 ${topo} Q 200 ${topo + 40} 230 ${topo}`, fill: sombra(cfg.roupa, 0.85), stroke: escuro, "stroke-width": 5 }, g);
      el("path", { d: `M 200 ${topo + 60} L 200 ${topo + 110}`, stroke: escuro, "stroke-width": 4, "stroke-linecap": "round" }, g);
      break;
    case "camiseta":
    default:
      if (cfg.estampa) {
        el("rect", { x: 200 - 26, y: topo + 70, width: 52, height: 36, rx: 8, fill: cfg.estampa, opacity: 0.9 }, g);
      }
      break;
  }
}

function desenharGola(g, cfg, ombro, topo) {
  const escuro = sombra(cfg.roupa, 0.7);
  if (cfg.traje === "moletom") {
    // Capuz caído em volta do pescoço
    el("path", { d: `M ${200 - 58} ${topo + 6} C ${200 - 50} ${topo - 16} ${200 + 50} ${topo - 16} ${200 + 58} ${topo + 6} C ${200 + 40} ${topo + 30} ${200 - 40} ${topo + 30} ${200 - 58} ${topo + 6} Z`, fill: sombra(cfg.roupa, 0.85), stroke: CONTORNO, "stroke-width": LINHA, "stroke-linejoin": "round" }, g);
  } else if (cfg.traje === "cardiga" || cfg.traje === "blazer") {
    // Gola da camisa
    el("path", { d: `M 178 ${topo - 4} L 200 ${topo + 26} L 172 ${topo + 22} Z M 222 ${topo - 4} L 200 ${topo + 26} L 228 ${topo + 22} Z`, fill: cfg.camisa ?? "#F5F7FA", stroke: CONTORNO, "stroke-width": 4, "stroke-linejoin": "round" }, g);
  } else if (cfg.traje === "camiseta") {
    el("path", { d: `M 176 ${topo} Q 200 ${topo + 22} 224 ${topo}`, fill: "none", stroke: escuro, "stroke-width": 5, "stroke-linecap": "round" }, g);
  }
  if (cfg.cracha) {
    el("path", { d: `M 184 ${topo + 4} L 200 ${topo + 96} L 216 ${topo + 4}`, fill: "none", stroke: "#1F4E8C", "stroke-width": 6, "stroke-linejoin": "round" }, g);
    const c = el("g", { transform: `translate(200 ${topo + 96}) rotate(-4)` }, g);
    el("rect", { x: -24, y: 0, width: 48, height: 62, rx: 6, fill: "#FFFFFF", stroke: CONTORNO, "stroke-width": 4 }, c);
    el("rect", { x: -24, y: 0, width: 48, height: 16, rx: 6, fill: "#0B2545" }, c);
    el("circle", { cx: 0, cy: 30, r: 8, fill: "#EAF0F8", stroke: "#1F4E8C", "stroke-width": 3 }, c);
    el("rect", { x: -14, y: 44, width: 28, height: 4, rx: 2, fill: "#56677F" }, c);
    el("rect", { x: -10, y: 52, width: 20, height: 3, rx: 1.5, fill: "#CBD5E1" }, c);
  }
}

function desenharAcessoriosCabeca(g, cfg) {
  if (cfg.oculos) {
    for (const lado of [-1, 1]) {
      el("rect", { x: 200 + lado * 45 - 34, y: 180, width: 68, height: 62, rx: 18, fill: "#EAF0F8", "fill-opacity": 0.18, stroke: cfg.oculos, "stroke-width": 6 }, g);
    }
    el("path", { d: "M 189 204 Q 200 196 211 204", fill: "none", stroke: cfg.oculos, "stroke-width": 6, "stroke-linecap": "round" }, g);
    el("path", { d: "M 121 198 L 88 194 M 279 198 L 312 194", fill: "none", stroke: cfg.oculos, "stroke-width": 6, "stroke-linecap": "round" }, g);
  }
  if (cfg.bone) {
    el("path", { d: "M 84 170 C 80 96 130 60 200 60 C 270 60 320 96 316 170 Z", fill: cfg.bone, stroke: CONTORNO, "stroke-width": LINHA, "stroke-linejoin": "round" }, g);
    el("path", { d: "M 200 62 L 200 168 M 140 74 C 128 110 124 140 124 168 M 260 74 C 272 110 276 140 276 168", fill: "none", stroke: sombra(cfg.bone, 0.75), "stroke-width": 4 }, g);
    el("path", { d: "M 76 172 C 130 150 270 150 324 172 C 318 192 82 192 76 172 Z", fill: sombra(cfg.bone, 0.85), stroke: CONTORNO, "stroke-width": LINHA, "stroke-linejoin": "round" }, g);
    el("circle", { cx: 200, cy: 62, r: 9, fill: sombra(cfg.bone, 0.85), stroke: CONTORNO, "stroke-width": 4 }, g);
  }
  if (cfg.headset) {
    el("path", { d: "M 88 222 C 84 70 316 70 312 222", fill: "none", stroke: CONTORNO, "stroke-width": 14, "stroke-linecap": "round" }, g);
    el("path", { d: "M 88 222 C 84 70 316 70 312 222", fill: "none", stroke: "#56677F", "stroke-width": 7, "stroke-linecap": "round" }, g);
    for (const lado of [-1, 1]) el("rect", { x: 200 + lado * 116 - 16, y: 198, width: 32, height: 50, rx: 12, fill: "#3B4A63", stroke: CONTORNO, "stroke-width": 5 }, g);
    el("path", { d: "M 92 246 C 100 292 136 300 166 292", fill: "none", stroke: CONTORNO, "stroke-width": 6, "stroke-linecap": "round" }, g);
    el("circle", { cx: 170, cy: 291, r: 9, fill: "#3B4A63", stroke: CONTORNO, "stroke-width": 4 }, g);
  }
  if (cfg.brincos) {
    for (const lado of [-1, 1]) el("circle", { cx: 200 + lado * 116, cy: 250, r: 7, fill: cfg.brincos, stroke: CONTORNO, "stroke-width": 3 }, g);
  }
}

// ---------- Movimentos prontos (funções do tempo) ----------

// Piscada: 0 (aberto) a 1 (fechado). Cada personagem tem a sua semente, para não piscarem juntos.
// Uma piscada a cada 2,5–5 s, durando 0,16 s.
export function piscada(t, semente = 1) {
  const r = mulberry32(semente * 9973);
  let inicio = 0.6 + r() * 2;
  while (inicio < t + 0.2) {
    const d = t - inicio;
    if (d >= 0 && d < 0.16) return Math.sin((d / 0.16) * Math.PI);
    inicio += 2.5 + r() * 2.5;
  }
  return 0;
}

// Respiração suave, de -1 a 1.
export const respiracao = (t, semente = 0) => Math.sin(t * 1.6 + semente);

// Braços parados ao lado do corpo.
export const poseParado = () => ({ bracoE: { ombro: 10, cotovelo: -6 }, bracoD: { ombro: 10, cotovelo: -6 } });

// Acenando com o braço do lado direito da tela.
export const poseAcenando = (t) => ({
  bracoE: { ombro: 10, cotovelo: -6 },
  bracoD: { ombro: 150, cotovelo: -20 + 28 * Math.sin(t * Math.PI * 5) },
});

// Digitando: antebraços para o centro, mãos batendo alternadas.
export const poseDigitando = (t) => ({
  bracoE: { ombro: -14, cotovelo: -78 + 6 * Math.sin(t * 22) },
  bracoD: { ombro: -14, cotovelo: -78 + 6 * Math.sin(t * 22 + 2.1) },
});

// Segurando o celular na frente do peito (mão direita da tela).
export const poseCelular = () => ({
  celular: true,
  bracoE: { ombro: 10, cotovelo: -6 },
  bracoD: { ombro: -6, cotovelo: -96 },
});

// Andando (vista de frente): pernas alternadas, corpo sobe e desce, braços balançam.
// `t` é o tempo desde que começou a andar; `ritmo` é o número de passos por segundo.
export function poseAndando(t, ritmo = 2.4) {
  const fase = Math.sin(t * Math.PI * ritmo);
  return {
    passo: fase,
    y: -Math.abs(fase) * 10,
    inclinar: fase * 2.5,
    bracoE: { ombro: 12 + 10 * fase, cotovelo: -8 },
    bracoD: { ombro: 12 - 10 * fase, cotovelo: -8 },
  };
}

// Formato de boca a partir do volume da fala, de 0 a 1 (locução, Etapa 8).
export const bocaDaAmplitude = (a) => (a < 0.12 ? 0 : a < 0.45 ? 1 : 2);

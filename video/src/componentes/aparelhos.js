// Aparelhos das cenas 5 a 8: notebook (telas de desktop) e celular (telas do aluno), com as capturas
// do sistema dentro. Cada aparelho tem uma "tela" e, dentro dela, PÁGINAS: uma camada do tamanho
// natural da captura (ex.: 3072 × 1728), onde a cena põe a imagem e os detalhes animados por cima
// usando as coordenadas da própria captura (medidas em pixels da imagem).
//
//   const nb = criarNotebook(raiz, 1240);                 // tela com 1240 px de largura no palco
//   const chamada = nb.pagina(3072, 2702, "c05-chamada-cinematica-pagina.png");
//   chamada.focar(1164, 1200, 1.6);                       // centra esse ponto da captura, com zoom 1,6
//   nb.colocar(600, 110);                                 // canto de cima da tampa no palco
//
// focar() nunca deixa aparecer borda vazia: o ponto é "empurrado" para dentro da captura.
// O cursor (notebook) e o toque (celular) ficam na camada da tela, sempre do mesmo tamanho,
// e são posicionados também em coordenadas da captura (paraTela converte).

const NS = "http://www.w3.org/2000/svg";

function div(pai, estilo = "", classe = "") {
  const d = document.createElement("div");
  if (classe) d.className = classe;
  d.style.cssText = estilo;
  pai.appendChild(d);
  return d;
}

// Tela com páginas. `largura` × `altura` em px do palco.
function criarTela(tela, largura, altura) {
  const paginas = [];
  return {
    paginas,
    pagina(cl, ca, imagem) {
      const el = div(tela, `position:absolute;left:0;top:0;width:${cl}px;height:${ca}px;transform-origin:0 0;will-change:transform`);
      if (imagem) {
        const img = document.createElement("img");
        img.src = `public/telas/${imagem}`;
        img.alt = "";
        img.style.cssText = `position:absolute;left:0;top:0;width:${cl}px;height:${ca}px`;
        el.appendChild(img);
      }
      const k = largura / cl; // escala com a captura inteira na largura da tela
      let atual = { tx: 0, ty: 0, s: k };
      const pagina = {
        el,
        k,
        // Centra o ponto (cx, cy) da captura com zoom z; dx/dy empurram a página (troca de tela).
        focar(cx, cy, z = 1, dx = 0, dy = 0) {
          const s = k * z;
          const tx = Math.min(0, Math.max(largura - cl * s, largura / 2 - cx * s));
          const ty = Math.min(0, Math.max(altura - ca * s, altura / 2 - cy * s));
          atual = { tx: tx + dx, ty: ty + dy, s };
          el.style.transform = `translate(${atual.tx}px, ${atual.ty}px) scale(${s})`;
        },
        // Ponto da captura → ponto da tela (px do palco, relativo ao canto da tela).
        paraTela(x, y) {
          return { x: atual.tx + x * atual.s, y: atual.ty + y * atual.s };
        },
        mostrar(visivel) {
          el.style.display = visivel ? "block" : "none";
        },
        // Peça solta por cima da captura (texto, capa branca, realce...), em px da captura.
        peca(x, y, l, a, estilo = "", html = "") {
          const p = div(el, `position:absolute;left:${x}px;top:${y}px;width:${l}px;height:${a}px;${estilo}`);
          p.innerHTML = html;
          return p;
        },
      };
      pagina.focar(0, 0, 1);
      paginas.push(pagina);
      return pagina;
    },
  };
}

// ---------- Notebook ----------
export function criarNotebook(pai, largura = 1240) {
  const altura = Math.round((largura * 9) / 16);
  const borda = 22;
  const queixo = 16;
  const caixa = div(pai, `width:${largura + borda * 2}px;height:${altura + borda * 2 + queixo + 34}px`, "peca");
  caixa.innerHTML = `
    <div style="position:absolute;left:0;top:0;width:${largura + borda * 2}px;height:${altura + borda * 2 + queixo}px;
         border-radius:28px;background:#1E2433;box-shadow:0 40px 70px -30px rgba(3,10,25,.7)"></div>
    <div style="position:absolute;left:${(largura + borda * 2) / 2 - 5}px;top:8px;width:10px;height:10px;border-radius:50%;background:#3B4A63"></div>
    <div style="position:absolute;left:-70px;top:${altura + borda * 2 + queixo - 2}px;width:${largura + borda * 2 + 140}px;height:30px;
         border-radius:4px 4px 22px 22px;background:#C8D3E2;box-shadow:inset 0 -9px 0 #9FB0C8"></div>
    <div style="position:absolute;left:${(largura + borda * 2) / 2 - 90}px;top:${altura + borda * 2 + queixo - 2}px;width:180px;height:10px;
         border-radius:0 0 10px 10px;background:#9FB0C8"></div>`;
  const tela = div(caixa, `position:absolute;left:${borda}px;top:${borda}px;width:${largura}px;height:${altura}px;
    border-radius:8px;overflow:hidden;background:#F5F7FA`);
  const camadaPaginas = div(tela, "position:absolute;inset:0;z-index:0"); // contexto próprio: z-index das páginas não passa por cima da moldura
  const sobre = div(tela, "position:absolute;inset:0;pointer-events:none");
  const t = criarTela(camadaPaginas, largura, altura);

  // Cursor do mouse: seta branca com contorno escuro; clicar = encolhe e solta um anel.
  const cursor = div(sobre, "position:absolute;left:0;top:0;width:60px;height:60px;transform-origin:0 0");
  cursor.innerHTML = `
    <div data-anel style="position:absolute;left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;border:5px solid #1F4E8C"></div>
    <svg width="44" height="56" viewBox="0 0 22 28" style="position:absolute;left:-4px;top:-3px;overflow:visible">
      <path d="M2 2 L2 22 L7.5 17 L11 25.5 L14.5 24 L11 16 L18.5 16 Z" fill="#fff" stroke="#0B2545" stroke-width="2" stroke-linejoin="round"/>
    </svg>`;
  const anel = cursor.querySelector("[data-anel]");

  return {
    el: caixa,
    largura,
    altura,
    tela,
    sobre,
    pagina: t.pagina,
    colocar(x, y, escala = 1, opacidade = 1) {
      caixa.style.transform = `translate(${x}px, ${y}px) scale(${escala})`;
      caixa.style.opacity = String(opacidade);
      caixa.style.display = opacidade <= 0 ? "none" : "block";
    },
    // Cursor no ponto (x, y) da TELA; clique de 0 a 1 (0 = nada, sobe e desce durante o clique).
    cursor(x, y, visivel = 1, clique = 0) {
      cursor.style.display = visivel > 0 ? "block" : "none";
      cursor.style.opacity = String(visivel);
      const aperta = Math.sin(Math.min(1, clique * 2.5) * Math.PI);
      cursor.style.transform = `translate(${x}px, ${y}px) scale(${1 - 0.15 * aperta})`;
      anel.style.opacity = String(clique > 0 && clique < 1 ? 1 - clique : 0);
      anel.style.transform = `scale(${0.4 + clique * 1.4})`;
    },
  };
}

// ---------- Celular ----------
// Capturas do celular: 1170 × 2532 (390 × 844 em 3×).
export function criarCelular(pai, largura = 380) {
  const altura = Math.round((largura * 2532) / 1170);
  const borda = 16;
  const caixa = div(pai, `width:${largura + borda * 2}px;height:${altura + borda * 2}px`, "peca");
  caixa.innerHTML = `
    <div style="position:absolute;inset:0;border-radius:${58 + borda}px;background:#1E2433;
         box-shadow:0 40px 70px -30px rgba(3,10,25,.75), inset 0 0 0 3px #3B4A63"></div>`;
  const tela = div(caixa, `position:absolute;left:${borda}px;top:${borda}px;width:${largura}px;height:${altura}px;
    border-radius:58px;overflow:hidden;background:#F5F7FA`);
  const camadaPaginas = div(tela, "position:absolute;inset:0;z-index:0"); // contexto próprio: z-index das páginas não passa por cima da moldura
  const sobre = div(tela, "position:absolute;inset:0;pointer-events:none");
  // Ilha da câmera
  div(caixa, `position:absolute;left:${borda + largura / 2 - 56}px;top:${borda + 12}px;width:112px;height:32px;border-radius:16px;background:#0B0F18`);
  const t = criarTela(camadaPaginas, largura, altura);

  // Toque do dedo: círculo que aparece e se abre.
  const toque = div(sobre, "position:absolute;left:0;top:0;width:0;height:0");
  toque.innerHTML = `
    <div data-dedo style="position:absolute;left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;background:rgba(31,78,140,.35);border:3px solid rgba(31,78,140,.7)"></div>
    <div data-anel style="position:absolute;left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;border:4px solid #1F4E8C"></div>`;
  const dedo = toque.querySelector("[data-dedo]");
  const anel = toque.querySelector("[data-anel]");

  return {
    el: caixa,
    largura,
    altura,
    tela,
    sobre,
    pagina: t.pagina,
    colocar(x, y, escala = 1, opacidade = 1, giro = 0) {
      caixa.style.transform = `translate(${x}px, ${y}px) scale(${escala}) rotate(${giro}deg)`;
      caixa.style.opacity = String(opacidade);
      caixa.style.display = opacidade <= 0 ? "none" : "block";
    },
    // Toque no ponto (x, y) da TELA; p de 0 a 1 (0 ou 1 = escondido).
    tocar(x, y, p) {
      const ativo = p > 0 && p < 1;
      toque.style.display = ativo ? "block" : "none";
      if (!ativo) return;
      toque.style.transform = `translate(${x}px, ${y}px)`;
      dedo.style.opacity = String(Math.sin(p * Math.PI));
      dedo.style.transform = `scale(${0.7 + 0.3 * Math.sin(p * Math.PI)})`;
      anel.style.opacity = String(1 - p);
      anel.style.transform = `scale(${0.5 + p * 1.6})`;
    },
  };
}

// ---------- Realce ----------
// Contorno arredondado na cor primária em volta de uma parte da captura (para guiar o olho).
// Fica dentro da página: acompanha o zoom. `p` de 0 a 1 desenha o contorno.
export function criarRealce(pagina, x, y, l, a, raio = 18, espessura = 8) {
  const svg = document.createElementNS(NS, "svg");
  const m = espessura * 2;
  svg.setAttribute("width", String(l + m * 2));
  svg.setAttribute("height", String(a + m * 2));
  svg.style.cssText = `position:absolute;left:${x - m}px;top:${y - m}px;overflow:visible;pointer-events:none`;
  const r = document.createElementNS(NS, "rect");
  r.setAttribute("x", String(m));
  r.setAttribute("y", String(m));
  r.setAttribute("width", String(l));
  r.setAttribute("height", String(a));
  r.setAttribute("rx", String(raio));
  r.setAttribute("fill", "none");
  r.setAttribute("stroke", "#1F4E8C");
  r.setAttribute("stroke-width", String(espessura));
  r.setAttribute("stroke-linecap", "round");
  svg.appendChild(r);
  pagina.el.appendChild(svg);
  const perimetro = 2 * (l + a);
  r.style.strokeDasharray = String(perimetro);
  // p desenha o contorno (0 a 1); `some` de 0 a 1 apaga.
  return function desenhar(p, some = 0) {
    const visivel = p > 0 && some < 1;
    svg.style.display = visivel ? "block" : "none";
    if (!visivel) return;
    r.style.strokeDashoffset = String(perimetro * (1 - Math.min(1, p)));
    svg.style.opacity = String(Math.min(1, p * 1.5) * (1 - some));
  };
}

// ---------- Área principal que desce ----------
// Depois de salvar, o Django recarrega a página com a mensagem verde no topo da área principal, e
// o resto do conteúdo desce. Para animar isso, a área à direita do menu (a partir de x0, abaixo da
// barra do topo em y0) é uma cópia da captura que pode descer; tudo o que a cena põe por cima do
// conteúdo vai nela (com as coordenadas da captura). O menu lateral e o topo ficam parados.
// `m` ajusta a mensagem: posição (esq, topo), tamanho (altura, fonte) e quanto o conteúdo desce.
// O padrão é o desktop (captura em 1,6×); o celular (3×) passa os seus valores.
export function criarPrincipal(pagina, imagem, cl, ca, x0 = 500, y0 = 160, m = {}) {
  const { esq = 19, topo = 40, altura = 74, fonte = 23, desce = 100, raio = 16, borda = 2, pad = 26 } = m;
  const area = document.createElement("div");
  area.style.cssText = `position:absolute;left:${x0}px;top:${y0}px;width:${cl - x0}px;height:${ca - y0}px;overflow:hidden;background:#F6F8FB`;
  pagina.el.appendChild(area);
  const dentro = document.createElement("div");
  dentro.style.cssText = `position:absolute;left:${-x0}px;top:${-y0}px;width:${cl}px;height:${ca}px`;
  area.appendChild(dentro);
  // Só a parte abaixo do topo (o topo de cima fica na imagem de baixo, parado).
  dentro.innerHTML = `<img src="public/telas/${imagem}" alt="" style="position:absolute;left:0;top:0;width:${cl}px;height:${ca}px;clip-path:inset(${y0}px 0 0 ${x0}px)">`;
  // Mensagem do Django (componentes/mensagens.html): verde, cantos arredondados, texto pequeno.
  const banner = document.createElement("div");
  banner.style.cssText = `position:absolute;left:${esq}px;top:${topo}px;width:${cl - x0 - esq * 2 - 7}px;height:${altura}px;
    border-radius:${raio}px;border:${borda}px solid #B9F8CF;background:#F0FDF4;color:#016630;font-size:${fonte}px;line-height:1.43;
    align-items:center;padding:0 ${pad}px;display:none`;
  area.appendChild(banner);
  return {
    dentro,
    peca(x, y, l, a, estilo = "", html = "") {
      const p = document.createElement("div");
      p.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${l}px;height:${a}px;${estilo}`;
      p.innerHTML = html;
      dentro.appendChild(p);
      return p;
    },
    // Mensagem verde com o texto dado; p de 0 a 1 (o conteúdo desce 100 px junto).
    mensagem(texto, p) {
      banner.textContent = texto;
      banner.style.display = p > 0 ? "flex" : "none";
      banner.style.opacity = String(p);
      dentro.style.transform = `translateY(${desce * Math.min(1, p * 1.4)}px)`;
    },
  };
}

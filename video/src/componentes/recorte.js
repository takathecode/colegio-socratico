// Recorte de uma captura: mostra só o retângulo (x, y, l, a) da imagem, em px da captura, numa
// janela de `largura` px do palco. Detalhes animados por cima usam as coordenadas da captura.
//
//   const r = criarRecorte(pai, "c10-login-bloqueado.png", 1720, 215, 890, 890, 560);
//   const selo = r.peca(1751, 402, 830, 268, "border:6px solid #1F4E8C");   // em px da captura
//   r.el                                                                   // a janela (para mover)

export function criarRecorte(pai, imagem, x, y, l, a, largura, estilo = "") {
  const escala = largura / l;
  const janela = document.createElement("div");
  janela.style.cssText = `position:relative;width:${largura}px;height:${Math.round(a * escala)}px;overflow:hidden;${estilo}`;
  const dentro = document.createElement("div");
  dentro.style.cssText = `position:absolute;left:0;top:0;transform-origin:0 0;transform:scale(${escala}) translate(${-x}px, ${-y}px)`;
  dentro.innerHTML = `<img src="public/telas/${imagem}" alt="" style="display:block">`;
  janela.appendChild(dentro);
  pai.appendChild(janela);
  return {
    el: janela,
    escala,
    altura: a * escala,
    // Peça solta em px da captura (fica dentro do recorte e acompanha a escala).
    peca(px, py, pl, pa, css = "", html = "") {
      const p = document.createElement("div");
      p.style.cssText = `position:absolute;left:${px}px;top:${py}px;width:${pl}px;height:${pa}px;${css}`;
      p.innerHTML = html;
      dentro.appendChild(p);
      return p;
    },
    // Ponto da captura → ponto dentro da janela (px do palco).
    paraJanela(px, py) {
      return { x: (px - x) * escala, y: (py - y) * escala };
    },
  };
}

// Ícones (traço do Lucide, licença ISC), desenhados em SVG com a cor dada.
const TRACOS = {
  cadeado: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  cadeadoAberto: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
  escudo: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  historico: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  conversa: '<path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/>',
  arquivo: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  planilha: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>',
  email: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  chave: '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
  relogio: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
};

export function icone(nome, tamanho = 48, cor = "#fff", espessura = 2) {
  return `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="${espessura}"
    stroke-linecap="round" stroke-linejoin="round" style="display:block;color:${cor}">${TRACOS[nome]}</svg>`;
}

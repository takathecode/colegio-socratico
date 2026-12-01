// Elenco do vídeo: configuração de cada personagem para o rig.js. Personagens originais.
// Roupas em tons da paleta do sistema, um pouco apagados: o azul-primária fica como destaque
// (só o moletom do Matheus usa a primária de verdade, porque ele é o protagonista).

const PELE = {
  clara: "#F6D9BF",
  rosada: "#F9E1CF",   // bem clarinha (Nicolas)
  quente: "#F0CFA8",   // clara amarelada (Felippe)
  media: "#DDA67E",
  morena: "#B27A52",
  escura: "#7E4E33",
};

// ---------- Principais (dados do popular_demo) ----------

// Coordenadora (coord01): blazer marinho apagado, crachá do Instituto.
export const MARTA = {
  nome: "Marta Oliveira", papel: "Coordenação",
  pele: PELE.clara, cabelo: "#5A3524", penteado: "chanel", iris: "#5B3A26",
  traje: "blazer", roupa: "#2E4266", camisa: "#EAF0F8", calca: "#26334D",
  cracha: true, brincos: "#D7DEE8", altura: 1,
};

// Professor (prof01): óculos, barba grisalha, cardigã verde apagado.
export const RICARDO = {
  nome: "Prof. Ricardo Almeida", papel: "Professor",
  pele: PELE.media, cabelo: "#8C8F96", penteado: "penteado", sobrancelha: "#5E6168", iris: "#3E2A1C",
  barba: "#8C8F96", oculos: "#1E2433",
  traje: "cardiga", roupa: "#6F8F7A", camisa: "#F5F7FA", calca: "#4A5468", altura: 1.02,
};

// Secretária (secretaria01): blusa âmbar apagada, headset.
export const SONIA = {
  nome: "Sônia Martins", papel: "Secretaria",
  pele: PELE.escura, cabelo: "#2A1C16", penteado: "coque", iris: "#2B1A12",
  traje: "blusa", roupa: "#C99A5B", calca: "#3B4A63", headset: true, brincos: "#E9C46A", altura: 0.98,
};

// Aluno protagonista (aluno14): moletom azul-primária, mochila, celular.
export const MATHEUS = {
  nome: "Matheus Correia", papel: "Aluno",
  pele: PELE.morena, cabelo: "#2A1C16", penteado: "bagunca", iris: "#3A2416",
  traje: "moletom", roupa: "#1F4E8C", calca: "#3B4A63", mochila: "#56677F", sapato: "#E5E9F0", altura: 0.94,
};

// ---------- Equipe (turma Cinemática, cena 5; créditos, cena 11) ----------

// Felippe: traços asiáticos (olhos amendoados, cabelo liso preto com franja).
export const FELIPPE = {
  nome: "Felippe Takahashi", papel: "Equipe",
  pele: PELE.quente, cabelo: "#16181D", penteado: "franja", iris: "#2B1A12",
  olhos: { rx: 26, ry: 21 },
  traje: "camiseta", roupa: "#56677F", calca: "#2E3A50", altura: 0.95,
};

// Guilherme: pele clara, cabelo preto, corte social.
export const GUILHERME = {
  nome: "Guilherme Jorge", papel: "Equipe",
  pele: PELE.clara, cabelo: "#16181D", penteado: "social", iris: "#4A2E1F",
  traje: "camiseta", roupa: "#C8D3E2", estampa: "#9FB0C8", calca: "#3B4A63", altura: 0.97,
};

// Lucas: cabelo preto curto, gordinho.
export const LUCAS = {
  nome: "Lucas Varela", papel: "Equipe",
  pele: PELE.media, cabelo: "#16181D", penteado: "raspado", iris: "#3A2416",
  traje: "camiseta", roupa: "#8A7A6A", calca: "#2E3A50", largura: 1.3, altura: 0.97,
};

// Gustavo: como o Lucas, gordinho de cabelo preto curto, mas bem mais baixo.
export const GUSTAVO = {
  nome: "Gustavo Machado", papel: "Equipe",
  pele: PELE.clara, cabelo: "#16181D", penteado: "raspado", iris: "#4A2E1F",
  traje: "camiseta", roupa: "#7C8FA6", calca: "#3B4A63", largura: 1.28, altura: 0.8,
};

// Nicolas: bem clarinho, de boné.
export const NICOLAS = {
  nome: "Nicolas", papel: "Equipe",
  pele: PELE.rosada, cabelo: "#6B4A33", penteado: "bagunca", iris: "#4F6B7A",
  bone: "#4A5468", traje: "camiseta", roupa: "#E5E9F0", estampa: "#56677F", calca: "#3B4A63", altura: 0.96,
};

export const PRINCIPAIS = [MARTA, RICARDO, SONIA, MATHEUS];
export const EQUIPE = [FELIPPE, GUILHERME, LUCAS, GUSTAVO, NICOLAS];

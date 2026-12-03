// Linha do tempo do filme: ordem, duração e locução de cada cena (tabela do PROMPT_VIDEO_MOTION.md).
// O início de cada cena é calculado somando as durações anteriores. `durRoteiro` é a duração da
// tabela do roteiro; `dur` é a duração final, com o corte na batida da trilha (Etapa 4). Quem escreve
// `dur` é o scripts/trilha.mjs: não editar à mão.

export const FPS = 30;
export const LARGURA = 1920;
export const ALTURA = 1080;

export const CENAS = [
  { numero: 1, titulo: "O aluno some", durRoteiro: 12, dur: 12.033,
    locucao: "Uma falta aqui. Uma nota mais baixa ali. Quando a escola percebe, o aluno já foi embora." },
  { numero: 2, titulo: "Papéis demais", durRoteiro: 13, dur: 12.667,
    locucao: "Notas numa planilha, chamada no papel, avisos perdidos. A informação existe, mas chega tarde." },
  { numero: 3, titulo: "A virada: o logo", durRoteiro: 10, dur: 10.133,
    locucao: "Conheça o Instituto Socrático: gestão acadêmica inteligente." },
  { numero: 4, titulo: "Quatro olhares", durRoteiro: 20, dur: 20.267,
    locucao: "Um só sistema, quatro olhares. Cada pessoa vê exatamente o que precisa, e nada além disso." },
  { numero: 5, titulo: "Chamada e notas", durRoteiro: 20, dur: 20.267,
    locucao: "O professor faz a chamada com reconhecimento facial, lança as notas e salva com um clique. Na mesma hora, os alunos são avisados." },
  { numero: 6, titulo: "O aluno no celular", durRoteiro: 18, dur: 17.733,
    locucao: "O aluno acompanha notas, frequência e calendário, baixa o boletim e justifica uma falta pelo próprio celular." },
  { numero: 7, titulo: "Risco de evasão", durRoteiro: 25, dur: 25.333,
    locucao: "E a coordenação ganha um aliado: inteligência artificial. O sistema analisa frequência e desempenho, estima o risco de evasão de cada aluno e explica o motivo. Quando o risco é alto, o alerta chega sozinho." },
  { numero: 8, titulo: "Videochamada", durRoteiro: 22, dur: 22.8,
    locucao: "Viu um aluno em risco? A coordenação chama o professor por vídeo, direto no portal. Ele atende de qualquer tela, sem instalar nada, e os dois combinam juntos como ajudar o aluno." },
  { numero: 9, titulo: "Mensagens e relatórios", durRoteiro: 8, dur: 7.6,
    locucao: "Mensagens com os alunos e relatórios em PDF e Excel, tudo no mesmo lugar." },
  { numero: 10, titulo: "Segurança", durRoteiro: 9, dur: 7.6,
    locucao: "Com senha forte, bloqueio contra invasão e o registro de cada ação da secretaria." },
  { numero: 11, titulo: "Esqueci minha senha", durRoteiro: 12, dur: 12.667,
    locucao: "E o aluno que esqueceu a senha? Temos solução também. Ele pede o link pelo e-mail e cria uma senha nova em instantes." },
  { numero: 12, titulo: "De volta à carteira", durRoteiro: 10, dur: 10.133,
    locucao: "Instituto Socrático. Antes que o aluno desista, o Socrático avisa." },
];

// Preenche o início de cada cena.
let acumulado = 0;
for (const cena of CENAS) {
  cena.inicio = acumulado;
  acumulado += cena.dur;
}
export const DURACAO = acumulado; // roteiro: 179 s = 2:59

// Grade da trilha sintetizada (beats.json): uma batida = 19 quadros, um compasso = 4 batidas.
// Todas as cenas começam num começo de compasso, então dentro de uma cena a batida k cai em
// k * BATIDA. As cenas marcam os acontecimentos com b(k) (batida) e c(k) (compasso).
export const BATIDA = 19 / 30;
export const COMPASSO = 4 * BATIDA;
export const b = (k) => k * BATIDA;
export const c = (k) => k * COMPASSO;

// Cena que está na tela no tempo t (em segundos).
export function cenaEm(t) {
  for (const cena of CENAS) {
    if (t < cena.inicio + cena.dur) return cena;
  }
  return CENAS[CENAS.length - 1];
}

// "1:33" a partir de segundos.
export function relogio(segundos) {
  const m = Math.floor(segundos / 60);
  const s = Math.floor(segundos % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

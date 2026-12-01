// Linha do tempo do filme: ordem, duração e locução de cada cena (tabela do PROMPT_VIDEO_MOTION.md).
// O início de cada cena é calculado somando as durações anteriores. Na Etapa 4 as durações são
// ajustadas para os cortes caírem nas batidas da trilha (beats.json).

export const FPS = 30;
export const LARGURA = 1920;
export const ALTURA = 1080;

export const CENAS = [
  { numero: 1, titulo: "O aluno some", dur: 12,
    locucao: "Uma falta aqui. Uma nota mais baixa ali. Quando a escola percebe, o aluno já foi embora." },
  { numero: 2, titulo: "Papéis demais", dur: 13,
    locucao: "Notas numa planilha, chamada no papel, avisos perdidos. A informação existe, mas chega tarde." },
  { numero: 3, titulo: "A virada: o logo", dur: 10,
    locucao: "Conheça o Instituto Socrático: gestão acadêmica inteligente." },
  { numero: 4, titulo: "Quatro olhares", dur: 20,
    locucao: "Um só sistema, quatro olhares. Cada pessoa vê exatamente o que precisa, e nada além disso." },
  { numero: 5, titulo: "Chamada e notas", dur: 20,
    locucao: "O professor faz a chamada com reconhecimento facial, lança as notas e salva com um clique. Na mesma hora, os alunos são avisados." },
  { numero: 6, titulo: "O aluno no celular", dur: 18,
    locucao: "O aluno acompanha notas, frequência e calendário, baixa o boletim e justifica uma falta pelo próprio celular." },
  { numero: 7, titulo: "Risco de evasão", dur: 25,
    locucao: "E a coordenação ganha um aliado: inteligência artificial. O sistema analisa frequência e desempenho, estima o risco de evasão de cada aluno e explica o motivo. Quando o risco é alto, o alerta chega sozinho." },
  { numero: 8, titulo: "Videochamada", dur: 22,
    locucao: "Viu um aluno em risco? A coordenação chama o professor por vídeo, direto no portal. Ele atende de qualquer tela, sem instalar nada, e os dois combinam juntos como ajudar o aluno." },
  { numero: 9, titulo: "Mensagens e relatórios", dur: 10,
    locucao: "Mensagens com os alunos e relatórios em PDF e Excel, tudo no mesmo lugar." },
  { numero: 10, titulo: "Segurança", dur: 12,
    locucao: "Com senha forte, bloqueio contra invasão e o registro de cada ação da secretaria." },
  { numero: 11, titulo: "De volta à carteira", dur: 15,
    locucao: "Instituto Socrático. Antes que o aluno desista, o Socrático avisa." },
];

// Preenche o início de cada cena.
let acumulado = 0;
for (const cena of CENAS) {
  cena.inicio = acumulado;
  acumulado += cena.dur;
}
export const DURACAO = acumulado; // 177 s = 2:57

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

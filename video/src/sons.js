// Efeitos sonoros do filme (Etapa 8): cada cena lista [tempo na cena, efeito, volume, duração].
// Os tempos usam a grade da trilha (b = batida, c = compasso), então os efeitos caem nas batidas
// dos acontecimentos descritos no cabeçalho de cada cena. Quem toca é o scripts/mixar.mjs, que
// sintetiza cada efeito em código (nada de arquivo de som de terceiros).
//
// Efeitos: whoosh (transição/voo) · clique (mouse) · toque (dedo no celular) · pop (algo aparece)
// · carimbo (falta marcada) · ding (aviso/e-mail) · vibra (celular) · check (item concluído)
// · teclas (digitação, com duração) · tranca (cadeado) · erro (senha errada) · papel · giz
// · chamada (toque de videochamada, com duração)
import { b, c } from "./linha-do-tempo.js";

export const SONS = {
  1: [
    [b(1.6), "pop", 0.5], [b(3), "carimbo", 0.9], [b(7), "pop", 0.5],
    [b(11), "carimbo", 0.8], [b(11.5), "carimbo", 0.8],
    [b(15), "carimbo", 0.6], [b(15.5), "carimbo", 0.6], [b(16), "carimbo", 0.6],
  ],
  2: [[c(0), "papel", 0.7], [c(1), "papel", 0.8], [c(2), "papel", 0.9], [c(2) + b(2), "whoosh", 0.4], [c(3), "papel", 1]],
  3: [[b(4), "whoosh", 0.7], [b(14), "whoosh", 0.5]],
  4: [[c(1), "pop", 0.6], [c(2), "pop", 0.6], [c(3), "pop", 0.6], [c(4), "pop", 0.6], [c(7), "whoosh", 0.7]],
  5: [
    [b(2.2), "clique", 0.8], [b(4.5), "pop", 0.4], [b(6), "check", 0.6], [b(8.7), "check", 0.7],
    [b(10.2), "clique", 0.7], [b(11.6), "clique", 0.8], [b(12), "pop", 0.5],
    [b(15.6), "teclas", 0.6, b(3.4)], [b(20.5), "clique", 0.8], [b(21), "pop", 0.5],
    [b(23.5), "whoosh", 0.6], [b(25), "ding", 0.6],
  ],
  6: [
    [0, "vibra", 0.9, b(1.6)], [b(1.6), "toque", 0.8], [b(2.4), "ding", 0.5],
    [b(8), "check", 0.5], [b(10.6), "check", 0.5], [b(13), "check", 0.5],
    [b(14.2), "toque", 0.8], [b(14.6), "papel", 0.8], [b(18), "check", 0.5],
    [b(18.8), "toque", 0.8], [b(23), "toque", 0.8], [b(23.6), "pop", 0.5], [b(26), "check", 0.6],
  ],
  7: [
    [b(4.2), "pop", 0.5], [b(15.5), "whoosh", 0.4], [b(17.5), "pop", 0.4], [b(18.5), "pop", 0.4], [b(19.5), "pop", 0.4],
    [b(23), "teclas", 0.5, b(0.9)], [b(24), "pop", 0.5], [b(25), "pop", 0.5], [b(26), "pop", 0.5],
    [b(29.5), "ding", 0.8], [b(37.5), "clique", 0.8],
  ],
  8: [
    [b(3.7), "clique", 0.8], [b(5.8), "whoosh", 0.7], [b(8.8), "ding", 0.6], [b(9), "chamada", 0.5, b(3.4)],
    [b(12.5), "clique", 0.8], [b(13.2), "whoosh", 0.5], [b(16), "pop", 0.5], [b(22), "pop", 0.5],
    [b(25.2), "pop", 0.5], [b(28.6), "clique", 0.8], [b(31.6), "check", 0.7],
  ],
  9: [
    [b(1.2), "toque", 0.8], [b(1.6), "whoosh", 0.3], [b(3.2), "pop", 0.45], [b(4.2), "toque", 0.8],
    [b(4.3), "papel", 0.7], [b(4.9), "check", 0.45], [b(6.2), "toque", 0.8], [b(6.6), "pop", 0.55],
    [b(8.2), "whoosh", 0.7], [b(9.8), "clique", 0.8], [b(10.2), "ding", 0.6], [b(11.4), "clique", 0.8],
    [b(13.2), "clique", 0.8], [b(13.6), "papel", 0.8], [b(14.1), "check", 0.6],
  ],
  10: [[0, "papel", 0.8], [b(1.5), "whoosh", 0.4], [b(3.8), "whoosh", 0.6], [b(5.4), "check", 0.6]],
  11: [
    [b(0.8), "teclas", 0.5, b(2.6)], [b(1.6), "check", 0.35], [b(2.4), "check", 0.35], [b(3.4), "check", 0.5],
    [b(4.4), "erro", 0.4], [b(4.4) + 0.16, "erro", 0.45], [b(4.4) + 0.32, "erro", 0.5], [b(4.4) + 0.48, "erro", 0.55], [b(4.4) + 0.64, "erro", 0.6],
    [b(6), "tranca", 0.9],
    [b(8.6), "pop", 0.4], [b(9.2), "pop", 0.4], [b(9.8), "pop", 0.4], [b(10.4), "pop", 0.4],
  ],
  12: [
    [b(0.8), "pop", 0.4], [b(2.4), "toque", 0.8], [b(4.6), "toque", 0.8], [b(7.2), "toque", 0.8],
    [b(9.8), "vibra", 0.8, b(1.1)], [b(10.3), "ding", 0.7], [b(11.3), "toque", 0.8], [b(12.6), "toque", 0.8],
    [b(13.1), "teclas", 0.5, b(1.7)], [b(14.8), "check", 0.6], [b(16.4), "toque", 0.8], [b(17.6), "check", 0.8],
  ],
  13: [
    [b(4), "whoosh", 0.6], [b(4.6), "giz", 0.5, b(2)], [b(10.2), "whoosh", 0.4],
    [b(11.2), "pop", 0.35], [b(11.2) + 0.12, "pop", 0.35], [b(11.2) + 0.24, "pop", 0.35], [b(11.2) + 0.36, "pop", 0.35], [b(11.2) + 0.48, "pop", 0.35],
  ],
};

// Cenas que começam com a transição de cortina/íris (src/main.js): um whoosh no corte.
export const TRANSICOES = { 2: "cortina", 6: "cortina-esquerda", 7: "cortina", 9: "cortina-esquerda", 10: "cortina", 11: "cortina-esquerda", 12: "cortina", 13: "iris" };
export const DURACAO_TRANSICAO = 0.55;

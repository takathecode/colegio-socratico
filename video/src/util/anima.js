// Ferramentas de animação. Tudo é função do tempo: mesma entrada, mesmo quadro.

// ---------- Curvas de suavização (easing): recebem e devolvem um número de 0 a 1 ----------
export const linear = (x) => x;
export const entraCubica = (x) => x * x * x;
export const saiCubica = (x) => 1 - Math.pow(1 - x, 3);
export const entraSaiCubica = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const saiExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
export const entraSaiExpo = (x) =>
  x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2;
// Passa um pouco do ponto e volta (bom para coisas que "chegam" na tela).
export const saiVolta = (x, forca = 1.6) => {
  const c3 = forca + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + forca * Math.pow(x - 1, 2);
};
// Mola amortecida: oscila e assenta em 1.
export const mola = (x, oscilacoes = 2.5, amortecimento = 6) =>
  x >= 1 ? 1 : 1 - Math.exp(-amortecimento * x) * Math.cos(oscilacoes * 2 * Math.PI * x);

// ---------- Contas básicas ----------
export const limitar = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const misturar = (a, b, p) => a + (b - a) * p;

// Progresso de 0 a 1 de uma animação que começa em `inicio` e dura `duracao` segundos.
export function progresso(t, inicio, duracao, curva = linear) {
  if (duracao <= 0) return t >= inicio ? 1 : 0;
  return curva(limitar((t - inicio) / duracao));
}

// Valor animado de `de` até `ate` dentro da janela [inicio, inicio + duracao].
export function tween(t, inicio, duracao, de, ate, curva = entraSaiCubica) {
  return misturar(de, ate, progresso(t, inicio, duracao, curva));
}

// Entrada e saída: sobe de 0 a 1, fica em 1 e volta a 0. Útil para coisas que aparecem e somem.
export function janela(t, entra, sai, rampa = 0.4, curva = saiCubica) {
  return Math.min(progresso(t, entra, rampa, curva), 1 - progresso(t, sai - rampa, rampa, curva));
}

// Início escalonado do item `i` de uma lista (efeito cascata).
export const escalonar = (inicio, i, intervalo) => inicio + i * intervalo;

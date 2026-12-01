// Aleatório com semente (mulberry32). Nunca usar Math.random(): o quadro precisa sair igual
// toda vez que for renderizado.

export function mulberry32(semente) {
  let a = semente >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Lista de `n` números fixos entre 0 e 1 para a semente dada (ex.: posições iniciais dos papéis).
export function sorteios(semente, n) {
  const r = mulberry32(semente);
  return Array.from({ length: n }, () => r());
}

// Ruído suave 1D: valor entre -1 e 1 que muda devagar com o tempo (tremidas, respiração).
// Interpola entre pontos sorteados a cada 1 unidade de x.
export function ruido(semente, x) {
  const i = Math.floor(x);
  const f = x - i;
  const valor = (k) => mulberry32((semente * 7919 + k * 104729) >>> 0)() * 2 - 1;
  const suave = f * f * (3 - 2 * f);
  return valor(i) + (valor(i + 1) - valor(i)) * suave;
}

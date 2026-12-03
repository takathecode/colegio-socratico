// Mede as batidas de um áudio e encaixa os cortes de cena nelas.
//
// medirBatidas: curva de ataques (energia subindo em 4 faixas de frequência), andamento pela
// autocorrelação, fase pelo "pente" que mais acerta ataques e, por fim, cada batida é puxada para o
// ataque mais próximo (até 25 ms). Batida sem ataque perto fica na grade (ex.: trecho sem bateria).
//
// encaixarCortes: escolhe, para cada corte do roteiro, uma batida (de preferência começo de
// compasso) sem mudar a duração de nenhuma cena em mais de `folga` segundos, com o menor desvio total.
import { svf } from "./sintese.mjs";

const SALTO = 256; // amostras por quadro de análise (5,3 ms a 48 kHz)

function curvaDeAtaques(mono, sr) {
  const faixas = [
    { f: svf("lp", 0.7), fc: 150 },
    { f: svf("bp", 0.8), fc: 400 },
    { f: svf("bp", 0.8), fc: 1600 },
    { f: svf("hp", 0.7), fc: 5000 },
  ];
  const nq = Math.floor(mono.length / SALTO);
  const energia = faixas.map(() => new Float32Array(nq));
  for (let q = 0; q < nq; q++) {
    for (let j = 0; j < SALTO; j++) {
      const x = mono[q * SALTO + j];
      for (let b = 0; b < faixas.length; b++) {
        const y = faixas[b].f(x, faixas[b].fc * (48000 / sr));
        energia[b][q] += y * y;
      }
    }
  }
  const odf = new Float32Array(nq);
  for (let b = 0; b < faixas.length; b++) {
    let anterior = Math.log(1 + 1000 * energia[b][0]);
    for (let q = 1; q < nq; q++) {
      const atual = Math.log(1 + 1000 * energia[b][q]);
      odf[q] += Math.max(0, atual - anterior);
      anterior = atual;
    }
  }
  // Tira a média local (meio segundo) para sobrar só o que salta.
  const meio = Math.round((0.25 * sr) / SALTO);
  const saida = new Float32Array(nq);
  let soma = 0;
  for (let q = 0; q < nq; q++) {
    soma += odf[q];
    if (q - 2 * meio - 1 >= 0) soma -= odf[q - 2 * meio - 1];
    const centro = q - meio;
    if (centro >= 0) saida[centro] = Math.max(0, odf[centro] - soma / (2 * meio + 1));
  }
  return saida;
}

const amostrar = (odf, x) => {
  const i = Math.floor(x);
  if (i < 0 || i + 1 >= odf.length) return 0;
  return odf[i] + (odf[i + 1] - odf[i]) * (x - i);
};

export function medirBatidas(mono, sr) {
  const odf = curvaDeAtaques(mono, sr);
  const qps = sr / SALTO; // quadros de análise por segundo
  const duracao = mono.length / sr;

  // 1) Andamento aproximado: autocorrelação entre 60 e 180 BPM, com preferência perto de 100.
  let melhor = { lag: 0, nota: -Infinity };
  for (let bpm = 60; bpm <= 180; bpm += 0.5) {
    const lag = (60 / bpm) * qps;
    let s = 0;
    for (let q = 0; q < odf.length; q++) s += odf[q] * amostrar(odf, q + lag);
    const preferencia = Math.exp(-0.5 * (Math.log2(bpm / 100) / 0.6) ** 2);
    if (s * preferencia > melhor.nota) melhor = { lag, nota: s * preferencia };
  }

  // 2) Período fino e fase: o pente que soma mais ataques.
  let pente = { periodo: 0, fase: 0, nota: -Infinity };
  for (let p = melhor.lag * 0.98; p <= melhor.lag * 1.02; p += 0.01) {
    for (let fase = 0; fase < p; fase += 0.25) {
      let s = 0;
      for (let x = fase; x < odf.length; x += p) s += amostrar(odf, x);
      if (s > pente.nota) pente = { periodo: p, fase, nota: s };
    }
  }

  // 3) Cada batida vai para o pico de ataque mais próximo, se houver um forte o bastante.
  const ordenada = [...odf].sort((a, b) => a - b);
  const limiar = ordenada[Math.floor(ordenada.length * 0.9)];
  const raio = Math.round(0.025 * qps);
  const batidas = [];
  let confirmadas = 0;
  for (let x = pente.fase; x / qps < duracao; x += pente.periodo) {
    const c = Math.round(x);
    let pico = -1;
    let valor = limiar;
    for (let q = c - raio; q <= c + raio; q++) {
      if (q > 0 && q < odf.length - 1 && odf[q] > valor && odf[q] >= odf[q - 1] && odf[q] >= odf[q + 1]) {
        pico = q;
        valor = odf[q];
      }
    }
    if (pico >= 0) confirmadas++;
    batidas.push(((pico >= 0 ? pico : x) * SALTO) / sr);
  }
  const bpm = (60 * qps) / pente.periodo;
  return { bpm, batidas, confirmadas };
}

// Compasso de 4: escolhe a fase cujo tempo 1 tem mais ataque grave (palpite, só para trilha externa).
export function estimarCompassos(mono, sr, batidas) {
  const lp = svf("lp", 0.7);
  const grave = new Float32Array(mono.length);
  for (let i = 0; i < mono.length; i++) grave[i] = lp(mono[i], 150);
  const forca = (t) => {
    const i0 = Math.round(t * sr);
    let s = 0;
    for (let i = i0; i < Math.min(grave.length, i0 + 0.05 * sr); i++) s += grave[i] * grave[i];
    return s;
  };
  const somas = [0, 0, 0, 0];
  batidas.forEach((t, i) => (somas[i % 4] += forca(t)));
  const fase = somas.indexOf(Math.max(...somas));
  return batidas.filter((_, i) => i % 4 === fase);
}

// cortesRoteiro: fim de cada cena no roteiro (segundos). candidatos: [{ t, compasso }].
// folga: quanto cada cena pode mudar (um número para todas, ou uma lista com um valor por cena).
// maximo: o filme não pode passar disso (segundos).
export function encaixarCortes(cortesRoteiro, candidatos, { folga = 1, multa = 0.35, maximo = Infinity } = {}) {
  const durRoteiro = cortesRoteiro.map((c, i) => c - (i ? cortesRoteiro[i - 1] : 0));
  const folgaDe = (i) => (Array.isArray(folga) ? folga[i] : folga);
  let acumulada = 0;
  let estados = [{ t: 0, custo: 0, caminho: [] }];
  cortesRoteiro.forEach((alvo, i) => {
    acumulada += folgaDe(i);
    const proximos = [];
    for (const cand of candidatos) {
      if (Math.abs(cand.t - alvo) > acumulada + 0.01) continue;
      if (i === cortesRoteiro.length - 1 && cand.t > maximo) continue;
      let melhor = null;
      for (const e of estados) {
        const dur = cand.t - e.t;
        if (Math.abs(dur - durRoteiro[i]) > folgaDe(i) + 1e-6) continue;
        const custo = e.custo + Math.abs(dur - durRoteiro[i]) + (cand.compasso ? 0 : multa);
        if (!melhor || custo < melhor.custo) melhor = { t: cand.t, custo, caminho: [...e.caminho, cand] };
      }
      if (melhor) proximos.push(melhor);
    }
    if (!proximos.length) throw new Error(`Não há batida para o fim da cena ${i + 1} sem mudar mais de ${folgaDe(i)} s.`);
    estados = proximos;
  });
  estados.sort((a, b) => a.custo - b.custo);
  return estados[0].caminho;
}

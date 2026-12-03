// Sintetizador da trilha: instrumentos, mesa de som, reverb, limitador e gravação de WAV.
// Tudo é determinístico: o ruído vem do mulberry32 com semente fixa, nunca de Math.random().
import { writeFileSync } from "node:fs";
import { mulberry32 } from "../../src/util/rng.js";

export const SR = 48000;
export const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);
const TAU = Math.PI * 2;

// ---------- Ruído com semente ----------
const sorte = mulberry32(20261201);
const ruido = () => sorte() * 2 - 1;

// ---------- Filtro de estado variável (TPT) ----------
// Devolve uma função que processa uma amostra; `fc` pode mudar a cada amostra.
export function svf(tipo, q = 0.707) {
  let ic1 = 0;
  let ic2 = 0;
  const k = 1 / q;
  return (v0, fc) => {
    const g = Math.tan((Math.PI * Math.min(fc, SR * 0.45)) / SR);
    const a1 = 1 / (1 + g * (g + k));
    const a2 = g * a1;
    const a3 = g * a2;
    const v3 = v0 - ic2;
    const v1 = a1 * ic1 + a2 * v3;
    const v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1;
    ic2 = 2 * v2 - ic2;
    if (tipo === "lp") return v2;
    if (tipo === "bp") return v1;
    return v0 - k * v1 - v2; // hp
  };
}

// Dente de serra com PolyBLEP (menos serrilhado que o dente de serra ingênuo).
function serra() {
  let fase = 0;
  return (f) => {
    const dt = f / SR;
    let v = 2 * fase - 1;
    if (fase < dt) {
      const x = fase / dt;
      v -= x + x - x * x - 1;
    } else if (fase > 1 - dt) {
      const x = (fase - 1) / dt;
      v -= x * x + x + x + 1;
    }
    fase += dt;
    if (fase >= 1) fase -= 1;
    return v;
  };
}

const amostras = (seg) => new Float32Array(Math.ceil(seg * SR));

// Envelope com ataque linear e liberação exponencial depois de `dur`.
function envAR(t, ataque, dur, liberacao) {
  const subida = ataque > 0 ? Math.min(1, t / ataque) : 1;
  if (t <= dur) return subida;
  return subida * Math.exp(-(t - dur) / liberacao);
}

// ---------- Instrumentos (cada um devolve um som mono) ----------
export const inst = {
  bumbo(vel = 1) {
    const s = amostras(0.55);
    let fase = 0;
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const f = 44 + 90 * Math.exp(-t / 0.032);
      fase += f / SR;
      const corpo = Math.sin(TAU * fase) * Math.exp(-t / 0.2);
      const clique = t < 0.003 ? ruido() * 0.25 * (1 - t / 0.003) : 0;
      s[i] = Math.tanh(1.6 * (corpo + clique)) * vel;
    }
    return s;
  },

  palma(vel = 1) {
    const s = amostras(0.4);
    const bp = svf("bp", 0.9);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      let env = 0;
      for (const d of [0, 0.011, 0.023]) if (t >= d) env = Math.max(env, Math.exp(-(t - d) / 0.005));
      if (t >= 0.03) env = Math.max(env, 0.55 * Math.exp(-(t - 0.03) / 0.1));
      s[i] = bp(ruido(), 1350) * env * 2.2 * vel;
    }
    return s;
  },

  chimbal(aberto = false, vel = 1) {
    const s = amostras(aberto ? 0.5 : 0.12);
    const hp = svf("hp", 0.8);
    const decai = aberto ? 0.14 : 0.028;
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      s[i] = hp(ruido(), 7500) * Math.exp(-t / decai) * vel;
    }
    return s;
  },

  chocalho(vel = 1) {
    const s = amostras(0.12);
    const bp = svf("bp", 1.4);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const env = Math.min(1, t / 0.012) * Math.exp(-Math.max(0, t - 0.012) / 0.035);
      s[i] = bp(ruido(), 6200) * env * 1.6 * vel;
    }
    return s;
  },

  // Tique-taque de relógio (cenas 1, 2 e 10).
  tique(agudo = true, vel = 1) {
    const s = amostras(0.08);
    const bp = svf("bp", 3);
    const f = agudo ? 2600 : 1900;
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const tom = (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 1.51 * t)) * Math.exp(-t / 0.006);
      const estalo = bp(ruido(), 3400) * Math.exp(-t / 0.004);
      s[i] = (0.6 * tom + 0.8 * estalo) * vel;
    }
    return s;
  },

  // Piano abafado (felt piano): parciais com leve inarmonicidade e decaimento por parcial.
  piano(m, dur, vel = 1) {
    const f = midiHz(m);
    const s = amostras(dur + 1.2);
    const parciais = [];
    for (let k = 1; k <= 8; k++) {
      const fk = f * k * Math.sqrt(1 + 0.0004 * k * k);
      if (fk > 9000) break;
      parciais.push({ fk, a: 1 / k ** 1.5, d: 1 / (0.7 + k * 0.9) });
    }
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      let v = 0;
      for (const p of parciais) v += p.a * Math.sin(TAU * p.fk * t) * Math.exp(-t / (p.d * 2.4));
      const env = envAR(t, 0.004, dur, 0.25);
      s[i] = v * env * 0.5 * vel;
    }
    return s;
  },

  // Pad: dois dentes de serra desafinados, filtro passa-baixa e ataque lento.
  pad(m, dur, desafino, corte, vel = 1) {
    const f = midiHz(m) * 2 ** (desafino / 1200);
    const s = amostras(dur + 1.6);
    const osc = serra();
    const lp = svf("lp", 0.8);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const env = envAR(t, 0.5, dur, 0.7);
      s[i] = lp(osc(f), corte) * env * 0.22 * vel;
    }
    return s;
  },

  // Pluck sintetizado: dente de serra com filtro que fecha rápido.
  pluck(m, dur, vel = 1, brilho = 1) {
    const f = midiHz(m);
    const s = amostras(dur + 0.5);
    const osc = serra();
    const lp = svf("lp", 1.2);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const corte = f * (1.5 + 9 * brilho * Math.exp(-t / 0.07));
      const env = envAR(t, 0.002, dur, 0.12) * Math.exp(-t / 0.45);
      s[i] = lp(osc(f), corte) * env * 0.5 * vel;
    }
    return s;
  },

  baixo(m, dur, vel = 1) {
    const f = midiHz(m);
    const s = amostras(dur + 0.2);
    const osc = serra();
    const lp = svf("lp", 0.9);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const env = envAR(t, 0.004, dur, 0.05) * (0.75 + 0.25 * Math.exp(-t / 0.12));
      const v = Math.sin(TAU * f * t) + 0.22 * Math.sin(TAU * 2 * f * t) + 0.18 * lp(osc(f), 380);
      s[i] = Math.tanh(1.3 * v) * env * 0.55 * vel;
    }
    return s;
  },

  // Piano elétrico por FM (melodia da cena 8 e da volta do motivo na cena 11).
  epiano(m, dur, vel = 1) {
    const f = midiHz(m);
    const s = amostras(dur + 1.5);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const indice = 0.25 + 1.6 * Math.exp(-t / 0.35);
      const tine = 0.07 * Math.sin(TAU * 14 * f * t) * Math.exp(-t / 0.04);
      const v = Math.sin(TAU * f * t + indice * Math.sin(TAU * f * t)) + tine;
      s[i] = v * envAR(t, 0.003, dur, 0.35) * Math.exp(-t / 2.2) * 0.42 * vel;
    }
    return s;
  },

  // Sino por FM (razão 3,5): marca o logo e os momentos de "descoberta".
  sino(m, vel = 1) {
    const f = midiHz(m);
    const s = amostras(3.2);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const indice = 2.2 * Math.exp(-t / 0.5);
      s[i] = Math.sin(TAU * f * t + indice * Math.sin(TAU * 3.5 * f * t)) * Math.min(1, t / 0.002) * Math.exp(-t / 1.1) * 0.35 * vel;
    }
    return s;
  },

  // Subida de ruído filtrado que termina seca no ponto de corte.
  subida(dur, vel = 1) {
    const s = amostras(dur);
    const bp = svf("bp", 2.2);
    let fase = 0;
    for (let i = 0; i < s.length; i++) {
      const x = i / s.length;
      const fc = 400 * 20 ** x;
      fase += (180 * 4 ** x) / SR;
      const v = bp(ruido(), fc) * 1.6 + 0.12 * Math.sin(TAU * fase);
      s[i] = v * x * x * vel;
    }
    return s;
  },

  // Prato invertido: cresce até o ponto de corte.
  pratoInvertido(dur, vel = 1) {
    const s = amostras(dur);
    const hp = svf("hp", 0.7);
    for (let i = 0; i < s.length; i++) {
      const x = i / s.length;
      s[i] = hp(ruido(), 3500) * x ** 3 * 0.9 * vel;
    }
    return s;
  },

  // Impacto: grave longo e um prato que se abre.
  impacto(vel = 1) {
    const s = amostras(3);
    const hp = svf("hp", 0.7);
    let fase = 0;
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      fase += (36 + 40 * Math.exp(-t / 0.08)) / SR;
      const grave = Math.sin(TAU * fase) * Math.exp(-t / 0.9);
      const prato = hp(ruido(), 3000) * Math.exp(-t / 0.9) * 0.35;
      s[i] = Math.tanh(1.4 * (grave + prato)) * vel;
    }
    return s;
  },
};

// ---------- Mesa de som ----------
export class Mesa {
  constructor(segundos) {
    this.n = Math.ceil(segundos * SR);
    this.barramentos = {};
  }
  bus(nome) {
    if (!this.barramentos[nome]) this.barramentos[nome] = { L: new Float32Array(this.n), R: new Float32Array(this.n) };
    return this.barramentos[nome];
  }
  // Escreve um som mono no barramento, com panorâmica (-1 a 1) e envio para o reverb.
  tocar(nome, t, som, { pan = 0, ganho = 1, reverb = 0 } = {}) {
    const i0 = Math.round(t * SR);
    const ang = ((pan + 1) * Math.PI) / 4;
    const gl = Math.cos(ang) * ganho * Math.SQRT2;
    const gr = Math.sin(ang) * ganho * Math.SQRT2;
    const b = this.bus(nome);
    const rv = reverb > 0 ? this.bus("reverb") : null;
    for (let j = 0; j < som.length; j++) {
      const i = i0 + j;
      if (i < 0) continue;
      if (i >= this.n) break;
      const v = som[j];
      b.L[i] += v * gl;
      b.R[i] += v * gr;
      if (rv) {
        rv.L[i] += v * gl * reverb;
        rv.R[i] += v * gr * reverb;
      }
    }
  }
}

// ---------- Reverb (Freeverb, Schroeder/Moorer) ----------
export function freeverb(entL, entR, { sala = 0.86, amortece = 0.35, espalha = 23 } = {}) {
  const escala = SR / 44100;
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const passaTudo = [556, 441, 341, 225];
  const canal = (ent, extra) => {
    const n = ent.length;
    const saida = new Float32Array(n);
    for (const base of combs) {
      const tam = Math.round((base + extra) * escala);
      const buf = new Float32Array(tam);
      let idx = 0;
      let filtro = 0;
      for (let i = 0; i < n; i++) {
        const y = buf[idx];
        filtro = y * (1 - amortece) + filtro * amortece;
        buf[idx] = ent[i] * 0.015 + filtro * sala;
        saida[i] += y;
        if (++idx >= tam) idx = 0;
      }
    }
    for (const base of passaTudo) {
      const tam = Math.round((base + extra) * escala);
      const buf = new Float32Array(tam);
      let idx = 0;
      for (let i = 0; i < n; i++) {
        const b = buf[idx];
        const x = saida[i];
        saida[i] = b - x;
        buf[idx] = x + b * 0.5;
        if (++idx >= tam) idx = 0;
      }
    }
    return saida;
  };
  return { L: canal(entL, 0), R: canal(entR, espalha) };
}

// ---------- Limitador com antecipação ----------
// Ganho nunca passa do necessário para manter o pico abaixo do teto; sobe devagar depois.
export function limitar(L, R, tetoDb = -1.5) {
  const teto = 10 ** (tetoDb / 20);
  const n = L.length;
  const preciso = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = Math.max(Math.abs(L[i]), Math.abs(R[i]));
    preciso[i] = p > teto ? teto / p : 1;
  }
  // Mínimo numa janela de ±3 ms em volta de cada amostra.
  const janela = Math.round(0.003 * SR);
  const g = new Float32Array(n);
  const fila = [];
  for (let i = 0; i < n + janela; i++) {
    if (i < n) {
      while (fila.length && preciso[fila[fila.length - 1]] >= preciso[i]) fila.pop();
      fila.push(i);
    }
    const centro = i - janela;
    while (fila.length && fila[0] < centro - janela) fila.shift();
    if (centro >= 0) g[centro] = preciso[fila[0]];
  }
  // Ataque (de trás para frente) e liberação (para frente), sempre pelo mínimo.
  const ataque = Math.exp(-1 / (0.0015 * SR));
  const liberacao = Math.exp(-1 / (0.12 * SR));
  for (let i = n - 2; i >= 0; i--) g[i] = Math.min(g[i], g[i + 1] * ataque + (1 - ataque));
  for (let i = 1; i < n; i++) g[i] = Math.min(g[i], g[i - 1] * liberacao + (1 - liberacao));
  for (let i = 0; i < n; i++) {
    L[i] *= g[i];
    R[i] *= g[i];
  }
}

// ---------- WAV 16 bits estéreo, com dither TPDF ----------
export function gravarWav(caminho, L, R) {
  const n = L.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 4, 40);
  const dither = mulberry32(7);
  const q = (v) => {
    const d = (dither() - dither()) / 32768;
    return Math.max(-32768, Math.min(32767, Math.round((v + d) * 32767)));
  };
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(q(L[i]), 44 + i * 4);
    buf.writeInt16LE(q(R[i]), 46 + i * 4);
  }
  writeFileSync(caminho, buf);
}

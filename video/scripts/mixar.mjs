// Etapa 8: mixagem final do som → out/mix.wav (o render.mjs junta com o vídeo).
//
//   node scripts/mixar.mjs
//
// Junta três coisas:
//   1. a trilha (out/trilha.wav, do scripts/trilha.mjs);
//   2. os efeitos sonoros da tabela src/sons.js, sintetizados aqui (sem arquivo de som de terceiros),
//      mais um whoosh em cada corte com transição;
//   3. a locução gravada, se existir: public/audio/cena01.mp3 … cena12.mp3, cada uma no começo da
//      sua cena. Enquanto alguém fala, a música abaixa (cerca de -9 dB) e volta devagar depois.
// Se uma fala for mais longa que a cena, NÃO corta: avisa no fim (o roteiro pede isso).
// Volume final: -14 LUFS, com limitador (pico real abaixo de -1 dBTP).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { CENAS, DURACAO } from "../src/linha-do-tempo.js";
import { DURACAO_TRANSICAO, SONS, TRANSICOES } from "../src/sons.js";
import { mulberry32 } from "../src/util/rng.js";
import { gravarWav, limitar, SR, svf } from "./audio/sintese.mjs";
import { RAIZ } from "./servidor.mjs";

const LUFS_ALVO = -14;
const ATRASO_FALA = 0.1; // a fala começa 0,1 s depois do corte
const ABAIXA = 0.35; // ganho da música enquanto há fala (≈ -9 dB)
const GANHO_EFEITOS = 0.55;
const VOZ_LUFS = -13; // volume de cada fala antes da soma (a trilha está em cerca de -14 LUFS)

// ---------- Ler áudio com o ffmpeg (estéreo, 48 kHz, float) ----------
function lerAudio(caminho) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", caminho, "-ac", "2", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`ffmpeg não leu ${caminho}: ${r.stderr}`);
  const dados = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4);
  const n = dados.length / 2;
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    L[i] = dados[2 * i];
    R[i] = dados[2 * i + 1];
  }
  return { L, R };
}

// ---------- Efeitos sintetizados (mono; tudo com semente fixa) ----------
const sorte = mulberry32(8080);
const ruido = () => sorte() * 2 - 1;
const amostras = (seg) => new Float32Array(Math.ceil(seg * SR));
const TAU = Math.PI * 2;

const EFEITOS = {
  // Ar passando: ruído num filtro passa-banda que sobe, com envelope em seno.
  whoosh(d = 0.55) {
    const s = amostras(d);
    const bp = svf("bp", 1.2);
    for (let i = 0; i < s.length; i++) {
      const x = i / s.length;
      s[i] = bp(ruido(), 300 + 3200 * x * x) * Math.sin(Math.PI * x) ** 1.5 * 1.6;
    }
    return s;
  },
  // Clique de mouse: estalo curto e agudo.
  clique() {
    const s = amostras(0.05);
    const hp = svf("hp", 0.8);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      s[i] = hp(ruido(), 1800) * Math.exp(-t / 0.004) * 0.9 + Math.sin(TAU * 2400 * t) * Math.exp(-t / 0.01) * 0.35;
    }
    return s;
  },
  // Toque de dedo na tela: "tok" macio, com a altura caindo.
  toque() {
    const s = amostras(0.09);
    let fase = 0;
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      fase += (TAU * (520 + 380 * Math.exp(-t / 0.012))) / SR;
      s[i] = Math.sin(fase) * Math.exp(-t / 0.025) * 0.8;
    }
    return s;
  },
  // Algo aparece: "pop" que sobe.
  pop() {
    const s = amostras(0.12);
    let fase = 0;
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      fase += (TAU * (500 + 900 * Math.min(1, t / 0.05))) / SR;
      s[i] = Math.sin(fase) * Math.min(1, t / 0.003) * Math.exp(-t / 0.035) * 0.7;
    }
    return s;
  },
  // Carimbo: pancada grave com um pouco de ruído.
  carimbo() {
    const s = amostras(0.25);
    const lp = svf("lp", 0.7);
    let fase = 0;
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      fase += (TAU * (70 + 90 * Math.exp(-t / 0.03))) / SR;
      s[i] = Math.sin(fase) * Math.exp(-t / 0.07) + lp(ruido(), 2500) * Math.exp(-t / 0.012) * 0.8;
    }
    return s;
  },
  // Aviso: duas notas de sino (mi e si agudos).
  ding() {
    const s = amostras(1.1);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const n1 = Math.sin(TAU * 1318.5 * t) * Math.exp(-t / 0.35);
      const t2 = t - 0.11;
      const n2 = t2 > 0 ? Math.sin(TAU * 1975.5 * t2) * Math.exp(-t2 / 0.45) : 0;
      s[i] = (n1 * 0.5 + n2 * 0.45) * Math.min(1, t / 0.002);
    }
    return s;
  },
  // Celular vibrando: zumbido grave em pulsos.
  vibra(d = 1) {
    const s = amostras(d);
    const lp = svf("lp", 0.9);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const onda = Math.sign(Math.sin(TAU * 165 * t)) * 0.6 + Math.sin(TAU * 330 * t) * 0.3;
      const pulso = Math.sin(TAU * 2.6 * t) > -0.2 ? 1 : 0.05;
      s[i] = lp(onda, 900) * pulso * Math.min(1, t / 0.02, (d - t) / 0.05) * 0.5;
    }
    return s;
  },
  // Item concluído: duas notas curtas subindo.
  check() {
    const s = amostras(0.22);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const f = t < 0.07 ? 1046.5 : 1568;
      const tl = t < 0.07 ? t : t - 0.07;
      s[i] = Math.sin(TAU * f * t) * Math.exp(-tl / 0.06) * Math.min(1, tl / 0.002) * 0.5;
    }
    return s;
  },
  // Digitação: cliques de tecla com intervalos sorteados.
  teclas(d = 1) {
    const s = amostras(d + 0.05);
    const hp = svf("hp", 0.9);
    let proxima = 0;
    let inicio = -1;
    let forca = 1;
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      if (t >= proxima && t < d) {
        inicio = t;
        forca = 0.6 + 0.4 * sorte();
        proxima = t + 0.07 + 0.06 * sorte();
      }
      const dt = t - inicio;
      s[i] = inicio >= 0 && dt < 0.03 ? hp(ruido(), 2500) * Math.exp(-dt / 0.006) * forca * 0.7 : 0;
    }
    return s;
  },
  // Cadeado fechando: estalo metálico com ressonâncias.
  tranca() {
    const s = amostras(0.35);
    const bp = svf("bp", 6);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const metal = (Math.sin(TAU * 1730 * t) + 0.6 * Math.sin(TAU * 2890 * t)) * Math.exp(-t / 0.05);
      const golpe = Math.sin(TAU * 95 * t) * Math.exp(-t / 0.05);
      s[i] = (metal * 0.35 + golpe * 0.7 + bp(ruido(), 3000) * Math.exp(-t / 0.01) * 1.5) * Math.min(1, t / 0.001);
    }
    return s;
  },
  // Senha errada: "bip" grave e curto.
  erro() {
    const s = amostras(0.1);
    const lp = svf("lp", 0.7);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      s[i] = lp(Math.sign(Math.sin(TAU * 196 * t)), 1400) * Math.min(1, t / 0.004, (0.1 - t) / 0.02) * 0.45;
    }
    return s;
  },
  // Papel: ruído agudo tremulando.
  papel() {
    const s = amostras(0.4);
    const bp = svf("bp", 0.8);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const treme = 0.5 + 0.5 * Math.sin(TAU * 23 * t + 3 * Math.sin(TAU * 7 * t));
      s[i] = bp(ruido(), 3800) * treme * Math.sin(Math.PI * (t / 0.4)) * 1.1;
    }
    return s;
  },
  // Apagador no quadro: ruído raspando, em idas e vindas.
  giz(d = 1) {
    const s = amostras(d);
    const bp = svf("bp", 1.5);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const vai = Math.abs(Math.sin(TAU * 1.8 * t));
      s[i] = bp(ruido(), 1500 + 900 * vai) * vai * Math.min(1, t / 0.05, (d - t) / 0.1) * 0.9;
    }
    return s;
  },
  // Toque de videochamada: duas notas alternadas, em pares.
  chamada(d = 2) {
    const s = amostras(d);
    for (let i = 0; i < s.length; i++) {
      const t = i / SR;
      const ciclo = t % 1.2;
      const nota = ciclo < 0.18 ? 659.3 : ciclo < 0.36 ? 880 : 0;
      const tn = ciclo < 0.18 ? ciclo : ciclo - 0.18;
      s[i] = nota ? Math.sin(TAU * nota * t) * Math.exp(-tn / 0.12) * Math.min(1, tn / 0.004) * 0.45 : 0;
    }
    return s;
  },
};

// ---------- Monta a lista de efeitos no tempo do filme ----------
function listaDeEfeitos() {
  const lista = [];
  for (const cena of CENAS) {
    for (const [t, nome, volume = 0.6, duracao] of SONS[cena.numero] ?? []) {
      lista.push({ t: cena.inicio + t, nome, volume, duracao });
    }
    if (TRANSICOES[cena.numero]) lista.push({ t: cena.inicio - 0.12, nome: "whoosh", volume: 0.5, duracao: DURACAO_TRANSICAO + 0.15 });
  }
  return lista.sort((a, b) => a.t - b.t);
}

// ---------- Envelope da fala (para abaixar a música) ----------
function envelopeDaFala(voz, n) {
  const env = new Float32Array(n);
  const janela = Math.round(0.02 * SR);
  const limiar = 10 ** (-42 / 20);
  for (let i = 0; i < n; i += janela) {
    let soma = 0;
    const fim = Math.min(n, i + janela);
    for (let j = i; j < fim; j++) soma += (voz.L[j] ** 2 + voz.R[j] ** 2) / 2;
    const ativo = Math.sqrt(soma / (fim - i)) > limiar ? 1 : 0;
    env.fill(ativo, i, fim);
  }
  // Ataque rápido (60 ms) e volta lenta (450 ms), para a música não "bombear" entre as palavras.
  const sobe = 1 - Math.exp(-1 / (0.06 * SR));
  const desce = 1 - Math.exp(-1 / (0.45 * SR));
  let y = 0;
  for (let i = 0; i < n; i++) {
    y += (env[i] > y ? sobe : desce) * (env[i] - y);
    env[i] = y;
  }
  return env;
}

function medirLoudness(caminho) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", caminho, "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" });
  const resumo = r.stderr.slice(r.stderr.lastIndexOf("Summary:"));
  const lufs = Number(/I:\s+(-?[\d.]+) LUFS/.exec(resumo)?.[1]);
  const pico = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(resumo)?.[1]);
  if (Number.isNaN(lufs)) throw new Error(`Não consegui medir a loudness:\n${r.stderr.slice(-800)}`);
  return { lufs, pico };
}

// ======================================================================
const arquivoTrilha = join(RAIZ, "out", "trilha.wav");
if (!existsSync(arquivoTrilha)) throw new Error("Falta out/trilha.wav: rode antes node scripts/trilha.mjs");
const n = Math.round(DURACAO * SR);
const musica = lerAudio(arquivoTrilha);

// Locução
const voz = { L: new Float32Array(n), R: new Float32Array(n) };
const falas = [];
const avisos = [];
for (const cena of CENAS) {
  const arquivo = join(RAIZ, "public", "audio", `cena${String(cena.numero).padStart(2, "0")}.mp3`);
  if (!existsSync(arquivo)) continue;
  const fala = lerAudio(arquivo);
  // Cada fala é nivelada em VOZ_LUFS (gravações e voz gerada chegam em volumes diferentes), para a
  // voz ficar uns 10 dB acima da música abaixada.
  const g = 10 ** ((VOZ_LUFS - medirLoudness(arquivo).lufs) / 20);
  for (let i = 0; i < fala.L.length; i++) {
    fala.L[i] *= g;
    fala.R[i] *= g;
  }
  const duracao = fala.L.length / SR;
  const espaco = cena.dur - ATRASO_FALA;
  falas.push({ cena: cena.numero, duracao });
  if (duracao > espaco) avisos.push(`cena ${cena.numero}: a fala tem ${duracao.toFixed(2)} s e a cena só ${espaco.toFixed(2)} s (passa ${(duracao - espaco).toFixed(2)} s)`);
  const i0 = Math.round((cena.inicio + ATRASO_FALA) * SR);
  for (let i = 0; i < fala.L.length && i0 + i < n; i++) {
    voz.L[i0 + i] += fala.L[i];
    voz.R[i0 + i] += fala.R[i];
  }
}
const env = falas.length ? envelopeDaFala(voz, n) : new Float32Array(n);

// Efeitos
const efeitos = new Float32Array(n);
const lista = listaDeEfeitos();
for (const { t, nome, volume, duracao } of lista) {
  const som = EFEITOS[nome](duracao);
  const i0 = Math.round(t * SR);
  for (let i = 0; i < som.length; i++) {
    const j = i0 + i;
    if (j >= 0 && j < n) efeitos[j] += som[i] * volume * GANHO_EFEITOS;
  }
}

// Soma: música (abaixando na fala) + efeitos (abaixam um pouco menos) + fala.
const L = new Float32Array(n);
const R = new Float32Array(n);
for (let i = 0; i < n; i++) {
  const gm = 1 - (1 - ABAIXA) * env[i];
  const ge = 1 - 0.4 * env[i];
  const m = i < musica.L.length ? i : -1;
  L[i] = (m >= 0 ? musica.L[m] : 0) * gm + efeitos[i] * ge + voz.L[i];
  R[i] = (m >= 0 ? musica.R[m] : 0) * gm + efeitos[i] * ge + voz.R[i];
}

// -14 LUFS: ganho, limitador e nova medida (até 5 voltas).
const saida = join(RAIZ, "out", "mix.wav");
let ganhoDb = 0;
let medida;
for (let volta = 0; volta < 5; volta++) {
  const g = 10 ** (ganhoDb / 20);
  const l = L.map((v) => v * g);
  const r = R.map((v) => v * g);
  limitar(l, r, -2);
  gravarWav(saida, l, r);
  medida = medirLoudness(saida);
  if (Math.abs(medida.lufs - LUFS_ALVO) < 0.2) break;
  ganhoDb += LUFS_ALVO - medida.lufs;
}

console.log(`Mix: out/mix.wav · ${(n / SR).toFixed(2)} s · ${medida.lufs.toFixed(1)} LUFS · pico real ${medida.pico.toFixed(1)} dBTP`);
console.log(`Efeitos: ${lista.length} (${[...new Set(lista.map((e) => e.nome))].join(", ")})`);
if (falas.length) {
  console.log(`Locução: ${falas.length} de ${CENAS.length} cenas (${falas.map((f) => `${f.cena}: ${f.duracao.toFixed(1)} s`).join(" · ")})`);
} else {
  console.log("Locução: nenhum public/audio/cenaXX.mp3 ainda (o mix sai só com trilha e efeitos).");
}
if (avisos.length) {
  console.log("\nATENÇÃO, falas mais longas que a cena (nada foi cortado):");
  for (const a of avisos) console.log(`  - ${a}`);
  process.exitCode = 2;
}

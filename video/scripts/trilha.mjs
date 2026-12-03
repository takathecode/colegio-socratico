// Etapa 4: trilha e grade de batidas.
//
//   node scripts/trilha.mjs
//
// Sem public/audio/trilha.mp3: compõe e sintetiza a trilha em código (out/trilha.wav, -14 LUFS).
// Com trilha.mp3: só mede as batidas dela.
// Nos dois casos: grava beats.json, encaixa os cortes de cena nas batidas (nenhuma cena muda mais de
// 1 s), atualiza as durações em src/linha-do-tempo.js e mostra a tabela de tempos.
//
// Trilha sintetizada: 1800/19 ≈ 94,7 BPM, então uma batida dura exatamente 19 quadros (30 fps) e um
// compasso 76. Ela começa com 3 tempos de anacruse (o piano "puxa" o primeiro compasso), e com isso
// todos os cortes do roteiro caem num começo de compasso (busca feita na Etapa 4: a 100 BPM não havia
// encaixe em compassos sem mudar alguma cena em mais de 1 s).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CENAS } from "../src/linha-do-tempo.js";
import { RAIZ } from "./servidor.mjs";
import { encaixarCortes, estimarCompassos, medirBatidas } from "./audio/batidas.mjs";
import { freeverb, gravarWav, inst, limitar, Mesa, SR, svf } from "./audio/sintese.mjs";

const SAIDA = join(RAIZ, "out");
mkdirSync(SAIDA, { recursive: true });
const MP3 = join(RAIZ, "public", "audio", "trilha.mp3");
const LUFS_ALVO = -14;
// Cada cena pode mudar até 1 s para cair num começo de compasso (2,53 s), menos as cenas 9 em diante,
// que podem mudar 1,5 s. O roteiro pedia no máximo 3:00; com a cena 9 (mensagens) que entrou depois,
// o grupo aceitou passar disso (cerca de 3:07), e o teto virou 3:10.
const MAXIMO = 190;
const FOLGAS = CENAS.map((c) => (c.numero >= 9 ? 1.5 : 1));

const cortesRoteiro = [];
CENAS.reduce((acc, c) => (cortesRoteiro.push(acc + c.durRoteiro), acc + c.durRoteiro), 0);
const duracaoRoteiro = cortesRoteiro.at(-1);

// ======================================================================
// Trilha externa: só mede.
// ======================================================================
function trilhaExterna() {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", MP3, "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"], {
    maxBuffer: 1 << 30,
  });
  if (r.status !== 0) throw new Error(`ffmpeg não leu a trilha: ${r.stderr}`);
  const mono = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4);
  const medida = medirBatidas(mono, SR);
  const compassos = estimarCompassos(mono, SR, medida.batidas);
  const ehCompasso = new Set(compassos.map((t) => t.toFixed(4)));
  const candidatos = medida.batidas.map((t) => ({ t, compasso: ehCompasso.has(t.toFixed(4)) }));
  const cortes = encaixarCortes(cortesRoteiro, candidatos, { folga: FOLGAS, maximo: MAXIMO }).map((c) => c.t);
  return {
    fonte: "public/audio/trilha.mp3 (medida)",
    bpm: medida.bpm,
    batidas: medida.batidas,
    compassos,
    cortes,
    nota: `${medida.confirmadas} de ${medida.batidas.length} batidas confirmadas por um ataque; compassos estimados pelo grave.`,
  };
}

// ======================================================================
// Trilha sintetizada.
// ======================================================================
const BATIDA = 19 / 30; // segundos
const ANACRUSE = 3; // tempos antes do primeiro compasso
const tempo = (compasso, tempoNoCompasso = 0) => (ANACRUSE + 4 * compasso + tempoNoCompasso) * BATIDA;

// Acordes: nota do baixo e vozes do pad (MIDI).
const AC = {
  Am: { b: 45, pad: [57, 60, 64, 67] },
  F: { b: 41, pad: [53, 57, 60, 64] },
  Dm: { b: 38, pad: [53, 57, 60, 62] },
  Esus: { b: 40, pad: [52, 57, 59, 64] },
  E: { b: 40, pad: [52, 56, 59, 64] },
  C: { b: 36, pad: [52, 55, 59, 62] },
  Gb: { b: 35, pad: [50, 55, 59, 62] }, // Sol com Si no baixo
  G: { b: 43, pad: [50, 55, 59, 62] },
  Gsus: { b: 43, pad: [50, 55, 60, 62] },
};

// Melodias: [compasso relativo, tempo, nota MIDI, duração em tempos].
const MOTIVO_MENOR = [
  [-1, 1, 69, 1], [-1, 2, 71, 1], [-1, 3, 72, 1],
  [0, 0, 76, 2], [0, 2, 74, 1], [0, 3, 72, 1],
  [1, 0, 72, 2], [1, 2, 69, 2],
  [2, 0, 74, 1.5], [2, 1.5, 72, 0.5], [2, 2, 69, 2],
  [3, 0, 71, 2], [3, 2, 68, 2],
];
const ECO_MENOR = [[0, 0, 76, 2], [0, 2, 74, 2], [1, 0, 72, 4], [2, 0, 74, 2], [2, 2, 72, 2], [3, 0, 71, 4]];
const MELODIA_CHAMADA = [
  [0, 0, 69, 1], [0, 1, 72, 1], [0, 2, 76, 2],
  [1, 0, 74, 1.5], [1, 1.5, 71, 0.5], [1, 2, 74, 2],
  [2, 0, 76, 1], [2, 1, 79, 1], [2, 2, 76, 1], [2, 3, 74, 1],
  [3, 0, 72, 3], [3, 3, 71, 1],
  [4, 0, 69, 1], [4, 1, 72, 1], [4, 2, 77, 2],
  [5, 0, 76, 1], [5, 1, 74, 1], [5, 2, 71, 2],
  [6, 0, 72, 1], [6, 1, 76, 1], [6, 2, 79, 2],
  [7, 0, 76, 4],
];
// A volta do motivo do começo, agora em tom maior (cena 13).
const MOTIVO_MAIOR = [
  [0, 0, 76, 2], [0, 2, 74, 1], [0, 3, 72, 1],
  [1, 0, 74, 2], [1, 2, 71, 1], [1, 3, 74, 1],
  [2, 0, 76, 6], [2, 0, 79, 6],
];

function compor(compassosDasCenas, duracao) {
  const mesa = new Mesa(duracao + 0.5);
  const bumbos = [];
  const seg = (tempos) => tempos * BATIDA;

  // ---------- Ajudantes ----------
  const pad = (k, a, { barras = 1, corte = 1800, vel = 1 } = {}) => {
    for (const m of a.pad) {
      mesa.tocar("pad", tempo(k), inst.pad(m, seg(4 * barras), -7, corte, vel), { pan: -0.55, reverb: 0.25 });
      mesa.tocar("pad", tempo(k), inst.pad(m, seg(4 * barras), 7, corte, vel), { pan: 0.55, reverb: 0.25 });
    }
  };
  const baixo = (k, a, padrao = "oitavos", vel = 1) => {
    if (padrao === "longo") return mesa.tocar("musica", tempo(k), inst.baixo(a.b, seg(3.8), vel), { ganho: 0.9 });
    const passo = padrao === "oitavos" ? 0.5 : 1;
    for (let b = 0; b < 4; b += passo) {
      const nota = b === 3.5 ? a.b + 12 : a.b;
      const acento = b % 1 === 0 ? 1 : 0.75;
      mesa.tocar("musica", tempo(k, b), inst.baixo(nota, seg(passo * 0.8), vel * acento), { ganho: 0.9 });
    }
  };
  const arpejo = (k, a, { passo = 0.5, vel = 1, brilho = 1, inicio = 0 } = {}) => {
    const notas = a.pad.map((m) => m + 12);
    const ordem = passo === 0.5 ? [0, 1, 2, 3, 1, 2, 3, 2] : [0, 1, 2, 3];
    let i = 0;
    for (let b = 0; b < 4; b += passo, i++) {
      if (b < inicio) continue;
      const m = notas[ordem[i % ordem.length]];
      mesa.tocar("musica", tempo(k, b), inst.pluck(m, seg(passo * 0.9), vel, brilho), {
        pan: i % 2 ? 0.35 : -0.35, ganho: 0.32, reverb: 0.25,
      });
    }
  };
  const pulso = (k, a, vel = 1, ate = 4) => {
    for (let b = 0; b < ate; b += 0.5) {
      mesa.tocar("musica", tempo(k, b), inst.pluck(a.b + 12, seg(0.4), vel * (b % 1 ? 0.7 : 1), 0.35), { ganho: 0.35 });
    }
  };
  const pianoAcorde = (k, a, vel = 0.35, barras = 1) => {
    for (const m of [a.b + 12, ...a.pad]) mesa.tocar("musica", tempo(k), inst.piano(m, seg(4 * barras), vel), { reverb: 0.3 });
  };
  const melodia = (k0, notas, instrumento, { ganho = 1, pan = 0.1, reverb = 0.35, oitava = 0 } = {}) => {
    for (const [dk, b, m, d] of notas) {
      mesa.tocar("musica", tempo(k0 + dk, b), inst[instrumento](m + oitava, seg(d)), { ganho, pan, reverb });
    }
  };
  const bateria = (k, { bumbo = [], palma = [], chimbal = 0, aberto = [], chocalho = 0, vel = 1, ate = 4 } = {}) => {
    for (const b of bumbo) {
      if (b >= ate) continue;
      mesa.tocar("bateria", tempo(k, b), inst.bumbo(vel), { ganho: 0.95 });
      bumbos.push(tempo(k, b));
    }
    for (const b of palma) if (b < ate) mesa.tocar("bateria", tempo(k, b), inst.palma(vel), { ganho: 0.32, reverb: 0.2, pan: 0.05 });
    if (chimbal) {
      for (let b = 0; b < ate; b += chimbal) {
        const forte = chimbal === 0.5 ? b % 1 !== 0 : b % 0.5 === 0;
        mesa.tocar("bateria", tempo(k, b), inst.chimbal(false, vel * (forte ? 1 : 0.55)), { ganho: 0.3, pan: 0.25 });
      }
    }
    for (const b of aberto) if (b < ate) mesa.tocar("bateria", tempo(k, b), inst.chimbal(true, vel), { ganho: 0.22, pan: 0.25 });
    if (chocalho) {
      for (let b = 0; b < ate; b += chocalho) {
        mesa.tocar("bateria", tempo(k, b), inst.chocalho(vel * (b % 0.5 === 0 ? 1 : 0.6)), { ganho: 0.2, pan: -0.3 });
      }
    }
  };
  const tiques = (k, vel = 1, ate = 4) => {
    for (let b = 0; b < ate; b++) mesa.tocar("fx", tempo(k, b), inst.tique(b % 2 === 0, vel), { ganho: 0.22, pan: -0.2, reverb: 0.1 });
  };
  const subida = (k, tempos) => {
    const inicio = tempo(k, 4 - tempos);
    mesa.tocar("fx", inicio, inst.subida(seg(tempos)), { ganho: 0.3, reverb: 0.3 });
    mesa.tocar("fx", tempo(k, 4 - Math.min(tempos, 2)), inst.pratoInvertido(seg(Math.min(tempos, 2))), { ganho: 0.22, pan: 0.1 });
  };
  const impacto = (k, vel = 1) => {
    mesa.tocar("fx", tempo(k), inst.impacto(vel), { ganho: 0.75, reverb: 0.4 });
    bumbos.push(tempo(k));
  };
  const ciclo = (prog, n) => Array.from({ length: n }, (_, i) => prog[i % prog.length]);

  // ---------- Arranjo, cena a cena ----------
  compassosDasCenas.forEach(([k0, k1], i) => {
    const n = k1 - k0;
    const numero = i + 1;

    if (numero === 1) {
      // O aluno some: relógio, piano em lá menor, um "coração" fraco a partir do 3º compasso.
      for (let b = 0; b < ANACRUSE; b++) mesa.tocar("fx", b * BATIDA, inst.tique(b % 2 === 1), { ganho: 0.22, pan: -0.2, reverb: 0.1 });
      melodia(k0, MOTIVO_MENOR, "piano", { ganho: 0.75, reverb: 0.35 });
      ciclo([AC.Am, AC.F, AC.Dm, AC.E], n).forEach((a, j) => {
        tiques(k0 + j);
        pianoAcorde(k0 + j, a, 0.28);
        pad(k0 + j, a, { corte: 600, vel: 0.7 });
        if (j >= 2) bateria(k0 + j, { bumbo: [0], vel: 0.5 });
      });
    }

    if (numero === 2) {
      // Papéis demais: o pulso cresce, a tensão sobe e tudo "some" antes do logo.
      melodia(k0, ECO_MENOR, "piano", { ganho: 0.55 });
      const prog = [...ciclo([AC.Am, AC.F, AC.Dm, AC.Esus], n - 1), AC.E];
      prog.forEach((a, j) => {
        const ultimo = j === n - 1;
        const cresce = 0.5 + (0.5 * j) / (n - 1);
        tiques(k0 + j, 0.8 + 0.4 * cresce, ultimo ? 3 : 4);
        pianoAcorde(k0 + j, a, 0.25);
        pad(k0 + j, a, { corte: 600 + 1200 * cresce, vel: 0.8 });
        pulso(k0 + j, a, cresce, ultimo ? 3.5 : 4);
        bateria(k0 + j, { bumbo: [0, 2], vel: 0.55 + 0.2 * cresce, ate: ultimo ? 3 : 4 });
        if (ultimo) subida(k0 + j, 4);
      });
    }

    if (numero === 3) {
      // A virada: impacto e dó maior; sino quando o logo se forma (3º compasso).
      impacto(k0);
      ciclo([AC.C, AC.Gb, AC.Am, AC.F], n).forEach((a, j) => {
        pad(k0 + j, a, { corte: 2600, vel: 1 });
        baixo(k0 + j, a, "longo", 0.9);
        arpejo(k0 + j, a, { vel: 0.7, inicio: j === 0 ? 2 : 0 });
        if (j >= 2) bateria(k0 + j, { chimbal: 0.5, vel: 0.7 });
        if (j === 2) {
          mesa.tocar("musica", tempo(k0 + j), inst.sino(84), { ganho: 0.5, reverb: 0.5, pan: -0.1 });
          mesa.tocar("musica", tempo(k0 + j), inst.sino(79, 0.8), { ganho: 0.45, reverb: 0.5, pan: 0.1 });
        }
        if (j === n - 1) {
          for (const [b, v] of [[2, 0.4], [2.5, 0.5], [3, 0.6], [3.25, 0.7], [3.5, 0.85], [3.75, 1]]) {
            mesa.tocar("bateria", tempo(k0 + j, b), inst.palma(v), { ganho: 0.3, reverb: 0.2 });
          }
          subida(k0 + j, 2);
        }
      });
    }

    if (numero === 4 || numero === 5) {
      // Quatro olhares / chamada e notas: o groove principal. A cena 5 ganha o sino de contracanto.
      ciclo([AC.C, AC.Gb, AC.Am, AC.F], n).forEach((a, j) => {
        pad(k0 + j, a, { corte: 1900 });
        baixo(k0 + j, a);
        bateria(k0 + j, { bumbo: [0, 2], palma: [1, 3], chimbal: 0.5, vel: 0.9 });
        if (numero === 5 || j >= 4) arpejo(k0 + j, a, { vel: 0.8 });
        if (numero === 5 && j % 2 === 0) {
          const notas = [79, 76, 79, 81];
          mesa.tocar("musica", tempo(k0 + j), inst.sino(notas[(j / 2) % 4], 0.7), { ganho: 0.4, reverb: 0.5, pan: 0.3 });
        }
      });
    }

    if (numero === 6) {
      // O aluno no celular: mais leve, chocalho e arpejo em semicolcheias.
      ciclo([AC.C, AC.Gb, AC.Am, AC.F, AC.C, AC.Gb, AC.F], n).forEach((a, j) => {
        pad(k0 + j, a, { corte: 1600, vel: 0.85 });
        baixo(k0 + j, a, "seminimas", 0.9);
        bateria(k0 + j, { bumbo: [0, 2.5], palma: [1, 3], chocalho: 0.25, vel: 0.65 });
        arpejo(k0 + j, a, { passo: 0.25, vel: 0.55, brilho: 0.6 });
      });
    }

    if (numero === 7) {
      // Risco de evasão: lá menor, pulso grave e filtro mais fechado; termina subindo para a cena 8.
      const prog = [...ciclo([AC.Am, AC.F, AC.C, AC.G], n - 2), AC.Dm, AC.E];
      prog.forEach((a, j) => {
        const ultimo = j === n - 1;
        pad(k0 + j, a, { corte: 1200, vel: 0.95 });
        baixo(k0 + j, a, "longo", 0.8);
        pulso(k0 + j, a, 0.85, ultimo ? 3 : 4);
        bateria(k0 + j, { bumbo: [0, 2], palma: [1, 3], chimbal: 0.25, vel: 0.75, ate: ultimo ? 2 : 4 });
        if (ultimo) subida(k0 + j, 4);
      });
    }

    if (numero === 8) {
      // Videochamada, o destaque: arranjo completo e a melodia no piano elétrico.
      impacto(k0, 0.6);
      melodia(k0, MELODIA_CHAMADA, "epiano", { ganho: 0.85, pan: -0.05, reverb: 0.35 });
      const prog = [...ciclo([AC.F, AC.G, AC.C, AC.Am], n - 1), AC.Gsus];
      prog.forEach((a, j) => {
        const ultimo = j === n - 1;
        pad(k0 + j, a, { corte: 2600 });
        baixo(k0 + j, a, ultimo ? "longo" : "oitavos");
        arpejo(k0 + j, a, { vel: 0.75 });
        if (!ultimo) bateria(k0 + j, { bumbo: [0, 1.5, 2], palma: [1, 3], chimbal: 0.5, aberto: [1.5, 3.5] });
        else subida(k0 + j, 4);
      });
    }

    if (numero === 9) {
      // Mensagens com arquivos: o groove leve do celular (como a cena 6) e um "plim" de sino a cada
      // dois compassos, como mensagem chegando.
      ciclo([AC.F, AC.C, AC.Gb, AC.Am], n).forEach((a, j) => {
        pad(k0 + j, a, { corte: 1700, vel: 0.85 });
        baixo(k0 + j, a, "seminimas", 0.9);
        bateria(k0 + j, { bumbo: [0, 2.5], palma: [1, 3], chocalho: 0.25, vel: 0.7 });
        arpejo(k0 + j, a, { passo: 0.25, vel: 0.55, brilho: 0.6 });
        if (j % 2 === 0) mesa.tocar("musica", tempo(k0 + j, 2), inst.sino(j ? 81 : 84, 0.6), { ganho: 0.35, reverb: 0.5, pan: 0.25 });
      });
    }

    if (numero === 10) {
      // Mosaico rápido: bumbo em todos os tempos e semicolcheias.
      ciclo([AC.C, AC.Gb, AC.Am, AC.F], n).forEach((a, j) => {
        pad(k0 + j, a, { corte: 2400 });
        baixo(k0 + j, a);
        arpejo(k0 + j, a, { passo: 0.25, vel: 0.7 });
        bateria(k0 + j, { bumbo: [0, 1, 2, 3], palma: [1, 3], chimbal: 0.25, aberto: [3.5] });
      });
    }

    if (numero === 11) {
      // Segurança: lá menor de novo, com o relógio de volta (o registro de cada ação).
      const prog = [...ciclo([AC.Am, AC.F, AC.C, AC.G], n - 1), AC.Gsus];
      prog.forEach((a, j) => {
        const ultimo = j === n - 1;
        pad(k0 + j, a, { corte: 1500, vel: 0.95 });
        baixo(k0 + j, a, ultimo ? "longo" : "oitavos", 0.9);
        tiques(k0 + j, 0.9, ultimo ? 2 : 4);
        if (!ultimo) bateria(k0 + j, { bumbo: [0, 2], palma: [1, 3], chimbal: 0.5, vel: 0.8 });
        else subida(k0 + j, 4);
      });
    }

    if (numero === 12) {
      // Esqueci minha senha: o Matheus no celular de novo (leve, como a cena 6), com os tiques do
      // relógio no começo (ele não lembra a senha) e o groove voltando quando o link chega.
      const prog = [...ciclo([AC.Am, AC.F, AC.C, AC.G, AC.C, AC.Gb, AC.F], n - 1), AC.Gsus];
      prog.forEach((a, j) => {
        const ultimo = j === n - 1;
        pad(k0 + j, a, { corte: j < 1 ? 1200 : 1800, vel: 0.85 });
        if (j < 1) {
          tiques(k0 + j, 0.9);
          pianoAcorde(k0 + j, a, 0.25);
          return;
        }
        baixo(k0 + j, a, ultimo ? "longo" : "seminimas", 0.85);
        arpejo(k0 + j, a, { passo: 0.25, vel: 0.5, brilho: 0.6 });
        if (!ultimo) bateria(k0 + j, { bumbo: [0, 2.5], palma: [1, 3], chocalho: 0.25, vel: 0.65 });
        else subida(k0 + j, 4);
      });
    }

    if (numero === 13) {
      // De volta à carteira: o motivo do começo em tom maior e o acorde final no 3º compasso
      // (logo e frase final). Depois só o acorde soando, para os nomes da equipe.
      melodia(k0, MOTIVO_MAIOR, "piano", { ganho: 0.8, reverb: 0.4 });
      melodia(k0, MOTIVO_MAIOR, "epiano", { ganho: 0.3, oitava: 12, pan: 0.3, reverb: 0.5 });
      pad(k0, AC.F, { corte: 1800, vel: 0.9 });
      pianoAcorde(k0, AC.F, 0.25);
      pad(k0 + 1, AC.G, { corte: 2000, vel: 0.9 });
      pianoAcorde(k0 + 1, AC.G, 0.25);
      baixo(k0, AC.F, "longo", 0.7);
      baixo(k0 + 1, AC.G, "longo", 0.7);
      const final = k0 + 2;
      impacto(final, 0.7);
      pad(final, AC.C, { barras: n - 2, corte: 2400, vel: 1 });
      pianoAcorde(final, AC.C, 0.35, 2);
      mesa.tocar("musica", tempo(final), inst.baixo(AC.C.b, seg(4 * (n - 2)), 0.8), { ganho: 0.9 });
      for (const [m, p] of [[84, -0.2], [79, 0.2], [88, 0]]) {
        mesa.tocar("musica", tempo(final), inst.sino(m, 0.7), { ganho: 0.4, reverb: 0.55, pan: p });
      }
    }
  });

  return { mesa, bumbos };
}

function mixar({ mesa, bumbos }, duracao) {
  const n = Math.round(duracao * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  // "Sidechain": a música abaixa um pouco a cada bumbo, para o grave não embolar.
  const abaixa = new Float32Array(n).fill(1);
  for (const t of bumbos) {
    const i0 = Math.round(t * SR);
    for (let j = 0; j < 0.6 * SR && i0 + j < n; j++) {
      const x = j / SR;
      const ataque = Math.min(1, x / 0.005);
      abaixa[i0 + j] = Math.min(abaixa[i0 + j], 1 - 0.35 * ataque * Math.exp(-x / 0.14));
    }
  }
  const rev = mesa.bus("reverb");
  const molhado = freeverb(rev.L, rev.R);
  const bat = mesa.bus("bateria");
  const mus = mesa.bus("musica");
  const fx = mesa.bus("fx");
  // O pad fica num barramento próprio: mais baixo e sem o grave (abaixo de 180 Hz), para não embolar
  // com o baixo e o piano.
  const pd = mesa.bus("pad");
  const padL = svf("hp", 0.7);
  const padR = svf("hp", 0.7);
  for (let i = 0; i < n; i++) {
    const pl = padL(pd.L[i], 180) * 0.55;
    const pr = padR(pd.R[i], 180) * 0.55;
    L[i] = bat.L[i] + fx.L[i] + (mus.L[i] + pl) * abaixa[i] + molhado.L[i] * 1.4;
    R[i] = bat.R[i] + fx.R[i] + (mus.R[i] + pr) * abaixa[i] + molhado.R[i] * 1.4;
  }
  // Corta o subgrave (abaixo de 30 Hz), dá um pouco de brilho (+3 dB acima de uns 5 kHz) e faz o
  // fim sumir nos últimos 2,5 s.
  const hpL = svf("hp", 0.7);
  const hpR = svf("hp", 0.7);
  const brilhoL = svf("hp", 0.7);
  const brilhoR = svf("hp", 0.7);
  const fim = 2.5 * SR;
  for (let i = 0; i < n; i++) {
    const resta = n - i;
    const ganho = resta < fim ? 0.5 - 0.5 * Math.cos((Math.PI * resta) / fim) : 1;
    const l = hpL(L[i], 30);
    const r = hpR(R[i], 30);
    L[i] = (l + 0.41 * brilhoL(l, 5000)) * ganho;
    R[i] = (r + 0.41 * brilhoR(r, 5000)) * ganho;
  }
  return { L, R };
}

function medirLoudness(caminho) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", caminho, "-af", "ebur128=peak=true", "-f", "null", "-"], {
    encoding: "utf8",
  });
  const resumo = r.stderr.slice(r.stderr.lastIndexOf("Summary:"));
  const lufs = Number(/I:\s+(-?[\d.]+) LUFS/.exec(resumo)?.[1]);
  const pico = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(resumo)?.[1]);
  if (Number.isNaN(lufs)) throw new Error(`Não consegui medir a loudness:\n${r.stderr.slice(-800)}`);
  return { lufs, pico };
}

// Ganho para chegar a -14 LUFS, limitador em -2 dBFS (pico real abaixo de -1 dBTP) e nova medida (até 5 voltas).
function normalizar(mix, caminho) {
  let ganhoDb = 0;
  let medida;
  for (let volta = 0; volta < 5; volta++) {
    const g = 10 ** (ganhoDb / 20);
    const L = mix.L.map((v) => v * g);
    const R = mix.R.map((v) => v * g);
    limitar(L, R, -2);
    gravarWav(caminho, L, R);
    medida = medirLoudness(caminho);
    if (Math.abs(medida.lufs - LUFS_ALVO) < 0.2) break;
    ganhoDb += LUFS_ALVO - medida.lufs;
  }
  return medida;
}

function trilhaSintetizada() {
  // Candidatos: só os começos de compasso, porque o arranjo é escrito em compassos inteiros.
  const candidatos = [];
  for (let k = 0; tempo(k) < duracaoRoteiro + 6; k++) candidatos.push({ t: tempo(k), compasso: true, k, b: 0 });
  const escolhidos = encaixarCortes(cortesRoteiro, candidatos, { folga: FOLGAS, maximo: MAXIMO });
  if (escolhidos.some((c) => !c.compasso)) throw new Error("A composição espera todos os cortes em começo de compasso.");
  const compassosDasCenas = escolhidos.map((c, i) => [i ? escolhidos[i - 1].k : 0, c.k]);
  const duracao = escolhidos.at(-1).t;

  console.log("Compondo e sintetizando…");
  const mix = mixar(compor(compassosDasCenas, duracao), duracao);
  const caminho = join(SAIDA, "trilha.wav");
  const loud = normalizar(mix, caminho);
  console.log(`Trilha: out/trilha.wav · ${loud.lufs.toFixed(1)} LUFS · pico real ${loud.pico.toFixed(1)} dBTP`);

  // A grade do beats.json é a MEDIDA no áudio pronto (como pede a skill), conferida contra a partitura.
  const leitura = spawnSync("ffmpeg", ["-v", "error", "-i", caminho, "-ac", "1", "-f", "f32le", "-"], { maxBuffer: 1 << 30 });
  const mono = new Float32Array(leitura.stdout.buffer, leitura.stdout.byteOffset, leitura.stdout.length / 4);
  const medida = medirBatidas(mono, SR);
  const partitura = [];
  for (let b = 0; b * BATIDA < duracao; b++) partitura.push(b * BATIDA);
  const desvios = partitura.map((t) => Math.min(...medida.batidas.map((m) => Math.abs(m - t))));
  const desvioMax = Math.max(...desvios) * 1000;
  const desvioMedio = (desvios.reduce((a, b) => a + b, 0) / desvios.length) * 1000;
  console.log(
    `Batidas medidas: ${medida.bpm.toFixed(2)} BPM (partitura ${(60 / BATIDA).toFixed(2)}), ` +
      `${medida.confirmadas}/${medida.batidas.length} com ataque, desvio médio ${desvioMedio.toFixed(1)} ms, máximo ${desvioMax.toFixed(1)} ms`,
  );

  const compassos = [];
  for (let k = 0; tempo(k) < duracao; k++) compassos.push(tempo(k));
  return {
    fonte: "sintetizada (scripts/trilha.mjs → out/trilha.wav)",
    bpm: medida.bpm,
    batidas: medida.batidas,
    compassos,
    cortes: escolhidos.map((c) => c.t),
    loudness: loud,
    nota: `Medida no áudio pronto: ${medida.confirmadas} de ${medida.batidas.length} batidas com ataque; desvio da partitura médio ${desvioMedio.toFixed(1)} ms, máximo ${desvioMax.toFixed(1)} ms. Compassos pela partitura (anacruse de ${ANACRUSE} tempos).`,
  };
}

// ======================================================================
// Principal
// ======================================================================
const resultado = existsSync(MP3) ? trilhaExterna() : trilhaSintetizada();
const r3 = (x) => Math.round(x * 1000) / 1000;
const duracoes = resultado.cortes.map((t, i) => r3(t - (i ? resultado.cortes[i - 1] : 0)));

writeFileSync(
  join(RAIZ, "beats.json"),
  JSON.stringify(
    {
      fonte: resultado.fonte,
      bpm: Math.round(resultado.bpm * 100) / 100,
      nota: resultado.nota,
      cortes: CENAS.map((c, i) => ({ cena: c.numero, inicio: r3(i ? resultado.cortes[i - 1] : 0), dur: duracoes[i] })),
      compassos: resultado.compassos.map(r3),
      batidas: resultado.batidas.map(r3),
    },
    null,
    1,
  ) + "\n",
);

// Atualiza as durações em src/linha-do-tempo.js (o roteiro original fica em durRoteiro).
const arquivoLinha = join(RAIZ, "src", "linha-do-tempo.js");
let linha = readFileSync(arquivoLinha, "utf8");
CENAS.forEach((c, i) => {
  const re = new RegExp(`(numero: ${c.numero}, [^\\n]*?durRoteiro: [\\d.]+, dur: )[\\d.]+`);
  if (!re.test(linha)) throw new Error(`Não achei a cena ${c.numero} em linha-do-tempo.js`);
  linha = linha.replace(re, `$1${duracoes[i]}`);
});
writeFileSync(arquivoLinha, linha);

// Tabela final.
const rel = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, "0")}`;
console.log("\nCena | Roteiro         | Final                    | Mudança");
let ini = 0;
CENAS.forEach((c, i) => {
  const iniRot = i ? cortesRoteiro[i - 1] : 0;
  const delta = duracoes[i] - c.durRoteiro;
  console.log(
    `${String(c.numero).padStart(4)} | ${rel(iniRot)} ${String(c.durRoteiro).padStart(5)} s | ${rel(ini)} ${duracoes[i].toFixed(3).padStart(7)} s | ${delta >= 0 ? "+" : ""}${delta.toFixed(2)} s`,
  );
  ini += duracoes[i];
});
console.log(`Total: roteiro ${rel(duracaoRoteiro)} · final ${rel(ini)}`);

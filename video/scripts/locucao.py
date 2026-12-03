"""Locução gerada (voz neural pt-BR-AntonioNeural, da Microsoft, pelo pacote edge-tts).

    node render.mjs --legendas                                   (antes: tempos das legendas)
    video\\.venv\\Scripts\\python scripts\\locucao.py            gera as 12 falas
    video\\.venv\\Scripts\\python scripts\\locucao.py 7 9        só as cenas 7 e 9

Como fica natural e junto da legenda:
1. A fala inteira da cena é gerada de uma vez (a entonação da frase não se quebra), com o tempo de
   cada palavra.
2. O áudio é cortado nas pausas entre as frases da legenda (out/legendas.json).
3. Cada pedaço entra 0,15 s depois da sua legenda aparecer; o resto é silêncio. Se um pedaço não
   couber antes da próxima legenda, a fala da cena acelera um pouco (até MAIS_RAPIDO_MAX).
Saída: public/audio/cenaXX.mp3 (começa no corte da cena; o scripts/mixar.mjs põe 0,1 s de atraso)
e public/audio/cenaXX.json (tempos das palavras e de cada pedaço).
Só o texto da locução vai para o serviço de voz da Microsoft.
Para trocar pela voz gravada pela equipe, basta substituir os cenaXX.mp3.
"""

import asyncio
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import edge_tts

RAIZ = Path(__file__).resolve().parent.parent
AUDIO = RAIZ / "public" / "audio"
LEGENDAS = RAIZ / "out" / "legendas.json"
VOZ = "pt-BR-AntonioNeural"
VELOCIDADE = -4  # % (um pouco mais devagar que o padrão soa menos "robô de anúncio")
TOM = "-2Hz"  # um pouco mais grave
MAIS_RAPIDO_MAX = 14  # % de aceleração máxima
ATRASO_MIXAGEM = 0.1  # o scripts/mixar.mjs começa o cenaXX.mp3 0,1 s depois do corte
DEPOIS_DA_LEGENDA = 0.15  # a voz começa 0,15 s depois de a legenda aparecer
RESPIRO = 0.08  # silêncio mantido antes da 1ª palavra de cada pedaço
FOLGA_FIM = 0.3  # a última palavra termina pelo menos 0,3 s antes do corte da cena


def normalizar(texto):
    return re.sub(r"\W", "", texto.lower())


def duracoes_das_cenas():
    texto = (RAIZ / "src" / "linha-do-tempo.js").read_text(encoding="utf-8")
    return {int(n): float(d) for n, d in re.findall(r"numero: (\d+),.*?dur: ([\d.]+),", texto, re.S)}


async def gerar(fala, destino, velocidade):
    comunicar = edge_tts.Communicate(fala, VOZ, rate=f"{velocidade:+d}%", pitch=TOM, boundary="WordBoundary")
    palavras = []
    with open(destino, "wb") as mp3:
        async for pedaco in comunicar.stream():
            if pedaco["type"] == "audio":
                mp3.write(pedaco["data"])
            elif pedaco["type"] == "WordBoundary":  # offset e duration em unidades de 100 ns
                palavras.append({"palavra": pedaco["text"], "inicio": pedaco["offset"] / 1e7,
                                 "fim": (pedaco["offset"] + pedaco["duration"]) / 1e7})
    return palavras


def dividir(palavras, frases):
    """Índices [primeira, última] das palavras de cada frase da legenda (pelas letras, não por espaço)."""
    grupos, i = [], 0
    for frase in frases:
        alvo, lido, primeira = normalizar(frase["texto"]), "", i
        while i < len(palavras) and len(lido) < len(alvo):
            lido += normalizar(palavras[i]["palavra"])
            i += 1
        if lido != alvo:
            raise RuntimeError(f"Não achei as palavras de {frase['texto']!r} na fala (li {lido!r}).")
        grupos.append((primeira, i - 1))
    return grupos


def montar_cena(frases, palavras, dur_cena):
    """Pedaços do áudio (início, fim no mp3 gerado) e onde cada um entra no arquivo da cena."""
    grupos = dividir(palavras, frases)
    pedacos, livre = [], 0.0
    for k, ((a, z), frase) in enumerate(zip(grupos, frases)):
        ini = max(0.0, palavras[a]["inicio"] - RESPIRO)
        if k > 0:  # não pega o fim da palavra anterior
            ini = max(ini, (palavras[a - 1]["fim"] + palavras[a]["inicio"]) / 2)
        fim_fala = palavras[z]["fim"]
        fim = fim_fala + 0.35 if z + 1 == len(palavras) else min(fim_fala + 0.25, (fim_fala + palavras[z + 1]["inicio"]) / 2)
        # Tempo da cena em que a 1ª palavra deve soar e em que o pedaço começa no arquivo da cena.
        voz = max(frase["entra"] + DEPOIS_DA_LEGENDA, livre + (palavras[a]["inicio"] - ini) + 0.05 + ATRASO_MIXAGEM)
        no_arquivo = voz - ATRASO_MIXAGEM - (palavras[a]["inicio"] - ini)
        termina = voz + (fim_fala - palavras[a]["inicio"])  # tempo da cena da última palavra
        limite = frase["sai"] if k + 1 < len(frases) else dur_cena - FOLGA_FIM
        pedacos.append({"texto": frase["texto"], "corte": [round(ini, 3), round(fim, 3)], "no_arquivo": round(no_arquivo, 3),
                        "voz_comeca": round(voz, 3), "voz_termina": round(termina, 3), "legenda": [frase["entra"], frase["sai"]],
                        "cabe": termina <= limite, "atraso": round(voz - frase["entra"], 2)})
        livre = no_arquivo + (fim - ini)
    return pedacos


def gravar(bruto, pedacos, destino):
    """Corta os pedaços do mp3 gerado e põe cada um no seu lugar (ffmpeg), com um leve tratamento."""
    filtros, rotulos = [], []
    for k, p in enumerate(pedacos):
        a, z = p["corte"]
        atraso = int(round(p["no_arquivo"] * 1000))
        filtros.append(f"[0]atrim=start={a}:end={z},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,"
                       f"afade=t=out:st={max(0, z - a - 0.03):.3f}:d=0.03,adelay={atraso}:all=1[p{k}]")
        rotulos.append(f"[p{k}]")
    mistura = f"{''.join(rotulos)}amix=inputs={len(rotulos)}:normalize=0" if len(rotulos) > 1 else f"{rotulos[0]}anull"
    # Corta o grave abaixo de 70 Hz e segura os picos de leve (soa mais como voz gravada e equalizada).
    filtros.append(f"{mistura},highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=1.5[saida]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(bruto), "-filter_complex", ";".join(filtros),
                    "-map", "[saida]", "-ar", "48000", "-c:a", "libmp3lame", "-q:a", "2", str(destino)], check=True)


async def main():
    if not LEGENDAS.exists():
        sys.exit("Falta out/legendas.json: rode antes  node render.mjs --legendas")
    legendas = json.loads(LEGENDAS.read_text(encoding="utf-8"))
    duracoes = duracoes_das_cenas()
    pedidas = {int(a) for a in sys.argv[1:]}
    AUDIO.mkdir(parents=True, exist_ok=True)
    avisos = []
    with tempfile.TemporaryDirectory() as pasta:
        for numero in sorted(duracoes):
            if pedidas and numero not in pedidas:
                continue
            frases = [f for f in legendas if f["cena"] == numero]
            fala = " ".join(f["texto"].replace("\n", " ") for f in frases)
            bruto = Path(pasta) / f"cena{numero:02d}.mp3"
            velocidade = VELOCIDADE
            while True:
                palavras = await gerar(fala, bruto, velocidade)
                pedacos = montar_cena(frases, palavras, duracoes[numero])
                if all(p["cabe"] for p in pedacos) or velocidade >= MAIS_RAPIDO_MAX:
                    break
                velocidade += 3
            gravar(bruto, pedacos, AUDIO / f"cena{numero:02d}.mp3")
            (AUDIO / f"cena{numero:02d}.json").write_text(json.dumps(
                {"voz": VOZ, "velocidade": velocidade, "tom": TOM, "pedacos": pedacos,
                 "palavras": [{**p, "inicio": round(p["inicio"], 3), "fim": round(p["fim"], 3)} for p in palavras]},
                ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"cena {numero:2d} (velocidade {velocidade:+d}%)")
            for p in pedacos:
                marca = "ok" if p["cabe"] else "PASSA DA LEGENDA"
                print(f"   {p['voz_comeca']:6.2f}–{p['voz_termina']:6.2f} s  (legenda {p['legenda'][0]:.2f}–{p['legenda'][1]:.2f}, "
                      f"voz {p['atraso']:+.2f} s)  {marca}  {p['texto'][:48]}")
                if not p["cabe"]:
                    avisos.append(numero)
    if avisos:
        print("Atenção: a fala passa da legenda nas cenas", ", ".join(map(str, sorted(set(avisos)))))


asyncio.run(main())

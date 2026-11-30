"""Motor de reconhecimento facial com OpenCV. Explicação em docs/RECONHECIMENTO_FACIAL.md.

A câmera fica no navegador: ele manda fotos (JPEG) e o servidor analisa. Aqui não existe
cv2.VideoCapture, porque isso abriria a câmera do servidor.

São duas redes neurais oficiais do OpenCV (arquivos .onnx na pasta modelos/):
- YuNet: acha os rostos na imagem e marca olhos, nariz e cantos da boca;
- SFace: transforma o rosto alinhado em 128 números (a "assinatura facial").

Duas assinaturas são comparadas pela similaridade de cosseno: quanto mais perto de 1, mais
parecidos os rostos. Este arquivo não conhece o banco de dados; ele só trabalha com imagens.
"""

import io
import threading
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

PASTA_DOS_MODELOS = Path(__file__).resolve().parent / "modelos"
MODELO_DETECTOR = PASTA_DOS_MODELOS / "face_detection_yunet_2023mar.onnx"
MODELO_RECONHECEDOR = PASTA_DOS_MODELOS / "face_recognition_sface_2021dec.onnx"

TAMANHO_DA_ASSINATURA = 128
CONFIANCA_DO_DETECTOR = 0.8  # abaixo disso o YuNet não considera que é um rosto
LADO_MAXIMO = 2000  # imagens maiores são recusadas antes de abrir (memória do servidor)
BRILHO_MINIMO, BRILHO_MAXIMO = 40, 225  # média dos tons de cinza do rosto (0 a 255)
NITIDEZ_MINIMA = 15.0  # variância do Laplaciano: rosto borrado fica abaixo disso
# Um segundo rosto com pelo menos metade do tamanho do maior deixa a foto ambígua.
PROPORCAO_DE_SEGUNDO_ROSTO = 0.5

# Os objetos do OpenCV guardam estado e não podem ser usados por duas threads ao mesmo tempo.
_trava = threading.Lock()


class ImagemRecusada(Exception):
    """A foto não serve. `motivo` é um código (para a tela) e a mensagem, em português."""

    def __init__(self, motivo, mensagem):
        super().__init__(mensagem)
        self.motivo = motivo
        self.mensagem = mensagem


@dataclass
class Rosto:
    assinatura: np.ndarray  # 128 números float32, com comprimento 1
    caixa: tuple  # (x, y, largura, altura) em pixels da imagem enviada


@lru_cache(maxsize=1)
def _detector():
    # Carregado só no primeiro uso: quem não usa o reconhecimento não paga esse tempo.
    return cv2.FaceDetectorYN.create(
        str(MODELO_DETECTOR), "", (320, 320), score_threshold=CONFIANCA_DO_DETECTOR
    )


@lru_cache(maxsize=1)
def _reconhecedor():
    return cv2.FaceRecognizerSF.create(str(MODELO_RECONHECEDOR), "")


def decodificar(dados):
    """Transforma os bytes de um JPG/PNG na matriz de pixels (BGR) que o OpenCV usa."""
    try:
        # O Pillow lê só o cabeçalho: dá para recusar uma imagem gigante sem abri-la.
        with Image.open(io.BytesIO(dados)) as cabecalho:
            formato, (largura, altura) = cabecalho.format, cabecalho.size
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        formato, largura, altura = None, 0, 0
    if formato not in ("JPEG", "PNG"):
        raise ImagemRecusada("arquivo", "O arquivo não é uma imagem JPG ou PNG válida.")
    if max(largura, altura) > LADO_MAXIMO:
        raise ImagemRecusada("arquivo", "A imagem é grande demais.")

    imagem = cv2.imdecode(np.frombuffer(dados, dtype=np.uint8), cv2.IMREAD_COLOR)
    if imagem is None:
        raise ImagemRecusada("arquivo", "Não foi possível abrir a imagem.")
    return imagem


def analisar(dados, largura_minima=80):
    """Acha o rosto da foto, confere a qualidade e calcula a assinatura.

    largura_minima: menor largura do rosto, em pixels (rosto muito longe é pouco confiável).
    Levanta ImagemRecusada quando a foto não serve.
    """
    imagem = decodificar(dados)
    altura, largura = imagem.shape[:2]

    with _trava:
        detector = _detector()
        detector.setInputSize((largura, altura))
        _total, rostos = detector.detect(imagem)
        if rostos is None or len(rostos) == 0:
            raise ImagemRecusada("sem_rosto", "Nenhum rosto encontrado. Olhe para a câmera.")

        # Cada linha: x, y, largura, altura, 5 pontos do rosto (10 números) e a confiança.
        rostos = sorted(rostos, key=lambda r: float(r[2] * r[3]), reverse=True)
        principal = rostos[0]
        area = float(principal[2] * principal[3])
        if len(rostos) > 1 and float(rostos[1][2] * rostos[1][3]) >= area * PROPORCAO_DE_SEGUNDO_ROSTO:
            raise ImagemRecusada("varios_rostos", "Mais de um rosto na imagem. Um de cada vez.")
        if principal[2] < largura_minima:
            raise ImagemRecusada("longe", "Rosto muito pequeno. Chegue mais perto da câmera.")

        reconhecedor = _reconhecedor()
        # alignCrop gira e recorta o rosto (112×112) usando os pontos dos olhos, nariz e boca.
        recorte = reconhecedor.alignCrop(imagem, principal)
        cinza = cv2.cvtColor(recorte, cv2.COLOR_BGR2GRAY)
        if not BRILHO_MINIMO <= float(cinza.mean()) <= BRILHO_MAXIMO:
            raise ImagemRecusada("luz", "Rosto muito escuro ou muito claro. Ajuste a iluminação.")
        if float(cv2.Laplacian(cinza, cv2.CV_64F).var()) < NITIDEZ_MINIMA:
            raise ImagemRecusada("borrada", "Imagem borrada. Fique parado por um instante.")
        vetor = reconhecedor.feature(recorte).flatten().astype(np.float32)

    caixa = tuple(int(round(float(v))) for v in principal[:4])
    return Rosto(assinatura=normalizar(vetor), caixa=caixa)


def normalizar(vetor):
    """Deixa o vetor com comprimento 1: assim o produto escalar já é o cosseno."""
    norma = float(np.linalg.norm(vetor))
    return (vetor / norma if norma else vetor).astype(np.float32)


def para_bytes(assinatura):
    return np.asarray(assinatura, dtype=np.float32).tobytes()


def de_bytes(dados):
    return np.frombuffer(bytes(dados), dtype=np.float32)

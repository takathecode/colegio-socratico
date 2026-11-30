"""Rostos de mentira para os testes: sem fotos de pessoas reais no repositório.

Cada "foto" é um texto "nome:número". O motor falso devolve, para o mesmo nome, assinaturas
quase iguais, e para nomes diferentes, assinaturas sem nenhuma semelhança.
"""

import base64
from unittest import mock

import numpy as np

from . import motor

PESSOAS = ("davi", "bia", "caio", "estranho")


def analisar_falso(dados, largura_minima=80):
    nome = dados.decode().split(":")[0]
    if nome == "parede":
        raise motor.ImagemRecusada("sem_rosto", "Nenhum rosto encontrado. Olhe para a câmera.")
    assinatura = np.zeros(motor.TAMANHO_DA_ASSINATURA, dtype=np.float32)
    assinatura[PESSOAS.index(nome)] = 1
    return motor.Rosto(assinatura=assinatura, caixa=(10, 10, 100, 100))


def motor_falso():
    return mock.patch.object(motor, "analisar", analisar_falso)


def foto(nome, numero=0):
    return "data:image/jpeg;base64," + base64.b64encode(f"{nome}:{numero}".encode()).decode()


def dez_fotos(nome="davi"):
    return [foto(nome, numero) for numero in range(10)]

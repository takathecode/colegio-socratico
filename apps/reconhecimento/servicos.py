"""Regras do reconhecimento facial: cadastro das 10 fotos e comparação com a turma.

Sobre os "95%": o SFace não devolve porcentagem, e sim a similaridade de cosseno entre dois
rostos. O limite que o OpenCV recomenda para "mesma pessoa" é 0,363, e a mesma pessoa em fotos
diferentes raramente passa de 0,8. Por isso a porcentagem mostrada é uma ESCALA DE CONFIANÇA
definida por nós (curva logística): 0,363 vale 50% e o limite rígido de
settings.RECONHECIMENTO_SIMILARIDADE_95 (padrão 0,50) vale 95%. Não é a probabilidade de o
sistema estar certo.
"""

import base64
import binascii
import hashlib
import math

import numpy as np
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.db import transaction
from django.utils import timezone

from apps.academico.models import Matricula

from . import motor
from .models import CadastroFacial, FotoFacial, LeituraFacial

TOTAL_DE_FOTOS = 10
# 10 fotos deste tamanho ainda cabem no limite do formulário do Django (2,5 MB).
TAMANHO_MAXIMO_DA_FOTO = 180 * 1024
SIMILARIDADE_MINIMA_DO_OPENCV = 0.363  # "mesma pessoa", segundo a documentação do SFace
CONFIANCA_MINIMA = 95.0  # abaixo disso não há presença
MELHORES_FOTOS = 3  # a nota do aluno é a média das 3 fotos dele mais parecidas
VANTAGEM_MINIMA = 0.08  # o 1º colocado precisa superar o 2º por esta diferença
QUADROS_POR_LEITURA = 3  # todos precisam concordar para valer a presença


# --- Cadastro das fotos ---


def ler_foto(data_url):
    """Converte o "data:image/jpeg;base64,..." enviado pelo formulário em bytes."""
    cabecalho, _separador, conteudo = str(data_url).partition(",")
    if cabecalho not in ("data:image/jpeg;base64", "data:image/png;base64"):
        raise ValidationError("Formato de foto inválido. Use JPG ou PNG.")
    try:
        dados = base64.b64decode(conteudo, validate=True)
    except (binascii.Error, ValueError):
        raise ValidationError("Foto corrompida. Tire novamente.")
    if len(dados) > TAMANHO_MAXIMO_DA_FOTO:
        raise ValidationError("Foto grande demais. Tire novamente.")
    return dados


def preparar_fotos(data_urls):
    """Valida as 10 fotos e devolve [(bytes, assinatura)]. Levanta ValidationError."""
    if len(data_urls) != TOTAL_DE_FOTOS:
        raise ValidationError(
            f"São necessárias {TOTAL_DE_FOTOS} fotos do aluno (recebidas: {len(data_urls)})."
        )

    preparadas, vistas = [], set()
    for numero, data_url in enumerate(data_urls, start=1):
        dados = ler_foto(data_url)
        resumo = hashlib.sha256(dados).digest()
        if resumo in vistas:
            raise ValidationError(f"A foto {numero} é repetida. Use 10 fotos diferentes.")
        vistas.add(resumo)
        try:
            rosto = motor.analisar(dados)
        except motor.ImagemRecusada as erro:
            raise ValidationError(f"Foto {numero}: {erro.mensagem}")
        preparadas.append((dados, rosto.assinatura))

    # Todas precisam ser da mesma pessoa: cada uma é comparada com a média das outras nove.
    assinaturas = np.stack([assinatura for _dados, assinatura in preparadas])
    soma = assinaturas.sum(axis=0)
    for numero, assinatura in enumerate(assinaturas, start=1):
        media_das_outras = motor.normalizar(soma - assinatura)
        if float(assinatura @ media_das_outras) < SIMILARIDADE_MINIMA_DO_OPENCV:
            raise ValidationError(
                f"A foto {numero} não parece ser da mesma pessoa das outras. Tire novamente."
            )
    return preparadas


@transaction.atomic
def salvar_cadastro(aluno, preparadas, registrado_por):
    """Grava (ou substitui) as fotos do aluno."""
    apagar_cadastro(aluno)
    cadastro = CadastroFacial.objects.create(aluno=aluno, registrado_por=registrado_por)
    for ordem, (dados, assinatura) in enumerate(preparadas, start=1):
        foto = FotoFacial(cadastro=cadastro, ordem=ordem, assinatura=motor.para_bytes(assinatura))
        foto.foto.save("rosto.jpg", ContentFile(dados), save=False)
        foto.save()
    return cadastro


@transaction.atomic
def apagar_cadastro(aluno):
    """Apaga fotos, assinaturas e arquivos do aluno. Devolve True se havia cadastro."""
    cadastro = CadastroFacial.objects.filter(aluno=aluno).first()
    if cadastro is None:
        return False
    cadastro.delete()  # o post_delete de FotoFacial apaga também os arquivos
    return True


# --- Comparação com a turma ---


def confianca(similaridade):
    """Escala de confiança (0 a 100) a partir da similaridade de cosseno."""
    inclinacao = math.log(19) / (
        settings.RECONHECIMENTO_SIMILARIDADE_95 - SIMILARIDADE_MINIMA_DO_OPENCV
    )
    expoente = -inclinacao * (float(similaridade) - SIMILARIDADE_MINIMA_DO_OPENCV)
    # Teto de 99%: nenhuma comparação de rostos é uma certeza.
    return min(99.0, 100 / (1 + math.exp(expoente)))


def matriculas_da_turma(oferta):
    return list(
        Matricula.objects.filter(
            turma_id=oferta.turma_id,
            situacao=Matricula.Situacao.ATIVA,
            aluno__is_active=True,
        )
        .select_related("aluno")
        .order_by("aluno__first_name", "aluno__last_name")
    )


def assinaturas_da_turma(matriculas):
    """{matricula_id: matriz 10×128} dos alunos que têm fotos cadastradas."""
    por_aluno = {}
    for aluno_id, assinatura in FotoFacial.objects.filter(
        cadastro__aluno_id__in=[m.aluno_id for m in matriculas]
    ).values_list("cadastro__aluno_id", "assinatura"):
        por_aluno.setdefault(aluno_id, []).append(motor.de_bytes(assinatura))
    return {
        m.pk: np.stack(por_aluno[m.aluno_id]) for m in matriculas if m.aluno_id in por_aluno
    }


def similaridades(assinatura, turma):
    """{matricula_id: similaridade} de um rosto com cada aluno da turma."""
    return {
        matricula_id: float(np.sort(fotos @ assinatura)[-MELHORES_FOTOS:].mean())
        for matricula_id, fotos in turma.items()
    }


def comparar(assinaturas, turma):
    """Compara os quadros de uma leitura com a turma.

    Devolve (ranking, reconhecido): ranking = [(matricula_id, confiança)] do mais parecido ao
    menos; reconhecido = matricula_id ou None. Só há reconhecimento se TODOS os quadros apontam
    o mesmo aluno, com confiança de pelo menos 95% e com vantagem sobre o segundo colocado.
    A confiança mostrada para o escolhido é a do pior quadro.
    """
    if not assinaturas or not turma:
        return [], None
    notas = [similaridades(assinatura, turma) for assinatura in assinaturas]
    medias = {pk: sum(n[pk] for n in notas) / len(notas) for pk in turma}
    ordem = sorted(medias, key=medias.get, reverse=True)
    melhor = ordem[0]

    reconhecido = melhor
    for nota in notas:
        outros = [valor for pk, valor in nota.items() if pk != melhor]
        if confianca(nota[melhor]) < CONFIANCA_MINIMA or (
            outros and nota[melhor] - max(outros) < VANTAGEM_MINIMA
        ):
            reconhecido = None
            break

    ranking = [(pk, confianca(medias[pk])) for pk in ordem]
    if reconhecido is not None:
        ranking[0] = (melhor, confianca(min(n[melhor] for n in notas)))
    return ranking, reconhecido


# --- Leituras à espera da confirmação ---


def registrar_leitura(oferta, matricula_id, valor_da_confianca):
    """Guarda o reconhecimento de hoje. Reconhecer de novo mantém o primeiro horário."""
    leitura, _criada = LeituraFacial.objects.get_or_create(
        oferta=oferta,
        matricula_id=matricula_id,
        data=timezone.localdate(),
        defaults={"confianca": round(valor_da_confianca, 1)},
    )
    return leitura


def leituras_pendentes(oferta, data):
    return {
        leitura.matricula_id: leitura
        for leitura in LeituraFacial.objects.filter(oferta=oferta, data=data)
    }

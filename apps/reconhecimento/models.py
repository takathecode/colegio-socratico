"""Dados faciais. Rosto é dado pessoal sensível (LGPD): ver docs/RECONHECIMENTO_FACIAL.md.

As fotos ficam no banco, como os anexos (academico.ArquivoAnexo), e não têm endereço público.
Apagar o CadastroFacial apaga junto as fotos e as assinaturas.
"""

import uuid

from django.conf import settings
from django.db import models
from django.db.models.signals import post_delete
from django.dispatch import receiver
from django.utils import timezone


def caminho_do_rosto(_foto, _nome_enviado):
    # Nome sorteado: não guarda o nome nem a matrícula da pessoa.
    return f"rostos/{uuid.uuid4().hex}.jpg"


class CadastroFacial(models.Model):
    """O consentimento e o conjunto de fotos de um aluno."""

    aluno = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="cadastro_facial",
        verbose_name="aluno",
    )
    # Quem da Secretaria registrou o consentimento do aluno (ou do responsável).
    registrado_por = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
        verbose_name="registrado por",
    )
    consentimento_em = models.DateTimeField("consentimento registrado em", default=timezone.now)

    class Meta:
        verbose_name = "cadastro facial"
        verbose_name_plural = "cadastros faciais"

    def __str__(self):
        return f"Cadastro facial de {self.aluno}"


class FotoFacial(models.Model):
    cadastro = models.ForeignKey(
        CadastroFacial, on_delete=models.CASCADE, related_name="fotos", verbose_name="cadastro"
    )
    ordem = models.PositiveSmallIntegerField("ordem")  # a 1 é a de frente, usada na comparação
    foto = models.FileField("foto", upload_to=caminho_do_rosto)
    # 128 números float32 calculados pelo SFace (motor.para_bytes).
    assinatura = models.BinaryField("assinatura facial")

    class Meta:
        verbose_name = "foto facial"
        verbose_name_plural = "fotos faciais"
        ordering = ["ordem"]
        constraints = [
            models.UniqueConstraint(fields=["cadastro", "ordem"], name="foto_facial_ordem_unica"),
        ]

    def __str__(self):
        return f"{self.cadastro} ({self.ordem})"


@receiver(post_delete, sender=FotoFacial)
def apagar_o_arquivo_da_foto(sender, instance, **kwargs):
    """O conteúdo fica em academico.ArquivoAnexo, que o CASCADE não alcança. Sem isto, excluir a
    conta (Django Admin, popular_demo) deixaria o rosto da pessoa guardado no banco."""
    instance.foto.delete(save=False)


class LeituraFacial(models.Model):
    """Reconhecimento feito pela câmera que ainda espera a confirmação do professor.

    Só o servidor cria este registro. É ele que permite gravar a presença como "Reconhecimento
    facial": o navegador não consegue declarar isso sozinho. Ao salvar a chamada, as leituras
    do dia são apagadas.
    """

    oferta = models.ForeignKey(
        "academico.Oferta", on_delete=models.CASCADE, related_name="+", verbose_name="oferta"
    )
    matricula = models.ForeignKey(
        "academico.Matricula", on_delete=models.CASCADE, related_name="+", verbose_name="matrícula"
    )
    data = models.DateField("data da aula")
    reconhecido_em = models.DateTimeField("reconhecido em", default=timezone.now)
    confianca = models.DecimalField("confiança (%)", max_digits=4, decimal_places=1)

    class Meta:
        verbose_name = "leitura facial"
        verbose_name_plural = "leituras faciais"
        constraints = [
            models.UniqueConstraint(
                fields=["oferta", "data", "matricula"], name="leitura_facial_unica_no_dia"
            ),
        ]

    def __str__(self):
        return f"{self.matricula} em {self.data:%d/%m/%Y}"

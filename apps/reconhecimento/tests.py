"""Testes do reconhecimento facial: escala de confiança, cadastro, chamada, aviso e privacidade."""

from io import BytesIO, StringIO

import numpy as np
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from PIL import Image

from apps.academico.models import (
    ArquivoAnexo,
    Aula,
    Curso,
    Disciplina,
    Frequencia,
    Matricula,
    Oferta,
    Turma,
)
from apps.alertas.models import Alerta
from apps.contas.models import RegistroDeAuditoria

from . import motor, servicos
from .models import CadastroFacial, FotoFacial, LeituraFacial
from .testes_utils import dez_fotos, foto, motor_falso

Usuario = get_user_model()
HASH_RAPIDO = ["django.contrib.auth.hashers.MD5PasswordHasher"]


def vetor(*valores):
    completo = np.zeros(128, dtype=np.float32)
    completo[: len(valores)] = valores
    return completo


def com_similaridade(valor):
    """Vetor de comprimento 1 cuja similaridade com o primeiro eixo é `valor`."""
    return vetor(valor, 0, (1 - valor**2) ** 0.5)


class ComparacaoTests(TestCase):
    turma = {1: np.stack([vetor(1)] * 3), 2: np.stack([vetor(0, 1)] * 3)}

    def test_escala_de_confianca(self):
        self.assertAlmostEqual(servicos.confianca(0.363), 50, places=3)
        self.assertAlmostEqual(servicos.confianca(0.50), 95, places=3)
        self.assertLess(servicos.confianca(0.49), 95)

    def test_reconhece_o_mais_parecido_acima_de_95(self):
        ranking, reconhecido = servicos.comparar([com_similaridade(0.7)] * 3, self.turma)
        self.assertEqual(reconhecido, 1)
        self.assertEqual(ranking[0][0], 1)
        self.assertGreaterEqual(ranking[0][1], 95)

    def test_um_quadro_fraco_impede_a_presenca(self):
        quadros = [com_similaridade(0.7), com_similaridade(0.7), com_similaridade(0.45)]
        ranking, reconhecido = servicos.comparar(quadros, self.turma)
        self.assertIsNone(reconhecido)
        self.assertEqual(ranking[0][0], 1)

    def test_dois_alunos_muito_parecidos_nao_sao_decididos(self):
        gemeos = {1: np.stack([vetor(1)]), 2: np.stack([vetor(1)])}
        self.assertIsNone(servicos.comparar([vetor(1)] * 3, gemeos)[1])


class CadastroTests(TestCase):
    def setUp(self):
        patch = motor_falso()
        patch.start()
        self.addCleanup(patch.stop)

    def recusa(self, fotos, trecho):
        with self.assertRaises(ValidationError) as contexto:
            servicos.preparar_fotos(fotos)
        self.assertIn(trecho, contexto.exception.messages[0])

    def test_regras_das_dez_fotos(self):
        self.assertEqual(len(servicos.preparar_fotos(dez_fotos())), 10)
        self.recusa(dez_fotos()[:9], "São necessárias 10")
        self.recusa([foto("davi")] * 10, "repetida")
        self.recusa(dez_fotos()[:9] + [foto("bia")], "mesma pessoa")
        self.recusa(dez_fotos()[:9] + [foto("parede")], "Nenhum rosto")
        self.recusa(dez_fotos()[:9] + ["data:text/html;base64,AAAA"], "Formato")

    def test_apagar_remove_fotos_e_arquivos(self):
        aluno = Usuario.objects.create_user("a1", "senha")
        servicos.salvar_cadastro(aluno, servicos.preparar_fotos(dez_fotos()), None)
        self.assertEqual(FotoFacial.objects.count(), 10)
        self.assertEqual(ArquivoAnexo.objects.count(), 10)
        # Refazer substitui, sem acumular.
        servicos.salvar_cadastro(aluno, servicos.preparar_fotos(dez_fotos()), None)
        self.assertEqual(ArquivoAnexo.objects.count(), 10)
        self.assertTrue(servicos.apagar_cadastro(aluno))
        self.assertFalse(FotoFacial.objects.exists())
        self.assertFalse(ArquivoAnexo.objects.exists())

    def test_excluir_a_conta_nao_deixa_o_rosto_no_banco(self):
        aluno = Usuario.objects.create_user("a2", "senha")
        servicos.salvar_cadastro(aluno, servicos.preparar_fotos(dez_fotos()), None)
        aluno.delete()
        self.assertFalse(ArquivoAnexo.objects.exists())


@override_settings(PASSWORD_HASHERS=HASH_RAPIDO)
class SecretariaTests(TestCase):
    def setUp(self):
        patch = motor_falso()
        patch.start()
        self.addCleanup(patch.stop)
        self.secretaria = Usuario.objects.create_user("secr", "senha", perfil="SECRETARIA")
        self.client.force_login(self.secretaria)
        self.dados = {
            "matricula": "2026009",
            "first_name": "Davi",
            "last_name": "Souza",
            "email": "davi@exemplo.com",
        }

    def criar(self, **extras):
        return self.client.post(
            reverse("secretaria:conta_nova", args=["aluno"]), {**self.dados, **extras}
        )

    def test_conta_de_aluno_exige_fotos_e_consentimento(self):
        self.assertContains(self.criar(consentimento_facial="on"), "São necessárias 10")
        resposta = self.criar(fotos_rosto=dez_fotos())
        self.assertContains(resposta, "Registre o consentimento")
        # As fotos voltam na tela, para não precisar tirar tudo de novo.
        self.assertContains(resposta, 'name="fotos_rosto"', count=10)
        self.assertFalse(Usuario.objects.filter(matricula="2026009").exists())

        resposta = self.criar(fotos_rosto=dez_fotos(), consentimento_facial="on")
        self.assertEqual(resposta.status_code, 302)
        conta = Usuario.objects.get(matricula="2026009")
        self.assertEqual(conta.cadastro_facial.fotos.count(), 10)
        self.assertEqual(conta.cadastro_facial.registrado_por, self.secretaria)
        self.assertTrue(
            RegistroDeAuditoria.objects.filter(
                conta=conta, acao=RegistroDeAuditoria.Acao.ROSTO_CADASTRADO
            ).exists()
        )

    def test_conta_de_professor_nao_pede_fotos(self):
        resposta = self.client.post(
            reverse("secretaria:conta_nova", args=["professor"]),
            {**self.dados, "tratamento": "Prof."},
        )
        self.assertEqual(resposta.status_code, 302)

    def test_refazer_e_apagar_as_fotos_de_uma_conta(self):
        aluno = Usuario.objects.create_user("a1", "senha", first_name="Bia")
        url = reverse("secretaria:conta_rosto", args=[aluno.pk])
        self.assertEqual(self.client.get(url).status_code, 200)
        self.client.post(url, {"fotos_rosto": dez_fotos("bia"), "consentimento_facial": "on"})
        self.assertTrue(CadastroFacial.objects.filter(aluno=aluno).exists())
        self.assertContains(
            self.client.get(reverse("secretaria:conta", args=[aluno.pk])), "Apagar dados faciais"
        )
        self.client.post(reverse("secretaria:conta_rosto_apagar", args=[aluno.pk]))
        self.assertFalse(CadastroFacial.objects.exists())

    def test_conferir_foto(self):
        url = reverse("secretaria:conferir_foto")
        self.assertTrue(self.client.post(url, {"foto": foto("davi")}).json()["ok"])
        self.assertFalse(self.client.post(url, {"foto": foto("parede")}).json()["ok"])
        self.assertFalse(CadastroFacial.objects.exists())


@override_settings(PASSWORD_HASHERS=HASH_RAPIDO)
class ChamadaFacialTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        curso = Curso.objects.create(nome="Física", total_creditos=200)
        disciplina = Disciplina.objects.create(
            curso=curso, codigo="CIN1", nome="Cinemática", creditos=4, carga_horaria=40
        )
        cls.turma = Turma.objects.create(
            curso=curso, codigo="Cinemática", semestre="2026.2", periodo=1,
            reconhecimento_facial=True,
        )
        cls.professor = Usuario.objects.create_user("prof", "senha", perfil="PROFESSOR")
        cls.outro = Usuario.objects.create_user("prof2", "senha", perfil="PROFESSOR")
        cls.oferta = Oferta.objects.create(
            turma=cls.turma, disciplina=disciplina, professor=cls.professor
        )
        cls.davi = Usuario.objects.create_user("davi", "senha", first_name="Davi")
        cls.bia = Usuario.objects.create_user("bia", "senha", first_name="Bia")
        cls.m_davi = Matricula.objects.create(aluno=cls.davi, turma=cls.turma)
        cls.m_bia = Matricula.objects.create(aluno=cls.bia, turma=cls.turma)
        with motor_falso():
            for aluno in (cls.davi, cls.bia):
                servicos.salvar_cadastro(
                    aluno, servicos.preparar_fotos(dez_fotos(aluno.matricula)), None
                )

    def setUp(self):
        patch = motor_falso()
        patch.start()
        self.addCleanup(patch.stop)
        self.client.force_login(self.professor)
        self.hoje = timezone.localdate()

    def reconhecer(self, nome, oferta=None):
        quadros = [
            SimpleUploadedFile(f"{i}.jpg", f"{nome}:{i}".encode(), content_type="image/jpeg")
            for i in range(3)
        ]
        return self.client.post(
            reverse("professor:reconhecer"),
            {"oferta": oferta or self.oferta.pk, "quadros": quadros},
        )

    def salvar(self, davi="presente", bia="falta", confirmar=True, **extras):
        dados = {
            "oferta": self.oferta.pk,
            "data_aula": self.hoje.isoformat(),
            "horas_aula": 2,
            f"presenca_{self.m_davi.pk}": davi,
            f"metodo_{self.m_davi.pk}": "FACIAL",
            f"presenca_{self.m_bia.pk}": bia,
            f"metodo_{self.m_bia.pk}": "FACIAL",
            **extras,
        }
        if confirmar:
            dados["confirmo_reconhecimento"] = "sim"
        return self.client.post(reverse("professor:chamada"), dados)

    def test_camera_so_na_turma_marcada(self):
        url = reverse("professor:chamada")
        self.assertContains(self.client.get(url), "data-leitor-facial")
        ontem = self.hoje.replace(year=self.hoje.year - 1)
        self.assertNotContains(self.client.get(url, {"data": ontem.isoformat()}), "data-leitor-facial")
        Turma.objects.update(reconhecimento_facial=False)
        self.assertNotContains(self.client.get(url), "data-leitor-facial")
        self.assertEqual(self.reconhecer("davi").status_code, 404)

    def test_disciplina_de_outro_professor_nao_reconhece_nem_ve_foto(self):
        url_da_foto = reverse("professor:rosto", args=[self.m_davi.pk])
        resposta = self.client.get(url_da_foto)
        self.assertEqual(resposta.status_code, 200)
        self.assertIn("no-store", resposta["Cache-Control"])
        self.client.force_login(self.outro)
        self.assertEqual(self.reconhecer("davi").status_code, 404)
        self.assertEqual(self.client.get(url_da_foto).status_code, 404)

    def test_reconhecimento_nao_grava_a_chamada_sozinho(self):
        dados = self.reconhecer("davi").json()
        self.assertEqual(dados["reconhecido"], self.m_davi.pk)
        self.assertEqual(len(dados["candidatos"]), 2)
        self.assertEqual(LeituraFacial.objects.get().matricula, self.m_davi)
        self.assertFalse(Frequencia.objects.exists())
        self.assertFalse(Alerta.objects.exists())

    def test_abrir_a_chamada_nao_marca_ninguem_pela_camera(self):
        """Reconhecimento sem confirmação não sobrevive a uma nova abertura da chamada."""
        self.reconhecer("davi")
        tela = self.client.get(reverse("professor:chamada"))
        self.assertFalse(LeituraFacial.objects.exists())
        for linha in tela.context["linhas"]:
            self.assertIsNone(linha["presente"])
        self.assertNotContains(tela, "a confirmar")
        # Mesmo que o navegador mande "FACIAL", sem leitura desta abertura vira manual.
        self.salvar(bia="presente")
        self.assertEqual(
            Frequencia.objects.get(matricula=self.m_davi).metodo, Frequencia.Metodo.MANUAL
        )
        self.assertFalse(Alerta.objects.exists())

    def test_desconhecido_e_imagem_sem_rosto_nao_marcam(self):
        self.assertIsNone(self.reconhecer("estranho").json()["reconhecido"])
        self.assertEqual(self.reconhecer("parede").json()["situacao"], "sem_rosto")
        self.assertFalse(LeituraFacial.objects.exists())

    def test_salvar_exige_confirmacao(self):
        self.reconhecer("davi")
        resposta = self.salvar(confirmar=False)
        self.assertContains(resposta, "confirme os resultados")
        self.assertFalse(Aula.objects.exists())

    def test_confirmar_grava_e_avisa_o_aluno_com_dia_e_hora(self):
        self.reconhecer("davi")
        leitura = LeituraFacial.objects.get()
        self.assertEqual(self.salvar().status_code, 302)
        presenca = Frequencia.objects.get(matricula=self.m_davi)
        self.assertEqual(presenca.metodo, Frequencia.Metodo.FACIAL)
        aviso = Alerta.objects.get()
        self.assertEqual(aviso.destinatario, self.davi)
        quando = timezone.localtime(leitura.reconhecido_em)
        self.assertIn(f"{quando:%d/%m/%Y} às {quando:%H:%M}", aviso.texto)
        self.assertFalse(LeituraFacial.objects.exists())
        # Salvar de novo não repete o aviso nem perde o método.
        self.salvar(confirmar=False)
        self.assertEqual(Alerta.objects.count(), 1)
        presenca.refresh_from_db()
        self.assertEqual(presenca.metodo, Frequencia.Metodo.FACIAL)

    def test_navegador_nao_inventa_reconhecimento(self):
        self.salvar(davi="presente", bia="presente")
        self.assertEqual(
            set(Frequencia.objects.values_list("metodo", flat=True)), {Frequencia.Metodo.MANUAL}
        )
        self.assertFalse(Alerta.objects.exists())

    def test_professor_pode_recusar_o_resultado(self):
        self.reconhecer("davi")
        self.salvar(davi="falta")
        self.assertFalse(Frequencia.objects.get(matricula=self.m_davi).presente)
        self.assertFalse(Alerta.objects.exists())
        self.assertFalse(LeituraFacial.objects.exists())


class TurmaCinematicaTests(TestCase):
    @override_settings(DEBUG=True, PASSWORD_HASHERS=HASH_RAPIDO)
    def test_comando_repetivel_e_convive_com_o_popular_demo(self):
        call_command("popular_demo", stdout=StringIO())
        call_command("criar_turma_cinematica", stdout=StringIO())
        call_command("criar_turma_cinematica", stdout=StringIO())
        turma = Turma.objects.get(codigo="Cinemática")
        self.assertTrue(turma.reconhecimento_facial)
        self.assertEqual(turma.ofertas.get().professor.matricula, "prof01")
        call_command("popular_demo", stdout=StringIO())  # não pode falhar por causa do prof01
        self.assertEqual(Turma.objects.get(codigo="Cinemática").ofertas.count(), 1)


class MotorRealTests(TestCase):
    """Usa o OpenCV e os modelos de verdade, em imagens sem rosto."""

    def imagem(self, formato="JPEG", tamanho=(320, 240)):
        memoria = BytesIO()
        Image.new("RGB", tamanho, (120, 120, 120)).save(memoria, formato)
        return memoria.getvalue()

    def recusa(self, dados, motivo):
        with self.assertRaises(motor.ImagemRecusada) as contexto:
            motor.analisar(dados)
        self.assertEqual(contexto.exception.motivo, motivo)

    def test_recusas(self):
        self.recusa(self.imagem(), "sem_rosto")
        self.recusa(b"isto nao e imagem", "arquivo")
        self.recusa(self.imagem("GIF"), "arquivo")
        self.recusa(self.imagem(tamanho=(3000, 100)), "arquivo")

    def test_modelo_do_reconhecedor_carrega(self):
        recorte = np.zeros((112, 112, 3), dtype=np.uint8)
        self.assertEqual(motor._reconhecedor().feature(recorte).size, 128)

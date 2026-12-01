"""Testes da área da coordenação: permissões, matrículas, CRUDs e cálculos da visão geral.

As contas de acesso (criar, senha, desativar) são da Secretaria: testes em apps/secretaria.
"""

from datetime import timedelta
from decimal import Decimal
from urllib.parse import urlencode

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone

from apps.academico.calculos import EM_ATENCAO, EM_RISCO, REGULAR, resumo_das_matriculas
from apps.academico.models import (
    Aula,
    Avaliacao,
    Curso,
    Disciplina,
    Entrega,
    Frequencia,
    Matricula,
    Nota,
    Oferta,
    Turma,
)

Usuario = get_user_model()

TELAS = ("painel", "risco", "alunos", "professores", "turmas", "cursos", "curso_novo")
HASH_RAPIDO = ["django.contrib.auth.hashers.MD5PasswordHasher"]


class BaseCoordenacaoMixin:
    """Uma turma com duas disciplinas, um professor e dois alunos com notas e presenças."""

    @classmethod
    def setUpTestData(cls):
        cls.curso = Curso.objects.create(nome="Curso", total_creditos=200)
        cls.outro_curso = Curso.objects.create(nome="Outro curso", total_creditos=100)
        cls.turma = Turma.objects.create(
            curso=cls.curso, codigo="T1", semestre="2026.2", periodo=1
        )
        cls.turma_vazia = Turma.objects.create(
            curso=cls.curso, codigo="T2", semestre="2026.2", periodo=1
        )
        cls.matematica = Disciplina.objects.create(
            curso=cls.curso, codigo="MAT1", nome="Matemática", creditos=4, carga_horaria=40
        )
        cls.fisica = Disciplina.objects.create(
            curso=cls.curso, codigo="FIS1", nome="Física", creditos=4, carga_horaria=40
        )
        cls.coordenador = Usuario.objects.create_user(
            "coord", "senha", perfil="COORDENADOR", first_name="Lia", email="coord@x.com"
        )
        cls.professor = Usuario.objects.create_user(
            "prof", "senha", perfil="PROFESSOR", first_name="Ana", email="prof@x.com"
        )
        cls.oferta = Oferta.objects.create(
            turma=cls.turma, disciplina=cls.matematica, professor=cls.professor
        )
        cls.oferta_fisica = Oferta.objects.create(
            turma=cls.turma, disciplina=cls.fisica, professor=cls.professor
        )
        cls.aluno = Usuario.objects.create_user(
            "aluno", "senha", first_name="Bia", last_name="Reis", email="bia@x.com"
        )
        cls.aluno2 = Usuario.objects.create_user("aluno2", "senha", first_name="Caio")
        cls.matricula = Matricula.objects.create(aluno=cls.aluno, turma=cls.turma)
        cls.matricula2 = Matricula.objects.create(aluno=cls.aluno2, turma=cls.turma)

        # Bia: 9 em Matemática e 6,5 em Física (Em atenção). Caio: 4 em Matemática (Em risco).
        a1 = Avaliacao.objects.create(oferta=cls.oferta, nome="A1", data_hora=timezone.now())
        a1_fisica = Avaliacao.objects.create(
            oferta=cls.oferta_fisica, nome="A1", data_hora=timezone.now()
        )
        Nota.objects.create(avaliacao=a1, matricula=cls.matricula, valor=Decimal("9"))
        Nota.objects.create(avaliacao=a1_fisica, matricula=cls.matricula, valor=Decimal("6.5"))
        Nota.objects.create(avaliacao=a1, matricula=cls.matricula2, valor=Decimal("4"))

        aula = Aula.objects.create(
            oferta=cls.oferta, data=timezone.localdate() - timedelta(days=1), horas_aula=2
        )
        Frequencia.objects.create(aula=aula, matricula=cls.matricula, presente=True)
        Frequencia.objects.create(aula=aula, matricula=cls.matricula2, presente=False)

    def setUp(self):
        self.client.force_login(self.coordenador)


@override_settings(PASSWORD_HASHERS=HASH_RAPIDO)
class PermissoesTests(BaseCoordenacaoMixin, TestCase):
    def test_coordenador_abre_todas_as_telas(self):
        for tela in TELAS:
            with self.subTest(tela=tela):
                self.assertEqual(self.client.get(reverse(f"coordenacao:{tela}")).status_code, 200)
        for rota, pk in (
            ("turma", self.turma.pk),
            ("aluno", self.aluno.pk),
            ("aluno_editar", self.aluno.pk),
            ("oferta_editar", self.oferta.pk),
            ("curso_editar", self.curso.pk),
        ):
            with self.subTest(rota=rota):
                resposta = self.client.get(reverse(f"coordenacao:{rota}", args=[pk]))
                self.assertEqual(resposta.status_code, 200)

    def test_aluno_e_professor_recebem_403(self):
        for usuario in (self.aluno, self.professor):
            self.client.force_login(usuario)
            for tela in TELAS:
                with self.subTest(usuario=usuario.matricula, tela=tela):
                    resposta = self.client.get(reverse(f"coordenacao:{tela}"))
                    self.assertEqual(resposta.status_code, 403)

    def test_visitante_vai_para_o_login(self):
        self.client.logout()
        resposta = self.client.get(reverse("coordenacao:alunos"))
        self.assertRedirects(resposta, f"{reverse('contas:entrar')}?next=/coordenacao/alunos/")

    def test_rota_de_edicao_confere_o_perfil(self):
        # Um professor aberto na rota de aluno não existe para aquela tela.
        resposta = self.client.get(reverse("coordenacao:aluno_editar", args=[self.professor.pk]))
        self.assertEqual(resposta.status_code, 404)

    def test_telas_nao_oferecem_criar_conta(self):
        # Criar contas é da Secretaria; a coordenação só matricula.
        for tela in ("painel", "alunos", "professores"):
            with self.subTest(tela=tela):
                resposta = self.client.get(reverse(f"coordenacao:{tela}"))
                self.assertNotContains(resposta, "Novo aluno")
                self.assertNotContains(resposta, "Novo professor")
                self.assertNotContains(resposta, "Nova senha")


class ResumoDasMatriculasTests(BaseCoordenacaoMixin, TestCase):
    def test_pior_situacao_entre_as_disciplinas(self):
        resumo = resumo_das_matriculas([self.matricula, self.matricula2])
        bia, caio = resumo[self.matricula.pk], resumo[self.matricula2.pk]
        # Bia: Matemática Regular, Física Em atenção -> Em atenção. Média = (9 + 6,5) / 2.
        self.assertEqual(bia["situacao"], EM_ATENCAO)
        self.assertEqual(bia["media"], Decimal("7.75"))
        self.assertEqual(bia["frequencia"], Decimal("100.00"))
        self.assertEqual(caio["situacao"], EM_RISCO)
        self.assertEqual(caio["disciplinas_em_risco"], 1)
        self.assertEqual(caio["frequencia"], Decimal("0.00"))

    def test_sem_dados_nao_tem_situacao(self):
        novo = Usuario.objects.create_user("novo", "senha")
        matricula = Matricula.objects.create(aluno=novo, turma=self.turma_vazia)
        dados = resumo_das_matriculas([matricula])[matricula.pk]
        self.assertIsNone(dados["situacao"])
        self.assertIsNone(dados["media"])

    def test_lista_filtra_por_situacao(self):
        resposta = self.client.get(reverse("coordenacao:alunos"), {"situacao": EM_RISCO})
        nomes = [linha["aluno"].matricula for linha in resposta.context["pagina"]]
        self.assertEqual(nomes, ["aluno2"])
        resposta = self.client.get(reverse("coordenacao:alunos"), {"situacao": REGULAR})
        self.assertEqual(resposta.context["total"], 0)

    def test_painel_conta_alunos_em_risco(self):
        resposta = self.client.get(reverse("coordenacao:painel"))
        self.assertEqual(resposta.context["indicadores"]["risco"], 1)
        self.assertEqual(resposta.context["indicadores"]["alunos"], 2)


@override_settings(PASSWORD_HASHERS=HASH_RAPIDO)
class MatriculaDoAlunoTests(BaseCoordenacaoMixin, TestCase):
    """A coordenação cuida só da matrícula (turma e situação), nunca da conta."""

    def url(self, aluno):
        return reverse("coordenacao:aluno_editar", args=[aluno.pk])

    def test_aluno_com_historico_nao_troca_de_turma(self):
        dados = {"turma": self.turma_vazia.pk, "situacao": "TRANCADA"}
        self.client.post(self.url(self.aluno), dados)
        self.matricula.refresh_from_db()
        self.assertEqual(self.matricula.turma, self.turma)  # campo travado: turma ignorada
        self.assertEqual(self.matricula.situacao, Matricula.Situacao.TRANCADA)

    def test_aluno_sem_historico_troca_de_turma(self):
        novo = Usuario.objects.create_user("novo", "senha", first_name="Eva", email="eva@x.com")
        matricula = Matricula.objects.create(aluno=novo, turma=self.turma)
        self.client.post(self.url(novo), {"turma": self.turma_vazia.pk, "situacao": "ATIVA"})
        matricula.refresh_from_db()
        self.assertEqual(matricula.turma, self.turma_vazia)

    def test_conta_criada_pela_secretaria_e_matriculada_aqui(self):
        novo = Usuario.objects.create_user("2026001", "senha", first_name="Davi")
        lista = self.client.get(reverse("coordenacao:alunos"))
        self.assertContains(lista, "Matricular")

        tela = self.client.get(self.url(novo))
        self.assertContains(tela, "Matricular aluno")
        resposta = self.client.post(self.url(novo), {"turma": self.turma_vazia.pk})
        self.assertRedirects(resposta, reverse("coordenacao:alunos"))
        self.assertEqual(novo.matriculas.get().turma, self.turma_vazia)
        self.assertEqual(novo.matriculas.get().situacao, Matricula.Situacao.ATIVA)

    def test_nome_email_e_senha_enviados_sao_ignorados(self):
        """Mesmo montando o pedido à mão, a coordenação não muda os dados da conta."""
        senha_antes = self.aluno.password
        self.client.post(
            self.url(self.aluno),
            {
                "turma": self.turma.pk,
                "situacao": "ATIVA",
                "first_name": "Outro",
                "email": "invasor@x.com",
                "password": "x",
                "perfil": "ADMIN",
                "is_superuser": "on",
            },
        )
        self.aluno.refresh_from_db()
        self.assertEqual(self.aluno.first_name, "Bia")
        self.assertEqual(self.aluno.email, "bia@x.com")
        self.assertEqual(self.aluno.password, senha_antes)
        self.assertEqual(self.aluno.perfil, Usuario.Perfil.ALUNO)
        self.assertFalse(self.aluno.is_superuser)


@override_settings(PASSWORD_HASHERS=HASH_RAPIDO)
class TurmasEDisciplinasTests(BaseCoordenacaoMixin, TestCase):
    def test_criar_turma_e_recusar_codigo_repetido_no_semestre(self):
        dados = {"curso": self.curso.pk, "codigo": "T3", "semestre": "2026.2", "periodo": 2}
        resposta = self.client.post(reverse("coordenacao:turma_nova"), dados)
        turma = Turma.objects.get(codigo="T3")
        self.assertRedirects(resposta, reverse("coordenacao:turma", args=[turma.pk]))

        resposta = self.client.post(reverse("coordenacao:turma_nova"), dados)
        self.assertIn(
            "Já existe a turma T3 no semestre 2026.2.", resposta.context["form"].errors["codigo"]
        )

    def test_adicionar_disciplina_e_professor_na_turma(self):
        resposta = self.client.post(
            reverse("coordenacao:turma", args=[self.turma_vazia.pk]),
            {"disciplina": self.matematica.pk, "professor": self.professor.pk},
        )
        self.assertRedirects(resposta, reverse("coordenacao:turma", args=[self.turma_vazia.pk]))
        self.assertTrue(
            Oferta.objects.filter(turma=self.turma_vazia, disciplina=self.matematica).exists()
        )

    def test_disciplina_de_outro_curso_nao_pode_ser_oferecida(self):
        quimica = Disciplina.objects.create(
            curso=self.outro_curso, codigo="QUI1", nome="Química", creditos=2, carga_horaria=20
        )
        resposta = self.client.post(
            reverse("coordenacao:turma", args=[self.turma_vazia.pk]),
            {"disciplina": quimica.pk, "professor": self.professor.pk},
        )
        self.assertEqual(resposta.status_code, 200)
        self.assertIn("disciplina", resposta.context["form"].errors)

    def test_trocar_professor_da_oferta(self):
        novo = Usuario.objects.create_user("prof2", "senha", perfil="PROFESSOR")
        self.client.post(
            reverse("coordenacao:oferta_editar", args=[self.oferta.pk]), {"professor": novo.pk}
        )
        self.oferta.refresh_from_db()
        self.assertEqual(self.oferta.professor, novo)

    def test_turma_com_registros_nao_e_excluida(self):
        resposta = self.client.post(reverse("coordenacao:turma_excluir", args=[self.turma.pk]))
        self.assertRedirects(resposta, reverse("coordenacao:turma", args=[self.turma.pk]))
        self.assertTrue(Turma.objects.filter(pk=self.turma.pk).exists())

    def test_turma_vazia_e_excluida(self):
        url = reverse("coordenacao:turma_excluir", args=[self.turma_vazia.pk])
        self.assertEqual(self.client.get(url).status_code, 200)  # tela de confirmação
        self.assertRedirects(self.client.post(url), reverse("coordenacao:turmas"))
        self.assertFalse(Turma.objects.filter(pk=self.turma_vazia.pk).exists())



def dados_do_curso(nome, disciplinas, existentes=()):
    """Monta o POST da tela do curso: o curso e as linhas do formset de disciplinas.

    existentes: [(disciplina, {"DELETE": "on", ...})] para as linhas já salvas.
    disciplinas: [(codigo, nome, creditos, carga)] para as linhas novas.
    """
    dados = {"nome": nome, "total_creditos": 200}
    numero = 0
    for disciplina, extras in existentes:
        dados.update(
            {
                f"disciplinas-{numero}-id": disciplina.pk,
                f"disciplinas-{numero}-codigo": disciplina.codigo,
                f"disciplinas-{numero}-nome": disciplina.nome,
                f"disciplinas-{numero}-creditos": disciplina.creditos,
                f"disciplinas-{numero}-carga_horaria": disciplina.carga_horaria,
                **{f"disciplinas-{numero}-{chave}": valor for chave, valor in extras.items()},
            }
        )
        numero += 1
    for codigo, nome_disciplina, creditos, carga in disciplinas:
        dados.update(
            {
                f"disciplinas-{numero}-codigo": codigo,
                f"disciplinas-{numero}-nome": nome_disciplina,
                f"disciplinas-{numero}-creditos": creditos,
                f"disciplinas-{numero}-carga_horaria": carga,
            }
        )
        numero += 1
    dados.update(
        {
            "disciplinas-TOTAL_FORMS": numero,
            "disciplinas-INITIAL_FORMS": len(existentes),
            "disciplinas-MIN_NUM_FORMS": 0,
            "disciplinas-MAX_NUM_FORMS": 1000,
        }
    )
    return dados


@override_settings(PASSWORD_HASHERS=HASH_RAPIDO)
class CursosTests(BaseCoordenacaoMixin, TestCase):
    """A coordenação cria cursos e, na mesma tela, quantas disciplinas quiser."""

    def test_menu_tem_cursos_e_nao_tem_mais_disciplinas(self):
        resposta = self.client.get(reverse("coordenacao:painel"))
        self.assertContains(resposta, reverse("coordenacao:cursos"))
        self.assertNotContains(resposta, "/coordenacao/disciplinas/")

    def test_criar_curso_com_varias_disciplinas_de_uma_vez(self):
        dados = dados_do_curso(
            "Engenharia",
            [
                ("ENG1", "Desenho Técnico", 4, 40),
                ("ENG2", "Materiais", 4, 40),
                ("ENG3", "Resistência", 5, 50),
            ],
        )
        resposta = self.client.post(reverse("coordenacao:curso_novo"), dados)
        self.assertRedirects(resposta, reverse("coordenacao:cursos"))
        curso = Curso.objects.get(nome="Engenharia")
        self.assertEqual(
            sorted(curso.disciplinas.values_list("codigo", flat=True)), ["ENG1", "ENG2", "ENG3"]
        )
        lista = self.client.get(reverse("coordenacao:cursos"))
        self.assertContains(lista, "Desenho Técnico")

    def test_linha_em_branco_e_ignorada(self):
        dados = dados_do_curso("Direito", [("DIR1", "Introdução", 4, 40), ("", "", "", "")])
        self.client.post(reverse("coordenacao:curso_novo"), dados)
        self.assertEqual(Curso.objects.get(nome="Direito").disciplinas.count(), 1)

    def test_codigo_repetido_nao_salva_nada(self):
        # MAT1 já existe; nem o curso nem a outra disciplina podem ficar salvos pela metade.
        dados = dados_do_curso("Biologia", [("BIO1", "Citologia", 4, 40), ("MAT1", "Outra", 4, 40)])
        resposta = self.client.post(reverse("coordenacao:curso_novo"), dados)
        self.assertEqual(resposta.status_code, 200)
        self.assertFalse(Curso.objects.filter(nome="Biologia").exists())
        self.assertFalse(Disciplina.objects.filter(codigo="BIO1").exists())

    def test_editar_curso_adiciona_e_remove_disciplinas(self):
        historia = Disciplina.objects.create(
            curso=self.curso, codigo="HIS1", nome="História", creditos=2, carga_horaria=30
        )
        dados = dados_do_curso(
            "Curso renomeado",
            [("GEO1", "Geografia", 2, 30)],
            existentes=[
                (self.matematica, {}),
                (self.fisica, {}),
                (historia, {"DELETE": "on"}),
            ],
        )
        resposta = self.client.post(reverse("coordenacao:curso_editar", args=[self.curso.pk]), dados)
        self.assertRedirects(resposta, reverse("coordenacao:cursos"))
        self.curso.refresh_from_db()
        self.assertEqual(self.curso.nome, "Curso renomeado")
        self.assertFalse(Disciplina.objects.filter(pk=historia.pk).exists())
        self.assertTrue(self.curso.disciplinas.filter(codigo="GEO1").exists())

    def test_disciplina_oferecida_nao_e_removida(self):
        dados = dados_do_curso(
            "Curso",
            [],
            existentes=[(self.matematica, {"DELETE": "on"}), (self.fisica, {})],
        )
        resposta = self.client.post(reverse("coordenacao:curso_editar", args=[self.curso.pk]), dados)
        self.assertEqual(resposta.status_code, 200)
        self.assertTrue(resposta.context["disciplinas"].non_form_errors())
        self.assertTrue(Disciplina.objects.filter(pk=self.matematica.pk).exists())

    def test_curso_vazio_e_excluido_e_curso_em_uso_nao(self):
        vazio = Curso.objects.create(nome="Vazio", total_creditos=10)
        url = reverse("coordenacao:curso_excluir", args=[vazio.pk])
        self.assertRedirects(self.client.post(url), reverse("coordenacao:cursos"))
        self.assertFalse(Curso.objects.filter(pk=vazio.pk).exists())

        url = reverse("coordenacao:curso_excluir", args=[self.curso.pk])
        self.client.post(url)
        self.assertTrue(Curso.objects.filter(pk=self.curso.pk).exists())


@override_settings(PASSWORD_HASHERS=HASH_RAPIDO)
class PerfilDoAlunoTests(BaseCoordenacaoMixin, TestCase):
    """Perfil do aluno: calendário de frequência, entregas, disciplinas e professores."""

    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        cls.outro_professor = Usuario.objects.create_user(
            "prof2", "senha", perfil="PROFESSOR", first_name="Rui"
        )
        cls.oferta_fisica.professor = cls.outro_professor
        cls.oferta_fisica.save()
        # Física: duas aulas, Bia presente nas duas. Matemática (setup): uma aula, Bia presente.
        for dias in (2, 3):
            aula = Aula.objects.create(
                oferta=cls.oferta_fisica, data=timezone.localdate() - timedelta(days=dias)
            )
            Frequencia.objects.create(aula=aula, matricula=cls.matricula, presente=True)
        # Entregas: uma entregue, uma não entregue (Matemática) e uma sem conferência (Física).
        passado = timezone.now() - timedelta(days=5)
        lista1 = Avaliacao.objects.create(
            oferta=cls.oferta, nome="Lista 1", tipo=Avaliacao.Tipo.ENTREGA, data_hora=passado
        )
        lista2 = Avaliacao.objects.create(
            oferta=cls.oferta, nome="Lista 2", tipo=Avaliacao.Tipo.ENTREGA, data_hora=passado
        )
        Avaliacao.objects.create(
            oferta=cls.oferta_fisica, nome="Relatório", tipo=Avaliacao.Tipo.ENTREGA, data_hora=passado
        )
        Entrega.objects.create(avaliacao=lista1, matricula=cls.matricula, entregue=True)
        Entrega.objects.create(avaliacao=lista2, matricula=cls.matricula, entregue=False)

    def url(self, **parametros):
        endereco = reverse("coordenacao:aluno", args=[self.aluno.pk])
        return f"{endereco}?{urlencode(parametros)}" if parametros else endereco

    def test_perfil_mostra_indicadores_e_professores(self):
        resposta = self.client.get(self.url())
        self.assertEqual(resposta.status_code, 200)
        contexto = resposta.context
        self.assertEqual(contexto["media"], Decimal("7.75"))
        self.assertEqual(contexto["entregas"]["entregues"], 1)
        self.assertEqual(contexto["entregas"]["nao_entregues"], 1)
        self.assertEqual(contexto["entregas"]["aguardando"], 1)
        # Rui (Física, 2 presenças) vem antes de Ana (Matemática, 1 presença).
        nomes = [linha["professor"].matricula for linha in contexto["professores"]]
        self.assertEqual(nomes, ["prof2", "prof"])
        self.assertEqual(contexto["professores"][0]["presencas"], 2)
        self.assertContains(resposta, "Professores com mais aulas")
        self.assertContains(resposta, "Editar matrícula")

    def test_calendario_marca_presenca_e_falta(self):
        ontem = timezone.localdate() - timedelta(days=1)
        resposta = self.client.get(self.url(mes=ontem.strftime("%Y-%m")))
        dias = {dia["data"]: dia["status"] for semana in resposta.context["semanas"] for dia in semana}
        self.assertEqual(dias[ontem], "presenca")

        caio = reverse("coordenacao:aluno", args=[self.aluno2.pk])
        resposta = self.client.get(f"{caio}?mes={ontem:%Y-%m}")
        dias = {dia["data"]: dia["status"] for semana in resposta.context["semanas"] for dia in semana}
        self.assertEqual(dias[ontem], "falta")

    def test_filtro_por_disciplina(self):
        resposta = self.client.get(self.url(disciplina=self.oferta_fisica.pk))
        entregas = resposta.context["entregas"]
        self.assertEqual([item["avaliacao"].nome for item in entregas["itens"]], ["Relatório"])
        self.assertEqual(entregas["aguardando"], 1)
        # Na semana de Matemática (ontem) não há nada marcado quando o filtro é Física.
        ontem = timezone.localdate() - timedelta(days=1)
        resposta = self.client.get(
            self.url(disciplina=self.oferta_fisica.pk, mes=ontem.strftime("%Y-%m"))
        )
        dias = {dia["data"]: dia["status"] for semana in resposta.context["semanas"] for dia in semana}
        self.assertIsNone(dias[ontem])

    def test_disciplina_de_outra_turma_e_ignorada(self):
        resposta = self.client.get(self.url(disciplina=999999))
        self.assertIsNone(resposta.context["oferta"])
        self.assertEqual(resposta.context["entregas"]["total"], 3)

    def test_aluno_sem_matricula_mostra_o_botao_matricular(self):
        novo = Usuario.objects.create_user("2026009", "senha", first_name="Davi")
        resposta = self.client.get(reverse("coordenacao:aluno", args=[novo.pk]))
        self.assertContains(resposta, "Aluno sem matrícula")
        self.assertContains(resposta, "Matricular")

    def test_professor_aberto_na_rota_de_aluno_da_404(self):
        resposta = self.client.get(reverse("coordenacao:aluno", args=[self.professor.pk]))
        self.assertEqual(resposta.status_code, 404)

    def test_lista_de_alunos_leva_ao_perfil(self):
        resposta = self.client.get(reverse("coordenacao:alunos"))
        self.assertContains(resposta, reverse("coordenacao:aluno", args=[self.aluno.pk]))

"""Cria a turma de teste do reconhecimento facial: python manage.py criar_turma_cinematica

Pode rodar mais de uma vez: o que já existe é reaproveitado. A turma fica em um curso próprio
(Física), separado dos dados do popular_demo. Os alunos NÃO são criados aqui: a Secretaria cria
as contas (com as 10 fotos) e a coordenação matricula cada um na turma.
"""

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.academico.models import Curso, Disciplina, Oferta, Turma
from apps.contas.models import Usuario


class Command(BaseCommand):
    help = "Cria a turma Cinemática, a única com chamada por reconhecimento facial."

    def add_arguments(self, parser):
        parser.add_argument(
            "--professor", default="prof01", help="Matrícula de quem leciona (padrão: prof01)."
        )

    @transaction.atomic
    def handle(self, *args, **opcoes):
        professor = Usuario.objects.filter(
            matricula=opcoes["professor"], perfil=Usuario.Perfil.PROFESSOR, is_active=True
        ).first()
        if professor is None:
            raise CommandError(
                f"Não há conta de professor ativa com a matrícula {opcoes['professor']}."
            )

        hoje = timezone.localdate()
        curso, _ = Curso.objects.get_or_create(nome="Física", defaults={"total_creditos": 200})
        disciplina, _ = Disciplina.objects.get_or_create(
            codigo="CIN101",
            defaults={"curso": curso, "nome": "Cinemática", "creditos": 4, "carga_horaria": 40},
        )
        turma, _ = Turma.objects.get_or_create(
            codigo="Cinemática",
            semestre=f"{hoje.year}.{1 if hoje.month <= 6 else 2}",
            defaults={"curso": disciplina.curso, "periodo": 1},
        )
        if not turma.reconhecimento_facial:
            turma.reconhecimento_facial = True
            turma.save(update_fields=["reconhecimento_facial"])
        oferta, _ = Oferta.objects.get_or_create(
            turma=turma, disciplina=disciplina, defaults={"professor": professor}
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"Turma {turma} pronta, com reconhecimento facial. "
                f"Quem leciona: {oferta.professor.matricula}."
            )
        )
        self.stdout.write(
            "Próximos passos: a Secretaria cria os 5 alunos (com as fotos) e a coordenação "
            "matricula cada um na turma Cinemática."
        )

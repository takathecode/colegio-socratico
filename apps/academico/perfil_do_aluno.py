"""Perfil detalhado do aluno: frequência, entregas, disciplinas e professores.

A mesma tela serve à coordenação e ao professor. Quem decide o que entra é a view:
- coordenação: todas as matrículas do aluno e todas as disciplinas de cada turma;
- professor: só as matrículas das turmas em que ele dá aula e só as disciplinas dele.
Os números usam as mesmas regras do boletim (calculos.py), então batem com as outras telas.
"""

from decimal import ROUND_HALF_UP, Decimal
from urllib.parse import urlencode

from django.db.models import Count, Q, Sum
from django.utils import timezone

from apps.aluno.servicos import ler_mes, mes_do_ultimo_registro, semanas_de_frequencia

from .calculos import (
    GRAVIDADE,
    calcular_media,
    frequencia_das_linhas,
    resumo_por_disciplina,
    somar_meses,
)
from .models import Avaliacao, Entrega, Frequencia, Matricula, Oferta

# Situações de uma entrega no perfil (os nomes aparecem nos selos).
ENTREGUE = "Entregue"
NAO_ENTREGUE = "Não entregue"
NO_PRAZO = "No prazo"  # o prazo ainda não venceu
NAO_CONFERIDA = "Não conferida"  # venceu, mas o professor ainda não marcou


def matriculas_do_aluno(aluno, professor=None):
    """Matrículas do aluno, da mais recente para a mais antiga.

    Com professor, só as das turmas em que ele leciona alguma disciplina.
    """
    matriculas = Matricula.objects.filter(aluno=aluno)
    if professor is not None:
        matriculas = matriculas.filter(turma__ofertas__professor=professor).distinct()
    return list(matriculas.select_related("turma__curso").order_by("-turma__semestre", "-pk"))


def escolher_pelo_numero(itens, valor):
    """O item com o pk pedido na URL (?matricula=, ?disciplina=), ou None."""
    return next((item for item in itens if str(item.pk) == valor), None)


def resumo_de_entregas(matricula, ofertas_ids):
    """Avaliações do tipo Entrega das disciplinas pedidas, com a situação de cada uma."""
    avaliacoes = list(
        Avaliacao.objects.filter(oferta_id__in=ofertas_ids, tipo=Avaliacao.Tipo.ENTREGA)
        .select_related("oferta__disciplina")
        .order_by("-data_hora")
    )
    registros = dict(
        Entrega.objects.filter(matricula=matricula, avaliacao__in=avaliacoes).values_list(
            "avaliacao_id", "entregue"
        )
    )
    agora = timezone.now()
    itens = []
    for avaliacao in avaliacoes:
        entregue = registros.get(avaliacao.pk)
        if entregue is True:
            situacao = ENTREGUE
        elif entregue is False:
            situacao = NAO_ENTREGUE
        elif avaliacao.data_hora > agora:
            situacao = NO_PRAZO
        else:
            situacao = NAO_CONFERIDA
        itens.append({"avaliacao": avaliacao, "situacao": situacao})

    entregues = sum(1 for item in itens if item["situacao"] == ENTREGUE)
    nao_entregues = sum(1 for item in itens if item["situacao"] == NAO_ENTREGUE)
    conferidas = entregues + nao_entregues
    return {
        "itens": itens,
        "total": len(itens),
        "entregues": entregues,
        "nao_entregues": nao_entregues,
        "aguardando": len(itens) - conferidas,
        # Percentual sobre o que o professor já conferiu (None se nada foi conferido).
        "percentual": round(entregues * 100 / conferidas) if conferidas else None,
    }


def professores_do_aluno(matricula, ofertas):
    """Professores do aluno, de quem ele mais assistiu aulas para quem ele menos assistiu.

    Conta as aulas com chamada feita (presente ou falta) e as presenças, em uma consulta só.
    Professor que ainda não fez chamada aparece no fim, com zero.
    """
    contagem = {
        linha["aula__oferta__professor"]: linha
        for linha in Frequencia.objects.filter(
            matricula=matricula, aula__oferta__in=ofertas
        )
        .order_by()
        .values("aula__oferta__professor")
        .annotate(
            aulas=Count("id"),
            presencas=Count("id", filter=Q(presente=True)),
            horas=Sum("aula__horas_aula", filter=Q(presente=True)),
        )
    }
    por_professor = {}
    for oferta in ofertas:
        item = por_professor.setdefault(
            oferta.professor_id, {"professor": oferta.professor, "disciplinas": []}
        )
        item["disciplinas"].append(oferta.disciplina.nome)

    linhas = []
    for professor_id, item in por_professor.items():
        dados = contagem.get(professor_id, {})
        aulas = dados.get("aulas", 0)
        presencas = dados.get("presencas", 0)
        linhas.append(
            {
                "professor": item["professor"],
                "disciplinas": ", ".join(sorted(item["disciplinas"])),
                "aulas": aulas,
                "presencas": presencas,
                "horas": dados.get("horas") or 0,
                "frequencia": round(presencas * 100 / aulas) if aulas else None,
            }
        )
    linhas.sort(key=lambda linha: (-linha["presencas"], linha["professor"].get_full_name()))
    # Largura da barra de cada professor, em relação a quem tem mais presenças.
    maior = max((linha["presencas"] for linha in linhas), default=0)
    for linha in linhas:
        linha["barra"] = round(linha["presencas"] * 100 / maior) if maior else 0
    return linhas


def montar_perfil(request, aluno, matriculas, professor=None):
    """Monta o contexto da tela do perfil. matriculas já vem filtrada para quem está vendo.

    Filtros da URL: ?matricula= (curso/turma, quando há mais de uma), ?disciplina= (calendário
    e entregas) e ?mes=2026-10 (mês do calendário). Valor que não pertence ao aluno é ignorado.
    """
    matricula = escolher_pelo_numero(matriculas, request.GET.get("matricula", "")) or matriculas[0]

    ofertas = Oferta.objects.filter(turma_id=matricula.turma_id).select_related(
        "disciplina", "professor"
    )
    if professor is not None:
        ofertas = ofertas.filter(professor=professor)
    ofertas = list(ofertas.order_by("disciplina__nome"))
    ids = [oferta.pk for oferta in ofertas]

    oferta = escolher_pelo_numero(ofertas, request.GET.get("disciplina", ""))
    filtradas = [oferta.pk] if oferta else ids

    linhas = [linha for linha in resumo_por_disciplina(matricula) if linha["oferta"].pk in ids]
    medias = [linha["media"] for linha in linhas if linha["media"] is not None]
    frequencia = frequencia_das_linhas(linhas)
    entregas = resumo_de_entregas(matricula, filtradas)
    mes = ler_mes(request.GET.get("mes", ""), mes_do_ultimo_registro(matricula, filtradas))

    # Parâmetros que as setas do calendário precisam repetir (tudo menos o mês).
    fixos = {}
    if len(matriculas) > 1:
        fixos["matricula"] = matricula.pk
    if oferta:
        fixos["disciplina"] = oferta.pk

    return {
        "aluno": aluno,
        "matriculas": matriculas,
        "matricula": matricula,
        "ofertas": ofertas,
        "oferta": oferta,
        "linhas": linhas,
        "media": calcular_media(medias),
        "frequencia": frequencia,
        "horas_faltas": sum(linha["horas_faltas"] for linha in linhas),
        "situacao": max(
            (linha["situacao"] for linha in linhas), key=GRAVIDADE.get, default=None
        ),
        "entregas": entregas,
        # Textos prontos dos cards de indicador (o componente não junta textos).
        "texto_frequencia": "—"
        if frequencia is None
        else f"{frequencia.quantize(Decimal('1'), ROUND_HALF_UP)}%",
        "texto_entregas": f"{entregas['entregues']} de {entregas['total']}",
        "professores": professores_do_aluno(matricula, ofertas) if professor is None else [],
        "mes": mes,
        "mes_anterior": somar_meses(mes, -1),
        "mes_seguinte": somar_meses(mes, 1),
        "semanas": semanas_de_frequencia(matricula, mes, ofertas_ids=filtradas),
        "consulta_fixa": urlencode(fixos),
        "filtrando": bool(oferta),
    }

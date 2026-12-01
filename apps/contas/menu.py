"""Itens da barra lateral de cada perfil.

Uma tela nova entra no menu trocando "rota": None pelo nome da rota dela.
Item com rota None aparece desativado, para nunca existir um link quebrado.
"tambem_ativo" lista outras rotas que mantêm o item marcado (ex.: formulário com erro).
"""

MENSAGENS = {
    "nome": "Mensagens",
    "icone": "messages-square",
    "rota": "mensagens:caixa",
    "tambem_ativo": ("mensagens:responder", "mensagens:nova"),
}

# Só a coordenação e os professores fazem videochamadas (o aluno não participa).
VIDEOCHAMADAS = {
    "nome": "Videochamadas",
    "icone": "video",
    "rota": "videochamadas:inicio",
    "tambem_ativo": ("videochamadas:sala", "videochamadas:nova"),
}

AREAS = {
    "ALUNO": {
        "titulo": "Área do aluno",
        "itens": [
            {"nome": "Painel", "icone": "layout-dashboard", "rota": "aluno:painel"},
            {"nome": "Notas e Boletim", "icone": "chart-no-axes-column", "rota": "aluno:notas"},
            {"nome": "Frequência", "icone": "calendar-check", "rota": "aluno:frequencia"},
            {"nome": "Calendário Acadêmico", "icone": "calendar-days", "rota": "aluno:calendario"},
            MENSAGENS,
            {"nome": "Financeiro", "icone": "wallet", "rota": "aluno:financeiro"},
        ],
    },
    "PROFESSOR": {
        "titulo": "Área do professor",
        "itens": [
            {"nome": "Painel", "icone": "layout-dashboard", "rota": "professor:painel"},
            {
                "nome": "Minhas turmas",
                "icone": "users",
                "rota": "professor:turmas",
                "tambem_ativo": ("professor:turma", "professor:aluno"),
            },
            {"nome": "Lançar notas", "icone": "square-pen", "rota": "professor:notas"},
            {"nome": "Chamada", "icone": "scan-face", "rota": "professor:chamada"},
            {
                "nome": "Justificativas",
                "icone": "file-check",
                "rota": "professor:justificativas",
                "tambem_ativo": ("professor:avaliar_justificativa",),
            },
            {"nome": "Desempenho", "icone": "chart-no-axes-column", "rota": "professor:desempenho"},
            MENSAGENS,
            VIDEOCHAMADAS,
        ],
    },
    "COORDENADOR": {
        "titulo": "Área da coordenação",
        "itens": [
            {"nome": "Visão geral", "icone": "layout-dashboard", "rota": "coordenacao:painel"},
            {"nome": "Alunos em risco", "icone": "triangle-alert", "rota": "coordenacao:risco"},
            {
                "nome": "Alunos",
                "icone": "graduation-cap",
                "rota": "coordenacao:alunos",
                "tambem_ativo": ("coordenacao:aluno", "coordenacao:aluno_editar"),
            },
            {"nome": "Professores", "icone": "users", "rota": "coordenacao:professores"},
            {
                "nome": "Turmas",
                "icone": "school",
                "rota": "coordenacao:turmas",
                "tambem_ativo": (
                    "coordenacao:turma_nova",
                    "coordenacao:turma",
                    "coordenacao:turma_editar",
                    "coordenacao:turma_excluir",
                    "coordenacao:oferta_editar",
                    "coordenacao:oferta_excluir",
                ),
            },
            {
                "nome": "Cursos",
                "icone": "book-open",
                "rota": "coordenacao:cursos",
                "tambem_ativo": (
                    "coordenacao:curso_novo",
                    "coordenacao:curso_editar",
                    "coordenacao:curso_excluir",
                ),
            },
            {"nome": "Relatórios", "icone": "file-text", "rota": "relatorios:inicio"},
            {"nome": "Alertas", "icone": "bell-ring", "rota": "coordenacao:alertas"},
            MENSAGENS,
            VIDEOCHAMADAS,
        ],
    },
    # A Secretaria só administra os acessos: não vê notas, frequência, riscos nem relatórios.
    "SECRETARIA": {
        "titulo": "Secretaria",
        "itens": [
            {
                "nome": "Visão geral de acessos",
                "icone": "layout-dashboard",
                "rota": "secretaria:painel",
            },
            {
                "nome": "Contas",
                "icone": "key-round",
                "rota": "secretaria:contas",
                "tambem_ativo": (
                    "secretaria:conta",
                    "secretaria:conta_nova",
                    "secretaria:conta_editar",
                    "secretaria:senha_provisoria",
                ),
            },
            MENSAGENS,
        ],
    },
}

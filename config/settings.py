"""Configurações do projeto Instituto Socrático.

Valores sensíveis (senha do banco e SECRET_KEY) não ficam aqui: eles vêm do arquivo .env,
que está fora do Git. O modelo desse arquivo é o .env.example.
"""

import os
import sys
from pathlib import Path

import dj_database_url
from celery.schedules import crontab
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

# Pasta raiz do projeto (onde está o manage.py).
BASE_DIR = Path(__file__).resolve().parent.parent

# Carrega as variáveis do .env para o ambiente do processo.
# override=True faz o .env valer mais que valores antigos guardados no terminal: o VS Code
# copia o .env ao abrir o terminal, e essa cópia não acompanha as alterações no arquivo.
load_dotenv(BASE_DIR / ".env", override=True)


def variavel_obrigatoria(nome):
    """Lê uma variável do .env e explica o que fazer quando ela está faltando."""
    valor = os.getenv(nome, "").strip()
    if not valor:
        raise ImproperlyConfigured(
            f"A variável {nome} não está preenchida no arquivo .env (veja o .env.example)."
        )
    return valor


# Segurança
SECRET_KEY = variavel_obrigatoria("SECRET_KEY")
DEBUG = os.getenv("DEBUG", "False").strip().lower() == "true"
ALLOWED_HOSTS = [
    host.strip() for host in os.getenv("ALLOWED_HOSTS", "").split(",") if host.strip()
]
# Na Vercel, o endereço de cada publicação (VERCEL_URL) e o endereço de produção
# (VERCEL_PROJECT_PRODUCTION_URL) são preenchidos pela própria Vercel. Entram aqui sozinhos,
# para o site abrir sem precisar adivinhar o domínio antes da primeira publicação.
for variavel in ("VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL"):
    if os.getenv(variavel):
        ALLOWED_HOSTS.append(os.getenv(variavel).strip())

# HTTPS: ligar só no servidor publicado (Vercel). No computador o site abre em http://,
# e com isto ligado o navegador não guardaria o cookie do login.
USAR_HTTPS = os.getenv("USAR_HTTPS", "False").strip().lower() == "true"
if USAR_HTTPS:
    # Na Vercel o HTTPS termina no proxy, que avisa o Django por este cabeçalho. Sem ele, o
    # Django acharia que a conexão é http:// e recusaria os formulários (proteção CSRF).
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = True  # quem abrir em http:// é levado para https://
    SESSION_COOKIE_SECURE = True  # cookie do login só trafega por HTTPS
    CSRF_COOKIE_SECURE = True
    # HSTS: o navegador passa a usar só HTTPS neste endereço por 1 dia. Valor curto de
    # propósito, sem subdomínios e sem "preload", para um erro de configuração ser reversível.
    SECURE_HSTS_SECONDS = 60 * 60 * 24
    # O "check --deploy" sugere ligar os dois; ficam desligados pela escolha acima
    # (o domínio .vercel.app não é nosso, então não cabe pedir regras para os subdomínios).
    SILENCED_SYSTEM_CHECKS = ["security.W005", "security.W021"]


# Apps instalados
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Bibliotecas
    "django_filters",  # filtros dos relatórios e da API
    "rest_framework",  # API REST (apps/api)
    "rest_framework.authtoken",  # tabela dos tokens de acesso à API
    "drf_spectacular",  # documentação da API em /api/docs/
    # Apps do projeto
    "apps.contas",
    "apps.academico",
    "apps.aluno",
    "apps.professor",
    "apps.coordenacao",
    "apps.mensagens",
    "apps.financeiro",
    "apps.analytics",
    "apps.alertas",
    "apps.relatorios",
    "apps.api",
    "apps.videochamadas",
    "apps.secretaria",
    "apps.reconhecimento",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    # Quem entrou com senha provisória só abre a tela de troca de senha.
    "apps.contas.middleware.TrocaDeSenhaObrigatoria",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
                "apps.contas.context_processors.menu_lateral",
                "apps.alertas.context_processors.sino",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"


# Banco de dados
if "test" in sys.argv:
    # Os testes rodam em um SQLite em memória: são rápidos e não tocam nos dados do Supabase.
    DATABASES = {
        "default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"},
    }
else:
    # O sistema usa o PostgreSQL do Supabase. No computador, pelo Session pooler (porta 5432);
    # na Vercel, pelo Transaction pooler (porta 6543), feito para servidores que sobem e
    # descem a toda hora (cada instância da Vercel abriria a própria conexão).
    url_do_banco = variavel_obrigatoria("DATABASE_URL")
    banco = dj_database_url.parse(
        url_do_banco,
        conn_max_age=60,  # reaproveita a conexão por 60 segundos
        conn_health_checks=True,  # confere se a conexão reaproveitada ainda funciona
        ssl_require=url_do_banco.startswith("postgres"),  # exige conexão criptografada
    )
    if str(banco.get("PORT")) == "6543":
        # Transaction pooler: a conexão é devolvida ao Supabase no fim de cada transação.
        # Por isso não adianta guardá-la (CONN_MAX_AGE 0), e os cursores do lado do servidor
        # (usados pelo .iterator()) precisam ficar desligados, pois não sobrevivem à troca.
        banco["CONN_MAX_AGE"] = 0
        banco["DISABLE_SERVER_SIDE_CURSORS"] = True
    DATABASES = {"default": banco}


# Usuário customizado: o login é feito por matrícula (apps/contas/models.py).
AUTH_USER_MODEL = "contas.Usuario"

# Login padrão do Django com o bloqueio depois de 5 senhas erradas (apps/contas/bloqueio.py).
# Vale para a tela de login, o token da API e o Django Admin.
AUTHENTICATION_BACKENDS = ["apps.contas.backends.LoginComBloqueio"]

# Rotas de login e saída. "/" (contas:inicio) manda cada perfil para a sua área.
LOGIN_URL = "contas:entrar"
LOGIN_REDIRECT_URL = "contas:inicio"
LOGOUT_REDIRECT_URL = "contas:entrar"

# Prazo do link de "Esqueci minha senha": 10 minutos, em segundos. Prazo curto de propósito:
# quem pegar o e-mail aberto depois não consegue mais usar o link (apps/contas/tokens.py).
PASSWORD_RESET_TIMEOUT = 10 * 60

# Regras de senha forte. Valem para "Esqueci minha senha", "Alterar minha senha", a troca
# obrigatória depois da senha provisória e o Django Admin. As três últimas são do projeto
# (apps/contas/senhas.py), com as mensagens em português.
AUTH_PASSWORD_VALIDATORS = [
    {
        # Recusa senha parecida com a matrícula, o nome ou o e-mail.
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
        "OPTIONS": {"user_attributes": ("matricula", "first_name", "last_name", "email")},
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
        "OPTIONS": {"min_length": 10},
    },
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
    {"NAME": "apps.contas.senhas.ComplexidadeValidator"},  # maiúscula, minúscula, número e símbolo
    {"NAME": "apps.contas.senhas.DadosPessoaisValidator"},  # não contém matrícula, nome nem e-mail
    {"NAME": "apps.contas.senhas.DiferenteDaAtualValidator"},  # não repete a senha atual
]


# Idioma e fuso horário
LANGUAGE_CODE = "pt-br"
TIME_ZONE = "America/Sao_Paulo"
USE_I18N = True
USE_TZ = True


# Arquivos estáticos (CSS, JavaScript e imagens)
STATIC_URL = "static/"
STATICFILES_DIRS = [BASE_DIR / "static"]
# Pasta onde o "collectstatic" junta tudo (o nosso static/ mais o CSS do Admin e do Swagger).
# Na Vercel, o build roda o collectstatic sozinho quando o STATIC_ROOT existe e entrega os
# arquivos pelo CDN dela, sem passar pelo Django. Fica fora do Git (.gitignore).
STATIC_ROOT = BASE_DIR / "staticfiles"

# Anexos enviados pelos usuários. Esta pasta fica fora do Git e não tem rota pública em urls.py:
# atestados contêm dados pessoais e só serão entregues por uma view que confere a permissão.
MEDIA_ROOT = BASE_DIR / "media"

# Os anexos são gravados no banco (modelo academico.ArquivoAnexo), e não na pasta media/: o banco é
# o mesmo para todos os computadores, então o anexo enviado em uma máquina chega a quem abre a
# conversa em outra. A pasta media/ só é lida para anexos antigos (comando migrar_anexos).
STORAGES = {
    "default": {"BACKEND": "apps.academico.armazenamento.ArmazenamentoNoBanco"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}

# E-mail. Em desenvolvimento, o backend de console mostra a mensagem no terminal do runserver.
# Em produção, EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend e os dados do SMTP
# (ex.: Gmail com "senha de app", Brevo, SendGrid). Passo a passo em docs/VERCEL.md.
EMAIL_BACKEND = os.getenv("EMAIL_BACKEND", "django.core.mail.backends.console.EmailBackend")
EMAIL_HOST = os.getenv("EMAIL_HOST", "localhost").strip()
EMAIL_PORT = int(os.getenv("EMAIL_PORT", "587") or 587)
EMAIL_HOST_USER = os.getenv("EMAIL_HOST_USER", "").strip()
EMAIL_HOST_PASSWORD = os.getenv("EMAIL_HOST_PASSWORD", "").strip()
EMAIL_USE_TLS = os.getenv("EMAIL_USE_TLS", "True").strip().lower() == "true"
EMAIL_TIMEOUT = 10  # segundos: um SMTP fora do ar não trava a tela para sempre
DEFAULT_FROM_EMAIL = os.getenv(
    "DEFAULT_FROM_EMAIL", "Instituto Socrático <nao-responda@institutosocratico.example>"
)

# Modelo de evasão treinado pelo comando treinar_modelo. A pasta ml/ fica fora do Git.
MODELO_EVASAO = BASE_DIR / "ml" / "modelo_evasao.joblib"

# Chamada por reconhecimento facial (apps/reconhecimento): similaridade de cosseno que vale 95%
# na escala de confiança. Quanto maior, mais rígido. O limite padrão do OpenCV é 0,363.
RECONHECIMENTO_SIMILARIDADE_95 = float(os.getenv("RECONHECIMENTO_SIMILARIDADE_95", "") or "0.50")
if not 0.37 <= RECONHECIMENTO_SIMILARIDADE_95 < 1:
    raise ImproperlyConfigured("RECONHECIMENTO_SIMILARIDADE_95 precisa estar entre 0.37 e 0.99.")

# Endereço do sistema, usado para montar os links dos e-mails (redefinição de senha e alertas).
# Vem sempre daqui, e nunca do cabeçalho "Host" do pedido: quem forjasse esse cabeçalho faria
# o link do e-mail apontar para outro site (host header poisoning).
# ENDERECO_DO_SITE é o nome antigo, ainda aceito para quem já tem o .env preenchido.
SITE_URL = (
    os.getenv("SITE_URL", "").strip()
    or os.getenv("ENDERECO_DO_SITE", "").strip()
    or "http://127.0.0.1:8000"
).rstrip("/")
ENDERECO_DO_SITE = SITE_URL

# Servidor do Jitsi Meet usado nas videochamadas (apps/videochamadas). O padrão é o serviço
# público e gratuito; uma escola com servidor próprio do Jitsi troca só esta linha no .env.
JITSI_SERVIDOR = os.getenv("JITSI_SERVIDOR", "https://meet.jit.si").strip().rstrip("/")

# Como a videochamada acontece (docs/VIDEOCHAMADA.md):
# "proprio" (padrão): sala dentro do portal, com o vídeo direto entre os dois navegadores (WebRTC);
# "jitsi": plano B, a sala abre no Jitsi Meet, em outra aba.
VIDEO_MODO = os.getenv("VIDEO_MODO", "proprio").strip().lower() or "proprio"
if VIDEO_MODO not in ("proprio", "jitsi"):
    raise ImproperlyConfigured('VIDEO_MODO no .env precisa ser "proprio" ou "jitsi".')

# Servidor TURN (opcional): retransmite o vídeo quando os dois computadores não conseguem se
# achar direto (ex.: cada um no roteador de um celular). Sem as três variáveis, só o STUN é usado.
# As credenciais só chegam ao navegador de quem participa da chamada (rota ice/).
TURN_URLS = [url.strip() for url in os.getenv("TURN_URLS", "").split(",") if url.strip()]
TURN_USUARIO = os.getenv("TURN_USUARIO", "").strip()
TURN_SENHA = os.getenv("TURN_SENHA", "").strip()


# Celery + Redis (config/celery.py e apps/alertas/tasks.py)
def endereco_do_redis():
    """Lê o REDIS_URL. O Upstash usa rediss:// (com S, criptografado), e o Celery exige que
    esse endereço diga se confere o certificado: sem o parâmetro, acrescentamos "required"."""
    url = os.getenv("REDIS_URL", "redis://localhost:6379/0").strip()
    if url.startswith("rediss://") and "ssl_cert_reqs" not in url:
        url += ("&" if "?" in url else "?") + "ssl_cert_reqs=required"
    return url


CELERY_BROKER_URL = endereco_do_redis()
CELERY_TIMEZONE = TIME_ZONE
CELERY_TASK_IGNORE_RESULT = True  # as tarefas gravam o resultado no banco, não no Redis
# Sem Redis, a view não pode ficar travada esperando: desiste da fila em cerca de 2 segundos
# e apps/alertas/fila.py roda a tarefa na hora. socket_connect_timeout: 1 segundo basta para
# abrir a conexão com o Redis local ou com o Upstash. max_retries: 0 faz a tela não insistir
# na conexão. Sem esses dois limites, o Windows levava de 4 a 6 segundos para desistir.
CELERY_BROKER_TRANSPORT_OPTIONS = {"socket_connect_timeout": 1, "max_retries": 0}
CELERY_TASK_PUBLISH_RETRY = False
CELERY_BROKER_CONNECTION_RETRY_ON_STARTUP = True

# CELERY_SEM_REDIS=True no .env: as tarefas rodam na hora, dentro do próprio Django, sem fila.
# Serve para usar o sistema em um computador sem Redis. Os testes também rodam assim.
CELERY_TASK_ALWAYS_EAGER = (
    os.getenv("CELERY_SEM_REDIS", "False").strip().lower() == "true" or "test" in sys.argv
)

# Segredo que o Cron da Vercel manda para rodar a rotina diária (apps/alertas/cron.py).
# Vazio no computador: a rota /tarefas/rotina-diaria/ fica desligada e responde 404.
CRON_SECRET = os.getenv("CRON_SECRET", "").strip()

# Rotina diária: recalcula o risco de evasão e gera os alertas, todo dia às 6h.
# (Na Vercel não há beat: quem chama a rotina é o Cron do vercel.json, às 9h UTC = 6h de Brasília.)
CELERY_BEAT_SCHEDULE = {
    "rotina-diaria-de-alertas": {
        "task": "apps.alertas.tasks.rotina_diaria",
        "schedule": crontab(hour=6, minute=0),
    },
}


# API REST (Django REST Framework). Explicação em docs/API.md.
REST_FRAMEWORK = {
    # Login por token (outros sistemas) ou pela sessão do navegador (quem já entrou no portal).
    # O token vem primeiro para quem chega sem login receber 401 (e não 403), com o aviso
    # "WWW-Authenticate: Token" dizendo como se identificar.
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.TokenAuthentication",
        "rest_framework.authentication.SessionAuthentication",
    ],
    # Toda a API exige login, e só os perfis do portal entram (ADMIN usa o Django Admin).
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
        "apps.api.permissoes.PerfilDoPortal",
    ],
    "DEFAULT_FILTER_BACKENDS": ["django_filters.rest_framework.DjangoFilterBackend"],
    "DEFAULT_PAGINATION_CLASS": "apps.api.paginacao.Paginacao",
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    # Notas e percentuais saem como número no JSON (6.75), e não como texto ("6.75").
    "COERCE_DECIMAL_TO_STRING": False,
    # Limite de pedidos de token, contra quem tenta adivinhar senhas.
    "DEFAULT_THROTTLE_RATES": {"token": "10/minute"},
}

# Documentação gerada pelo drf-spectacular (/api/schema/ e a tela /api/docs/).
SPECTACULAR_SETTINGS = {
    "TITLE": "API do Instituto Socrático",
    "DESCRIPTION": (
        "Consulta de alunos, turmas, desempenho, risco de evasão e relatórios, para a "
        "integração com outros sistemas da escola. A API só consulta (GET); as gravações "
        "ficam nas telas do portal.\n\n"
        "**Como entrar:** quem já fez login no portal usa a API direto pelo navegador. "
        "Outros sistemas pedem um token em `POST /api/token/` (matrícula e senha) e o "
        "enviam no cabeçalho `Authorization: Token <token>` (botão **Authorize**).\n\n"
        "**O que cada perfil vê:** aluno, os próprios dados; professor, as disciplinas que "
        "leciona; coordenação, a instituição inteira. Perfil sem acesso ao endpoint recebe "
        "403, e registro fora do que a pessoa pode ver responde 404."
    ),
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,  # não lista o próprio /api/schema/ na documentação
    "SWAGGER_UI_SETTINGS": {"persistAuthorization": True},  # guarda o token ao recarregar
    # A tela do Swagger vem do CDN. A versão fica fixa para ela não mudar sozinha
    # (o padrão é "latest", que acompanha cada lançamento novo).
    "SWAGGER_UI_DIST": "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14",
    "SWAGGER_UI_FAVICON_HREF": "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/favicon-32x32.png",
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Erros do servidor (500) no log.
# Com DEBUG=False o Django esconde o erro: a tela mostra só "Server Error (500)" e, sem esta
# configuração, nada aparece no terminal. Aqui o erro completo (traceback) vai para a saída
# de erro, que na Vercel aparece em Deployments > Logs.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "loggers": {
        "django.request": {"handlers": ["console"], "level": "ERROR", "propagate": False},
    },
}

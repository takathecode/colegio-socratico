# Vídeo motion do TCC — prompts para o Claude Code (VS Code)

Este roteiro usa a skill **motion-studio**. Para o Claude Code encontrar a skill sozinho, ela precisa
estar em `.claude/skills/motion-studio/SKILL.md` (dentro da pasta `.claude` do projeto).

Coloque este arquivo na raiz do projeto (junto do `CLAUDE.md`) e trabalhe numa branch própria:

```powershell
git checkout -b video-motion
```

O vídeo fica numa pasta separada, `video/`, com um projeto Node próprio. O código do Django não é tocado.

Dica: ative o **modo de plano** na Etapa 0 e nas etapas grandes. Faça **uma etapa por vez**, assista ao
resultado e só depois siga para a próxima.

---

## Contexto (o Claude lê esta seção na Etapa 0)

**O que é:** um vídeo de cerca de 3:07 (era no máximo 3:00; com a cena 9 de mensagens, o grupo aceitou passar), em estilo de propaganda de produto, que abre a apresentação do
TCC do Instituto Socrático (15 a 20 min). Público: banca e colegas que ainda não conhecem o sistema.
Frase-mensagem: **"Antes que o aluno desista, o Socrático avisa."**

**Como fazer:** seguindo a skill `motion-studio` (contrato de renderização, visual, som e o ciclo de
controle de qualidade). Formato 1920×1080, 30 fps. O filme é uma página HTML/JS em `video/` com
`window.seek(t)` e renderizado com `node render.mjs` (H.264, `yuv420p`, CRF 16).

**Briefing visual (as escolhas que a skill pede):**

- **Cor de destaque (a única):** azul primária `#1F4E8C`. Base: marinho `#0B2545`, fundo `#F5F7FA`,
  primária suave `#EAF0F8`. As cores dos selos (verde "Regular", âmbar `#D97706` "Em atenção" e
  vermelho `#C62828` "Em risco") aparecem **só dentro das telas do sistema** e nas cenas 7 e 8, porque
  fazem parte do produto. Todas estão em `assets/tailwind.css`.
- **Fonte de interface:** Inter (arquivos em `apps/analytics/fontes/`).
- **Fonte de destaque:** uma fonte de títulos com licença livre (OFL), escolhida na Etapa 0 e usada
  só em títulos grandes.
- **Logo/ícone:** `static/img/socrates.png` e `static/img/favicon.svg`.
- **Estilo:** cards de vidro fosco (glassmorphism leve) sobre fundo azul, sem brilho (glow) na
  interface, sem bordas de moldura e sem rótulos nos cantos. A cena 3 e a cena 13 **não** podem ser
  "logo centralizado em degradê com fade": o logo se forma a partir dos elementos da cena anterior.
- **Ritmo:** algo novo a cada 2 a 4 segundos, inclusive dentro das cenas longas (a cena 7 tem 25 s,
  então precisa de uns 8 acontecimentos).

**Som:**

- **Locução:** gravada por nós, um arquivo por cena (`cena01.mp3` a `cena13.mp3`). A fala manda: a
  música abaixa enquanto alguém fala.
- **Trilha e efeitos:** sintetizados em código, como a skill pede, a não ser que coloquemos um
  `trilha.mp3` em `video/public/audio/`. A grade de batidas vai para `beats.json`, e os cortes de
  cena caem nas batidas. Volume final: -14 LUFS.

**Regras:**

- Todo texto em português do Brasil.
- Mostrar só o que o sistema realmente faz. Não inventar números, telas ou funções. Os dados nas telas
  vêm do `popular_demo` (são fictícios).
- Nada com direitos autorais (música, imagens, personagens).
- Toda frase da locução também aparece como legenda na tela (o som do auditório costuma ser ruim).
- O vídeo vai passar num **projetor**, então o critério "legibilidade" da skill vale para projetor e
  para celular: no mínimo 40 px em 1080p para legendas e títulos.
- Não commitar o MP4, os quadros renderizados nem `node_modules` (colocar no `.gitignore`).

### Personagens

Animação **2D cartunizada**: cabeça grande e redonda, olhos expressivos, contorno escuro grosso,
cores chapadas com um só tom de sombra e corpo simples (referência de estilo:
https://youtube.com/shorts/Zj19rE780eU). Nada realista. Os personagens são **originais**: não copiar
os personagens do canal de referência.

Cada personagem é um SVG montado em partes (cabeça, olhos, boca, tronco, braços, mãos), para animar
piscar, falar (2 ou 3 formatos de boca), acenar, digitar e mudar de expressão. Tudo pela função de
tempo da skill, sem estado entre quadros. As roupas usam tons da paleta do sistema, um pouco
apagados, para o azul continuar sendo o único destaque.

| Personagem | Papel | Visual |
| --- | --- | --- |
| Lucas | Aluno | Moletom azul-primária, mochila, celular na mão |
| Profa. Marta | Professora | Óculos, cardigã verde, notebook |
| Ricardo | Coordenador | Camisa social marinho, crachá do Instituto |
| Bia | Secretária | Blusa âmbar, headset; aparece só na cena 4 |

A história: Lucas começa a se afastar da escola, o sistema percebe, a coordenação e a professora
conversam por videochamada, e no fim ele está de volta à carteira.

### Roteiro cena a cena

| # | Tempo | Na tela | Locução |
| --- | --- | --- | --- |
| 1 | 0:00 – 0:12 | Lucas na carteira, cada vez mais desanimado: um ícone de falta, uma nota caindo, e ele some, deixando a carteira vazia | "Uma falta aqui. Uma nota mais baixa ali. Quando a escola percebe, o aluno já foi embora." |
| 2 | 0:12 – 0:25 | Planilhas, papéis e mensagens se empilham sobre uma mesa até ficarem confusos | "Notas numa planilha, chamada no papel, avisos perdidos. A informação existe, mas chega tarde." |
| 3 | 0:25 – 0:35 | Os papéis se organizam e formam o logo do Instituto Socrático, com o ícone do Sócrates | "Conheça o Instituto Socrático: gestão acadêmica inteligente." |
| 4 | 0:35 – 0:55 | Os quatro personagens entram um a um, cada um ao lado de um card de vidro com a tela do seu perfil: Bia (Secretaria), Ricardo (Coordenação), Marta (Professor) e Lucas (Aluno) | "Um só sistema, quatro olhares. Cada pessoa vê exatamente o que precisa, e nada além disso." |
| 5 | 0:55 – 1:15 | Lucas olha para o notebook da Profa. Marta, um contorno marca o rosto dele e o nome aparece como presente na tela de Chamada. Marta lança as notas e clica em Publicar | "O professor faz a chamada com reconhecimento facial, lança as notas e publica com um clique. Na mesma hora, os alunos são avisados." |
| 6 | 1:15 – 1:33 | O celular do Lucas vibra: o sino com o aviso, o gráfico de notas, o boletim em PDF e o envio de uma justificativa com anexo | "O aluno acompanha notas, frequência e calendário, baixa o boletim e justifica uma falta pelo próprio celular." |
| 7 | 1:33 – 1:58 | Ricardo na tela Alunos em risco: as barras de probabilidade sobem, um selo vermelho aparece com os motivos. Chega o e-mail de alerta e ele se endireita na cadeira | "E a coordenação ganha um aliado: inteligência artificial. O sistema analisa frequência e desempenho, estima o risco de evasão de cada aluno e explica o motivo. Quando o risco é alto, o alerta chega sozinho." |
| 8 | 1:58 – 2:20 | **Videochamada.** Ricardo clica em chamar a Profa. Marta. Na sala dos professores, a tela dela mostra "Ricardo está te chamando" com Atender e Recusar. Ela atende e a tela se divide: os dois conversam, com balões mostrando o gráfico do Lucas e um "vamos conversar com ele". Ao encerrar, o histórico marca a chamada como atendida | "Viu um aluno em risco? A coordenação chama o professor por vídeo, direto no portal. Ele atende de qualquer tela, sem instalar nada, e os dois combinam juntos como ajudar o aluno." |
| 9 | 2:21 – 2:31 | **Mensagens com arquivos.** Matheus, no celular, abre Mensagens, começa uma conversa com o Prof. Ricardo, anexa a lista de exercícios resolvida (PDF) e envia. A câmera corre até o Ricardo, no notebook: o aviso chega no sino, ele abre a conversa e baixa o arquivo | "Aluno e professor conversam pelo portal e mandam arquivos em PDF ou imagem, direto na conversa." |
| 10 | 2:31 – 2:36 | Mosaico rápido: relatório em PDF e Excel, que voam para a tela Relatórios | "E os relatórios saem em PDF e Excel, tudo no mesmo lugar." |
| 11 | 2:36 – 2:44 | Ícones de cadeado, senha forte e histórico de ações | "Com senha forte, bloqueio contra invasão e o registro de cada ação da secretaria." |
| 12 | 2:44 – 2:57 | **Esqueci minha senha.** Matheus, no celular, tenta entrar e não lembra a senha. Na tela de login clica em "Esqueci minha senha", digita a matrícula e vê o e-mail mascarado. Abre a caixa de entrada, chega o e-mail "Redefinição de senha" e ele clica no link. Na tela de nova senha, a lista de regras vai ficando marcada conforme ele digita, ele salva e aparece a mensagem de senha alterada | "E o aluno que esqueceu a senha? Temos solução também. Ele pede o link pelo e-mail e cria uma senha nova em instantes." |
| 13 | 2:57 – 3:07 | Matheus de volta à carteira, sorrindo, com a Marta ao lado. O logo se forma, a frase final aparece grande, depois os nomes da equipe e SENAI Morvan Figueiredo | "Instituto Socrático. Antes que o aluno desista, o Socrático avisa." |

**Observações da cena 12 (esqueci minha senha):**
- Mostrar só o que o sistema faz: matrícula (guardada na sessão, nunca na URL) → e-mail cadastrado mascarado → "Verifique seu e-mail" → link de 10 minutos → nova senha com a lista de regras ao vivo (10 a 128 caracteres, maiúscula, minúscula, número e especial) → mensagem de sucesso. Sem login automático depois da troca.
- A caixa de entrada é **genérica**, sem a marca do Gmail (marca registrada). O e-mail usa o assunto e o texto reais de `templates/contas/email/`.
- Capturas novas na Etapa 2 (refazer só estas): login, "Esqueci minha senha", "Verifique seu e-mail", o e-mail (HTML renderizado), nova senha com a lista marcada e a mensagem de sucesso. Usar o aluno14 (Matheus) e, se o SMTP não estiver ligado, capturar o e-mail pelo corpo gerado, sem enviar nada.
- Tempo: para caber em 3:00, as cenas 9, 10 e 12 (hoje 10, 11 e 13) perderam 2, 3 e 5 segundos. Se alguma locução ficar longa demais, me avise em vez de cortar.

**Observações da cena 9 (mensagens com arquivos, entrou depois da Etapa 9):**
- Capturas reais (`c09-msg-*.png`): a mensagem com o PDF foi enviada de verdade pelo portal (aluno14 → prof01). O aluno só escreve aos professores da turma e à Secretaria; anexo em PDF, JPG ou PNG, até 5 MB.
- A caixa de entrada do professor tem conversas de teste da equipe: a cena mostra só a conversa do Matheus (zoom e corte seco).
- O mosaico de mensagens e relatórios virou só relatórios (cena 10), e o vídeo passou a ter cerca de 3:07.

**Equipe (para a cena 13):** Felippe Takahashi, Guilherme Jorge, Lucas Varela, Gustavo Machado e Nicolas.

---

## Etapa 0 — Ler e planejar (modo de plano)

> Leia o CLAUDE.md, a skill motion-studio e o arquivo PROMPT_VIDEO_MOTION.md inteiro, principalmente
> a seção Contexto. Vamos fazer um vídeo motion na pasta `video/` seguindo a skill, sem mexer no
> código do Django. Ainda **não** escreva código: me mostre o plano (estrutura de pastas, uma função
> de desenho por cena, como as capturas de tela e os áudios vão entrar), a fonte de destaque que você
> sugere (com licença OFL) e a lista de telas do sistema que você vai precisar capturar para as cenas
> 4 a 10. Aponte também qualquer conflito entre a skill e este roteiro. Espere eu aprovar.

## Etapa 1 — Estrutura, renderização e identidade visual

> Etapa 1. Monte a base do filme em `video/` seguindo o contrato de renderização da skill:
> `window.seek(t)`, o `render.mjs` e o gerador de folha de contato (`contact_sheet.png`). Crie o tema
> com as cores e as duas fontes do briefing, copie o logo e monte as 11 cenas como blocos vazios com o
> número e a duração certa. Atualize o `.gitignore`. Renderize só a folha de contato para eu conferir
> a linha do tempo.

## Etapa 2 — Capturar as telas do sistema

Antes desta etapa, deixe o sistema rodando no computador com os dados de demonstração:

```powershell
python manage.py popular_demo
python manage.py treinar_modelo
python manage.py criar_turma_cinematica
python manage.py runserver
```

> Etapa 2. Com o `runserver` rodando em http://127.0.0.1:8000, crie um script com Playwright em
> `video/scripts/capturar.mjs` que entra com as contas de demonstração do README (senha = matrícula)
> e tira capturas em PNG das telas da lista que aprovamos, salvando em `video/public/telas/`.
> Desktop em 1920×1080 com zoom de 125%; as telas do aluno também em celular (390×844).
> Para a cena 5, capture a tela de Chamada sem câmera: o reconhecimento do rosto vai ser animado
> por cima da captura. Para a cena 8, use dois navegadores (coord01 e prof01) e capture a tela de
> Videochamadas, a janela "está te chamando" com Atender e Recusar e o histórico com a chamada atendida. Rode o script e me mostre a lista do que foi salvo.

## Etapa 3 — Personagens

> Etapa 3. Crie os 4 personagens da seção Personagens como SVGs em partes, no estilo 2D cartunizado
> descrito (originais, nada realista). Monte um "rig" simples para cada um: piscar, 3 formatos de boca
> para a fala, braços para acenar e digitar, e 3 expressões (desanimado, neutro, feliz). Gere uma
> folha de modelos (`personagens.png`) com cada um de frente, nas 3 expressões, e me mostre antes de
> usar nas cenas.

## Etapa 4 — Trilha e grade de batidas

> Etapa 4. Se não houver `video/public/audio/trilha.mp3`, sintetize em código uma trilha de
> propaganda de tecnologia, calma e confiante, com a duração total do roteiro, e gere o `beats.json`.
> Se houver, meça as batidas dela. Ajuste os cortes de cena para caírem na batida mais próxima, sem
> mudar a duração de nenhuma cena em mais de 1 segundo, e me mostre a tabela de tempos final.

## Etapa 5 — Cenas 1 a 4 (o problema e a apresentação do sistema)

> Etapa 5. Anime as cenas 1, 2, 3 e 4 seguindo a tabela do roteiro e as regras de visual da skill,
> com as legendas da locução e os personagens. A cena 3 é a virada do vídeo: os papéis bagunçados se
> organizam e formam o logo. Na cena 4, cada personagem entra ao lado de um card de vidro com a
> captura do seu perfil. Faça o ciclo da skill (folha de contato + notas) só destas cenas.

## Etapa 6 — Cenas 5 a 7 (as funcionalidades)

> Etapa 6. Anime as cenas 5, 6 e 7 misturando os personagens com as capturas dentro de mockups de
> notebook (desktop) e celular (aluno). Use zoom e destaque para guiar o olho até o que a locução está
> falando, com algo novo a cada 2 a 4 segundos. Na cena 7, as barras de risco e os selos aparecem em
> sequência, com os motivos legíveis. Mantenha as legendas e faça o ciclo da skill destas cenas.

## Etapa 7 — Cena 8, a videochamada

> Etapa 7. Anime a cena 8 com cuidado, porque ela é o destaque do vídeo. Ricardo clica para chamar,
> a janela "Ricardo está te chamando" aparece na tela da Profa. Marta com Atender e Recusar, ela
> atende e a tela se divide em duas câmeras com os dois personagens conversando (bocas animadas junto
> com os balões de fala). Use as capturas reais da tela de Videochamadas para a interface. Termine no
> histórico com a chamada marcada como atendida. Faça o ciclo da skill desta cena.

## Etapa 8 — Cenas 9 a 12, efeitos e locução

Antes desta etapa, coloque a locução gravada em `video/public/audio/` (`cena01.mp3` a `cena12.mp3`).

> Etapa 8. Anime as cenas 9, 10, 11 (esqueci minha senha) e 12 (com os nomes da equipe que estão no PROMPT_VIDEO_MOTION.md),
> crie as transições e os efeitos sonoros nas batidas e encaixe a locução: cada `cenaXX.mp3` no começo
> da sua cena, com a trilha abaixando enquanto há fala. Se uma fala for mais longa que a cena, me avise
> em vez de cortar.

## Etapa 9 — Revisão final e exportação

> Etapa 9. Faça o ciclo de qualidade da skill no vídeo inteiro (folha de contato, notas de 1 a 10 nos
> seis critérios, corrigir os 3 piores). Confira também contra a tabela do roteiro: tempos, legendas
> iguais à locução, personagens iguais de uma cena para outra e nada que o sistema não faça.
> **Faça no máximo 3 rodadas**; se alguma nota ainda estiver abaixo de 8, pare e me mostre a folha de
> contato com o que falta. Quando estiver tudo 8 ou mais, renderize em
> `video/out/instituto-socratico.mp4` com -14 LUFS e me diga o tamanho e a duração.

---

## Se algo der errado

- **Ficou rápido demais ou a legenda some antes de dar para ler:** "Na cena X, deixe cada legenda
  pelo menos 2 segundos na tela e reduza a animação, não a leitura."
- **O vídeo ficou longo demais:** "Remova a cena 11 (segurança) e ajuste os tempos das outras."
- **Um personagem mudou de cara entre as cenas:** "Use sempre os mesmos SVGs da Etapa 3; não
  redesenhe personagem dentro de uma cena."
- **Uma captura saiu errada ou com dado estranho:** rode o `popular_demo` de novo e peça para refazer
  só aquela captura.
- **O ciclo de qualidade não sai do lugar:** abra você mesmo a `contact_sheet.png` e diga qual cena
  está ruim e por quê. A sua opinião vale mais que a nota que o Claude dá para o próprio trabalho.

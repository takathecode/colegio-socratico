# Chamada por reconhecimento facial

Feita com **Python + OpenCV**, só na turma marcada para isso (a turma **Cinemática**).

## Como usar

1. Uma vez, no computador com o `.env` do Supabase:

   ```powershell
   python -m pip install -r requirements.txt
   python manage.py migrate
   python manage.py criar_turma_cinematica          # --professor prof01 é o padrão
   ```

2. **Secretaria** (`secretaria01`): Contas → nova conta de aluno → marcar o consentimento →
   10 fotos (webcam ou arquivos) → criar. Repetir para os 5 alunos.
3. **Coordenação** (`coord01`): matricular cada um na turma Cinemática.
4. **Professor** (`prof01`): Chamada → Cinemática → *Iniciar reconhecimento*. Um aluno de cada vez.
5. *Salvar chamada* → conferir a lista → **Confirmar e salvar**.
6. O aluno reconhecido recebe no sino o aviso com o dia e a hora do reconhecimento.

A câmera só funciona em `https://` ou em `http://localhost:8000`.

## Como funciona

```
navegador (getUserMedia) ── 3 quadros JPEG ──> Django ── OpenCV ──> compara com a turma
```

A câmera é do navegador. O `cv2.VideoCapture` não é usado: ele abriria a câmera do servidor.

| Etapa | Ferramenta (`apps/reconhecimento/motor.py`) |
|---|---|
| Achar o rosto | `cv2.FaceDetectorYN` com o modelo **YuNet** |
| Conferir a qualidade | um rosto só, tamanho mínimo, brilho e nitidez (variância do Laplaciano) |
| Alinhar o rosto | `alignCrop` (usa olhos, nariz e boca) |
| Assinatura facial | `cv2.FaceRecognizerSF` com o modelo **SFace**: 128 números |
| Comparar | similaridade de cosseno com as 10 fotos de cada aluno (média das 3 melhores) |

Os modelos são os oficiais do [OpenCV Zoo](https://github.com/opencv/opencv_zoo) e ficam em
`apps/reconhecimento/modelos/` (YuNet: licença MIT; SFace: Apache 2.0).

## O que significam os 95%

O SFace devolve uma **similaridade**, e não uma porcentagem. O limite que o OpenCV recomenda para
"mesma pessoa" é 0,363. Exigir similaridade 0,95 faria quase ninguém ser reconhecido.

Por isso a tela mostra uma **escala de confiança do sistema** (curva logística): 0,363 vale 50% e
0,50 vale 95%, com teto de 99%. **Não é a probabilidade de o sistema estar certo.**

A presença só é sugerida quando, nos **3 quadros**: o mesmo aluno é o mais parecido, a confiança é
de pelo menos 95% e ele supera o segundo colocado por 0,08 de similaridade.

**Calibragem:** `RECONHECIMENTO_SIMILARIDADE_95` no `.env` (padrão `0.50`). Aumente se alguém for
confundido com outra pessoa; diminua (com cuidado) se o aluno certo quase nunca for aceito.
O padrão ainda precisa ser conferido com as 5 pessoas reais, na luz da sala.

## Quem decide é o professor

- A chamada sempre abre sem marcação pela câmera. Abrir ou recarregar a página descarta os
  reconhecimentos que ficaram sem confirmação: só vale o que a câmera reconhecer naquela abertura.
- O reconhecimento cria uma `LeituraFacial` (pendente) e marca a linha na tela. Nada entra na
  chamada ainda.
- A janela de confirmação lista presentes pela câmera, presentes à mão e faltas.
- O servidor recusa salvar sem a confirmação, e só grava o método "Reconhecimento facial" se
  houver uma leitura feita por ele. O navegador não consegue declarar isso sozinho.
- O aviso ao aluno sai só depois de salvar.

## Privacidade (LGPD)

Rosto é **dado pessoal sensível**.

- Consentimento obrigatório, registrado com quem da Secretaria o marcou.
- Fotos e assinaturas ficam no banco, sem endereço público; fora do Admin e da API.
- Só o professor da turma vê a foto de frente, na comparação.
- Os quadros da webcam **não são guardados**.
- A Secretaria pode apagar os dados faciais na tela da conta; excluir a conta também apaga.

## Limites

- **Não há detecção de pessoa viva:** uma foto mostrada à câmera pode enganar o sistema. Por isso o
  professor acompanha e confirma.
- Gêmeos ou pessoas muito parecidas podem não ser decididos: marque à mão.
- Na Vercel, o OpenCV e o modelo (37 MB) aumentam o pacote, e o primeiro pedido é mais lento.

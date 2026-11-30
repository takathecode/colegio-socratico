// Chamada por reconhecimento facial (professor/chamada.html). JavaScript puro.
//
// O navegador só captura as imagens: quem compara os rostos é o servidor, com o OpenCV. A cada
// leitura vão 3 quadros; a presença só é marcada se os 3 apontarem o mesmo aluno. Nada é
// gravado na chamada até o professor confirmar.

(() => {
  const area = document.querySelector("[data-chamada]");
  const formulario = area?.querySelector("[data-form-chamada]");
  if (!formulario) return;

  const linhaDe = (id) => area.querySelector(`[data-aluno-id="${id}"]`);
  const presente = (linha) => linha.querySelector('input[value="presente"]').checked;
  // Sem câmera na tela (data passada) não há o que desligar; com câmera, é trocada abaixo.
  let desligar = () => {};

  // --- Confirmação antes de salvar ---
  const janela = document.getElementById("janela-confirmar");
  const botaoSalvar = formulario.querySelector('button[type="submit"]');

  function preencherConfirmacao() {
    const grupos = { facial: [], manual: [], falta: [] };
    formulario.querySelectorAll("[data-aluno]").forEach((linha) => {
      const metodo = linha.querySelector("[data-metodo]").value;
      const nome = linha.dataset.aluno;
      if (presente(linha) && metodo === "FACIAL") {
        grupos.facial.push([nome, linha.dataset.leitura || "já confirmado"]);
      } else if (presente(linha)) {
        grupos.manual.push([nome, linha.dataset.leitura ? "reconhecido, mas marcado à mão" : ""]);
      } else {
        const marcada = linha.querySelector('input[value="falta"]').checked;
        let detalhe = marcada ? "" : "sem marcação: ficará com falta";
        if (linha.dataset.leitura) detalhe = "reconhecido pela câmera, mas com falta";
        grupos.falta.push([nome, detalhe]);
      }
    });
    formulario.querySelectorAll("li[data-travada] > div:first-child > p:first-child").forEach((nome) => {
      grupos.falta.push([nome.textContent, "justificada"]);
    });

    Object.entries(grupos).forEach(([chave, alunos]) => {
      const itens = (alunos.length ? alunos : [["Ninguém", ""]]).map(([nome, detalhe]) => {
        const item = document.createElement("li");
        item.className = "flex flex-wrap justify-between gap-2 py-1.5";
        const quem = document.createElement("span");
        quem.textContent = nome; // textContent: o nome nunca vira código
        const extra = document.createElement("span");
        extra.className = "text-xs text-slate-500";
        extra.textContent = detalhe;
        item.append(quem, extra);
        return item;
      });
      janela.querySelector(`[data-grupo="${chave}"] ul`).replaceChildren(...itens);
    });
  }

  // Só pede confirmação quando há resultado da câmera nesta chamada.
  botaoSalvar.addEventListener("click", (evento) => {
    if (!formulario.querySelector("[data-leitura]") || !formulario.reportValidity()) return;
    evento.preventDefault();
    desligar();
    preencherConfirmacao();
    janela.showModal();
  });

  janela?.querySelector('[name="confirmo_reconhecimento"]').addEventListener("click", () => {
    // Quem não foi marcado fica com falta, como a janela avisou.
    formulario.querySelectorAll("[data-aluno]").forEach((linha) => {
      if (!linha.querySelector('input[type="radio"]:checked')) {
        linha.querySelector('input[value="falta"]').checked = true;
      }
    });
  });

  // --- Câmera e comparação ---
  const leitor = area.querySelector("[data-leitor-facial]");
  if (!leitor) return;

  const QUADROS = 3;
  const ENTRE_QUADROS = 200; // ms
  const ENTRE_LEITURAS = 700;
  const LARGURA = 640;

  const video = leitor.querySelector("[data-video]");
  const moldura = leitor.querySelector("[data-moldura]");
  const capa = leitor.querySelector("[data-capa]");
  const status = leitor.querySelector("[data-status]");
  const botaoIniciar = leitor.querySelector("[data-iniciar]");
  const botaoParar = leitor.querySelector("[data-parar]");
  const recorte = leitor.querySelector("[data-recorte]");
  const confianca = leitor.querySelector("[data-confianca]");
  const melhorFoto = leitor.querySelector("[data-melhor-foto]");
  const semMelhor = leitor.querySelector("[data-sem-melhor]");
  const melhorNome = leitor.querySelector("[data-melhor-nome]");
  const ranking = leitor.querySelector("[data-ranking]");
  const quadro = document.createElement("canvas");
  const token = formulario.querySelector("[name=csrfmiddlewaretoken]").value;

  let camera = null;
  let sessao = 0; // muda ao desligar: respostas atrasadas são ignoradas

  const pausa = (ms) => new Promise((pronto) => setTimeout(pronto, ms));

  function capturar() {
    quadro.width = LARGURA;
    quadro.height = Math.round((LARGURA * video.videoHeight) / video.videoWidth);
    quadro.getContext("2d").drawImage(video, 0, 0, quadro.width, quadro.height);
    return new Promise((pronto) => quadro.toBlob(pronto, "image/jpeg", 0.85));
  }

  function desenharRosto(caixa, reconhecido) {
    moldura.width = quadro.width;
    moldura.height = quadro.height;
    const recorteCtx = recorte.getContext("2d");
    recorteCtx.clearRect(0, 0, recorte.width, recorte.height);
    if (!caixa) return;
    const [x, y, largura, altura] = caixa;
    const desenho = moldura.getContext("2d");
    desenho.strokeStyle = reconhecido ? "#22c55e" : "#f59e0b";
    desenho.lineWidth = 4;
    desenho.strokeRect(x, y, largura, altura);
    const lado = Math.max(largura, altura) * 1.3;
    recorteCtx.drawImage(
      quadro,
      x + largura / 2 - lado / 2,
      y + altura / 2 - lado / 2,
      lado,
      lado,
      0,
      0,
      recorte.width,
      recorte.height
    );
  }

  function mostrarComparacao(dados) {
    const candidatos = dados.candidatos || [];
    const melhor = candidatos[0];
    const aprovado = Boolean(dados.reconhecido);

    // Arredonda para baixo: 94,6% não pode aparecer como 95%.
    confianca.textContent = melhor ? `${Math.floor(melhor.confianca)}%` : "—";
    confianca.classList.toggle("text-green-700", aprovado);
    confianca.classList.toggle("text-slate-500", !aprovado);
    melhorFoto.hidden = !melhor;
    semMelhor.hidden = Boolean(melhor);
    if (melhor && melhorFoto.getAttribute("src") !== melhor.foto) melhorFoto.src = melhor.foto;
    melhorNome.textContent = melhor ? melhor.nome : "Cadastro";

    ranking.replaceChildren(
      ...candidatos.map((candidato) => {
        const item = document.createElement("li");
        item.className = "flex items-center gap-2 text-xs";
        const foto = document.createElement("img");
        foto.src = candidato.foto;
        foto.alt = "";
        foto.className = "size-8 shrink-0 rounded-full object-cover";
        const meio = document.createElement("span");
        meio.className = "min-w-0 flex-1";
        const nome = document.createElement("span");
        nome.className = "block truncate";
        nome.textContent = candidato.nome;
        const barra = document.createElement("progress");
        barra.max = 100;
        barra.value = candidato.confianca;
        barra.className = `block h-1.5 w-full ${candidato.id === dados.reconhecido ? "accent-green-600" : "accent-primaria"}`;
        barra.setAttribute("aria-label", `Confiança de ${candidato.nome}`);
        meio.append(nome, barra);
        const valor = document.createElement("span");
        valor.className = "w-10 text-right font-semibold";
        valor.textContent = `${Math.floor(candidato.confianca)}%`;
        item.append(foto, meio, valor);
        return item;
      })
    );
  }

  // Quem o professor corrigiu à mão não é remarcado sozinho pela câmera.
  const jaMarcados = new Set(
    [...area.querySelectorAll("[data-leitura]")].map((linha) => linha.dataset.alunoId)
  );

  function marcarPresenca(dados) {
    const linha = linhaDe(dados.reconhecido);
    if (!linha || jaMarcados.has(String(dados.reconhecido))) return;
    jaMarcados.add(String(dados.reconhecido));
    linha.dataset.leitura = `${Math.floor(dados.confianca)}% às ${dados.hora}`;
    linha.dispatchEvent(
      new CustomEvent("chamada:reconhecido", {
        detail: { rotulo: `Reconhecimento facial · ${linha.dataset.leitura} (a confirmar)` },
      })
    );
    linha.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  async function lerRosto(minhaSessao) {
    const corpo = new FormData();
    corpo.append("oferta", leitor.dataset.oferta);
    for (let i = 0; i < QUADROS; i += 1) {
      if (i) await pausa(ENTRE_QUADROS);
      if (minhaSessao !== sessao) return;
      corpo.append("quadros", await capturar(), `quadro${i}.jpg`);
    }
    const resposta = await fetch(leitor.dataset.url, {
      method: "POST",
      headers: { "X-CSRFToken": token },
      body: corpo,
      credentials: "same-origin",
    });
    if (resposta.redirected || resposta.status === 403) {
      desligar();
      status.textContent = "Sua sessão terminou. Recarregue a página e entre de novo.";
      return;
    }
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const dados = await resposta.json();
    if (minhaSessao !== sessao) return;
    status.textContent = dados.mensagem;
    desenharRosto(dados.caixa, Boolean(dados.reconhecido));
    if (dados.candidatos) mostrarComparacao(dados);
    if (dados.reconhecido) marcarPresenca(dados);
  }

  async function ligar() {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      status.textContent = "A câmera só funciona em endereço com https:// ou em http://localhost.";
      return;
    }
    botaoIniciar.disabled = true;
    status.textContent = "Ligando a câmera...";
    try {
      camera = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
      });
      video.srcObject = camera;
      await video.play();
    } catch (erro) {
      desligar();
      status.textContent =
        "Não foi possível usar a câmera. Permita o acesso no navegador e feche outros programas que a usem.";
      return;
    }
    capa.hidden = true;
    botaoIniciar.hidden = true;
    botaoParar.hidden = false;
    status.textContent = "Analisando...";

    // Uma leitura de cada vez: a próxima só sai depois da resposta.
    const minhaSessao = ++sessao;
    while (minhaSessao === sessao) {
      try {
        await lerRosto(minhaSessao);
      } catch (erro) {
        status.textContent = "Sem resposta do servidor. Tentando de novo...";
        await pausa(2000);
      }
      await pausa(ENTRE_LEITURAS);
    }
  }

  desligar = () => {
    sessao += 1;
    camera?.getTracks().forEach((faixa) => faixa.stop());
    camera = null;
    video.srcObject = null;
    moldura.getContext("2d").clearRect(0, 0, moldura.width, moldura.height);
    capa.hidden = false;
    botaoIniciar.hidden = false;
    botaoIniciar.disabled = false;
    botaoParar.hidden = true;
  };

  botaoIniciar.addEventListener("click", ligar);
  botaoParar.addEventListener("click", () => {
    desligar();
    status.textContent = "Câmera desligada. Confira a lista e salve a chamada.";
  });
  window.addEventListener("pagehide", desligar);
})();

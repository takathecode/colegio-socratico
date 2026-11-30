// Captura das 10 fotos do rosto na Secretaria (reconhecimento/_captura.html).
// Cada foto é reduzida no navegador, conferida pelo servidor (um rosto, nítido e com luz) e
// guardada em um campo escondido do formulário. O servidor valida tudo de novo ao salvar.

(() => {
  const area = document.querySelector("[data-captura]");
  if (!area) return;

  const TOTAL = 10;
  const LARGURA_MAXIMA = 640;
  const TAMANHO_MAXIMO = 170 * 1024; // o servidor aceita até 180 KB por foto
  const POSES = [
    "De frente, expressão neutra",
    "De frente, sorrindo",
    "Rosto um pouco para a esquerda",
    "Rosto bem para a esquerda",
    "Rosto um pouco para a direita",
    "Rosto bem para a direita",
    "Queixo um pouco para cima",
    "Queixo um pouco para baixo",
    "Cabeça levemente inclinada",
    "De frente, um passo mais longe",
  ];

  const formulario = area.closest("form");
  const token = formulario.querySelector("[name=csrfmiddlewaretoken]").value;
  const video = area.querySelector("[data-video]");
  const capa = area.querySelector("[data-capa]");
  const pose = area.querySelector("[data-pose]");
  const status = area.querySelector("[data-status]");
  const botaoLigar = area.querySelector("[data-ligar]");
  const botaoTirar = area.querySelector("[data-tirar]");
  const arquivos = area.querySelector("[data-arquivos]");
  const total = area.querySelector("[data-total]");
  const miniaturas = area.querySelector("[data-miniaturas]");
  const campos = area.querySelector("[data-campos]");

  // Se o formulário voltou com erro, as fotos já enviadas continuam aqui.
  const fotos = [...campos.querySelectorAll("input")].map((campo) => campo.value).slice(0, TOTAL);
  let camera = null;
  let ocupado = false;

  function desenhar() {
    total.textContent = fotos.length;
    pose.textContent =
      fotos.length < TOTAL ? `Foto ${fotos.length + 1}: ${POSES[fotos.length]}` : "Todas as fotos prontas.";
    botaoTirar.disabled = !camera || ocupado || fotos.length >= TOTAL;
    arquivos.disabled = ocupado || fotos.length >= TOTAL;

    campos.replaceChildren(
      ...fotos.map((foto) => {
        const campo = document.createElement("input");
        campo.type = "hidden";
        campo.name = "fotos_rosto";
        campo.value = foto;
        return campo;
      })
    );

    miniaturas.replaceChildren(
      ...Array.from({ length: TOTAL }, (_, i) => {
        const item = document.createElement("li");
        if (!fotos[i]) {
          item.className =
            "flex aspect-square items-center justify-center rounded-controle border border-dashed border-borda text-xs text-slate-500";
          item.textContent = i + 1;
          return item;
        }
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "block aspect-square w-full overflow-hidden rounded-controle border border-borda";
        botao.setAttribute("aria-label", `Remover a foto ${i + 1}`);
        const imagem = document.createElement("img");
        imagem.src = fotos[i];
        imagem.alt = "";
        imagem.className = "size-full object-cover";
        botao.append(imagem);
        botao.addEventListener("click", () => {
          fotos.splice(i, 1);
          desenhar();
        });
        item.append(botao);
        return item;
      })
    );
  }

  // Reduz para no máximo 640 px de largura e regrava em JPEG (o que também apaga o EXIF).
  function paraJpeg(origem, largura, altura) {
    const escala = Math.min(1, LARGURA_MAXIMA / Math.max(largura, altura));
    const tela = document.createElement("canvas");
    tela.width = Math.round(largura * escala);
    tela.height = Math.round(altura * escala);
    tela.getContext("2d").drawImage(origem, 0, 0, tela.width, tela.height);
    let qualidade = 0.9;
    let foto = tela.toDataURL("image/jpeg", qualidade);
    while (foto.length * 0.75 > TAMANHO_MAXIMO && qualidade > 0.4) {
      qualidade -= 0.1;
      foto = tela.toDataURL("image/jpeg", qualidade);
    }
    return foto;
  }

  async function conferirEGuardar(foto) {
    status.textContent = "Conferindo a foto...";
    const corpo = new FormData();
    corpo.append("foto", foto);
    try {
      const resposta = await fetch(area.dataset.url, {
        method: "POST",
        headers: { "X-CSRFToken": token },
        body: corpo,
        credentials: "same-origin",
      });
      if (!resposta.ok || resposta.redirected) throw new Error(`HTTP ${resposta.status}`);
      const { ok, mensagem } = await resposta.json();
      if (!ok) {
        status.textContent = mensagem;
        return false;
      }
    } catch (erro) {
      status.textContent = "Não foi possível conferir a foto. Verifique a internet e o login.";
      return false;
    }
    if (fotos.length < TOTAL) fotos.push(foto);
    status.textContent = "Foto aceita.";
    return true;
  }

  async function comTrava(tarefa) {
    ocupado = true;
    desenhar();
    try {
      await tarefa();
    } finally {
      ocupado = false;
      desenhar();
      if (fotos.length >= TOTAL) desligar();
    }
  }

  function desligar() {
    camera?.getTracks().forEach((faixa) => faixa.stop());
    camera = null;
    video.srcObject = null;
    capa.hidden = false;
    botaoLigar.hidden = false;
    desenhar();
  }

  botaoLigar.addEventListener("click", async () => {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      status.textContent = "A câmera só funciona com https:// ou http://localhost. Envie os arquivos.";
      return;
    }
    try {
      camera = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
      });
      video.srcObject = camera;
      await video.play();
    } catch (erro) {
      desligar();
      status.textContent = "Não foi possível usar a câmera. Permita o acesso ou envie os arquivos.";
      return;
    }
    capa.hidden = true;
    botaoLigar.hidden = true;
    status.textContent = "Siga a orientação acima e clique em Tirar foto.";
    desenhar();
  });

  botaoTirar.addEventListener("click", () => {
    if (!video.videoWidth) return;
    const foto = paraJpeg(video, video.videoWidth, video.videoHeight);
    comTrava(() => conferirEGuardar(foto));
  });

  arquivos.addEventListener("change", () => {
    const escolhidos = [...arquivos.files].slice(0, TOTAL - fotos.length);
    arquivos.value = "";
    comTrava(async () => {
      const recusados = [];
      for (const arquivo of escolhidos) {
        try {
          const imagem = await createImageBitmap(arquivo); // respeita a rotação do celular
          const aceita = await conferirEGuardar(paraJpeg(imagem, imagem.width, imagem.height));
          if (!aceita) recusados.push(`${arquivo.name}: ${status.textContent}`);
        } catch (erro) {
          recusados.push(`${arquivo.name}: não é uma imagem válida.`);
        }
      }
      if (recusados.length) status.textContent = `Recusadas: ${recusados.join(" ")}`;
    });
  });

  // Fase de captura: roda antes do portal.js marcar o botão como "carregando".
  formulario.addEventListener(
    "submit",
    (evento) => {
      if (fotos.length === TOTAL && !ocupado) return;
      evento.preventDefault();
      evento.stopImmediatePropagation();
      status.textContent = `Faltam ${TOTAL - fotos.length} foto(s) do rosto para continuar.`;
      status.scrollIntoView({ block: "center", behavior: "smooth" });
    },
    true
  );
  window.addEventListener("pagehide", () => camera?.getTracks().forEach((faixa) => faixa.stop()));

  desenhar();
})();

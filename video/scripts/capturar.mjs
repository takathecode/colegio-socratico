// Captura as telas reais do sistema para as cenas 4 a 10 (Etapa 2).
//
// Antes: o runserver rodando em http://127.0.0.1:8000 com os dados do popular_demo.
//   node scripts/capturar.mjs                 todas as capturas
//   node scripts/capturar.mjs c07 c08         só as que começam com esses prefixos
//
// Contas de demonstração (senha = matrícula): secretaria01, coord01, prof01 e aluno14 (Matheus
// Correia, o protagonista). Desktop: 1536×864 com escala 2 (= 1920×1080 com zoom de 125%, em
// dobro de resolução para os zooms do vídeo). Celular: 390×844 com escala 3.
//
// O que este script ALTERA no banco (tudo pelas telas do próprio sistema):
//   - c06: abrir o sino marca os avisos do aluno14 como vistos;
//   - c08: cria uma videochamada de coord01 para prof01 (atendida e encerrada), que entra no histórico;
//   - c09-msg: cria uma conversa do aluno14 com o prof01, com um PDF anexado, e o aviso no sino;
//   - c10: erra a senha do aluno40 até bloquear e a Secretaria desbloqueia (fica na auditoria).
// Nenhuma nota, chamada ou justificativa é salva.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { RAIZ, servir } from "./servidor.mjs";

const BASE = process.env.BASE ?? "http://127.0.0.1:8000";
const PASTA = join(RAIZ, "public", "telas");
mkdirSync(PASTA, { recursive: true });

const filtros = process.argv.slice(2);
const quero = (prefixo) => filtros.length === 0 || filtros.some((f) => prefixo.startsWith(f));

const DESKTOP = { viewport: { width: 1536, height: 864 }, deviceScaleFactor: 2 };
const CELULAR = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

const salvas = [];
const falhas = [];

const navegador = await chromium.launch({
  channel: "chrome",
  args: [
    // Câmera e microfone falsos para a videochamada (ninguém aparece de verdade).
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    // As duas abas estão no mesmo computador: sem isto o WebRTC esconde o IP local e não conecta.
    "--disable-features=WebRtcHideLocalIpsWithMdns",
    "--force-color-profile=srgb",
    "--hide-scrollbars",
  ],
});

// Abre uma sessão já logada. reducedMotion desliga as animações do portal (captura estável).
async function sessao(matricula, formato = DESKTOP) {
  const contexto = await navegador.newContext({
    ...formato,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    reducedMotion: "reduce",
    permissions: ["camera", "microphone"],
  });
  const pagina = await contexto.newPage();
  await pagina.goto(`${BASE}/entrar/`);
  await pagina.fill('input[name="username"]', matricula);
  await pagina.fill('input[name="password"]', matricula);
  await Promise.all([pagina.waitForURL((url) => !url.pathname.startsWith("/entrar")), pagina.click('button[type="submit"]')]);
  return pagina;
}

async function ir(pagina, caminho) {
  await pagina.goto(`${BASE}${caminho}`);
  await assentar(pagina);
}

// Espera a rede acalmar e os ícones do Lucide serem desenhados.
async function assentar(pagina) {
  await pagina.waitForLoadState("networkidle").catch(() => {});
  await pagina.waitForTimeout(400);
}

async function foto(pagina, nome, { inteira = false, elemento = null } = {}) {
  const arquivo = join(PASTA, `${nome}.png`);
  if (elemento) await pagina.locator(elemento).first().screenshot({ path: arquivo });
  else await pagina.screenshot({ path: arquivo, fullPage: inteira });
  salvas.push(nome);
  console.log(`  ✓ ${nome}.png`);
}

// Roda um bloco de capturas; se der erro, anota e segue para o próximo.
async function bloco(prefixo, descricao, funcao) {
  if (!quero(prefixo)) return;
  console.log(`${prefixo} · ${descricao}`);
  try {
    await funcao();
  } catch (erro) {
    falhas.push(`${prefixo}: ${erro.message.split("\n")[0]}`);
    console.log(`  ✗ ${erro.message.split("\n")[0]}`);
  } finally {
    // Fecha as abas que sobraram: aba aberta continua perguntando ao servidor (sino, chamada
    // recebida, sinais do vídeo) e cada pergunta ocupa uma conexão do Supabase.
    for (const contexto of navegador.contexts()) await contexto.close().catch(() => {});
  }
}

// PDF baixado com a sessão da página → PNG da 1ª página (pdf.js).
let servidorPdf;
async function pdfParaPng(pagina, caminho, nome) {
  const resposta = await pagina.request.get(`${BASE}${caminho}`);
  if (!resposta.ok()) throw new Error(`PDF ${caminho} respondeu ${resposta.status()}`);
  const bytes = await resposta.body();
  writeFileSync(join(PASTA, `${nome}.pdf`), bytes);
  servidorPdf ??= await servir();
  const leitor = await navegador.newPage();
  await leitor.goto(`http://127.0.0.1:${servidorPdf.address().port}/scripts/pdf.html`);
  await leitor.waitForFunction(() => window.pdfPronto);
  const { png, paginas } = await leitor.evaluate((b64) => window.desenharPdf(b64, 1, 3), bytes.toString("base64"));
  writeFileSync(join(PASTA, `${nome}.png`), Buffer.from(png.split(",")[1], "base64"));
  await leitor.close();
  salvas.push(nome);
  console.log(`  ✓ ${nome}.png (1ª de ${paginas} página${paginas > 1 ? "s" : ""})`);
}

// ---------------------------------------------------------------------------------------------
await bloco("c04", "painéis dos quatro perfis", async () => {
  for (const [conta, caminho, nome] of [
    ["secretaria01", "/secretaria/", "c04-secretaria-painel"],
    ["coord01", "/coordenacao/", "c04-coordenacao-painel"],
    ["prof01", "/professor/", "c04-professor-painel"],
    ["aluno14", "/aluno/", "c04-aluno-painel"],
  ]) {
    const p = await sessao(conta);
    await ir(p, caminho);
    await foto(p, nome);
    await p.context().close();
  }
});

await bloco("c05", "chamada da Cinemática (sem câmera) e lançar notas", async () => {
  const p = await sessao("prof01");
  await ir(p, "/professor/chamada/?oferta=75"); // 75 = oferta da Cinemática (prof01)
  await foto(p, "c05-chamada-cinematica");
  await foto(p, "c05-chamada-cinematica-pagina", { inteira: true });
  await ir(p, "/professor/notas/");
  await foto(p, "c05-notas");
  await foto(p, "c05-notas-pagina", { inteira: true });
  await p.context().close();
});

await bloco("c06", "o aluno no celular (Matheus Correia)", async () => {
  const p = await sessao("aluno14", CELULAR);
  await ir(p, "/aluno/");
  await foto(p, "c06-celular-painel");
  await foto(p, "c06-celular-painel-pagina", { inteira: true });
  // Sino aberto (o portal marca os avisos como vistos ao abrir).
  const sino = p.locator("details[data-sino] > summary").first();
  if (await sino.isVisible()) {
    await sino.click();
    await p.waitForTimeout(600);
    await foto(p, "c06-celular-sino");
    await sino.click();
  } else {
    falhas.push("c06: sino não está visível no celular");
  }
  await ir(p, "/aluno/notas/");
  await foto(p, "c06-celular-notas");
  await foto(p, "c06-celular-notas-pagina", { inteira: true });
  await ir(p, "/aluno/frequencia/");
  await foto(p, "c06-celular-frequencia");
  await foto(p, "c06-celular-frequencia-pagina", { inteira: true });
  // Justificar uma falta com anexo: preenche e fotografa, mas NÃO envia.
  const botao = p.locator('button[data-abrir-modal="modal-justificar"]:not([disabled])').first();
  if (await botao.count()) {
    await botao.click();
    await p.waitForTimeout(500);
    const modal = p.locator("#modal-justificar");
    const textos = modal.locator("textarea");
    if (await textos.count()) await textos.first().fill("Consulta médica no período da manhã. Segue o atestado.");
    const caixas = modal.locator('input[type="checkbox"]');
    if (await caixas.count()) await caixas.first().check().catch(() => {});
    const anexo = modal.locator('input[type="file"]');
    if (await anexo.count()) {
      await anexo.first().setInputFiles({
        name: "atestado-medico.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-1.4\n% atestado de exemplo para o video\n"),
      });
    }
    await p.waitForTimeout(400);
    await foto(p, "c06-celular-justificar");
  } else {
    falhas.push("c06: botão de justificar não encontrado ou desativado");
  }
  await ir(p, "/aluno/calendario/");
  await foto(p, "c06-celular-calendario");
  await foto(p, "c06-celular-calendario-pagina", { inteira: true });
  await pdfParaPng(p, "/relatorios/meu-boletim/", "c06-boletim-pdf");
  await p.context().close();
});

await bloco("c07", "alunos em risco e alertas (coordenação)", async () => {
  const p = await sessao("coord01");
  await ir(p, "/coordenacao/risco/");
  await foto(p, "c07-risco");
  await foto(p, "c07-risco-pagina", { inteira: true });
  await ir(p, "/coordenacao/risco/?busca=Matheus");
  await foto(p, "c07-risco-matheus");
  // Perfil do Matheus (gráfico usado também nos balões da cena 8). O link da linha leva à
  // matrícula (/coordenacao/alunos/<pk>/matricula/); o perfil é /coordenacao/alunos/<pk>/.
  const link = p.locator('main a[href*="/coordenacao/alunos/"][href$="/matricula/"]').first();
  if (await link.count()) {
    const pk = (await link.getAttribute("href")).match(/alunos\/(\d+)/)[1];
    await ir(p, `/coordenacao/alunos/${pk}/`);
    await foto(p, "c07-perfil-matheus");
    await foto(p, "c07-perfil-matheus-pagina", { inteira: true });
  } else {
    falhas.push("c07: link do perfil do Matheus não encontrado");
  }
  await ir(p, "/coordenacao/alertas/");
  await foto(p, "c07-alertas");
  await p.context().close();
});

await bloco("c08", "videochamada coord01 → prof01", async () => {
  const coord = await sessao("coord01");
  const prof = await sessao("prof01");
  await ir(prof, "/professor/"); // o professor fica no painel esperando a chamada

  await ir(coord, "/videochamadas/");
  await foto(coord, "c08-coord-videochamadas-antes");
  const convidado = coord.locator('select[name="convidado"]');
  const valor = await convidado.locator("option", { hasText: "Ricardo" }).first().getAttribute("value");
  await convidado.selectOption(valor);
  await coord.fill('input[name="assunto"]', "Matheus Correia em risco de evasão");
  await foto(coord, "c08-coord-nova-chamada");
  await Promise.all([coord.waitForURL(/\/videochamadas\/\d+\/$/), coord.click('button:has-text("Chamar agora")')]);
  await assentar(coord);
  await coord.waitForTimeout(1500);
  await foto(coord, "c08-coord-pre-sala");

  // O portal do professor pergunta a cada 10 s se alguém está chamando.
  const janela = prof.locator("dialog[data-chamada-recebida][open]");
  await janela.waitFor({ timeout: 30000 });
  await prof.waitForTimeout(600);
  await foto(prof, "c08-prof-chamando");
  await foto(prof, "c08-prof-chamando-janela", { elemento: "dialog[data-chamada-recebida][open]" });
  await Promise.all([prof.waitForURL(/\/videochamadas\/\d+\/$/), prof.click("[data-chamada-atender]")]);
  await assentar(prof);
  await prof.waitForTimeout(1500);
  await foto(prof, "c08-prof-pre-sala");

  // Os dois entram na sala.
  for (const p of [coord, prof]) {
    const entrar = p.locator("[data-entrar]");
    await entrar.waitFor({ state: "visible", timeout: 15000 });
    await p.waitForFunction(() => !document.querySelector("[data-entrar]")?.disabled, null, { timeout: 15000 });
    await entrar.click();
  }
  // Espera os dois ficarem "Conectado" (até 30 s); se não conectar, fotografa assim mesmo.
  for (const p of [coord, prof]) {
    await p
      .waitForFunction(() => document.querySelector("[data-estado-conexao]")?.textContent.trim() === "Conectado", null, { timeout: 30000 })
      .catch(() => falhas.push("c08: a sala não chegou a \"Conectado\" (capturada mesmo assim)"));
  }
  await coord.waitForTimeout(1500);
  await foto(coord, "c08-coord-sala");
  await foto(prof, "c08-prof-sala");

  // Encerrar para os dois e ver o histórico.
  await Promise.all([coord.waitForLoadState(), coord.click('button:has-text("Encerrar para os dois")')]);
  await coord.waitForTimeout(800);
  await ir(coord, "/videochamadas/");
  await foto(coord, "c08-coord-historico");
  await ir(prof, "/videochamadas/");
  await foto(prof, "c08-prof-historico");
  await coord.context().close();
  await prof.context().close();
});

await bloco("c09", "mensagens e relatórios", async () => {
  // A conversa de demonstração do popular_demo é entre o prof01 e a aluno01 ("Orientações para a
  // prova de Cálculo II", com anexo). O Matheus (aluno14) não tem conversas, e as outras da caixa
  // do prof01 são testes da equipe. Fotografada do lado do professor.
  const prof = await sessao("prof01");
  await ir(prof, "/mensagens/");
  const conversa = prof.locator('a[href*="conversa="]', { hasText: /Cálculo II|Mariana/ }).first();
  if (await conversa.count()) {
    const destino = new URL(await conversa.getAttribute("href"), BASE);
    await ir(prof, destino.pathname + destino.search);
  } else {
    falhas.push("c09: conversa de demonstração (Cálculo II) não encontrada");
  }
  await foto(prof, "c09-mensagens");
  await prof.context().close();

  const coord = await sessao("coord01");
  await ir(coord, "/relatorios/");
  await foto(coord, "c09-relatorios");
  await foto(coord, "c09-relatorios-pagina", { inteira: true });
  await pdfParaPng(coord, "/relatorios/risco/?formato=pdf", "c09-relatorio-risco-pdf");
  // Excel: guarda o arquivo só para conferência (não tem como "fotografar" uma planilha aqui).
  const xlsx = await coord.request.get(`${BASE}/relatorios/risco/?formato=xlsx`);
  if (xlsx.ok()) writeFileSync(join(PASTA, "c09-relatorio-risco.xlsx"), await xlsx.body());
  await coord.context().close();
});

// Cena 9 (mensagens com arquivo): o Matheus, no celular, escreve ao Prof. Ricardo (prof01, professor
// da turma dele) com um PDF anexado; o Ricardo vê o aviso no sino e abre a conversa. ALTERA o
// banco: cria essa conversa, a mensagem e o aviso (abrir o sino marca o aviso como visto).
const MSG = {
  assunto: "Lista de exercícios de Cálculo II",
  texto: "Professor, segue a minha lista resolvida. Pode dar uma olhada antes da prova?",
  arquivo: "lista_resolvida_matheus.pdf",
};
await bloco("c09-msg", "mensagem com arquivo (Matheus → Prof. Ricardo)", async () => {
  // O PDF anexado é feito aqui mesmo (a 1ª página aparece no fim da cena).
  const pdf = join(PASTA, MSG.arquivo);
  const rascunho = await navegador.newPage();
  await rascunho.setContent(`<!doctype html><meta charset="utf-8"><body style="font:15px Arial;color:#1E2433;padding:48px 56px">
    <h2 style="margin:0 0 4px">Lista de exercícios — Cálculo Diferencial II</h2>
    <p style="margin:0 0 28px;color:#56677F">Matheus Correia · aluno14 · CC-6A</p>
    ${["Calcule a integral de x² de 0 a 2. → 8/3", "Calcule a área entre y = x e y = x² de 0 a 1. → 1/6",
       "Derive f(x) = 3x³ − 2x + 5. → f'(x) = 9x² − 2", "Calcule a integral de 2x·cos(x²). → sen(x²) + C"]
      .map((q, i) => `<p style="margin:0 0 22px"><b>${i + 1}.</b> ${q}</p>`).join("")}</body>`);
  await rascunho.pdf({ path: pdf, format: "A4" });
  await rascunho.context().close();

  const p = await sessao("aluno14", CELULAR);
  await ir(p, "/mensagens/");
  await foto(p, "c09-msg-celular-caixa");
  await p.click('[data-abrir-modal="modal-nova-conversa"]');
  await p.waitForTimeout(500);
  const modal = p.locator("#modal-nova-conversa");
  const contato = modal.locator('select[name="contato"]');
  const ricardo = await contato.locator("option", { hasText: "Ricardo" }).first().getAttribute("value");
  await contato.selectOption(ricardo);
  await modal.locator('input[name="assunto"]').fill(MSG.assunto);
  await modal.locator('textarea[name="texto"]').fill(MSG.texto);
  await foto(p, "c09-msg-celular-nova");
  await modal.locator('input[name="anexo"]').setInputFiles(pdf);
  await p.waitForTimeout(400);
  await foto(p, "c09-msg-celular-anexo");
  await Promise.all([p.waitForURL(/conversa=/), modal.locator('button[type="submit"]').click()]);
  await assentar(p);
  await foto(p, "c09-msg-celular-enviada");
  const conversa = new URL(p.url()).searchParams.get("conversa");
  await p.context().close();

  const prof = await sessao("prof01");
  await ir(prof, "/professor/");
  await foto(prof, "c09-msg-prof-painel");
  const sino = prof.locator("details[data-sino] > summary").first();
  await sino.click();
  await prof.waitForTimeout(600);
  await foto(prof, "c09-msg-prof-sino");
  await sino.click();
  await ir(prof, `/mensagens/?conversa=${conversa}`);
  await foto(prof, "c09-msg-prof-conversa");
  const anexo = await prof.locator('a[href*="/mensagens/anexo/"]').last().getAttribute("href");
  await pdfParaPng(prof, anexo, "c09-msg-pdf");
  await prof.context().close();
});

await bloco("c10", "segurança: login, bloqueio, desbloqueio, auditoria e senha forte", async () => {
  const contexto = await navegador.newContext({ ...DESKTOP, locale: "pt-BR", reducedMotion: "reduce" });
  const login = await contexto.newPage();
  await ir(login, "/entrar/");
  await foto(login, "c10-login");
  // 5 senhas erradas seguidas bloqueiam a matrícula por 15 minutos.
  for (let i = 1; i <= 6; i++) {
    await login.fill('input[name="username"]', "aluno40");
    await login.fill('input[name="password"]', `senha-errada-${i}`);
    await Promise.all([login.waitForLoadState(), login.click('button[type="submit"]')]);
    await assentar(login);
  }
  await foto(login, "c10-login-bloqueado");
  await contexto.close();

  const sec = await sessao("secretaria01");
  await ir(sec, "/secretaria/contas/?busca=aluno40");
  const conta = sec.locator('a:visible:has-text("Gerenciar")').first(); // a busca deixa só o aluno40
  await Promise.all([sec.waitForLoadState(), conta.click()]);
  await assentar(sec);
  await foto(sec, "c10-conta-bloqueada");
  await foto(sec, "c10-conta-bloqueada-pagina", { inteira: true });
  const desbloquear = sec.locator('button:has-text("Desbloquear agora")');
  if (await desbloquear.count()) {
    await Promise.all([sec.waitForLoadState(), desbloquear.click()]);
    await assentar(sec);
    await foto(sec, "c10-conta-desbloqueada");
  } else {
    falhas.push("c10: botão Desbloquear não apareceu (a conta não bloqueou?)");
  }
  await ir(sec, "/secretaria/");
  await foto(sec, "c10-secretaria-auditoria");
  await foto(sec, "c10-secretaria-auditoria-pagina", { inteira: true });
  await sec.context().close();

  const prof = await sessao("prof01");
  await ir(prof, "/conta/senha/");
  await foto(prof, "c10-alterar-senha");
  await prof.context().close();
});

// Cena 11: "Esqueci minha senha" do Matheus, no celular. O e-mail NÃO é enviado: o servidor tem de
// estar com EMAIL_BACKEND de console e a saída do runserver gravada no arquivo de LOG_SERVIDOR; o
// script lê o e-mail de lá (texto e HTML) e fotografa o HTML. Depois da captura a senha do aluno14
// fica trocada para NOVA_SENHA: volte com `user.set_password("aluno14")` no shell do Django.
const LOG_SERVIDOR = process.env.LOG_SERVIDOR;
const NOVA_SENHA = "Estudo!Forte2026";

// Último e-mail "Criar nova senha" impresso pelo backend de console do Django.
function ultimoEmailDeSenha() {
  const log = readFileSync(LOG_SERVIDOR, "utf8").replace(/\r\n/g, "\n");
  // O assunto vem codificado (=?utf-8?q?...Criar_nova_senha?=).
  const inicio = log.lastIndexOf("Criar_nova_senha?=");
  if (inicio < 0) throw new Error("e-mail não encontrado no log do servidor");
  const trecho = log.slice(inicio);
  const link = trecho.match(/http:\/\/\S+\/senha\/redefinir\/\S+\//)?.[0];
  // Parte HTML: entre "Content-Type: text/html" e o fim do bloco MIME seguinte.
  const parteHtml = trecho.split(/Content-Type: text\/html; charset="utf-8"\n/)[1];
  if (!link || !parteHtml) throw new Error("link ou parte HTML do e-mail não encontrados");
  const cabecalho = parteHtml.split("\n\n")[0];
  let corpo = parteHtml.slice(cabecalho.length + 2).split(/\n--=+/)[0];
  if (/quoted-printable/i.test(cabecalho)) {
    corpo = Buffer.from(
      corpo.replace(/=\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))),
      "latin1",
    ).toString("utf8");
  } else if (/base64/i.test(cabecalho)) {
    corpo = Buffer.from(corpo.replace(/\s+/g, ""), "base64").toString("utf8");
  }
  // O base.html dos e-mails tem um comentário {# ... #} de várias linhas, que o Django não
  // reconhece e imprime como texto (defeito do template, avisado à equipe). Fora da captura.
  corpo = corpo.replace(/\{#[\s\S]*?#\}/g, "");
  return { link, html: corpo };
}

await bloco("c11", "esqueci minha senha (Matheus, celular)", async () => {
  if (!LOG_SERVIDOR) throw new Error("defina LOG_SERVIDOR com o arquivo da saída do runserver");
  const contexto = await navegador.newContext({ ...CELULAR, locale: "pt-BR", timezoneId: "America/Sao_Paulo", reducedMotion: "reduce" });
  const p = await contexto.newPage();
  await ir(p, "/entrar/");
  await p.fill('input[name="username"]', "aluno14");
  await foto(p, "c11-celular-login");
  await Promise.all([p.waitForURL(/\/senha\/esqueci\/$/), p.click('a:has-text("Esqueci minha senha")')]);
  await assentar(p);
  await p.fill('input[name="matricula"]', "aluno14");
  await foto(p, "c11-celular-esqueci");
  await Promise.all([p.waitForURL(/\/senha\/esqueci\/confirmar\/$/), p.click('form button[type="submit"]')]);
  await assentar(p);
  await foto(p, "c11-celular-confirmar");
  await Promise.all([p.waitForURL(/\/senha\/enviada\/$/), p.click('form button[type="submit"]')]);
  await assentar(p);
  await foto(p, "c11-celular-enviada");

  // O e-mail, como o leitor de e-mail mostraria o HTML (largura de celular).
  await p.waitForTimeout(1500);
  const { link, html } = ultimoEmailDeSenha();
  const leitor = await contexto.newPage();
  await leitor.setContent(html, { waitUntil: "networkidle" });
  await leitor.waitForTimeout(400);
  await foto(leitor, "c11-email", { inteira: true });
  await leitor.close();

  // Nova senha: a lista de regras marcando ao vivo (metade digitada e completa).
  await ir(p, new URL(link).pathname);
  const campos = p.locator('input[type="password"]');
  await campos.nth(0).pressSequentially("Estudo", { delay: 30 });
  await p.waitForTimeout(300);
  await foto(p, "c11-celular-nova-senha-parcial");
  await campos.nth(0).pressSequentially(NOVA_SENHA.slice(6), { delay: 30 });
  await campos.nth(1).pressSequentially(NOVA_SENHA, { delay: 20 });
  await p.waitForTimeout(300);
  await foto(p, "c11-celular-nova-senha");
  await foto(p, "c11-celular-nova-senha-pagina", { inteira: true });
  await Promise.all([p.waitForURL((url) => !url.pathname.startsWith("/senha/redefinir")), p.click('form button[type="submit"]')]);
  await assentar(p);
  await foto(p, "c11-celular-sucesso");
  await contexto.close();
});

await navegador.close();
servidorPdf?.close();

console.log(`\n${salvas.length} capturas em public/telas/`);
if (falhas.length) {
  console.log(`\n${falhas.length} problema(s):`);
  for (const f of falhas) console.log(`  - ${f}`);
  process.exitCode = 1;
}

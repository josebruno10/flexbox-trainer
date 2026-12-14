// Refaz os prints da tela de entrada (a que não precisa de login): o guia de
// primeiros passos (media/guia/entrar-claro.png e entrar-escuro.png) e o
// manual (docs/imagens/login.png). Sobe o VS Code para navegador com a
// extensão, abre a barra lateral com 320 px de largura e fotografa nos temas
// claro e escuro, em 640x940 (o dobro, para telas de alta resolução).
//
// Os outros prints (barra lateral e aba do gabarito) mostram um desafio, que
// precisa de login, e continuam sendo tirados à mão.
// Uso: npm run prints
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, copyFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const projeto = resolve(import.meta.dirname, "..");
const noWindows = process.platform === "win32";
const LARGURA = 320;
const ALTURA = 470;

function portaLivre() {
  return new Promise((pronto, falhou) => {
    const servidor = createServer();
    servidor.once("error", falhou);
    servidor.listen(0, "127.0.0.1", () => {
      const { port } = servidor.address();
      servidor.close(() => pronto(port));
    });
  });
}

// Sobe o vscode-test-web e espera ele dizer que está ouvindo.
function subirServidor(porta, pastaDeTrabalho) {
  // O servidor roda direto no Node, sem o npx no meio: assim o kill do fim
  // encerra o servidor e não só o intermediário.
  const processo = spawn(
    process.execPath,
    [
      join(projeto, "node_modules", "@vscode", "test-web", "out", "server", "index.js"),
      "--browserType=none",
      `--port=${porta}`,
      `--extensionDevelopmentPath=${projeto}`,
      pastaDeTrabalho,
    ],
    { cwd: projeto },
  );
  const pronto = new Promise((resolver, rejeitar) => {
    let saida = "";
    const limite = setTimeout(
      () => rejeitar(new Error(`o servidor não abriu em 2 minutos:\n${saida}`)),
      120_000,
    );
    const ouvir = (trecho) => {
      saida += trecho;
      if (saida.includes("Listening on")) {
        clearTimeout(limite);
        resolver();
      }
    };
    processo.stdout.on("data", ouvir);
    processo.stderr.on("data", ouvir);
    processo.on("close", () =>
      rejeitar(new Error(`o servidor parou antes de abrir:\n${saida}`)),
    );
  });
  return { processo, pronto };
}

const temporaria = mkdtempSync(join(tmpdir(), "flexbox-prints-"));
let servidor;
let navegador;
try {
  console.log("Compilando a extensão…");
  const compilacao = spawnSync("npm", ["run", "compile-web"], {
    cwd: projeto,
    shell: noWindows,
    encoding: "utf8",
  });
  if (compilacao.status !== 0) {
    throw new Error(`a compilação falhou:\n${compilacao.stdout}${compilacao.stderr}`);
  }

  const porta = await portaLivre();
  console.log(`Subindo o VS Code para navegador na porta ${porta}…`);
  servidor = subirServidor(porta, temporaria);
  await servidor.pronto;

  console.log("Abrindo o navegador…");
  navegador = await chromium.launch();
  const pagina = await navegador.newPage({
    viewport: { width: 1100, height: 800 },
    deviceScaleFactor: 2,
  });
  await pagina.goto(`http://localhost:${porta}/`);
  await pagina.waitForSelector(".monaco-workbench", { timeout: 90_000 });
  await pagina.waitForTimeout(6000);

  const paleta = async (comando, espera) => {
    await pagina.keyboard.press("F1");
    await pagina.waitForTimeout(600);
    await pagina.keyboard.type(comando);
    await pagina.waitForTimeout(1500);
    await pagina.keyboard.press("Enter");
    await pagina.waitForTimeout(espera);
  };

  await paleta("View: Show FlexBox Trainer", 5000);

  // Alarga a barra lateral até o conteúdo ter a largura dos prints.
  const divisoria = await pagina.locator(".monaco-sash.vertical").nth(1).boundingBox();
  const atual = (await pagina.locator("iframe.webview").first().boundingBox()).width;
  await pagina.mouse.move(divisoria.x + 2, 300);
  await pagina.mouse.down();
  await pagina.mouse.move(divisoria.x + 2 + (LARGURA - atual), 300, { steps: 8 });
  await pagina.mouse.up();
  await pagina.waitForTimeout(1000);

  const fotografar = async (arquivo) => {
    await pagina.waitForTimeout(4000);
    const caixa = await pagina.locator("iframe.webview").first().boundingBox();
    if (Math.round(caixa.width) !== LARGURA) {
      throw new Error(`a barra lateral tem ${caixa.width}px, não ${LARGURA}px`);
    }
    const destino = join(temporaria, arquivo);
    await pagina.screenshot({
      path: destino,
      clip: { x: caixa.x, y: caixa.y, width: LARGURA, height: ALTURA },
    });
    return destino;
  };

  // O VS Code abre no tema claro; o comando alterna para o escuro.
  const claro = await fotografar("entrar-claro.png");
  await paleta("Preferences: Toggle between Light/Dark Themes", 3500);
  const escuro = await fotografar("entrar-escuro.png");

  copyFileSync(claro, join(projeto, "media", "guia", "entrar-claro.png"));
  copyFileSync(escuro, join(projeto, "media", "guia", "entrar-escuro.png"));
  copyFileSync(escuro, join(projeto, "docs", "imagens", "login.png"));
  console.log("Prints atualizados: media/guia/entrar-*.png e docs/imagens/login.png");
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
} finally {
  await navegador?.close();
  servidor?.processo.kill();
  rmSync(temporaria, { recursive: true, force: true });
}

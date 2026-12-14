import * as vscode from "vscode";
import { lerTemaCores, NomeTema } from "./temas";
import { CREDITOS } from "./comum";
import { ESTILOS_ENTRADA } from "./estilos/entrada";
import { estilosBase } from "./estilos/base";

// A marca do Google, como no botão oficial de login.
const ICONE_GOOGLE = `<svg viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.7-1.57 2.69-3.87 2.69-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.91-2.26c-.8.54-1.84.86-3.05.86-2.34 0-4.33-1.58-5.04-3.71H.96v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.96 10.71A5.41 5.41 0 0 1 3.68 9c0-.59.1-1.17.28-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.04l3-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.58A8.65 8.65 0 0 0 9 0 9 9 0 0 0 .96 4.96l3 2.33C4.67 5.16 6.66 3.58 9 3.58z"/></svg>`;

// A tela de entrada, antes do login.
export function obterHtmlAutenticacao(
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
  tema: NomeTema = lerTemaCores(),
): string {
  const scriptUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, "dist", "web", "webview", "loginPage.js"),
  );

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} data:; font-src ${webview.cspSource}; style-src 'unsafe-inline'; script-src ${webview.cspSource};">
  <title>FlexBox Trainer - Autenticação</title>
  <style>${estilosBase(webview, extensionUri, tema)}${ESTILOS_ENTRADA}
  </style>
</head>
<body>
  <div class="faixa" aria-hidden="true"></div>
  <main class="entrada">
    <p class="rotulo surge" style="--ordem: 0"><span class="numero">00</span> / Entrar</p>
    <h1 class="surge" style="--ordem: 1">FlexBox <span>Trainer</span></h1>
    <p class="descricao surge" style="--ordem: 2">Extensão para treinamento de recriação de layouts em HTML e CSS.</p>
    <div class="status" id="statusAutenticacao" role="status" hidden></div>
    <div class="acoes surge" style="--ordem: 3">
      <button id="botaoGoogle" class="provedor"><span class="marca">${ICONE_GOOGLE}</span>Entrar com Google</button>
      <button id="botaoSair" class="discreto" hidden>Desconectar</button>
    </div>
  </main>
  <p class="creditos">${CREDITOS}</p>
  <script src="${scriptUri}"></script>
</body>
</html>`;
}

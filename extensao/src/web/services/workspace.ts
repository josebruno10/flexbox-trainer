import * as os from "os";
import * as vscode from "vscode";
import { ResumoWorkspace } from "../types";
import { registrarGravacaoPropria } from "./alteracoesExternas";

// estado inicial usado antes de localizar arquivos reais.
export function criarResumoWorkspaceVazio(): ResumoWorkspace {
  return {
    caminhoHtml: "index.html",
    caminhoCss: "style.css",
    textoHtml: "",
    textoCss: "",
    htmlPreview: montarDocumentoPreview("", ""),
    temArquivoHtml: false,
    temArquivoCss: false,
    temPasta: false,
    podeCriarPasta: false,
  };
}

const NOME_DA_PASTA_DE_TREINO = "FlexBox Trainer";

/**
 * A pasta que a extensão cria quando não há nenhuma aberta: a da configuração
 * `flexboxTrainer.pastaDeTreino` ou, sem ela, "FlexBox Trainer" na pasta
 * pessoal. Só no desktop; no navegador não há disco local.
 */
export function pastaDeTreinoPadrao(
  pastaPessoal?: string,
  interfaceDoVsCode: vscode.UIKind = vscode.env.uiKind,
  configurada: string | undefined = vscode.workspace
    .getConfiguration("flexboxTrainer")
    .get<string>("pastaDeTreino"),
): vscode.Uri | undefined {
  if (interfaceDoVsCode !== vscode.UIKind.Desktop) {
    return undefined;
  }
  // O os só existe no desktop: no navegador, o pacote o deixa vazio.
  const casa = pastaPessoal ?? os.homedir();
  const escolhida = configurada?.trim();
  if (escolhida) {
    // "~" e "~/pasta" valem como na linha de comando.
    const caminho = /^~(?=$|[\\/])/.test(escolhida)
      ? casa + escolhida.slice(1)
      : escolhida;
    return vscode.Uri.file(caminho);
  }
  return casa
    ? vscode.Uri.joinPath(vscode.Uri.file(casa), NOME_DA_PASTA_DE_TREINO)
    : undefined;
}

/** A pasta "FlexBox Trainer" dentro de uma pasta que o aluno escolheu. */
export function pastaDeTreinoEm(pastaEscolhida: vscode.Uri): vscode.Uri {
  return vscode.Uri.joinPath(pastaEscolhida, NOME_DA_PASTA_DE_TREINO);
}

// lê os dois arquivos padrão de treino da workspace.
export async function lerResumoWorkspace(): Promise<ResumoWorkspace> {
  const documentoHtml = await lerDocumentoDeTreino("index.html");
  const documentoCss = await lerDocumentoDeTreino("style.css");

  const textoHtml = documentoHtml?.getText() ?? "";
  const textoCss = documentoCss?.getText() ?? "";

  return {
    caminhoHtml: documentoHtml?.uri.fsPath ?? "index.html",
    caminhoCss: documentoCss?.uri.fsPath ?? "style.css",
    textoHtml,
    textoCss,
    htmlPreview: montarDocumentoPreview(textoHtml, textoCss),
    temArquivoHtml: Boolean(documentoHtml),
    temArquivoCss: Boolean(documentoCss),
    temPasta: (vscode.workspace.workspaceFolders?.length ?? 0) > 0,
    podeCriarPasta: pastaDeTreinoPadrao() !== undefined,
  };
}

// substitui o conteúdo dos arquivos de treino e salva; sem eles, cria na raiz.
export type ResultadoCriacao =
  | { status: "sem-pasta" }
  | { status: "ja-existiam" }
  | { status: "criados"; arquivos: vscode.Uri[] };

// A base dos arquivos de treino: o HTML mínimo e o reset do CSS, sem pistas
// do desafio. É com ela que cada desafio começa.
export function modeloHtml(): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <link rel="stylesheet" href="style.css">
</head>
<body>
</body>
</html>
`;
}

export function modeloCss(): string {
  return `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}
`;
}

/**
 * Se os arquivos têm algo além da base (o que o aluno escreveu). Comentários
 * e espaços não contam, então a base de qualquer tamanho de gabarito vale.
 * A formatação também não: com o formatar ao salvar ligado (o Prettier ou o
 * formatador do VS Code), a base que a extensão grava volta como
 * `<meta charset="UTF-8" />` e `<body></body>`, e o aviso de apagar o que o
 * aluno escreveu apareceria a cada desafio novo, sem nada escrito.
 */
export function temTrabalhoDoAluno(resumo: ResumoWorkspace): boolean {
  const htmlMudou =
    resumo.temArquivoHtml &&
    semFormatacao(resumo.textoHtml) !== "" &&
    semFormatacao(resumo.textoHtml) !== semFormatacao(modeloHtml());
  const cssMudou =
    resumo.temArquivoCss &&
    semFormatacao(resumo.textoCss) !== "" &&
    semFormatacao(resumo.textoCss) !== semFormatacao(modeloCss());
  return htmlMudou || cssMudou;
}

// O texto sem o que um formatador muda: comentários, espaços, a barra das
// tags vazias (`<meta />`), o tipo de aspas, maiúsculas e o último `;` de
// cada regra do CSS.
function semFormatacao(texto: string): string {
  return texto
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, "")
    .replace(/\/>/g, ">")
    .replace(/'/g, '"')
    .replace(/;}/g, "}")
    .toLowerCase();
}

/** Volta index.html e style.css à base, para o desafio novo começar do zero. */
export async function limparArquivosDeTreino(): Promise<void> {
  await escreverArquivosDeTreino(modeloHtml(), modeloCss());
}

/**
 * Cria na raiz da pasta aberta o index.html e o style.css que faltarem, com
 * a base mínima. Nunca sobrescreve um arquivo.
 */
export async function criarArquivosDeTreino(): Promise<ResultadoCriacao> {
  const raiz = vscode.workspace.workspaceFolders?.[0]?.uri;

  if (!raiz) {
    return { status: "sem-pasta" };
  }

  const criados = await gravarArquivosQueFaltam(raiz, true);

  return criados.length > 0
    ? { status: "criados", arquivos: criados }
    : { status: "ja-existiam" };
}

/**
 * Cria a pasta de treino (e a pasta pessoal, se faltar) com o index.html e o
 * style.css que faltarem. Nunca sobrescreve um arquivo.
 */
export async function criarPastaDeTreino(
  pasta: vscode.Uri,
): Promise<vscode.Uri[]> {
  await vscode.workspace.fs.createDirectory(pasta);
  return gravarArquivosQueFaltam(pasta, false);
}

// Grava na raiz o index.html e o style.css que não existem. Com `procurar`, a
// busca da workspace também vale (uma cópia aninhada conta como existente).
async function gravarArquivosQueFaltam(
  raiz: vscode.Uri,
  procurar: boolean,
): Promise<vscode.Uri[]> {
  const arquivos = [
    ["index.html", modeloHtml()],
    ["style.css", modeloCss()],
  ] as const;
  const criados: vscode.Uri[] = [];

  for (const [nomeArquivo, conteudo] of arquivos) {
    const destino = vscode.Uri.joinPath(raiz, nomeArquivo);

    // A busca ignora pastas de build; o disco confirma antes de gravar.
    if (
      (procurar && (await lerDocumentoDeTreino(nomeArquivo))) ||
      (await existe(destino))
    ) {
      continue;
    }

    registrarGravacaoPropria(destino, conteudo);
    await vscode.workspace.fs.writeFile(
      destino,
      new TextEncoder().encode(conteudo),
    );
    criados.push(destino);
  }

  return criados;
}

async function existe(uri: vscode.Uri): Promise<boolean> {
  try {
    await vscode.workspace.fs.stat(uri);
    return true;
  } catch {
    return false;
  }
}

export async function escreverArquivosDeTreino(
  html: string,
  css: string,
): Promise<void> {
  const arquivos = [
    ["index.html", html],
    ["style.css", css],
  ] as const;

  for (const [nomeArquivo, conteudo] of arquivos) {
    const documento = await lerDocumentoDeTreino(nomeArquivo);

    if (documento) {
      const edicao = new vscode.WorkspaceEdit();
      edicao.replace(
        documento.uri,
        new vscode.Range(
          documento.positionAt(0),
          documento.positionAt(documento.getText().length),
        ),
        conteudo,
      );
      await vscode.workspace.applyEdit(edicao);
      await documento.save();
      continue;
    }

    const raiz = vscode.workspace.workspaceFolders?.[0]?.uri;

    if (!raiz) {
      throw new Error(
        "Abra uma pasta no VS Code para gravar index.html e style.css.",
      );
    }

    const destino = vscode.Uri.joinPath(raiz, nomeArquivo);
    registrarGravacaoPropria(destino, conteudo);
    await vscode.workspace.fs.writeFile(
      destino,
      new TextEncoder().encode(conteudo),
    );
  }
}

// define se o documento salvo é relevante para atualizar a sidebar.
export function ehDocumentoDeTreino(document: vscode.TextDocument): boolean {
  return (
    ehArquivoDeTreino(document, "index.html") ||
    ehArquivoDeTreino(document, "style.css")
  );
}

// tenta achar primeiro entre os documentos abertos, depois no disco.
async function lerDocumentoDeTreino(
  nomeArquivo: "index.html" | "style.css",
): Promise<vscode.TextDocument | undefined> {
  const documentoAberto = vscode.workspace.textDocuments.find((document) =>
    ehArquivoDeTreino(document, nomeArquivo),
  );

  if (documentoAberto) {
    return documentoAberto;
  }

  // Pastas de build e de teste contêm index.html internos do VS Code; sem
  // excluí-las, o preview pode capturar um arquivo que não é do aluno.
  const IGNORAR =
    "**/{node_modules,.vscode-test-web,.git,dist,out,build}/**";

  // A raiz da workspace tem prioridade sobre qualquer cópia aninhada.
  const naRaiz = await vscode.workspace.findFiles(nomeArquivo, IGNORAR, 1);

  if (naRaiz.length > 0) {
    return vscode.workspace.openTextDocument(naRaiz[0]);
  }

  const arquivosEncontrados = await vscode.workspace.findFiles(
    `**/${nomeArquivo}`,
    IGNORAR,
    1,
  );

  if (arquivosEncontrados.length === 0) {
    return undefined;
  }

  return vscode.workspace.openTextDocument(arquivosEncontrados[0]);
}

// normaliza caminho para comparar com o nome esperado.
function ehArquivoDeTreino(
  document: vscode.TextDocument,
  nomeArquivo: "index.html" | "style.css",
): boolean {
  const caminhoNormalizado = document.uri.fsPath
    .replace(/\\/g, "/")
    .toLowerCase();

  return caminhoNormalizado.endsWith(`/${nomeArquivo}`);
}

// monta html final para exibir preview do aluno no iframe.
function montarDocumentoPreview(textoHtml: string, textoCss: string): string {
  if (!textoHtml.trim() && !textoCss.trim()) {
    return `<!doctype html>
<html lang="pt-BR">
<body style="margin:0; display:grid; place-items:center; height:100vh; font-family:'JetBrains Mono', monospace; color:#52606d; background:#fff;">
  Sem index.html e style.css.
</body>
</html>`;
  }

  const htmlSanitizado =
    textoHtml.trim() || '<div class="empty">Sem HTML detectado</div>';
  const tagEstilo = `<style>html, body { width: 100%; height: 100%; margin: 0; } ${textoCss}</style>`;

  if (htmlSanitizado.toLowerCase().includes("<html")) {
    if (htmlSanitizado.toLowerCase().includes("</head>")) {
      return htmlSanitizado.replace("</head>", `${tagEstilo}</head>`);
    }

    if (htmlSanitizado.toLowerCase().includes("<body")) {
      return htmlSanitizado.replace("<body", `<body>${tagEstilo}`);
    }

    return htmlSanitizado;
  }

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${tagEstilo}
</head>
<body>
  ${htmlSanitizado}
</body>
</html>`;
}

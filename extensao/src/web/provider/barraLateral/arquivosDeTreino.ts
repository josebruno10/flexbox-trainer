import * as vscode from "vscode";
import {
  criarArquivosDeTreino,
  criarPastaDeTreino,
  pastaDeTreinoEm,
  pastaDeTreinoPadrao,
} from "../../services/workspace";

const ABRIR_PASTA = "Abrir pasta";
const CRIAR_PASTA = "Criar pasta de treino";
// Depois de criar a pasta, o VS Code reabre a janela nela e a extensão
// recomeça: este registro diz que, ao voltar, é para abrir os arquivos.
const CHAVE_ABRIR_ARQUIVOS = "flexboxTrainer.abrirArquivosDaPastaDeTreino";
const LIMPAR_E_GERAR = "Limpar e gerar";

/** Pergunta antes de apagar o que o aluno escreveu para o desafio novo. */
export async function confirmarLimpeza(): Promise<boolean> {
  const escolha = await vscode.window.showWarningMessage(
    "Gerar um desafio novo apaga o que você escreveu em index.html e style.css.",
    {
      modal: true,
      detail:
        "Como no torneio, cada desafio começa do zero: ficam só o HTML " +
        "básico e o reset do CSS (box-sizing, margin e padding). Assim o " +
        "tempo conta o desafio inteiro. O que você escreveu fica numa cópia " +
        "de segurança: FlexBox Trainer: Restaurar Cópia de Segurança.",
    },
    LIMPAR_E_GERAR,
  );
  return escolha === LIMPAR_E_GERAR;
}

/**
 * Sem nenhuma pasta aberta, cria a pasta de treino (~/FlexBox Trainer, com o
 * index.html e o style.css) e a abre na mesma janela. Os arquivos abrem
 * quando a extensão volta (abrirArquivosDaPastaDeTreino). No navegador, que
 * não tem disco local, oferece escolher uma pasta. Devolve se a pasta foi
 * criada.
 */
export async function criarPastaDeTreinoEAbrir(
  registro: vscode.Memento,
  pastaEscolhida?: vscode.Uri,
): Promise<boolean> {
  const pasta = pastaEscolhida ?? pastaDeTreinoPadrao();
  if (!pasta) {
    await vscode.commands.executeCommand("workbench.action.files.openFolder");
    return false;
  }

  try {
    await criarPastaDeTreino(pasta);
  } catch (erro) {
    void vscode.window.showErrorMessage(
      `Não foi possível criar a pasta ${pasta.fsPath}: ${
        erro instanceof Error ? erro.message : "erro desconhecido"
      }`,
    );
    return false;
  }

  await registro.update(CHAVE_ABRIR_ARQUIVOS, pasta.toString());
  await vscode.commands.executeCommand("vscode.openFolder", pasta, {
    forceReuseWindow: true,
  });
  return true;
}

/**
 * Pergunta onde criar a pasta de treino (a pasta escolhida ganha dentro dela
 * uma "FlexBox Trainer") e a cria e abre. Devolve se criou.
 */
export async function escolherECriarPastaDeTreino(
  registro: vscode.Memento,
): Promise<boolean> {
  const escolhida = await vscode.window.showOpenDialog({
    canSelectFolders: true,
    canSelectFiles: false,
    canSelectMany: false,
    openLabel: "Criar aqui",
    title: "Onde criar a pasta FlexBox Trainer?",
  });
  if (!escolhida?.[0]) {
    return false;
  }
  return criarPastaDeTreinoEAbrir(registro, pastaDeTreinoEm(escolhida[0]));
}

/**
 * Na volta da janela aberta pela pasta de treino, mostra a barra lateral e
 * os arquivos. Não faz nada em outra pasta. Devolve se abriu.
 */
export async function abrirArquivosDaPastaDeTreino(
  registro: vscode.Memento,
): Promise<boolean> {
  const esperada = registro.get<string>(CHAVE_ABRIR_ARQUIVOS);
  const aberta = vscode.workspace.workspaceFolders?.[0]?.uri;
  if (!esperada || aberta?.toString() !== esperada) {
    return false;
  }

  await registro.update(CHAVE_ABRIR_ARQUIVOS, undefined);
  await vscode.commands.executeCommand("workbench.view.extension.flexboxTrainer");
  await abrirEmAbas([
    vscode.Uri.joinPath(aberta, "index.html"),
    vscode.Uri.joinPath(aberta, "style.css"),
  ]);
  return true;
}

// O index.html fica em primeiro plano, com o style.css na aba ao lado.
async function abrirEmAbas(arquivos: vscode.Uri[]): Promise<void> {
  const ordenados = [...arquivos].sort((a, b) =>
    a.path.endsWith("index.html") ? 1 : b.path.endsWith("index.html") ? -1 : 0,
  );
  for (const arquivo of ordenados) {
    await vscode.window.showTextDocument(arquivo, { preview: false });
  }
}

/**
 * Cria na pasta aberta o index.html e o style.css que faltarem, abre os
 * criados e avisa o que aconteceu. Sem pasta aberta, oferece criar a pasta de
 * treino (`criarPasta`, só no desktop). Devolve se criou algum arquivo.
 */
export async function criarArquivosComAviso(
  avisarSeExistirem: boolean,
  criarPasta?: () => Promise<boolean>,
): Promise<boolean> {
  const resultado = await criarArquivosDeTreino();

  if (resultado.status === "sem-pasta") {
    // Não espera a resposta: a notificação pode ficar aberta.
    const podeCriarPasta = criarPasta !== undefined;
    void vscode.window
      .showInformationMessage(
        podeCriarPasta
          ? "Nenhuma pasta aberta. Crie a pasta de treino, com index.html e style.css, ou abra uma pasta."
          : "Abra uma pasta para criar index.html e style.css.",
        ...(podeCriarPasta ? [CRIAR_PASTA, ABRIR_PASTA] : [ABRIR_PASTA]),
      )
      .then((escolha) => {
        if (escolha === CRIAR_PASTA) {
          void criarPasta?.();
        } else if (escolha === ABRIR_PASTA) {
          void vscode.commands.executeCommand("workbench.action.files.openFolder");
        }
      });
    return false;
  }

  if (resultado.status === "ja-existiam") {
    if (avisarSeExistirem) {
      void vscode.window.showInformationMessage(
        "index.html e style.css já existem nesta pasta.",
      );
    }
    return false;
  }

  await abrirEmAbas(resultado.arquivos);
  const nomes = resultado.arquivos.map((arquivo) => arquivo.path.split("/").pop());
  void vscode.window.showInformationMessage(
    `${nomes.join(" e ")} ${nomes.length === 1 ? "criado" : "criados"}.`,
  );
  return true;
}

import * as vscode from "vscode";

// Quem atualiza a extensão é o VS Code, pela loja. Aqui, ela só conta ao aluno
// que foi atualizada, com o link do que mudou.
const REPOSITORIO = "josebruno10/flexbox-trainer";
const CHAVE_VERSAO_ABERTA = "flexboxTrainer.versaoAberta";
const O_QUE_MUDOU = "O que mudou";

/** "0.10.0" é mais nova que "0.9.2"; partes que faltam valem zero. */
export function ehMaisNova(candidata: string, atual: string): boolean {
  const partes = (versao: string) =>
    versao.split(".").map((parte) => Number.parseInt(parte, 10) || 0);
  const [nova, instalada] = [partes(candidata), partes(atual)];
  const tamanho = Math.max(nova.length, instalada.length);
  for (let indice = 0; indice < tamanho; indice++) {
    const diferenca = (nova[indice] ?? 0) - (instalada[indice] ?? 0);
    if (diferenca !== 0) {
      return diferenca > 0;
    }
  }
  return false;
}

/**
 * Na primeira vez que uma versão nova abre, avisa que a extensão foi
 * atualizada, com o link das novidades. Numa instalação nova não avisa: o
 * guia de primeiros passos já se apresenta. `jaUsava` diz se a extensão já
 * rodou antes, para reconhecer quem atualiza da 0.4.0, que não guardava a
 * versão.
 */
export async function avisarAtualizacao(
  armazenamento: vscode.Memento,
  versaoAtual: string,
  jaUsava: boolean,
): Promise<void> {
  const anterior = armazenamento.get<string>(CHAVE_VERSAO_ABERTA);
  if (anterior === versaoAtual) {
    return;
  }
  await armazenamento.update(CHAVE_VERSAO_ABERTA, versaoAtual);
  if (anterior ? !ehMaisNova(versaoAtual, anterior) : !jaUsava) {
    return;
  }

  const escolha = await vscode.window.showInformationMessage(
    `O FlexBox Trainer foi atualizado para a versão ${versaoAtual}.`,
    O_QUE_MUDOU,
  );
  if (escolha === O_QUE_MUDOU) {
    await vscode.env.openExternal(
      vscode.Uri.parse(
        `https://github.com/${REPOSITORIO}/releases/tag/v${versaoAtual}`,
      ),
    );
  }
}

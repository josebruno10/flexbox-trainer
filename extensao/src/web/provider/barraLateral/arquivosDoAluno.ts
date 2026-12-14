import * as vscode from "vscode";
import { ConteudoDoAluno } from "../../services/servidor/conteudo";
import {
  criarArquivosComAviso,
  criarPastaDeTreinoEAbrir,
  escolherECriarPastaDeTreino,
} from "./arquivosDeTreino";
import { ResumoWorkspace } from "../../types";
import {
  escreverArquivosDeTreino,
  lerResumoWorkspace,
  limparArquivosDeTreino,
  pastaDeTreinoPadrao,
} from "../../services/workspace";

/**
 * O index.html e o style.css do aluno: lê, limpa, escreve e cria, com a pasta
 * de treino quando não há pasta aberta. Depois de criar arquivos, pede a
 * atualização da página do aluno na barra lateral.
 */
export class ArquivosDoAluno {
  public constructor(
    // O mesmo armazenamento global da extensão: lembra de abrir os arquivos
    // quando a janela volta da pasta de treino.
    private readonly registro: vscode.Memento,
    private readonly aoCriarArquivos: () => Promise<void>,
  ) {}

  public ler(): Promise<ResumoWorkspace> {
    return lerResumoWorkspace();
  }

  public limpar(): Promise<void> {
    return limparArquivosDeTreino();
  }

  public escrever(conteudo: ConteudoDoAluno): Promise<void> {
    return escreverArquivosDeTreino(conteudo.html, conteudo.css);
  }

  /** Cria os arquivos de treino que faltarem e avisa o que aconteceu. */
  public async criar(avisarSeExistirem = true): Promise<void> {
    const criados = await criarArquivosComAviso(
      avisarSeExistirem,
      pastaDeTreinoPadrao() ? () => this.criarPasta() : undefined,
    );
    if (criados) {
      await this.aoCriarArquivos();
    }
  }

  /** Sem pasta aberta, cria a pasta de treino com os arquivos e a abre. */
  public criarPasta(): Promise<boolean> {
    return criarPastaDeTreinoEAbrir(this.registro);
  }

  /** Pergunta onde criar a pasta de treino e a cria e abre ali. */
  public escolherPasta(): Promise<boolean> {
    return escolherECriarPastaDeTreino(this.registro);
  }

  /** Numa pasta nova, cria o que faltar sem avisar que já existia. */
  public async criarSeFaltarem(): Promise<void> {
    const resumo = await this.ler();
    if (!resumo.temArquivoHtml || !resumo.temArquivoCss) {
      await this.criar(false);
    }
  }
}

import type * as vscode from "vscode";
import {
  ConfiguracaoServidor,
  ResultadoAvaliacao,
  TentativaPayload,
} from "../types";
import { corrigirFormas } from "./servidor/correcao";
import { dataUrlParaPng, enviarGabaritoDeTreino } from "./servidor/gabaritos";
import { ErroHttp } from "./http";
import { log } from "./logger";

// Gabarito que esta instalação criou no evento de treino e o desafio que ele
// representa agora.
type GabaritoRegistrado = {
  cod: number;
  challengeId: string;
};

export async function avaliarTentativa(
  tentativa: TentativaPayload,
  configuracao: ConfiguracaoServidor,
  registro: vscode.Memento,
  // Etapas que demoram, para a barra lateral mostrar o andamento.
  aoProgredir: (mensagem: string) => void = () => undefined,
  // Pergunta se pode substituir um gabarito do evento de treino que esta
  // instalação não criou (veja enviarGabaritoDeTreino).
  confirmarSubstituicao?: () => Promise<boolean>,
): Promise<ResultadoAvaliacao> {
  if (!configuracao.apiBaseUrl) {
    return falha(
      "config-missing",
      "Configure a URL base da API para verificar a tentativa.",
    );
  }

  if (!configuracao.apiToken) {
    return falha(
      "authentication-error",
      "Faça login antes de verificar a tentativa.",
    );
  }

  if (!configuracao.eventoTreino) {
    return falha(
      "config-missing",
      'Crie sua dinâmica de treino com o comando "FlexBox Trainer: Criar ' +
        'Dinâmica de Treino" (ou preencha flexboxTrainer.eventoTreino). A ' +
        "extensão cadastra a imagem de cada desafio nela e nunca usa o " +
        "evento da competição.",
    );
  }

  if (tentativa.formas.length === 0) {
    return falha(
      "sem-formas",
      "Nenhum elemento com cor de fundo foi encontrado na sua página. " +
        "Use background-color nos elementos que recriam o desafio.",
    );
  }

  const { gabarito } = tentativa;
  // O servidor não distingue 1000x600 de 600x1000 (veja enviarGabaritoDeTreino):
  // os dois tamanhos são o mesmo gabarito do evento de treino, substituído a
  // cada desafio. Com o tamanho livre, o aluno pode treinar os dois.
  const [menor, maior] = [gabarito.width, gabarito.height].sort((a, b) => a - b);
  const chave =
    `flexboxTrainer.gabaritoTreino|${configuracao.apiBaseUrl}|` +
    `${configuracao.eventoTreino}|${menor}x${maior}`;
  const registrado = registro.get<GabaritoRegistrado>(chave);

  try {
    let cod =
      registrado?.challengeId === tentativa.challengeId
        ? registrado.cod
        : undefined;

    if (cod === undefined) {
      aoProgredir(
        "Enviando o gabarito…",
      );
      try {
        cod = await enviarGabaritoDeTreino(
          configuracao,
          dataUrlParaPng(gabarito.imagemDataUrl),
          gabarito.width,
          gabarito.height,
          registrado?.cod,
          confirmarSubstituicao &&
            (() => {
              aoProgredir("Esperando a sua confirmação…");
              return confirmarSubstituicao();
            }),
        );
      } catch (error) {
        if (error instanceof ErroHttp) {
          throw error;
        }

        return falha(
          "gabarito-error",
          error instanceof Error ? error.message : "Falha ao enviar o gabarito.",
        );
      }

      await registro.update(chave, {
        cod,
        challengeId: tentativa.challengeId,
      } satisfies GabaritoRegistrado);
    }

    aoProgredir("Corrigindo no servidor…");
    return await corrigirFormas(
      configuracao,
      cod,
      gabarito.width,
      gabarito.height,
      tentativa.formas,
    );
  } catch (error) {
    log.error("A verificação falhou no servidor", error);
    const message =
      error instanceof Error ? error.message : "Erro desconhecido";
    return {
      precision: 0,
      score: 0,
      source:
        error instanceof ErroHttp &&
        (error.status === 401 || error.status === 403)
          ? "authentication-error"
          : "api-error",
      error: message,
      httpStatus:
        error instanceof ErroHttp ? error.status : undefined,
    };
  }
}

function falha(
  source: ResultadoAvaliacao["source"],
  error: string,
): ResultadoAvaliacao {
  return { precision: 0, score: 0, source, error };
}

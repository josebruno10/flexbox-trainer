import { ehFormato, ehTamanhoLivre } from "../../formatos";
import { ehNivel } from "../../niveis";
import { normalizarCodigo } from "../../services/codigoDesafio";
import {
  Desafio,
  FormaMedida,
  Formato,
  GabaritoGerado,
  MensagemRecebidaBarraLateral,
  Nivel,
  Tamanho,
} from "../../types";
import { sanitizarFormas } from "./formas";

// Um código, uma cor ou uma medida cabem folgados.
const TAMANHO_MAXIMO_COPIADO = 64;

/** O que a barra lateral pode pedir à extensão. */
export type ControladorDaBarra = {
  autenticado(): boolean;
  desafioAtual(): Desafio | undefined;
  aoCarregar(): void;
  abrirLogin(): void;
  entrarCom(provedor: "github" | "microsoft"): void;
  entrarComGoogle(): void;
  revalidarSessao(): void;
  sair(): void;
  receberGabarito(gabarito: GabaritoGerado): void;
  novoDesafio(): void;
  definirNivel(nivel: Nivel): void;
  definirFormato(formato: Formato): void;
  definirTamanhoLivre(tamanho: Tamanho): void;
  abrirPorCodigo(): void;
  refazer(codigo?: string): void;
  verHistorico(): void;
  verAtalhos(): void;
  copiarCodigo(): void;
  copiar(texto: string): void;
  // Com o código, puxa aquele desafio; sem, pergunta qual.
  puxarProgresso(codigo?: string): void;
  // Guarda o desafio atual no servidor, depois de o aluno confirmar.
  guardarDesafio(): void;
  abrirPainelGabarito(): void;
  verExtensoesIa(): void;
  criarArquivos(): void;
  encerrarDesafio(): void;
  atualizarPreview(): void;
  verificar(challengeId: string, formas: FormaMedida[], verificacaoId?: number): void;
};

/**
 * Leva cada mensagem da barra lateral à ação certa. Sem sessão, só valem as
 * do login e a do gabarito desenhado.
 */
export function rotearMensagem(
  mensagem: MensagemRecebidaBarraLateral,
  barra: ControladorDaBarra,
): void {
  switch (mensagem.type) {
    case "pronto":
      barra.aoCarregar();
      return;
    case "abrirLogin":
      barra.abrirLogin();
      return;
    case "loginGitHub":
      barra.entrarCom("github");
      return;
    case "loginMicrosoft":
      barra.entrarCom("microsoft");
      return;
    case "loginGoogle":
      barra.entrarComGoogle();
      return;
    case "revalidarSessao":
      barra.revalidarSessao();
      return;
    case "logout":
      barra.sair();
      return;
    case "gabaritoGerado":
      receberGabarito(mensagem, barra);
      return;
  }

  if (!barra.autenticado()) {
    return;
  }

  switch (mensagem.type) {
    case "novoDesafio":
      barra.novoDesafio();
      return;
    case "definirNivel":
      if (ehNivel(mensagem.nivel)) {
        barra.definirNivel(mensagem.nivel);
      }
      return;
    case "definirFormato":
      if (ehFormato(mensagem.formato)) {
        barra.definirFormato(mensagem.formato);
      }
      return;
    case "definirTamanhoLivre": {
      const tamanho = { largura: mensagem.largura, altura: mensagem.altura };
      if (ehTamanhoLivre(tamanho)) {
        barra.definirTamanhoLivre(tamanho);
      }
      return;
    }
    case "abrirPorCodigo":
      barra.abrirPorCodigo();
      return;
    case "refazer":
      barra.refazer(typeof mensagem.codigo === "string" ? mensagem.codigo : undefined);
      return;
    case "verHistorico":
      barra.verHistorico();
      return;
    case "verAtalhos":
      barra.verAtalhos();
      return;
    case "copiarCodigo":
      barra.copiarCodigo();
      return;
    case "copiar":
      // Só o que a barra mostra: um código, uma cor ou uma medida.
      if (
        typeof mensagem.texto === "string" &&
        mensagem.texto.length > 0 &&
        mensagem.texto.length <= TAMANHO_MAXIMO_COPIADO
      ) {
        barra.copiar(mensagem.texto);
      }
      return;
    case "puxarProgresso":
      if (mensagem.codigo === undefined) {
        barra.puxarProgresso();
      } else if (typeof mensagem.codigo === "string") {
        const codigo = normalizarCodigo(mensagem.codigo);
        if (codigo) {
          barra.puxarProgresso(codigo);
        }
      }
      return;
    case "guardarDesafio":
      barra.guardarDesafio();
      return;
    case "abrirPainelGabarito":
      barra.abrirPainelGabarito();
      return;
    case "verExtensoesIa":
      barra.verExtensoesIa();
      return;
    case "criarArquivos":
      barra.criarArquivos();
      return;
    case "encerrarDesafio":
      barra.encerrarDesafio();
      return;
    case "atualizarPreview":
      barra.atualizarPreview();
      return;
    case "solicitarVerificacao":
      // Um pedido de um desafio que já foi trocado não vale mais.
      if (mensagem.challengeId === barra.desafioAtual()?.challengeId) {
        barra.verificar(
          mensagem.challengeId,
          sanitizarFormas(mensagem.formas),
          typeof mensagem.verificacaoId === "number"
            ? mensagem.verificacaoId
            : undefined,
        );
      }
      return;
  }
}

// O PNG do gabarito, desenhado pela barra, só vale para o desafio atual.
function receberGabarito(
  mensagem: Extract<MensagemRecebidaBarraLateral, { type: "gabaritoGerado" }>,
  barra: ControladorDaBarra,
): void {
  const desafio = barra.desafioAtual();
  if (
    mensagem.challengeId === desafio?.challengeId &&
    mensagem.width === desafio.width &&
    mensagem.height === desafio.height &&
    mensagem.imagemDataUrl.startsWith("data:image/png;base64,")
  ) {
    barra.receberGabarito({
      challengeId: mensagem.challengeId,
      imagemDataUrl: mensagem.imagemDataUrl,
      width: mensagem.width,
      height: mensagem.height,
    });
  }
}

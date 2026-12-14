import { ehFormato } from "../../formatos";
import { ehNivel } from "../../niveis";
import { vscode } from "../api";
import {
  botaoAbrirAba,
  botaoAtualizarPreview,
  botaoCodigo,
  botaoCriarArquivos,
  botaoCriarPasta,
  botaoEncerrarDesafio,
  botaoGuardarDesafio,
  botaoNovoDesafio,
  botaoPorCodigo,
  botaoPuxarProgresso,
  botaoRefazer,
  botaoSair,
  botaoVerExtensoesIa,
  botaoVerHistorico,
  botaoVerificar,
  botoesFormato,
  botoesNivel,
  botoesVista,
  valorFundo,
} from "./elementos";
import { selecionarComponente } from "./componentes";
import { copiarAoClicar } from "./copiar";
import { ligarCorrecoes } from "./correcoes";
import { estado } from "./estado";
import { definirVista, marcarFormato, marcarNivel } from "./quadro";
import { solicitarVerificacao } from "./verificacao";

// Os botões da barra lateral. Quase todos só pedem algo à extensão.
export function ligarAcoes(): void {
  botaoNovoDesafio?.addEventListener("click", () => {
    vscode.postMessage({ type: "novoDesafio" });
  });

  botaoPorCodigo.addEventListener("click", () => {
    vscode.postMessage({ type: "abrirPorCodigo" });
  });

  botaoPuxarProgresso.addEventListener("click", () => {
    vscode.postMessage({ type: "puxarProgresso" });
  });

  // Só aqui (ou pelo menu) o desafio vai para o servidor; a extensão pede
  // confirmação.
  botaoGuardarDesafio.addEventListener("click", () => {
    vscode.postMessage({ type: "guardarDesafio" });
  });

  botaoRefazer.addEventListener("click", () => {
    vscode.postMessage({ type: "refazer" });
  });

  botaoVerHistorico.addEventListener("click", () => {
    vscode.postMessage({ type: "verHistorico" });
  });

  botaoCodigo.addEventListener("click", () => {
    if (!estado.desafio?.codigo) {
      return;
    }
    vscode.postMessage({ type: "copiarCodigo" });
    botaoCodigo.classList.add("copiado");
    window.setTimeout(() => botaoCodigo.classList.remove("copiado"), 900);
  });

  copiarAoClicar(valorFundo, () => valorFundo.dataset.copiar);

  botaoEncerrarDesafio?.addEventListener("click", () => {
    botaoEncerrarDesafio.disabled = true;
    vscode.postMessage({ type: "encerrarDesafio" });
  });

  botaoAtualizarPreview?.addEventListener("click", () => {
    vscode.postMessage({ type: "atualizarPreview" });
  });

  botaoVerificar?.addEventListener("click", () => {
    void solicitarVerificacao();
  });

  botaoVerExtensoesIa?.addEventListener("click", () => {
    vscode.postMessage({ type: "verExtensoesIa" });
  });

  botaoCriarArquivos?.addEventListener("click", () => {
    vscode.postMessage({ type: "criarArquivos" });
  });

  botaoCriarPasta?.addEventListener("click", () => {
    vscode.postMessage({ type: "criarPastaDeTreino" });
  });

  botaoAbrirAba?.addEventListener("click", () => {
    vscode.postMessage({ type: "abrirPainelGabarito" });
  });

  botaoSair?.addEventListener("click", () => {
    vscode.postMessage({ type: "logout" });
  });

  for (const botao of botoesVista) {
    botao.addEventListener("click", () =>
      definirVista(botao.dataset.vista === "pagina" ? "pagina" : "gabarito"),
    );
  }

  // Um item do que corrigir aparece destacado no gabarito.
  ligarCorrecoes((componente) => {
    definirVista("gabarito");
    selecionarComponente(componente);
  });

  // O nível vale para os desafios novos; a extensão guarda a escolha.
  for (const botao of botoesNivel) {
    botao.addEventListener("click", () => {
      if (ehNivel(botao.dataset.nivel)) {
        marcarNivel(botao.dataset.nivel);
        vscode.postMessage({ type: "definirNivel", nivel: botao.dataset.nivel });
      }
    });
  }
  // O formato também.
  for (const botao of botoesFormato) {
    botao.addEventListener("click", () => {
      if (ehFormato(botao.dataset.formato)) {
        marcarFormato(botao.dataset.formato);
        vscode.postMessage({ type: "definirFormato", formato: botao.dataset.formato });
      }
    });
  }
}

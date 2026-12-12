import { avisoSalvamento, botaoGuardarDesafio } from "./elementos";
import { estado } from "./estado";
import type { SalvamentoRecebido } from "./tipos";

// Embaixo do Verificar, para quem está no torneio: um desafio que o aluno
// ainda não guardou fica só neste computador, com o botão para guardar; um
// guardado é salvo a cada verificação, e o aluno vê quando salvou. Quem não
// está no torneio verifica, mas não guarda: o servidor guarda os arquivos
// numa pasta da equipe e do aluno, que essas contas não têm. A linha diz
// isso, sem botão.

const FORA_DO_TORNEIO = "Só quem está no torneio guarda desafios no servidor.";

const TEXTOS: Record<SalvamentoRecebido["estado"], string> = {
  aguardando: "Cada verificação salva o seu progresso no servidor.",
  naoGuardado:
    "Este desafio não está no servidor. Gere outros à vontade e guarde o que for fazer.",
  salvando: "Salvando no servidor…",
  salvo: "Salvo no servidor",
  falhou:
    "Não deu para salvar no servidor. Tente de novo pelo menu ⋯ (Salvar Progresso no Servidor).",
};

export function renderizarSalvamento(salvamento: SalvamentoRecebido): void {
  avisoSalvamento.hidden = !estado.desafio;
  botaoGuardarDesafio.hidden =
    avisoSalvamento.hidden ||
    !salvamento.torneio ||
    salvamento.estado !== "naoGuardado";
  if (!salvamento.torneio) {
    avisoSalvamento.dataset.estado = "foraDoTorneio";
    avisoSalvamento.textContent = FORA_DO_TORNEIO;
    return;
  }
  avisoSalvamento.dataset.estado = salvamento.estado;
  const hora =
    salvamento.estado === "salvo" && salvamento.instante
      ? ` às ${new Date(salvamento.instante).toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        })}.`
      : salvamento.estado === "salvo"
        ? "."
        : "";
  avisoSalvamento.textContent = TEXTOS[salvamento.estado] + hora;
}

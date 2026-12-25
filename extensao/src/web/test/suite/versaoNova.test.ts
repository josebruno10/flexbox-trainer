import * as assert from "assert";
import * as vscode from "vscode";
import { avisarAtualizacao, ehMaisNova } from "../../services/versaoNova";

function armazenamentoFalso(inicial: Record<string, unknown> = {}): vscode.Memento {
  const valores = new Map(Object.entries(inicial));
  return {
    keys: () => [...valores.keys()],
    get: <T>(chave: string, padrao?: T) =>
      (valores.has(chave) ? valores.get(chave) : padrao) as T,
    update: async (chave: string, valor: unknown) => {
      valores.set(chave, valor);
    },
  } as vscode.Memento;
}

suite("Aviso de atualização", () => {
  const showInformationMessageOriginal = vscode.window.showInformationMessage;
  const openExternalOriginal = vscode.env.openExternal;
  let avisos: { mensagem: string; botoes: string[] }[];
  let abertos: string[];
  // Com true, o aluno clica no botão de cada aviso.
  let aceitar: boolean;

  setup(() => {
    avisos = [];
    abertos = [];
    aceitar = false;
    vscode.window.showInformationMessage = (async (
      mensagem: string,
      ...botoes: string[]
    ) => {
      avisos.push({ mensagem, botoes });
      return aceitar ? botoes[0] : undefined;
    }) as unknown as typeof vscode.window.showInformationMessage;
    vscode.env.openExternal = async (uri) => {
      abertos.push(uri.toString());
      return true;
    };
  });

  teardown(() => {
    vscode.window.showInformationMessage = showInformationMessageOriginal;
    vscode.env.openExternal = openExternalOriginal;
  });

  test("compara as partes da versão como números", () => {
    assert.ok(ehMaisNova("0.4.1", "0.4.0"));
    assert.ok(ehMaisNova("0.10.0", "0.9.2"));
    assert.ok(ehMaisNova("1.0", "0.9.9"));
    assert.ok(!ehMaisNova("0.4.0", "0.4.0"));
    assert.ok(!ehMaisNova("0.4", "0.4.0"));
    assert.ok(!ehMaisNova("0.3.9", "0.4.0"));
  });

  test("depois de atualizar, avisa uma vez com o link do que mudou", async () => {
    aceitar = true;
    const armazenamento = armazenamentoFalso({
      "flexboxTrainer.versaoAberta": "0.4.0",
    });

    await avisarAtualizacao(armazenamento, "0.5.0", true);
    await avisarAtualizacao(armazenamento, "0.5.0", true);

    assert.deepStrictEqual(avisos, [
      {
        mensagem: "O FlexBox Trainer foi atualizado para a versão 0.5.0.",
        botoes: ["O que mudou"],
      },
    ]);
    assert.deepStrictEqual(abertos, [
      "https://github.com/josebruno10/flexbox-trainer/releases/tag/v0.5.0",
    ]);
  });

  test("numa instalação nova não avisa; vindo da 0.4.0, avisa", async () => {
    // A primeira vez da extensão: o guia de primeiros passos se apresenta.
    const nova = armazenamentoFalso();
    await avisarAtualizacao(nova, "0.5.0", false);
    assert.deepStrictEqual(avisos, []);
    assert.strictEqual(nova.get("flexboxTrainer.versaoAberta"), "0.5.0");

    // Uma versão mais velha, instalada por cima, também não.
    await avisarAtualizacao(nova, "0.4.0", true);
    assert.deepStrictEqual(avisos, []);

    // A 0.4.0 não guardava a versão, mas já tinha aberto o guia.
    await avisarAtualizacao(armazenamentoFalso(), "0.5.0", true);
    assert.strictEqual(avisos.length, 1);
  });
});

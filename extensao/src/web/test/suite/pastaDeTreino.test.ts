import * as assert from "assert";
import * as os from "os";
import * as vscode from "vscode";
import { rotearMensagem } from "../../provider/barraLateral/mensagens";
import {
  criarPastaDeTreino,
  modeloCss,
  modeloHtml,
  pastaDeTreinoEm,
  pastaDeTreinoPadrao,
} from "../../services/workspace";

// Um disco na memória: o teste roda no navegador, sem acesso à pasta pessoal.
class DiscoNaMemoria implements vscode.FileSystemProvider {
  private readonly arquivos = new Map<string, Uint8Array>();
  private readonly pastas = new Set<string>(["/"]);
  private readonly mudou = new vscode.EventEmitter<vscode.FileChangeEvent[]>();
  public readonly onDidChangeFile = this.mudou.event;

  public watch(): vscode.Disposable {
    return new vscode.Disposable(() => undefined);
  }

  public stat(uri: vscode.Uri): vscode.FileStat {
    if (this.pastas.has(uri.path)) {
      return { type: vscode.FileType.Directory, ctime: 0, mtime: 0, size: 0 };
    }
    const conteudo = this.arquivos.get(uri.path);
    if (!conteudo) {
      throw vscode.FileSystemError.FileNotFound(uri);
    }
    return { type: vscode.FileType.File, ctime: 0, mtime: 0, size: conteudo.length };
  }

  public readDirectory(): [string, vscode.FileType][] {
    return [];
  }

  public createDirectory(uri: vscode.Uri): void {
    this.pastas.add(uri.path);
  }

  public readFile(uri: vscode.Uri): Uint8Array {
    const conteudo = this.arquivos.get(uri.path);
    if (!conteudo) {
      throw vscode.FileSystemError.FileNotFound(uri);
    }
    return conteudo;
  }

  public writeFile(uri: vscode.Uri, conteudo: Uint8Array): void {
    this.arquivos.set(uri.path, conteudo);
  }

  public delete(uri: vscode.Uri): void {
    this.arquivos.delete(uri.path);
    this.pastas.delete(uri.path);
  }

  public rename(): void {
    throw new Error("não usado");
  }
}

suite("Pasta de treino", () => {
  test("no desktop, fica em FlexBox Trainer na pasta pessoal", () => {
    const pasta = pastaDeTreinoPadrao("/home/aluno", vscode.UIKind.Desktop);

    assert.strictEqual(pasta?.path, "/home/aluno/FlexBox Trainer");
  });

  test("no navegador, ou sem pasta pessoal, não há pasta padrão", () => {
    assert.strictEqual(pastaDeTreinoPadrao("/home/aluno", vscode.UIKind.Web), undefined);
    assert.strictEqual(pastaDeTreinoPadrao("", vscode.UIKind.Desktop), undefined);
  });

  test("a configuração pastaDeTreino troca o lugar, com ~ valendo a pasta pessoal", () => {
    const desktop = vscode.UIKind.Desktop;

    assert.strictEqual(
      pastaDeTreinoPadrao("/home/aluno", desktop, "/dados/treino")?.path,
      "/dados/treino",
    );
    assert.strictEqual(
      pastaDeTreinoPadrao("/home/aluno", desktop, "~/Documentos/Treino")?.path,
      "/home/aluno/Documentos/Treino",
    );
    // Vazia ou só com espaços: volta ao padrão.
    assert.strictEqual(
      pastaDeTreinoPadrao("/home/aluno", desktop, "  ")?.path,
      "/home/aluno/FlexBox Trainer",
    );
    // No navegador, a configuração não vale: não há disco local.
    assert.strictEqual(
      pastaDeTreinoPadrao("/home/aluno", vscode.UIKind.Web, "/dados/treino"),
      undefined,
    );
  });

  test("a pasta escolhida ganha dentro dela uma FlexBox Trainer", () => {
    assert.strictEqual(
      pastaDeTreinoEm(vscode.Uri.file("/dados")).path,
      "/dados/FlexBox Trainer",
    );
  });

  test("cria a pasta com index.html e style.css e não sobrescreve nada", async () => {
    const esquema = "flexbox-memoria";
    const disco = new DiscoNaMemoria();
    const registro = vscode.workspace.registerFileSystemProvider(esquema, disco);
    try {
      const pasta = vscode.Uri.parse(`${esquema}:/FlexBox Trainer`);

      const criados = await criarPastaDeTreino(pasta);

      assert.deepStrictEqual(
        criados.map((arquivo) => arquivo.path),
        ["/FlexBox Trainer/index.html", "/FlexBox Trainer/style.css"],
      );
      const html = vscode.Uri.joinPath(pasta, "index.html");
      const css = vscode.Uri.joinPath(pasta, "style.css");
      assert.strictEqual(new TextDecoder().decode(await vscode.workspace.fs.readFile(html)), modeloHtml());
      assert.strictEqual(new TextDecoder().decode(await vscode.workspace.fs.readFile(css)), modeloCss());

      // Uma segunda vez, com o aluno já tendo escrito, não apaga o trabalho dele.
      await vscode.workspace.fs.writeFile(html, new TextEncoder().encode("<main>meu</main>"));
      const denovo = await criarPastaDeTreino(pasta);

      assert.deepStrictEqual(denovo, []);
      assert.strictEqual(
        new TextDecoder().decode(await vscode.workspace.fs.readFile(html)),
        "<main>meu</main>",
      );
    } finally {
      registro.dispose();
    }
  });

  test("no desktop, cria a pasta de verdade, com espaço no nome", async function () {
    if (vscode.env.uiKind !== vscode.UIKind.Desktop) {
      this.skip();
    }
    // Só no desktop há disco local; o teste roda no Linux, no macOS e no Windows.
    const base = vscode.Uri.joinPath(
      vscode.Uri.file(os.tmpdir()),
      `flexbox-${Date.now()}`,
    );
    const ler = async (arquivo: vscode.Uri) =>
      new TextDecoder().decode(await vscode.workspace.fs.readFile(arquivo));
    try {
      const pasta = pastaDeTreinoEm(base);

      const criados = await criarPastaDeTreino(pasta);

      assert.strictEqual(criados.length, 2);
      assert.strictEqual(await ler(vscode.Uri.joinPath(pasta, "index.html")), modeloHtml());
      assert.strictEqual(await ler(vscode.Uri.joinPath(pasta, "style.css")), modeloCss());
    } finally {
      await vscode.workspace.fs.delete(base, { recursive: true, useTrash: false });
    }
  });

  test("a mensagem da barra lateral pede a criação da pasta", () => {
    const chamadas: string[] = [];
    const barra = new Proxy(
      {},
      {
        // Só quem entrou na conta chega ao desafio e a este botão.
        get: (_alvo, nome) =>
          nome === "autenticado"
            ? () => true
            : () => chamadas.push(String(nome)),
      },
    );

    rotearMensagem({ type: "criarPastaDeTreino" }, barra as never);

    assert.deepStrictEqual(chamadas, ["criarPastaDeTreino"]);
  });
});

suite("Pasta não confiável", () => {
  test("a extensão declara que funciona no Modo Restrito", () => {
    const pacote = vscode.extensions.getExtension("josebruno10.flexbox-trainer")?.packageJSON;

    // Sem isso, o VS Code desabilita a extensão quando o aluno não confia na
    // pasta nova que ela mesma cria. Ela só grava dois arquivos e desenha a
    // página do aluno sem scripts.
    assert.strictEqual(pacote?.capabilities?.untrustedWorkspaces?.supported, true);
  });
});

// Instala no VS Code desta máquina a extensão como está na pasta: gera o
// .vsix, instala por cima da versão instalada (mesmo com o mesmo número de
// versão), confere que o que ficou instalado é o pacote novo e apaga o .vsix.
// Uso: npm run instalar-local [-- --abrir]
//   --abrir  abre uma janela nova do VS Code, sem pasta.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const projeto = resolve(import.meta.dirname, "..");
const pacote = JSON.parse(readFileSync(join(projeto, "package.json"), "utf8"));
const id = `${pacote.publisher}.${pacote.name}`;
const vsix = join(projeto, `${pacote.name}-${pacote.version}.vsix`);
const abrir = process.argv.includes("--abrir");
const noWindows = process.platform === "win32";

// Herdada de um terminal do VS Code, esta variável faz o `code` agir como
// Node e recusar as opções.
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

function rodar(comando, argumentos, opcoes = {}) {
  const execucao = spawnSync(comando, argumentos, {
    cwd: projeto,
    env,
    encoding: "utf8",
    shell: noWindows,
    ...opcoes,
  });
  if (execucao.error || execucao.status !== 0) {
    throw new Error(
      `${comando} ${argumentos.join(" ")} falhou:\n` +
        `${execucao.error?.message ?? ""}${execucao.stderr || execucao.stdout || ""}`,
    );
  }
  return execucao.stdout ?? "";
}

try {
  console.log(`Gerando ${pacote.name}-${pacote.version}.vsix…`);
  rodar("npm", ["run", "vsix"]);
  if (!existsSync(vsix)) {
    throw new Error(`o pacote ${vsix} não foi gerado`);
  }

  console.log("Instalando no VS Code…");
  rodar("code", ["--install-extension", vsix, "--force"]);

  const instaladas = rodar("code", ["--list-extensions", "--show-versions"]);
  if (!instaladas.split(/\r?\n/).includes(`${id}@${pacote.version}`)) {
    throw new Error(`o VS Code não lista ${id}@${pacote.version} depois de instalar`);
  }
  // O `npm run vsix` deixa em dist/ o mesmo pacote que vai no .vsix: a pasta
  // instalada precisa ter um extension.js igual a ele. Se não tiver, o VS
  // Code manteve a versão antiga.
  const arquivoInstalado = join(
    homedir(),
    ".vscode",
    "extensions",
    `${id}-${pacote.version}`,
    "dist",
    "web",
    "extension.js",
  );
  const novo = readFileSync(join(projeto, "dist", "web", "extension.js"));
  if (!existsSync(arquivoInstalado) || !readFileSync(arquivoInstalado).equals(novo)) {
    throw new Error(
      `a instalação não trocou o pacote: ${arquivoInstalado} é diferente do gerado agora`,
    );
  }
  console.log(`Instalada: ${id}@${pacote.version}`);

  if (abrir) {
    rodar("code", ["--new-window"]);
    console.log("Abri uma janela nova do VS Code, sem pasta.");
  } else {
    console.log("Rode “Developer: Reload Window” nas janelas que já estavam abertas.");
  }
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
} finally {
  rmSync(vsix, { force: true });
}

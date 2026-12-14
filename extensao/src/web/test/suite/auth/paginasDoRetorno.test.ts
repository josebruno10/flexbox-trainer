import * as assert from "assert";
import {
  paginaDeAviso,
  paginaDoResultado,
  paginaDoRetorno,
} from "../../../auth/paginasDoRetorno";
import { CREDITOS } from "../../../telas/comum";

// As páginas que o navegador mostra no fim do login com o Google.
suite("Páginas do navegador no login", () => {
  test("todas trazem os créditos da extensão", () => {
    const paginas = [
      paginaDoResultado({ estado: "ok", nome: "Aluno" }),
      paginaDoResultado({ estado: "erro", mensagem: "Falhou" }),
      paginaDeAviso("Endereço antigo", "Volte ao VS Code."),
      paginaDoRetorno("nonce-de-teste"),
    ];

    for (const pagina of paginas) {
      assert.ok(pagina.includes(`<p class="creditos">${CREDITOS}</p>`));
    }
  });
});

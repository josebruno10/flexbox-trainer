# FlexBox Trainer

[![Testes](https://github.com/josebruno10/flexbox-trainer/actions/workflows/testes.yml/badge.svg)](https://github.com/josebruno10/flexbox-trainer/actions/workflows/testes.yml)

Treino de recriação de layouts em HTML e CSS, no formato do torneio Frontend Teams Cup. A extensão gera um desafio (uma imagem feita de retângulos e círculos), você o recria em `index.html` e `style.css`, e o servidor do torneio corrige a sua página e devolve a precisão.

<p align="center">
  <img src="docs/imagens/barra-lateral.png" alt="Barra lateral com um desafio, as medidas de um componente e a precisão de 87,42%" width="300">
  &nbsp;&nbsp;
  <img src="docs/imagens/aba-lado-a-lado.png" alt="Aba do gabarito com o gabarito e a página do aluno lado a lado" width="560">
</p>

## Como começar

1. Instale a extensão: no VS Code, abra **Extensões** (`Ctrl+Shift+X`), procure **FlexBox Trainer** e clique em **Instalar**. Ela também está na [loja do VS Code](https://marketplace.visualstudio.com/items?itemName=josebruno10.flexbox-trainer).
2. Abra uma pasta para treinar (**Arquivo → Abrir Pasta**). Pode ser vazia: a extensão cria o `index.html` e o `style.css`. Sem pasta nenhuma, clique em **Criar pasta de treino**: ela cria a pasta `FlexBox Trainer` na sua pasta pessoal, com os dois arquivos, e a abre.
3. Clique no ícone do **FlexBox Trainer**, na barra de atividades, e entre com o **Google** (qualquer conta Gmail serve).
4. Escolha o nível (fácil, médio ou difícil) e o formato da imagem (quadrado, paisagem ou retrato), clique em **Gerar novo desafio** e recrie a imagem. Para treinar o mesmo desafio que a turma, use **Abrir por código**, com o código de 4 letras que o professor ou um colega passar. Clique num componente do gabarito para ver as medidas e a cor (clique numa medida ou na cor para copiar); o **⧉**, ao lado de **Sua página**, abre todos numa aba. Lá, o modo **Comparar** mostra o gabarito e a sua página na mesma imagem, divididos por uma linha que você arrasta.
5. Clique em **Verificar** (ou aperte `Ctrl+Alt+V`) para receber a precisão. Gerar e verificar não gravam nada no servidor: gere à vontade até achar um desafio de que goste. Quem está no torneio clica em **⤒ Guardar no servidor**, embaixo do Verificar, para guardar o desafio escolhido; daí em diante, cada verificação salva o seu progresso nele, e a linha embaixo do botão mostra quando salvou. Na primeira vez, a extensão pede para criar a sua dinâmica de treino no servidor.

O guia de primeiros passos, que abre na primeira vez, mostra cada passo. O histórico guarda a sua melhor nota em cada desafio e mostra a sua evolução. Em cada linha, clique no código para copiá-lo, use **⤓** para continuar de onde parou ou **↻** para refazer do zero e bater o recorde.

Para continuar em outro computador, entre com a mesma conta e clique em **⤓** ao lado do desafio no Histórico. Se ele não estiver lá, use **⤓ Continuar…**, no topo do Histórico, e escolha ou digite o código.

## As regras, como no torneio

- Sem IA: com uma extensão de IA habilitada, não dá para começar nem corrigir. Habilitar uma durante o desafio, ou alterar os arquivos fora do editor, invalida o desafio.
- Cada desafio começa do zero: ao gerar um novo, o `index.html` e o `style.css` voltam à base.
- A extensão não dá dicas: mostra só a precisão.

## Requisitos

- VS Code 1.82 (agosto de 2023) ou mais novo, com internet.
- Uma conta Google (qualquer Gmail serve).

## Mais

- [Manual completo](docs/MANUAL.md): a barra lateral, a aba do gabarito, os comandos, as configurações e os problemas comuns.
- [O que mudou em cada versão](CHANGELOG.md). Instalada pela loja, a extensão se atualiza sozinha, como as outras. Sem acesso à loja, baixe o `.vsix` da [versão mais nova](https://github.com/josebruno10/flexbox-trainer/releases/latest).

Desenvolvido pelos alunos do 6º período do Técnico em Informática do IFMS Campus Três Lagoas (2026), José Bruno Neves Santos, Kevyn Willian Paulo Antunes de Souza e Vitor Costa da Maia. Licença MIT.

# Painel de contexto

Leitor **somente leitura** que mostra as pendências do seu sistema de contexto
(`pendencias.md` + `estado-atual.md`). Hoje existem duas versões:

| Versão | Stack | Quando usar |
|---|---|---|
| **Desktop** (recomendada) | Electron + Node | App de janela, portátil, sem PHP |
| Web (original) | PHP + CSS + JS | Continua funcionando pelo `iniciar-painel.bat` |

O contrato de leitura é o mesmo nas duas: nada é gravado nos arquivos do projeto.

## Desktop (Electron)

### Para quem só vai usar

1. Copie a pasta `dist\win-unpacked` inteira (ou a pasta que vier no release).
2. Dê dois cliques em `Painel de Contexto.exe`.
3. Escolha a pasta do projeto: a raiz (com `contexto/` dentro) ou a própria pasta
   do contexto.

Os dados do app (última pasta e preferências) ficam em `dados/`, ao lado do
executável. Não precisa instalar nada: não há servidor, porta nem navegador.

### Para desenvolver

```powershell
npm install
npm start
```

Testes:

```powershell
npm test        # leitor (roda sem Electron)
npm run smoke   # abre o app, testa o IPC e fecha sozinho
```

Gerar o portátil:

```powershell
npm run dist            # pasta dist\win-unpacked (recomendado)
npm run dist:portable   # um único .exe (extrai para o TEMP a cada abertura)
```

A pasta é mais rápida para abrir. O `.exe` único é mais fácil de transportar,
mas extrai ~250 MB para o TEMP antes de abrir (pode levar dezenas de segundos).

### O que ele lê

- `pendencias.md`: tabelas Ativas, Concluídas e Descartadas (linhas sem ID
  `P-###` são ignoradas).
- `estado-atual.md`: bloco yaml do topo e o bloco "Anotações manuais".

Nada é gravado. Marcar `concluido` ou `descartado` continua sendo ação sua, nos
arquivos.

### Segurança

- A tela não tem acesso a Node, ao sistema de arquivos nem ao shell.
- Só o processo principal lê arquivos, via IPC, com `contextIsolation` e
  `sandbox` ligados.
- CSP restritiva e todo texto dos `.md` exibido com `textContent`.
- Não há servidor HTTP: o app não escuta porta e não aceita acesso de rede.
- Uso local. O app lista pastas do computador; não distribua uma cópia com
  dados de projetos reais.

## Versão web (PHP, original)

### Como rodar

**Windows:** dê dois cliques em `iniciar-painel.bat`. Ele procura o PHP (no PATH
ou em `laragon\bin\php`), sobe o servidor em http://localhost:8000 e abre o
navegador.

**Manual:** na pasta do painel, `php -S localhost:8000`.

### Como encerrar

- Botão **Encerrar servidor** no topo da página (só funciona quando aberto por
  `iniciar-painel.bat` ou `php -S`; nunca encerra Apache/Laragon), ou
- `Ctrl+C` na janela do terminal, ou fechar essa janela.

### Como usar

1. Digite a pasta (ex.: `E:\laragon\www\horifood`) ou clique em **Procurar…**.
2. Pode ser a raiz do projeto (com `contexto/` dentro) ou a própria pasta do contexto.
3. **Carregar**. A última pasta fica lembrada no navegador.
4. Marque "Atualizar sozinho" para reler a cada 10 s enquanto o agente trabalha.

### Segurança (web)

- Só responde a acesso local (127.0.0.1 / ::1) e hosts `localhost`.
- Não grava nos arquivos do contexto; só lista pastas e lê os dois `.md` acima.
  Único arquivo criado é `.encerrado`, na pasta do painel, usado pelo `.bat` ao
  encerrar.
- Todo texto dos `.md` é exibido com `textContent` (sem interpretar HTML).
- Não publique este painel em servidor público: ele lista pastas do computador.

## Estrutura

```text
electron/main.js      janela, diálogos, IPC e ciclo de vida (desktop)
electron/preload.js   ponte segura entre a tela e o processo principal
nucleo/leitor.js      leitura e interpretação dos .md (desktop)
tela/                 index.html, painel.js e painel.css (desktop)
testes/               testes do leitor e smoke do Electron
package.json          scripts e configuração do electron-builder
favicon.ico           ícone do app
index.php             tela da versão web (PHP)
api.php               JSON da versão web
leitor.php            leitura e interpretação dos .md (web)
css/painel.css        estilos da versão web
js/painel.js          lógica da versão web
iniciar-painel.bat    abre o servidor PHP e o navegador (Windows)
```

## Requisitos

- **Desktop:** nenhum para usar o app empacotado. Para desenvolver/buildar:
  Node.js 20 ou superior.
- **Web:** PHP 8.1 ou superior. Não depende de `mbstring` nem de extensões
  além das padrão.

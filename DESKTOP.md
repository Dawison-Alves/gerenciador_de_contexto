# Versão desktop (Electron) — arquitetura e estado

> Documento de referência da **versão desktop**. A versão web em PHP continua
> descrita em `painel-contexto.md`; o contrato de leitura dos `.md` é o mesmo.
> As regras de comportamento do agente continuam em `AGENTS.md` (quando existir
> na raiz do painel).

## 1. Objetivo

Transformar o painel em um **app de janela portátil**, sem navegador, sem
servidor local e sem exigir PHP de quem usa.

- Stack: **Electron + Node.js + HTML/CSS/JS puros**. Sem framework de UI, sem
  bundler e sem CDN.
- Continua sendo **ferramenta externa**: uma única cópia aponta para qualquer
  projeto pelo seletor de pasta.
- **Somente leitura** nesta fase. Nenhuma função do desktop grava nos arquivos
  do contexto.

## 2. Por que Electron

- O ambiente do usuário já tem Node; não tem Rust nem Visual Studio Build Tools.
- Reaproveita a tela HTML/CSS/JS existente quase inteira.
- Elimina PHP, porta, servidor HTTP e o `.bat`.
- O caminho para o futuro gerenciador/editor fica no mesmo processo, com escrita
  atômica e detecção de alteração externa.
- Gera pasta portátil e `.exe` único sem instalador.

## 3. Estrutura e responsabilidades

| Arquivo | Responsabilidade |
|---|---|
| `electron/main.js` | Janela, seletor nativo de pasta, IPC, instância única, pasta `dados/` |
| `electron/preload.js` | `contextBridge`: expõe apenas `ler`, `listar`, `escolherPasta` e `abrirPasta` |
| `nucleo/leitor.js` | Porte fiel de `leitor.php`; puro e somente leitura |
| `tela/index.html` | Estrutura da tela desktop |
| `tela/painel.js` | Busca via IPC, desenha cards, filtros, auto-refresh |
| `tela/painel.css` | Aparência (tema claro/escuro automático) |
| `testes/leitor.test.js` | Testes do leitor (Node `node:test`, sem dependências) |
| `testes/smoke-electron.js` | Abre o app via CDP, chama o IPC e fecha sozinho |
| `package.json` | Scripts e configuração do `electron-builder` |

## 4. Fluxo de dados

```text
tela/painel.js
  window.painel.ler(pasta)
        │  contextBridge + IPC
        ▼
electron/main.js  (ipcMain.handle)
        │
        ▼
nucleo/leitor.js  (resolverPasta, lerPendencias, lerEstado)
        │
        ▼
{ ok: true, dados: { raiz, contexto, estado, pendencias, lidoEm } }
```

A tela nunca recebe caminho de escrita nem acesso direto ao `fs`.

## 5. Portátil

- **Pasta** (`npm run dist`): gera `dist\win-unpacked`. Copie a pasta inteira e
  execute `Painel de Contexto.exe`. É o formato recomendado: abre na hora.
- **Arquivo único** (`npm run dist:portable`): gera
  `dist\PainelContexto-portatil-0.1.0.exe`. O NSIS extrai o app para o TEMP a
  cada abertura; por isso demora mais para iniciar.
- **Dados**: quando empacotado, o app grava em `dados/` ao lado do executável
  (usa `PORTABLE_EXECUTABLE_DIR` no alvo de arquivo único). Se a pasta for
  somente leitura, cai no `userData` padrão do Electron.
- **Sem instalador**: nada é registrado no Windows. Basta copiar a pasta.

## 6. Segurança

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- A tela só acessa o que o preload expõe; não tem `require`, `fs` nem `shell`.
- CSP restritiva em `tela/index.html`.
- `will-navigate` bloqueado; links externos vão para o navegador padrão.
- Todo texto dos `.md` entra por `textContent`, nunca `innerHTML`.
- Não há HTTP: não existe IP/host para validar, nem botão "Encerrar servidor".
- O seletor de pasta é nativo do sistema.
- O app lê qualquer pasta escolhida, por desenho. Não distribuir uma cópia com
  dados de projetos reais.

## 7. Paridade com o leitor PHP

`nucleo/leitor.js` é um porte linha a linha de `leitor.php`:

- mesmo formato de resposta;
- mesmas regras de seção (`Ativas`, `Concluídas`, `Descartadas`);
- mesmo tratamento de `\|`, cabeçalhos por prefixo e linhas sem `P-###`;
- mesmo bloco yaml e mesmas anotações manuais;
- mesma contagem (`pendente + parcial + analise`) e mesmo alerta de
  inconsistência.

Verificação feita nesta fase: o JSON gerado pelo Node foi comparado com o gerado
pelo PHP nos fixtures e no template vazio, com resultado idêntico.

Ao mudar o formato, alterar **os dois leitores** e rodar:

```powershell
npm test
php -l leitor.php
```

## 8. Estado atual

**Fase 1 — concluída:**

- leitor portado e testado (11 testes);
- janela Electron com seletor nativo de pasta;
- IPC seguro e CSP;
- pasta `dados/` portátil;
- build em pasta e em arquivo único;
- smoke test do app dev e do app empacotado.

**Fase 2 — pendente:**

- trocar o polling de 10 s por `fs.watch` com debounce;
- lembrar tamanho/posição da janela;
- gerar `.zip` da pasta portátil e um atalho com ícone;
- opcional: bandeja do sistema e abrir com o Windows.

**Fase 3 — publicação:**

- remover exemplos com caminhos pessoais do README e dos placeholders;
- definir licença (decisão do usuário);
- documentar requisitos e release no GitHub;
- decidir se a versão web em PHP continua ou vira legado.

**Fase 4 — gerenciador/editor (futuro):**

- escrita isolada em `nucleo/gravador.js` (nunca no leitor);
- gravação atômica (temporário + renomear);
- hash/data de modificação para detectar alteração externa;
- confirmação explícita, backup do `AGENTS.md` e recálculo de "Ativas";
- respeitar as regras da seção 12.5 de `painel-contexto.md`.

## 9. Decisões em aberto

- Nome final do produto e `appId`.
- Licença do repositório.
- Se o app deve ser x64 apenas ou também arm64.
- Se a versão web será mantida, congelada ou removida.
- Se o arquivo único `.exe` continua sendo gerado (é mais lento para abrir).

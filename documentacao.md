# Painel de contexto — documentação

> **Versão atual: 0.12.0** (desktop/Electron).
> As regras do agente ficam em `AGENTS.md`. A documentação e o código da versão
> 0.1 (web/PHP) ficam em `old/`.
>
> Este documento é o dono da documentação do produto: arquitetura, contrato dos
> arquivos, interface, build, testes, limites, histórico e rumo. Uma sessão nova
> deve começar por **“Estado atual e próximo passo”**, **“Histórico de versões”**
> e **“Pontos em aberto”**.

## Estado atual e próximo passo

| Campo | Valor |
|---|---|
| Versão | **0.12.0** |
| Natureza | Desktop portátil (Electron), **somente leitura** |
| Última etapa concluída | 0.12 — Fase 1 do desktop + reestruturação do repositório |
| Testes | `npm test` (11), `npm run smoke`, smoke do app empacotado e do `.exe` único |
| Próximo passo | **Fase 2**: `fs.watch`, memória de janela, `.zip` da pasta portátil e atalho |
| Bloqueios | Nenhum |
| Commit | Aguardando o comando `PODE COMMITAR` |

O que já funciona:

- janela desktop com seletor nativo de pasta;
- leitura de `pendencias.md` + `estado-atual.md` com o mesmo contrato da 0.1;
- cards, filtros, contadores, anotações, alerta de inconsistência e tema
  claro/escuro;
- pasta `dados/` ao lado do executável;
- build em pasta portátil e em arquivo único.

O que **não** existe ainda:

- edição/gravação nos arquivos do contexto;
- instalação de contexto em projetos novos;
- atualização automática do app;
- `fs.watch` (hoje o auto-refresh é polling de 10 s);
- assinatura de código/auto-update.

## 1. O que é

Leitor **somente leitura** que mostra as pendências de um sistema de contexto
baseado em texto (`pendencias.md` e `estado-atual.md`). O painel dá um quadro
visual (status, prioridade, origem, filtros) sem custo de tokens: quem lê é o
app, não o agente.

| Versão | Stack | Estado | Onde |
|---|---|---|---|
| **0.12** | Electron + Node + HTML/CSS/JS | **Atual** | raiz do repositório |
| 0.1 | PHP + CSS + JS, servidor embutido | Legada, congelada | `old/` |

Princípios que valem para as duas:

- **Ferramenta externa**: não é copiada para dentro de um projeto. Existe uma
  única cópia que aponta para qualquer projeto pelo campo de pasta.
- **Nada é gravado** nos arquivos do contexto nesta fase.
- Os `.md` continuam sendo a fonte da verdade; o painel é um espelho visual.
- **Uso local**: o desktop não abre porta de rede; a versão 0.1 só aceita
  `127.0.0.1`/`::1` e hosts locais.

### Por que existe

A fila de pendências fica difícil de enxergar em Markdown. O painel mostra
status, prioridade, origem e filtros sem gastar contexto do agente.

## 2. Regras que não podem ser quebradas

1. **Hoje: somente leitura.** Nenhuma função do desktop grava em
   `pendencias.md`, `estado-atual.md` ou em qualquer arquivo do projeto. A
   evolução para gerenciador/editor é deliberada e está na seção 13.
2. **`concluido` e `descartado` são exclusivos do usuário.** O agente nunca os
   marca; no futuro, o painel poderá oferecê-los como clique humano explícito.
3. **Ferramenta externa.** O painel não entra em `contexto/`, `public/` nem no
   git de um projeto gerenciado.
4. **Todo texto dos `.md` entra com `textContent`**, nunca `innerHTML`. Os
   arquivos são escritos por IA e por pessoas; tratar como não confiável.
5. **`nucleo/leitor.js` é puro e somente leitura.** Escrita futura fica isolada
   em arquivo próprio (`nucleo/gravador.js`).
6. **Desktop sem servidor HTTP.** Não há porta, `Host` ou `REMOTE_ADDR` a
   validar; a tela fala com o processo principal por IPC.
7. **Electron seguro.** `contextIsolation`, `sandbox`, `nodeIntegration` desligado,
   CSP restritiva e preload mínimo.
8. **Documentação e versão andam juntas.** Toda etapa concluída atualiza este
   documento e sobe um minor em `package.json`.
9. **Commit só com `PODE COMMITAR`**, seguido de `git push` e tag da versão.

## 3. Estrutura do repositório

```text
raiz/                        versão 0.12 (desktop)
├── AGENTS.md                instruções do agente
├── documentacao.md          este documento
├── README.md                entrada curta
├── package.json             versão 0.12.0, scripts e build
├── package-lock.json        lock das dependências de desenvolvimento
├── electron/
│   ├── main.js              janela, IPC, diálogos, instância única, dados/
│   └── preload.js           contextBridge (ler, listar, escolherPasta, abrirPasta)
├── nucleo/
│   └── leitor.js            porte de leitor.php; puro e somente leitura
├── tela/
│   ├── index.html           estrutura + CSP
│   ├── painel.js            IPC, cards, filtros, auto-refresh
│   └── painel.css           aparência e tema
├── testes/
│   ├── leitor.test.js       testes do leitor (node:test)
│   ├── smoke-electron.js    abre o app via CDP, testa e fecha
│   └── fixtures/projeto/    projeto de exemplo com contexto
├── Insrucoes/               modelo de contexto e guia de ambiente
├── old/                     versão 0.1 (web/PHP), congelada
│   ├── README.md
│   ├── painel-contexto.md
│   ├── index.php
│   ├── api.php
│   ├── leitor.php
│   ├── iniciar-painel.bat
│   ├── favicon.ico
│   ├── css/painel.css
│   └── js/painel.js
├── dist/                    build gerado (ignorado)
└── node_modules/            dependências (ignorado)
```

Não existem mais na raiz: `DESKTOP.md` e `painel-contexto.md`. O primeiro foi
incorporado a este documento; o segundo foi preservado em `old/`.

### Dono de cada responsabilidade

| Responsabilidade | Arquivo |
|---|---|
| Janela, seletor de pasta, IPC, pasta `dados/` | `electron/main.js` |
| Ponte segura para a tela | `electron/preload.js` |
| Interpretar Markdown (tabelas, yaml, anotações) | `nucleo/leitor.js` |
| Estrutura da tela | `tela/index.html` |
| Buscar via IPC, desenhar cards, filtros, auto-refresh | `tela/painel.js` |
| Aparência | `tela/painel.css` |
| Testes do leitor | `testes/leitor.test.js` |
| Teste de fumaça do Electron | `testes/smoke-electron.js` |
| Versão 0.1 web/PHP | `old/` |

## 4. Versões

### Regra de numeração

- Versão 0.1: painel web em PHP (legado).
- Versão 0.12: desktop Electron — Fase 1 + reestruturação.
- **Cada etapa concluída sobe um minor**: `0.12.0` → `0.13.0` → `0.14.0`.
- O número aparece em `package.json`, neste documento, no `README.md` e na tag
  do Git.
- A tag `v0.1` aponta para o commit da versão web original; a `v0.12` aponta
  para o commit da reestruturação desktop.
- Commit e tag só são criados com `PODE COMMITAR`.

### Histórico de versões

| Versão | Data | O que mudou | Testes |
|---|---|---|---|
| 0.1 | commit `d02e86b` | Painel web em PHP: tela, API JSON, leitor de `pendencias.md`/`estado-atual.md`, `.bat`, somente leitura. | `php -l`, uso manual |
| 0.12.0 | 2026-12-05 | App desktop Electron portátil; porte do leitor para Node; janela, seletor nativo, IPC seguro, CSP, pasta `dados/`; build em pasta e `.exe` único; versão web movida para `old/`; `AGENTS.md` + `documentacao.md`; README curto; versionamento por etapa. | 11 testes do leitor; smoke dev, empacotado e `.exe`; paridade PHP × Node; build `dir` e `portable` |

> A tag `v0.12` marca o commit da reestruturação desktop. A tag `v0.1` marca o
> commit original da versão web em PHP.

## 5. Como usar

### Desktop (0.12)

1. Copie a pasta `dist\win-unpacked` inteira (ou use o release).
2. Execute `Painel de Contexto.exe`.
3. Clique em **Procurar…** e escolha a raiz do projeto (com `contexto/` dentro)
   ou a própria pasta do contexto.
4. **Carregar**. A última pasta fica lembrada.

Extras da tela:

- **Atualizar sozinho (10 s)**: recarrega enquanto o agente trabalha.
- **Atualizar agora**: força a leitura.
- **Abrir pasta**: abre a pasta do contexto no Explorer.
- Filtros: Ativas, Pendente, Parcial, Em análise, Origem: anotação, Concluídas,
  Descartadas, Todas.

Dados e preferências ficam em `dados/`, ao lado do executável. Não há
instalação, registro no Windows, porta ou navegador.

### Build portátil

- **Pasta** (`npm run dist`): `dist\win-unpacked`. Abre na hora; é o formato
  recomendado.
- **Arquivo único** (`npm run dist:portable`):
  `dist\PainelContexto-portatil-<versão>.exe`. O NSIS extrai o app para o TEMP a
  cada abertura; por isso demora mais.
- Tamanhos observados na 0.12: pasta ~358 MB; `.exe` único ~105 MB; extração
  observada em ~30 s nesta máquina.

### Web 0.1 (legada)

Em `old/`: dois cliques em `iniciar-painel.bat` ou `php -S localhost:8000`.
Requer PHP 8.1+. A documentação completa está em `old/painel-contexto.md`.

## 6. Arquitetura do desktop

### Fluxo de dados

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

A tela nunca recebe `fs`, `shell` ou `require`. O processo principal valida o
caminho, lê apenas os dois arquivos do contexto e devolve JSON.

### Processo principal (`electron/main.js`)

- Cria a janela (1180×800, mínimo 720×520), com `show: false` até
  `ready-to-show`.
- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- Registra IPC: `painel:ler`, `painel:listar`, `painel:escolherPasta`,
  `painel:abrirPasta`.
- Abre o seletor nativo de pasta (`dialog.showOpenDialog`).
- Instância única: segunda execução foca a janela existente.
- Bloqueia navegação para fora; links `http(s)` abrem no navegador padrão.
- Em produção, grava em `dados/` ao lado do executável. No alvo `.exe` único,
  usa `PORTABLE_EXECUTABLE_DIR`; se a pasta não for gravável, cai no `userData`
  padrão do Electron.

### Preload (`electron/preload.js`)

Expõe somente:

```js
window.painel = {
  ler(pasta), listar(pasta), escolherPasta(inicial), abrirPasta(caminho),
  plataforma
}
```

### Portabilidade

- Pasta portátil: copie `dist\win-unpacked` e rode o `.exe`.
- Dados: `dados/` ao lado do executável.
- Sem instalador, sem registro, sem serviço.

## 7. O que o painel lê e como interpreta

Lê **apenas** `pendencias.md` e `estado-atual.md`. Não lê `log.md`,
`decisoes.md`, `armadilhas.md`, `padroes-projeto.md`, `mapa.md`, `telas/` nem
`arquivo/`.

### 7.1 Resolução da pasta

Aceita a pasta informada e testa, nesta ordem:

1. `<pasta>/contexto/pendencias.md`
2. `<pasta>/pendencias.md`

Vale a primeira que tiver `pendencias.md`. Se nenhuma tiver, a pasta é rejeitada
com mensagem clara. O caminho é resolvido com `realpath`; pastas inexistentes ou
arquivos são recusados.

### 7.2 `pendencias.md`

1. Percorre o arquivo e agrupa as **tabelas Markdown pelo título `##` mais
   próximo** (título normalizado: minúsculo, sem acento).
2. Cada linha vira um objeto com o **cabeçalho normalizado como chave**. `\|`
   dentro de célula é respeitado.
3. Seleciona as seções pelo **prefixo** do título normalizado:

| Prefixo | Resulta em | Status atribuído |
|---|---|---|
| `ativas` | `ativas` | o que está na coluna Status |
| `concluidas` | `concluidas` | fixo `concluido` |
| `descartadas` | `descartadas` | fixo `descartado` |

4. Os campos são buscados por **prefixo do nome da coluna** (normalizado):

| Campo | Prefixos de coluna aceitos |
|---|---|
| `id` | `id` |
| `pri` | `pri` |
| `status` | `status` |
| `origem` | `origem` |
| `titulo` | `titulo` |
| `dono` | `dono` (ex.: “Dono (ponteiro)”) |
| `motivo` | `motivo` |
| `evidencia` | `evidencia` (ex.: “Evidência/Commit”) |
| `atualizado` | `atualizado`, `validado`, `data` |

5. **Linhas sem ID no formato `P-###` são ignoradas** (a linha vazia do template
   não vira pendência fantasma).
6. Lê também `- Ativas: N` e `ultimo_id: P-###`.
7. Calcula `contagem` (`pendente`, `parcial`, `analise`) e
   `ativasCalculadas = soma`. **Ativas = pendente + parcial + analise**;
   concluídas e descartadas não entram.

### 7.3 `estado-atual.md`

- **Bloco yaml**: o primeiro bloco ```` ```yaml ```` do arquivo. Comentários
  (`# …`) são removidos; `null` e vazio viram `null`.
- **Anotações manuais**: começam no título `## Anotações…` e vão até a próxima
  linha de 3 ou mais traços (`---`) ou o próximo `##`. Linhas vazias e linhas
  que começam com `>` são ignoradas; marcadores `-`/`*` são removidos. Se a
  linha começar com `P-###`, o ID é separado do texto; senão `id = null`.

### 7.4 Normalização

`normalizar()` faz `trim`, remove acentos do português (minúsculos e maiúsculos)
e aplica `toLowerCase`. No PHP legado isso evita depender de `mbstring`.

### 7.5 Paridade PHP × Node

`nucleo/leitor.js` é um porte linha a linha de `old/leitor.php`:

- mesmo formato de resposta;
- mesmas seções, campos e prefixos;
- mesmo tratamento de `\|`, template vazio e linhas sem `P-###`;
- mesmo yaml, anotações e contagem;
- mesmo alerta de inconsistência.

Verificação feita na 0.12: o JSON do Node foi comparado com o do PHP nos
fixtures e no template vazio, com resultado **idêntico**.

Ao mudar o formato, alterar **os dois leitores** e rodar `npm test` + `php -l`.

## 8. Interface

### O que a tela mostra

- **Barra do estado**: dia de trabalho, status do dia, jornada iniciada, último
  checkpoint (do yaml; `—` quando `null`).
- **Alerta de inconsistência**: aparece se “Ativas” declarado no resumo for
  diferente do calculado pela tabela.
- **Contadores**: Ativas, Pendente, Parcial, Em análise, Concluídas,
  Descartadas.
- **Filtros**: Ativas (padrão), Pendente, Parcial, Em análise, Origem:
  anotação, Concluídas, Descartadas, Todas.
- **Anotações manuais**: lista do bloco de `estado-atual.md`; sem ID aparece
  marcado `[sem ID]`.
- **Cards**: ID, selo de status, `Pri N`, selo “anotação”, título, motivo e meta
  (origem, dono, evidência, data).

### Ordenação dos cards

1. Origem `anotacao` primeiro (prioridade de análise);
2. depois `Pri` maior;
3. depois ID em ordem natural.

### Comportamentos

- Última pasta em `localStorage` (chave `painel-contexto.pasta`) e recarregada
  ao abrir.
- **Atualizar sozinho** usa `setInterval` de 10 s chamando `carregar()`.
- **Procurar…** usa o seletor nativo; ao escolher, carrega.
- **Abrir pasta** abre a pasta do contexto no Explorer.
- Tema claro/escuro automático por `prefers-color-scheme`, com variáveis CSS.

## 9. Build e distribuição

### Scripts

| Comando | O que faz |
|---|---|
| `npm start` | Abre o app em desenvolvimento |
| `npm test` | Roda os testes do leitor (sem Electron) |
| `npm run smoke` | Abre o app, testa o IPC e fecha |
| `npm run dist` | Gera `dist\win-unpacked` (pasta portátil) |
| `npm run dist:portable` | Gera o `.exe` único |

### Configuração (`package.json`)

- `main`: `electron/main.js`.
- `build.appId`: `br.com.painelcontexto.app`.
- `build.productName`: `Painel de Contexto`.
- `build.files`: `electron/`, `nucleo/`, `tela/`, `favicon.ico`,
  `package.json`.
- `build.win.target`: `dir` x64.
- `build.portable.artifactName`: `PainelContexto-portatil-${version}.exe`.
- `asar: true`.

### Observações

- Não há instalador. A pasta é o artefato recomendado.
- Sem assinatura de código: o Windows pode mostrar aviso do SmartScreen.
- `electron` e `electron-builder` são devDependencies; o app empacotado não
  depende de Node instalado.
- `npm audit --omit=dev` = 0 vulnerabilidades em runtime. O audit completo pode
  acusar avisos na cadeia de build; revisar antes de publicar.

## 10. Testes e verificação

### Automatizados

- `npm test`: 11 testes do leitor — normalização, `dividirLinha` com `\|`,
  resolução de pasta, três seções, campos, template vazio, inconsistência,
  yaml, anotações e listagem de pastas.
- `npm run smoke`: abre o Electron com depuração remota, espera a ponte
  `window.painel`, chama `ler` no fixture e confere título, contexto, ativas,
  dia e primeiro ID; fecha sozinho.
- Smoke do empacotado:
  `node testes/smoke-electron.js "dist\win-unpacked\Painel de Contexto.exe"`.
- Smoke do `.exe` único:
  `node testes/smoke-electron.js "dist\PainelContexto-portatil-0.12.0.exe"`.

### Manuais/contratuais

- pasta sem contexto ⇒ mensagem clara;
- template vazio ⇒ 0 pendências sem erro;
- título com `<script>` ⇒ exibido como texto;
- `Ativas` declarado diferente do calculado ⇒ alerta;
- abrir o app real com a pasta de um projeto e conferir os cards.

## 11. Limites conhecidos

- Coluna renomeada ⇒ campo aparece vazio no card (sem erro).
- `status` ou `ID` fora do padrão ⇒ fora da contagem ou ignorado.
- O painel mostra só os dois arquivos; não calcula nada a partir do `log.md` ou
  do git.
- Auto-refresh por polling de 10 s (será trocado por `fs.watch`).
- Build x64; não há arm64 configurado.
- Sem assinatura de código/auto-update.
- O `.exe` único extrai para o TEMP a cada abertura e demora mais.
- `dados/` precisa ser gravável ao lado do executável; senão usa `userData`.
- A versão 0.1 exige PHP 8.1+ e é Windows-only no `.bat`.
- O painel lista qualquer pasta escolhida; não distribuir com dados reais.

## 12. Versão 0.1 (legada)

- Código e documentação em `old/`.
- Permanece **congelada**: só alterar com comando explícito.
- A documentação completa está em `old/painel-contexto.md`; o README original,
  em `old/README.md`.
- O `.bat` usa `%~dp0`, então funciona dentro de `old/`.
- Segurança: só `127.0.0.1`/`::1` e hosts locais; não publicar em servidor
  público.
- O leitor PHP é a referência de paridade para o leitor Node.

## 13. Evolução planejada

### Fase 2 — experiência de app (próximo passo)

- trocar o polling de 10 s por `fs.watch` com debounce;
- lembrar tamanho/posição da janela;
- gerar `.zip` da pasta portátil e atalho com ícone;
- opcional: bandeja do sistema e iniciar com o Windows;
- melhorar mensagens de erro e estado vazio.

### Fase 3 — publicação

- remover qualquer caminho pessoal dos exemplos;
- definir licença (decisão do usuário);
- documentar requisitos e release no GitHub;
- decidir o futuro da versão web 0.1 (manter, congelar ou remover);
- revisar dependências de build antes de publicar.

### Fase 4 — gerenciador/editor

- escrita isolada em `nucleo/gravador.js` (nunca no leitor);
- gravação atômica (temporário + renomear);
- hash/data de modificação para detectar alteração externa;
- confirmação explícita, backup do `AGENTS.md` e recálculo de “Ativas”;
- respeitar as regras da seção 2 e o contrato da seção 7.

### Fase 5 — instalador de contexto

- copiar o conteúdo de um modelo para a raiz de um projeto novo;
- painel de opções por pasta (sem contexto / com contexto);
- validação de destino, não seguir links simbólicos, não sobrescrever sem
  decisão;
- origem fixa em `Insrucoes/`, nunca caminho vindo da tela.

## 14. Protocolo de documentação e sessão

Ao concluir uma etapa:

1. atualizar **Histórico de versões**;
2. atualizar **Estado atual e próximo passo**;
3. atualizar a seção técnica afetada;
4. subir um minor em `package.json`;
5. rodar os testes mínimos;
6. aguardar `PODE COMMITAR` para commit + push + tag.

Ao iniciar uma sessão: ler `AGENTS.md`, depois este documento nas seções
“Estado atual e próximo passo”, “Histórico de versões” e “Pontos em aberto”.
Verificar `git status`/`git log` e o código relevante.

## 15. Pontos em aberto

- **Licença** do repositório (o agente não escolhe).
- **Nome final** do produto e `appId`.
- **Plataformas**: só x64 ou também arm64?
- **Versão web 0.1**: manter, congelar ou remover no futuro?
- **`.exe` único**: continuar gerando ou apenas a pasta portátil?
- **Auto-update e assinatura de código**: quando e se serão adicionados.
- **Gerenciador/editor**: quais arquivos serão editáveis primeiro e como
  registrar no `log.md`.
- **Instalação de contexto**: política para arquivos já existentes e backup do
  `AGENTS.md`.
- **Idioma**: documentação e interface só em pt-BR ou também em inglês?

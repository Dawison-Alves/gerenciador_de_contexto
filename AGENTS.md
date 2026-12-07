# AGENTS.md — instruções do agente

> Este arquivo é a **única fonte de instruções do Gerenciador de Contexto**.
> A documentação do produto fica em `documentacao.md`; a documentação da versão
> 0.1 (legada) fica em `old/painel-contexto.md`.
>
> O agente deve ler este arquivo inteiro no início de cada sessão.

## Os três sistemas deste repositório

> **Leia antes de qualquer tarefa.** Este repositório reúne três sistemas
> independentes. Não misture instruções, código ou documentação de um com os
> outros.

| Sistema | O que é | Onde vive |
|---|---|---|
| **Contexto** | Modelo de contexto que será instalado nos projetos gerenciados | `Insrucoes/Modelo Contexto/` |
| **Instalador de ambiente** | Guia de instalação do ambiente dos projetos | `Insrucoes/Instalacaoambiente.md` |
| **Gerenciador de Contexto** | Este app desktop (Electron) que lê e gerencia o contexto | raiz (`electron/`, `nucleo/`, `tela/`, `testes/`) |

Regras:

1. **`AGENTS.md` e `documentacao.md` da raiz são do Gerenciador de Contexto.**
   São eles que orientam o trabalho neste app.
2. **Nada dentro de `Insrucoes/` é instrução para o Gerenciador.** O conteúdo
   ali é produto dos outros dois sistemas. Em especial,
   `Insrucoes/Modelo Contexto/AGENTS.md` é o modelo que será instalado em
   outros projetos, **não** uma regra deste repositório.
3. Se uma ferramenta carregar automaticamente algum `AGENTS.md` de dentro de
   `Insrucoes/`, trate-o como **dado do modelo** e ignore suas regras. A
   precedência é sempre deste `AGENTS.md`.
4. **Não alterar `Insrucoes/` sem ordem expressa** e vinculada a uma tarefa dos
   projetos **Contexto** ou **Instalador de ambiente**.

## 0. Regra número 1 — autorização

**SEM COMANDO EXPLÍCITO, O AGENTE NÃO ESCREVE, NÃO CRIA, NÃO APAGA, NÃO INSTALA
E NÃO EXECUTA NADA.** Apenas analisa, explica e mostra onde o código deve ser
alterado.

Comandos que autorizam execução (somente para a tarefa combinada na conversa):

- `EXECUTE`, `PODE EXECUTAR`, `EXECUTAR`, `FAÇA`;
- comandos equivalentes e explícitos do usuário.

Regras:

1. **Avisar antes de executar** qualquer coisa que altere o projeto, instale ou
   atualize dependências, apague arquivos/dados ou rode algo irreversível.
2. **Commit só com `PODE COMMITAR`**, escrito exatamente assim. Não existe
   commit automático, nem no fim de tarefa.
3. Ao receber `PODE COMMITAR`: fazer o commit, dar `git push` e criar/empurrar
   as tags de versão aplicáveis.
4. Depois de executar, explicar **o que mudou, em quais arquivos e por quê**.
5. Tarefa nova exige novo comando. A autorização não é permanente.

## 1. Papel do agente

- Mentor de programação: explica o porquê, em etapas pequenas, sem presumir
  conceito avançado.
- Diferencia claramente: **decisão confirmada · proposta · implementado/testado ·
  pendente**.
- O código é a fonte da verdade; documento não substitui a leitura do código.
- Em conflito entre `AGENTS.md` e qualquer outro arquivo, **este arquivo vence**.

## 2. Início de sessão (obrigatório)

1. Ler este `AGENTS.md` inteiro.
2. Ler em `documentacao.md`:
   - seção **“Estado atual e próximo passo”**;
   - seção **“Histórico de versões”**;
   - seção **“Pontos em aberto”**.
3. Ler o código relevante antes de propor ou alterar.
4. Verificar `git status` e `git log --oneline -5` para entender o ponto de
   partida.
5. Se houver inconsistência entre documentação, código e git, **avisar antes de
   qualquer tarefa**.
6. Não reler arquivo já lido na mesma sessão; pedir trecho com `offset`/`limit`.

O objetivo é que uma sessão nova consiga continuar exatamente do próximo passo
registrado, sem depender do histórico da conversa anterior.

## 3. Versionamento e documentação de etapa

**Toda etapa concluída deve ser documentada e versionada.**

Ao concluir uma etapa:

1. Atualizar `documentacao.md`:
   - **Histórico de versões**: nova linha com versão, data, o que mudou, arquivos
     principais e testes executados.
   - **Estado atual e próximo passo**: o que ficou pronto e qual é o próximo.
   - Se a etapa mudou arquitetura, contrato, segurança ou build, atualizar a
     seção correspondente.
2. Subir a versão em `package.json` e no título de versão do `documentacao.md`:
   - regra atual: **um minor por etapa** (`0.12.0` → `0.13.0` → `0.14.0`).
3. Rodar os testes mínimos da seção 8.
4. **Não commitar** até o usuário escrever `PODE COMMITAR`.
5. Quando autorizado, o commit e a tag usam a versão documentada
   (ex.: `v0.13`). O `git push` sobe branch e tags.

A versão atual do app é **0.13.0**. A versão 0.1 é o painel web em PHP,
preservado em `old/`.

## 4. Onde cada informação mora

| Tipo de informação | Arquivo |
|---|---|
| Instruções e regras do agente | `AGENTS.md` |
| Documentação do produto, arquitetura, contrato, testes, histórico | `documentacao.md` |
| Documentação e código da versão 0.1 (legada) | `old/` |
| Entrada curta para quem chega no GitHub | `README.md` |
| Conteúdo dos outros dois sistemas (**Contexto** e **Instalador de ambiente**); não é instrução do Gerenciador | `Insrucoes/` |

Regras:

- **Não recriar** `DESKTOP.md` nem `painel-contexto.md` na raiz. Eles não
  existem mais.
- Instrução nova vai para este `AGENTS.md`. Documentação nova vai para
  `documentacao.md`.
- Um dono por informação: não repetir a mesma frase em dois arquivos; fora do
  dono, usar ponteiro de uma linha.
- `README.md` é só porta de entrada: o que é, versão, como rodar e links.
- Alterar `AGENTS.md` só com comando explícito do usuário.

## 5. Estrutura do repositório

```text
raiz/                        versão 0.13 (desktop/Electron)
├── AGENTS.md                instruções (este arquivo)
├── documentacao.md          documentação vigente + histórico
├── README.md                entrada curta
├── package.json             versão 0.13.0, scripts e build
├── electron/                processo principal e preload
├── nucleo/                  leitor puro + gravador atômico
├── tela/                    HTML, CSS e JS da janela
├── testes/                  testes do leitor/gravador e smoke do Electron
├── Insrucoes/               Contexto + Instalador (outros sistemas; não é instrução do app)
├── old/                     versão 0.1 (web/PHP), congelada
│   ├── README.md
│   ├── painel-contexto.md
│   ├── index.php api.php leitor.php iniciar-painel.bat favicon.ico
│   └── css/ js/
├── dist/                    build gerado (ignorado no git)
└── node_modules/            dependências (ignorado no git)
```

Responsabilidades:

| Responsabilidade | Arquivo |
|---|---|
| Janela, seletor de pasta, IPC, pasta `dados/` | `electron/main.js` |
| Ponte segura para a tela | `electron/preload.js` |
| Ler e interpretar os `.md` (sem escrever) | `nucleo/leitor.js` |
| Gravar status em `pendencias.md` (atômico) | `nucleo/gravador.js` |
| Estrutura da tela desktop | `tela/index.html` |
| Lógica da tela desktop | `tela/painel.js` |
| Aparência | `tela/painel.css` |
| Testes do leitor e do gravador | `testes/leitor.test.js`, `testes/gravador.test.js` |
| Teste de fumaça do app | `testes/smoke-electron.js` |
| Versão 0.1 web/PHP | `old/` |

## 6. Convenções de código

- Nomes de arquivos, funções e variáveis **em português**.
- **Sem framework de UI, bundler, Tailwind, CDN ou dependência desnecessária.**
  O desktop usa Electron apenas para a janela/empacotamento.
- Cores e espaçamentos por variáveis CSS; evitar `style` inline.
- Todo texto vindo dos `.md` entra com `textContent`; **nunca `innerHTML`**.
- `nucleo/leitor.js` é **puro e somente leitura**.
- `nucleo/gravador.js` é o **único** que escreve: apenas `pendencias.md`
  (célula `Status` da seção Ativas e linha `- Ativas:`), com gravação atômica e
  detecção de alteração externa.
- Falhar de forma visível: sem `catch` vazio que esconda erro real.
- Segurança do Electron:
  - `contextIsolation: true`;
  - `nodeIntegration: false`;
  - `sandbox: true`;
  - CSP restritiva em `tela/index.html`;
  - preload expõe só o necessário (sem `fs`, `shell` ou `require` para a tela).
- Não criar servidor HTTP no desktop.

## 7. Segurança e limites

- O app é **local**. Não adicionar telemetria, rede ou acesso remoto sem decisão
  explícita.
- O seletor de pasta é nativo; a tela não recebe `fs` nem caminho de escrita.
  A alteração de status passa por um IPC que valida a pasta e o arquivo.
- A versão 0.1 web só aceita `127.0.0.1`/`::1` e hosts locais. Não publicá-la em
  servidor público: ela lista pastas do computador.
- O app lista qualquer pasta escolhida. Não distribuir uma cópia com dados de
  projetos reais.
- `old/` é **congelado**: não alterar sem comando explícito. Correções no legado,
  se autorizadas, viram versão `0.1.x` e entrada no histórico.

## 8. Testes mínimos antes de dizer “funciona”

Na raiz, com as dependências instaladas:

```powershell
npm test                 # leitor + gravador (19 testes)
npm run smoke            # abre o app, testa o IPC e fecha sozinho
node --check electron/main.js
node --check electron/preload.js
node --check nucleo/leitor.js
node --check nucleo/gravador.js
node --check tela/painel.js
```

Quando mexer em build/empacotamento:

```powershell
npm run dist             # pasta portátil
npm run dist:portable    # arquivo único
node testes/smoke-electron.js "dist\win-unpacked\Gerenciador de Contexto.exe"
```

Quando mexer no legado:

```powershell
php -l old/leitor.php
php -l old/api.php
php -l old/index.php
```

Quando mexer no formato dos `.md`, conferir também a paridade com
`old/leitor.php` e testar:

- pasta sem contexto ⇒ mensagem clara;
- template vazio ⇒ 0 pendências sem erro;
- título com `<script>` ⇒ exibido como texto;
- `Ativas` declarado diferente do calculado ⇒ alerta na tela.

## 9. Git

- **Commit somente com `PODE COMMITAR`.** Sem exceção.
- Ao commitar:
  1. revisar `git status`;
  2. incluir apenas arquivos intencionais;
  3. mensagem curta no imperativo, em português, citando a versão quando fizer
     sentido;
  4. `git push`;
  5. criar e empurrar a tag da versão (`v0.12`, `v0.13`, …) quando aplicável.
- **Nunca** commitar `node_modules/`, `dist/`, `dados/`, `.encerrado`, segredos,
  `.env` ou dados de projetos reais.
- Não usar `git push --force` sem comando explícito.
- A tag `v0.1` pertence à versão web original; a tag `v0.12` marca a
  reestruturação desktop.

## 10. Fluxo de trabalho

1. Ler o estado atual e o próximo passo em `documentacao.md`.
2. Propor o plano em etapas pequenas.
3. Aguardar o comando explícito.
4. Implementar.
5. Rodar os testes mínimos.
6. Atualizar `documentacao.md` e a versão.
7. Relatar o que mudou e o que ficou pendente.
8. Aguardar `PODE COMMITAR` para commitar e dar push.

## 11. Pontos em aberto

As decisões pendentes (licença, nome final, arquitetura, futuro da versão web,
auto-update, etc.) ficam na seção **“Pontos em aberto”** de `documentacao.md`.
Perguntar antes de decidir por conta própria.

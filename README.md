# Gerenciador de Contexto

App desktop que lê as pendências de um sistema de contexto
(`pendencias.md` + `estado-atual.md`) e permite **alterar manualmente o status**
de cada pendência. A versão atual é um **app portátil** em Electron, sem
navegador, sem PHP e sem instalação.

**Versão atual:** 0.13.0

## Rodar o app

1. Copie a pasta `dist\win-unpacked` inteira (ou use o release).
2. Execute `Gerenciador de Contexto.exe`.
3. Escolha a pasta do projeto — a raiz com `contexto/` ou a própria pasta do
   contexto.

Não instala nada. As preferências ficam em `dados/`, ao lado do executável.

## O que ele faz

- Mostra as pendências por status, prioridade, origem e seção.
- **Alterar status** grava apenas a célula `Status` da seção Ativas e a linha
  `- Ativas: N` de `pendencias.md`, com gravação atômica e aviso de alteração
  externa.
- Itens de `Concluídas` e `Descartadas` têm o status fixado pela seção.
- Rodapé fixo com a versão em uso.

## Desenvolver

```powershell
npm install
npm start
```

Testes e build:

```powershell
npm test                # leitor + gravador (19 testes)
npm run smoke           # abre o app, testa o IPC, altera status e fecha
npm run dist            # pasta portátil em dist\win-unpacked
npm run dist:portable   # um .exe único (extrai para o TEMP ao abrir)
```

## Os três sistemas do repositório

Este repositório reúne três sistemas independentes:

- **Gerenciador de Contexto** — este app (raiz: `electron/`, `nucleo/`, `tela/`).
- **Contexto** — modelo instalado nos projetos (`Insrucoes/Modelo Contexto/`).
- **Instalador de ambiente** — guia dos projetos
  (`Insrucoes/Instalacaoambiente.md`).

`Insrucoes/` é produto dos outros dois sistemas, não instrução deste app.

## Documentação

- **`AGENTS.md`** — instruções e regras do agente.
- **`documentacao.md`** — arquitetura, contrato dos `.md`, interface, build,
  testes, limites, histórico de versões e próximo passo.

## Versão 0.1 (legada)

O painel web em PHP foi preservado em **`old/`**, com seu README e sua
documentação originais. Para usá-lo, abra `old/iniciar-painel.bat` (requer
PHP 8.1+).

## Licença

Ainda não definida. Decisão do usuário, registrada em `documentacao.md`.

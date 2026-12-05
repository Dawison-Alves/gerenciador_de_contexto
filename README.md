# Painel de contexto

Leitor **somente leitura** das pendências de um sistema de contexto
(`pendencias.md` + `estado-atual.md`). A versão atual é um **app desktop
portátil** em Electron, sem navegador, sem PHP e sem instalação.

**Versão atual:** 0.12.0

## Rodar o app

1. Copie a pasta `dist\win-unpacked` inteira (ou use o release).
2. Execute `Painel de Contexto.exe`.
3. Escolha a pasta do projeto — a raiz com `contexto/` ou a própria pasta do
   contexto.

Não instala nada. As preferências ficam em `dados/`, ao lado do executável.

## Desenvolver

```powershell
npm install
npm start
```

Testes e build:

```powershell
npm test                # leitor
npm run smoke           # abre o app, testa o IPC e fecha
npm run dist            # pasta portátil em dist\win-unpacked
npm run dist:portable   # um .exe único (extrai para o TEMP ao abrir)
```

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

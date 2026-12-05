# Estado atual

```yaml
ultima_atualizacao: null   # vira data no primeiro checkpoint
dia_de_trabalho: null      # primeira vez: abrir o dia
jornada_iniciada_em: null
status_dia: null           # aberto | fechado (da jornada; o projeto não termina)
```
---------------------------------------------------------------------------------------------
## Anotações manuais

> Inbox de ideias do usuário. O agente pode inserir **apenas o prefixo `P-###`**
> na linha, em comando autorizado. Não altera o texto, não reordena, não
> remove. Se a linha desaparecer, a pendência com o mesmo ID vai para
> `analise` (nunca é excluída). Regra completa em `AGENTS.md`.

> Adicione aqui ideias/observações rápidas.

---------------------------------------------------------------------------------------------

> YYYY-MM-DD HH:MM — resumo curto do último checkpoint/fechamento. O que mudou,
> por quê, o que ficou pendente. Sem código aqui; detalhe vai no dono.
> `contexto/arquivo/estado-AAAA-MM.md`; o rastro curto continua no `log.md`.

## Funciona

- [Feature/tela] — resumo curto do comportamento atual.
- [Feature/tela] — resumo curto.

## Pendências

- Registro único em `pendencias.md` (contagem e fila ativa). Este arquivo não
  conta.

## Próximo passo

1. [Primeira ação concreta do projeto]

## Documentação

- Base por sessão: `mapa.md` + este arquivo + `pendencias.md` (resumo e fila
  ativa).
- `telas/`, `decisoes.md`, `armadilhas.md`, `padroes-projeto.md`: só se for o assunto.
- `log.md`: só o topo (~15 entradas). `contexto/arquivo/`: não se lê.
- Checar doc × código: `node contexto/ferramentas/checar-sincronia.js`.

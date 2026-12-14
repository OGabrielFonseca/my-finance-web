# Novo visual do frontend — Design

**Data:** 14/12/2026 · **Status:** aprovado pelo Gabriel (mockup "MyFinance: nova direção visual", https://claude.ai/artifact/DYUER7xHeXxUUn1VSrRHkb)

## Problema

O tema atual é o Aura com primária monocromática (preto/cinza, "Noir") sobre slate. Tudo tem o mesmo peso: os cards
são caixas com borda, o menu é igual ao conteúdo, e as listas não mostram ícones de categoria, banco ou empresa.

## Direção

- **Menu lateral escuro** (slate-900), com marca, item ativo em pílula clara e contador de importações.
- **Conteúdo em fundo cinza claro**, cards brancos com cantos de 16px, borda suave e sombra leve. No tema escuro,
  fundo slate-950 e cards slate-900.
- **Uma cor de destaque, índigo** (`primary` do preset = paleta indigo do Aura). Verde (emerald-700) e vermelho
  (rose-700) só para receita e despesa.
- **Tipografia Inter** (self-hosted via `@fontsource-variable/inter`), números com `tabular-nums`.
- **Avatares de entidade**: cada linha de lançamento, conta ou categoria tem um quadrado arredondado com, em ordem de
  preferência, o logo (URL), o ícone da categoria tingido com a cor da categoria, ou as iniciais.
- **Chips de categoria** com ícone e cor nas listas.

## Escopo

### Fase 1 — só frontend (este documento)

1. Preset (primária índigo, raios maiores) e tokens globais (`styles.css`): fundo, cores de receita/despesa, fonte.
2. `ShellComponent`: sidebar escura com marca; cabeçalho só com tema e usuário; drawer no celular igual.
3. Componentes compartilhados novos em `shared/ui`: `CardComponent` (seção com título e ações),
   `EntityAvatarComponent` (logo → ícone → iniciais) e `CategoryChipComponent`. `StatCardComponent` ganha ícone tingido.
4. Dashboard: indicadores, despesas por categoria com avatares, contas com saldo atual e últimos 5 lançamentos.
5. Lançamentos: coluna de descrição com avatar (ícone da categoria), coluna de categoria com chip.
6. Contas e categorias: avatares no lugar das bolinhas.

Sem mudança de contrato com a API. As contas do dashboard usam `GET /accounts` e `GET /accounts/{id}/balance`; os
últimos lançamentos usam `GET /transactions?size=5&sort=transactionDate,desc`.

### Fase 2 — logos (API + front, depende das correções da Pluggy na dev)

- **Bancos:** o conector da Pluggy tem `imageUrl` (SVG em `cdn.pluggy.ai/assets/connector-icons/<id>.svg`) e
  `primaryColor`. A API passa a guardar isso na conexão e expõe `institutionLogoUrl` em contas e resumos de conta.
- **Empresas:** a transação da Pluggy pode trazer `merchant` (nome, razão social, CNPJ, categoria), sem logo. A API
  expõe `merchantName` no lançamento importado; o logo vem de um serviço por domínio (Brandfetch: grátis até 1 mi
  req/mês, sem atribuição, só hotlink — o navegador carrega direto da CDN, a API não baixa nem guarda a imagem).
  Resolver nome/CNPJ → domínio é a parte aberta; será desenhada na fase 2.

## Fora do escopo

Trocar PrimeNG, PrimeIcons ou ECharts; redesenhar formulários e diálogos; agrupar a tabela de lançamentos por dia
(fica para depois: exige trocar o `p-table` paginado por outra lista).

# Metas financeiras (frontend) — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** tela `/goals` com cards, aporte/retirada, histórico e card no dashboard.

**Architecture:** feature `features/goals` no padrão das demais (`data/`, um componente por tela/diálogo, `index.ts` com a API
pública). `GoalApiService` estende `CrudApiService` e adiciona `unarchive` e as rotas de `entries`. A grade de cards usa
`injectCrudList` (100 por página); o histórico usa `<app-data-table>` sobre `entriesOf(goalId)`.

**Tech Stack:** Angular 21 (signals, standalone), PrimeNG 21, Tailwind, Vitest (`ng test`).

**Spec:** `docs/superpowers/specs/2026-12-14-metas-design.md` (contrato da API em my-finance-api#2).

## Global Constraints

- Textos em português direto no código; datas da API como `LocalDate` (`toLocalDate`/`fromLocalDate`).
- Sem cor fixa nova: usar tokens do tema (`text-primary`, `bg-surface-0`), para o visual novo entrar por cima.

## Review Focus

- Meta atingida, prazo vencido, com prazo e sem prazo mostram dicas diferentes (`goal-display.spec.ts`).
- Retirada com guardado zero fica desabilitada; erro 422 da API aparece no formulário (interceptor padrão).
- Meta arquivada não mostra aportar/retirar nem editar/excluir movimentações.

---

### Task 1: Dados e apresentação
- [ ] `data/goal.model.ts`, `data/goal-api.service.ts`, `data/goal-display.ts` (`GOAL_ICONS`, `goalIcon`, `goalHint`) com `goal-display.spec.ts`.

### Task 2: Telas
- [ ] `form/goal-form`, `entry-form/goal-entry-form`, `history/goal-history`, `list/goal-list.page`, `goals.routes.ts`; rota e item "Metas" (`pi pi-flag`) no menu.

### Task 3: Dashboard e docs
- [ ] `summary/goals-summary.component` exportado em `index.ts`, inserido no fim do dashboard; `docs/escopo-frontend.md`.
- [ ] `ng build`, `ng lint`, `ng test`; conferir as telas no navegador contra a API local.

# Metas financeiras — design (API e frontend)

Data: 2026-12-14 · Status: aprovado pelo Gabriel (proposta da thread "Implementar metas financeiras")

## Intenção

Acompanhar objetivos de economia (reserva de emergência, viagem, carro) e ver quanto falta e se o ritmo está bom.
O dinheiro guardado costuma ficar misturado nas contas do usuário, então o progresso vem de **aportes e retiradas
registrados na própria meta**, não do saldo de uma conta.

## Objetivos

- Cadastrar metas com nome, ícone, valor-alvo e prazo opcional.
- Registrar aportes e retiradas (data, valor, descrição opcional) e ver o histórico.
- Ver o progresso: valor guardado, percentual, quanto falta e, com prazo, quanto guardar por mês.
- Meta fica "Atingida" ao chegar no alvo; pode ser arquivada.
- Resumo das metas no dashboard.

## Não objetivos

- Aportes **não** geram lançamentos nem mexem no saldo das contas.
- Sem vínculo com conta, investimento ou categoria.
- Sem metas de gasto (isso é o orçamento) e sem notificações.

## Abordagens consideradas

| Abordagem | Como | Avaliação |
|---|---|---|
| **Aportes registrados na meta** (escolhida) | Tabela `goal_entry`; guardado = soma dos aportes − retiradas | Funciona com o dinheiro misturado nas contas; segue o padrão "derivado, não armazenado" |
| Saldo de uma conta vinculada | Progresso = saldo da conta | Exige uma conta por objetivo, que o usuário não tem |
| Lançamentos marcados para a meta | Transferência/categoria ligada à meta | Acopla `goal` a `transaction` e mexe em saldo, o que o Gabriel não quer |

## API (my-finance-api)

Módulo novo `goal`, no padrão do `budget` (use case por endpoint, `UserOwnedEntity`, `ErrorCode`, MapStruct).
Não depende de nenhum outro módulo.

### Modelo

`goal`: `id`, `user_id`, `name` (até 100), `icon` (até 50, classe do PrimeIcons, opcional), `target_amount` (> 0),
`target_date` (opcional), `archived`, auditoria. Nomes podem repetir.

`goal_entry`: `id`, `goal_id` (FK, `ON DELETE CASCADE`), `type` (`DEPOSIT` | `WITHDRAWAL`), `date`, `amount` (> 0),
`description` (até 255, opcional), auditoria. Sem `user_id`: a posse vem da meta.

Migration `0016-create-goal.sql`.

### Derivados (calculados na leitura)

- `savedAmount` = Σ aportes − Σ retiradas.
- `progress` = `savedAmount / targetAmount` em percentual, 2 casas, limitado a 100.
- `remainingAmount` = `max(0, targetAmount − savedAmount)`.
- `status`: `ACHIEVED` se `savedAmount >= targetAmount`, senão `IN_PROGRESS`. Arquivada continua com o status calculado
  e traz `archived = true`.
- `monthlyNeeded`: só com prazo, não atingida e prazo não vencido. Meses = do mês atual até o mês do prazo, inclusive
  (mínimo 1); valor = `remainingAmount / meses`, arredondado para cima em centavos. Nulo nos outros casos.
- `overdue`: `true` quando há prazo, já passou (antes de hoje) e a meta não foi atingida.

### Regras

- Retirada não pode deixar o guardado negativo (422 `goal.INSUFFICIENT_SAVED_AMOUNT`), também ao editar ou excluir um aporte.
- Meta arquivada não aceita aporte/retirada nem edição de movimentações (422 `goal.GOAL_ARCHIVED`). Editar os dados da meta
  arquivada também é bloqueado; dá para desarquivar.
- Excluir a meta exclui as movimentações.
- Data da movimentação não pode estar no futuro (422 `goal.ENTRY_DATE_IN_FUTURE`).

### Endpoints

| Método e rota | Uso |
|---|---|
| `GET /api/v1/goals?archived=&name=` | Lista paginada (padrão: `archived=false` no front; ordena por `createdAt` desc) |
| `POST /api/v1/goals` | `{ name, icon?, targetAmount, targetDate? }` → 201 |
| `GET/PUT/DELETE /api/v1/goals/{id}` | PUT com os mesmos campos do POST; DELETE 204 |
| `PATCH /api/v1/goals/{id}/archive` e `/unarchive` | 204, como em contas |
| `GET /api/v1/goals/{id}/entries` | Movimentações paginadas, `date` desc |
| `POST /api/v1/goals/{id}/entries` | `{ type, date, amount, description? }` → 201 com a movimentação |
| `PUT/DELETE /api/v1/goals/{id}/entries/{entryId}` | Edita ou exclui (204) |

`GoalResponse`: `id, name, icon, targetAmount, targetDate, archived, savedAmount, remainingAmount, progress, status,
monthlyNeeded, overdue, createdAt, updatedAt`. `GoalEntryResponse`: `id, type, date, amount, description, createdAt, updatedAt`.

O dashboard do front usa `GET /goals?archived=false`; não há endpoint novo no dashboard.

## Frontend (my-finance-web)

- Item "Metas" no menu (`pi pi-flag`), rota `/goals`, depois de "Orçamentos".
- Página com grade de cards (não tabela): ícone, nome, barra de progresso, "R$ guardado de R$ alvo", percentual, prazo e
  "Guarde R$ X/mês" (ou "Prazo vencido" / "Atingida"). Filtro Ativas/Arquivadas. Botão "Nova meta".
- Ações no card: aportar, retirar, ver histórico, editar, arquivar/desarquivar, excluir.
- Formulário da meta: nome, ícone (lista fixa de ícones do PrimeIcons), valor-alvo, prazo opcional.
- Formulário de movimentação: tipo (aporte/retirada), data (padrão hoje), valor, descrição.
- Histórico em um diálogo com a lista paginada das movimentações, com editar e excluir.
- Dashboard: card "Metas" com até 3 metas em andamento (barra e percentual) e link "Ver todas".
- Visual segue o novo design aprovado (cards brancos arredondados, acento índigo) usando os componentes compartilhados,
  para não precisar refazer quando o tema novo entrar.

## Decisões deixadas ao implementador

Textos de UI, lista de ícones, layout responsivo da grade, testes (unitários na API com Mockito; specs no front para cálculos).

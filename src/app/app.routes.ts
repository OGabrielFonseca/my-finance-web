import type { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/auth/auth.guards';
import { NotFoundPage } from './core/layout/not-found.page';
import { ShellComponent } from './core/layout/shell.component';

export const routes: Routes = [
  { path: 'login', canActivate: [guestGuard], loadChildren: () => import('./features/auth/auth.routes') },
  { path: 'register', canActivate: [guestGuard], loadChildren: () => import('./features/auth/register.routes') },
  // Sem guard: o perfil leva ao "Esqueci a senha" (conta do Google criando a primeira senha) e o link do e-mail
  // precisa abrir mesmo com uma sessão ativa no navegador.
  { path: 'esqueci-senha', loadChildren: () => import('./features/auth/forgot-password.routes') },
  { path: 'redefinir-senha', loadChildren: () => import('./features/auth/reset-password.routes') },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadChildren: () => import('./features/dashboard/dashboard.routes') },
      { path: 'transactions', loadChildren: () => import('./features/transactions/transactions.routes') },
      { path: 'recurring', loadChildren: () => import('./features/recurring/recurring.routes') },
      { path: 'imports', loadChildren: () => import('./features/imports/imports.routes') },
      { path: 'accounts', loadChildren: () => import('./features/accounts/accounts.routes') },
      { path: 'categories', loadChildren: () => import('./features/categories/categories.routes') },
      { path: 'credit-cards', loadChildren: () => import('./features/credit-cards/credit-cards.routes') },
      { path: 'budgets', loadChildren: () => import('./features/budgets/budgets.routes') },
      { path: 'goals', loadChildren: () => import('./features/goals/goals.routes') },
      { path: 'investments', loadChildren: () => import('./features/investments/investments.routes') },
      { path: 'integrations', loadChildren: () => import('./features/integrations/integrations.routes') },
      { path: 'profile', loadChildren: () => import('./features/profile/profile.routes') },
      { path: '**', component: NotFoundPage },
    ],
  },
];

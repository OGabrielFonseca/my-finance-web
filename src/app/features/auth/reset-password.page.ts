import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthApiService } from '@core/auth/auth-api.service';
import { AuthStoreService } from '@core/auth/auth-store.service';
import { FieldComponent, injectFormSubmit } from '@shared/forms';
import { NotifierService } from '@shared/ui';
import { Button } from 'primeng/button';
import { Message } from 'primeng/message';
import { Password } from 'primeng/password';

/** Destino do link do e-mail de redefinição (`/redefinir-senha?token=...`, montado pela API). */
@Component({
  selector: 'app-reset-password-page',
  imports: [ReactiveFormsModule, RouterLink, FieldComponent, Button, Message, Password],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reset-password.page.html',
})
export class ResetPasswordPage {
  private readonly api = inject(AuthApiService);
  private readonly auth = inject(AuthStoreService);
  private readonly router = inject(Router);
  private readonly notifier = inject(NotifierService);

  /** Preenchido pelo query param ?token= (withComponentInputBinding). */
  readonly token = input<string>();

  // Mesmos limites do cadastro (8 a 72 caracteres).
  protected readonly form = inject(NonNullableFormBuilder).group({
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });
  protected readonly submit = injectFormSubmit(
    this.form,
    (value, context) => this.api.resetPassword({ token: this.token() ?? '', newPassword: value.newPassword }, context),
    () => {
      this.notifier.success('Senha redefinida. Entre com a nova senha.');
      // A sessão aberta neste navegador pode ser de outra conta: encerra (o logout já leva ao login).
      if (this.auth.isAuthenticated()) this.auth.logout();
      else void this.router.navigateByUrl('/login');
    },
  );
}

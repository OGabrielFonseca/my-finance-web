import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthApiService } from '@core/auth/auth-api.service';
import { FieldComponent, injectFormSubmit } from '@shared/forms';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';

/** Pede o e-mail de redefinição. Também é como uma conta criada pelo Google cria a primeira senha. */
@Component({
  selector: 'app-forgot-password-page',
  imports: [ReactiveFormsModule, RouterLink, FieldComponent, Button, InputText, Message],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './forgot-password.page.html',
})
export class ForgotPasswordPage {
  private readonly api = inject(AuthApiService);

  protected readonly sentTo = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
  });
  protected readonly submit = injectFormSubmit(
    this.form,
    (value, context) => this.api.forgotPassword({ email: value.email.trim() }, context),
    () => this.sentTo.set(this.form.controls.email.value.trim()),
  );
}

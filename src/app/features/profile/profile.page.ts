import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthStoreService } from '@core/auth/auth-store.service';
import { FieldComponent, injectFormSubmit } from '@shared/forms';
import { NotifierService } from '@shared/ui';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Password } from 'primeng/password';

import { ProfileApiService } from './data/profile-api.service';

@Component({
  selector: 'app-profile-page',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, FieldComponent, Button, InputText, Message, Password],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile.page.html',
})
export class ProfilePage {
  private readonly api = inject(ProfileApiService);
  private readonly notifier = inject(NotifierService);
  protected readonly auth = inject(AuthStoreService);

  // Limites do contrato de PUT /me (name 120, email 254).
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
  });
  protected readonly submit = injectFormSubmit(
    this.form,
    (value, context) => this.api.update(value, context),
    (user) => {
      this.auth.setUser(user);
      this.notifier.success('Salvo com sucesso.');
    },
  );

  // Conta criada pelo Google não tem senha: a API responde 422 e a mensagem indica o "Esqueci a senha".
  protected readonly passwordForm = inject(NonNullableFormBuilder).group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });
  protected readonly passwordSubmit = injectFormSubmit(
    this.passwordForm,
    (value, context) => this.api.changePassword(value, context),
    () => {
      this.passwordForm.reset();
      this.notifier.success('Senha alterada.');
    },
  );

  constructor() {
    const user = this.auth.user();
    if (user) this.form.patchValue({ name: user.name, email: user.email });
  }
}

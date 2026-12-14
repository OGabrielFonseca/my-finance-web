import { enumLabel } from '@shared/i18n/enum-labels';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FieldComponent } from '@shared/forms';
import { FormFooterComponent } from '@shared/forms';
import { injectFormSubmit } from '@shared/forms';
import { InstitutionCatalogService, normalizeInstitution } from '@shared/institutions';
import { EntityAvatarComponent } from '@shared/ui';
import { AutoComplete } from 'primeng/autocomplete';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';

import { AccountApiService } from '../data/account-api.service';
import type { AccountType } from '../data/account.model';
import { ACCOUNT_TYPES } from '../data/account.model';

@Component({
  selector: 'app-account-form',
  imports: [
    ReactiveFormsModule,
    AutoComplete,
    EntityAvatarComponent,
    FieldComponent,
    FormFooterComponent,
    InputNumber,
    InputText,
    Select,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-form.component.html',
})
export class AccountFormComponent {
  private readonly api = inject(AccountApiService);
  protected readonly ref = inject(DynamicDialogRef);
  private readonly id = (inject(DynamicDialogConfig).data as { id?: string } | undefined)?.id;

  private readonly institutions = inject(InstitutionCatalogService);
  /** Bancos do catálogo da Pluggy que contêm o texto digitado (o campo continua livre). */
  protected readonly institutionSuggestions = signal<string[]>([]);

  protected readonly typeOptions = ACCOUNT_TYPES.map((value) => ({
    value,
    label: enumLabel('accountType', value),
  }));

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    type: ['CHECKING' as AccountType, Validators.required],
    institution: ['', Validators.maxLength(100)],
    initialBalance: [0, Validators.required],
  });

  protected readonly submit = injectFormSubmit(
    this.form,
    (value, context) => {
      const body = { ...value, institution: value.institution.trim() || undefined };
      return this.id ? this.api.update(this.id, body, context) : this.api.create(body, context);
    },
    () => this.ref.close(true),
  );

  protected searchInstitutions(query: string): void {
    const key = normalizeInstitution(query);
    this.institutionSuggestions.set(
      this.institutions
        .names()
        .filter((name) => normalizeInstitution(name).includes(key))
        .slice(0, 8),
    );
  }

  protected logoFor(name: string): string | null {
    return this.institutions.logoFor(name);
  }

  constructor() {
    this.institutions.load();
    if (this.id) {
      this.api
        .get(this.id)
        .subscribe((account) => this.form.patchValue({ ...account, institution: account.institution ?? '' }));
    }
  }
}

import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AccountLookupService, toAccountOptions } from '@features/accounts';
import { toLocalDate } from '@shared/data';
import { FieldComponent, FormFooterComponent, injectFormSubmit } from '@shared/forms';
import { MoneyComponent } from '@shared/ui';
import { DatePicker } from 'primeng/datepicker';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { Select } from 'primeng/select';

import { CreditCardApiService } from '../data/credit-card-api.service';

export interface PayInvoiceFormData {
  cardId: string;
  invoiceId: string;
  total: number;
  /** Conta de pagamento do cartão, sugerida no formulário. */
  paymentAccountId: string | null;
}

/** Paga o total da fatura pela conta e na data escolhidas (a API usa a categoria de sistema "Pagamento de fatura"). */
@Component({
  selector: 'app-pay-invoice-form',
  imports: [ReactiveFormsModule, FieldComponent, FormFooterComponent, MoneyComponent, DatePicker, Select],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pay-invoice-form.component.html',
})
export class PayInvoiceFormComponent {
  private readonly api = inject(CreditCardApiService);
  private readonly accountLookup = inject(AccountLookupService);
  protected readonly ref = inject(DynamicDialogRef);
  protected readonly data = inject(DynamicDialogConfig).data as PayInvoiceFormData;

  protected readonly accountOptions = computed(() => toAccountOptions(this.accountLookup.items()));

  protected readonly form = inject(NonNullableFormBuilder).group({
    accountId: [this.data.paymentAccountId ?? '', Validators.required],
    date: [new Date() as Date | null, Validators.required],
  });

  protected readonly submit = injectFormSubmit(
    this.form,
    (value, context) =>
      this.api.pay(
        this.data.cardId,
        this.data.invoiceId,
        { accountId: value.accountId, date: toLocalDate(value.date ?? new Date()) },
        context,
      ),
    () => this.ref.close(true),
  );

  constructor() {
    this.accountLookup.ensureLoaded();
  }
}

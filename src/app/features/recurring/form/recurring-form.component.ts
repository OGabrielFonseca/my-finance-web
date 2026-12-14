import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AccountLookupService, toAccountOptions } from '@features/accounts';
import { ActiveCategoryLookupService, toCategoryOptions } from '@features/categories';
import { CreditCardApiService } from '@features/credit-cards';
import type { CreditCardSummary } from '@features/credit-cards';
import { withCurrentOption } from '@shared/crud/filter';
import { MAX_PAGE_SIZE, fromLocalDate, toLocalDate } from '@shared/data';
import { FieldComponent, FormFooterComponent, injectFormSubmit } from '@shared/forms';
import { enumLabel } from '@shared/i18n/enum-labels';
import { DatePicker } from 'primeng/datepicker';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Select } from 'primeng/select';
import { SelectButton } from 'primeng/selectbutton';
import { Textarea } from 'primeng/textarea';

import { RecurringApiService } from '../data/recurring-api.service';
import type { Frequency, RecurringRule, RecurringRuleRequest, RecurringType } from '../data/recurring.model';
import { FREQUENCIES, frequencyText } from '../data/recurring.model';

export interface RecurringFormData {
  rule?: RecurringRule;
}

type Where = 'ACCOUNT' | 'CARD';

/** Criação e edição de regra. Cartão só aceita despesa. A âncora (dia, dia da semana, dia e mês) vem do início. */
@Component({
  selector: 'app-recurring-form',
  imports: [
    ReactiveFormsModule,
    FieldComponent,
    FormFooterComponent,
    DatePicker,
    InputNumber,
    InputText,
    Message,
    Select,
    SelectButton,
    Textarea,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recurring-form.component.html',
})
export class RecurringFormComponent {
  private readonly api = inject(RecurringApiService);
  private readonly accountLookup = inject(AccountLookupService);
  private readonly categoryLookup = inject(ActiveCategoryLookupService);
  private readonly cardApi = inject(CreditCardApiService);
  protected readonly ref = inject(DynamicDialogRef);
  protected readonly data = inject(DynamicDialogConfig).data as RecurringFormData;
  private readonly rule = this.data.rule;

  protected readonly typeOptions = (['EXPENSE', 'INCOME'] as const).map((value) => ({
    value,
    label: enumLabel('categoryType', value),
  }));
  protected readonly whereOptions: { value: Where; label: string }[] = [
    { value: 'ACCOUNT', label: 'Conta' },
    { value: 'CARD', label: 'Cartão' },
  ];
  protected readonly frequencyOptions = FREQUENCIES.map((value) => ({ value, label: enumLabel('frequency', value) }));

  private readonly cards = signal<CreditCardSummary[]>([]);

  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly form = this.fb.group({
    type: ['EXPENSE' as RecurringType, Validators.required],
    description: ['', [Validators.required, Validators.maxLength(200)]],
    amount: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
    where: ['ACCOUNT' as Where, Validators.required],
    accountId: [''],
    creditCardId: [''],
    categoryId: ['', Validators.required],
    frequency: ['MONTHLY' as Frequency, Validators.required],
    startDate: this.fb.control<Date | null>(new Date(), Validators.required),
    endDate: this.fb.control<Date | null>(null),
    notes: ['', Validators.maxLength(2000)],
  });

  private readonly type = toSignal(this.form.controls.type.valueChanges, {
    initialValue: this.form.controls.type.value,
  });
  protected readonly where = toSignal(this.form.controls.where.valueChanges, {
    initialValue: this.form.controls.where.value,
  });
  private readonly frequency = toSignal(this.form.controls.frequency.valueChanges, {
    initialValue: this.form.controls.frequency.value,
  });
  private readonly startDate = toSignal(this.form.controls.startDate.valueChanges, {
    initialValue: this.form.controls.startDate.value,
  });

  protected readonly accountOptions = computed(() =>
    withCurrentOption(toAccountOptions(this.accountLookup.items()), this.rule?.account ?? undefined),
  );
  protected readonly cardOptions = computed(() => {
    const options = this.cards().map((card) => ({ value: card.id, label: card.name }));
    const current = this.rule?.creditCard;
    return current && !options.some((o) => o.value === current.id)
      ? [{ value: current.id, label: current.name }, ...options]
      : options;
  });
  protected readonly categoryOptions = computed(() =>
    withCurrentOption(toCategoryOptions(this.categoryLookup.items(), this.type()), this.rule?.category),
  );
  /** Pré-visualização da frequência: "Todo dia 10". */
  protected readonly anchorText = computed(() => {
    const start = this.startDate();
    return start ? frequencyText(this.frequency(), toLocalDate(start)) : '';
  });

  protected readonly submit = injectFormSubmit(
    this.form,
    (value, context) => {
      const onCard = value.where === 'CARD';
      const body: RecurringRuleRequest = {
        type: onCard ? 'EXPENSE' : value.type,
        description: value.description.trim(),
        amount: value.amount ?? 0,
        categoryId: value.categoryId,
        accountId: onCard ? undefined : value.accountId,
        creditCardId: onCard ? value.creditCardId : undefined,
        frequency: value.frequency,
        startDate: toLocalDate(value.startDate ?? new Date()),
        endDate: value.endDate ? toLocalDate(value.endDate) : undefined,
        notes: value.notes.trim() || undefined,
      };
      return this.rule ? this.api.update(this.rule.id, body, context) : this.api.create(body, context);
    },
    () => this.ref.close(true),
  );

  constructor() {
    this.accountLookup.ensureLoaded();
    this.categoryLookup.ensureLoaded();
    this.cardApi
      .options({ archived: false }, { page: 0, size: MAX_PAGE_SIZE })
      .subscribe((page) => this.cards.set(page.items));

    if (this.rule) {
      const r = this.rule;
      this.form.patchValue({
        type: r.type,
        description: r.description,
        amount: r.amount,
        where: r.creditCard ? 'CARD' : 'ACCOUNT',
        accountId: r.account?.id ?? '',
        creditCardId: r.creditCard?.id ?? '',
        categoryId: r.category.id,
        frequency: r.frequency,
        startDate: fromLocalDate(r.startDate),
        endDate: r.endDate ? fromLocalDate(r.endDate) : null,
        notes: r.notes ?? '',
      });
    }
    this.applyWhere(this.form.controls.where.value);

    // Conta ou cartão: só um é obrigatório; cartão é sempre despesa.
    this.form.controls.where.valueChanges.pipe(takeUntilDestroyed()).subscribe((where) => this.applyWhere(where));
    // Trocar o tipo invalida a categoria escolhida (receita × despesa).
    this.form.controls.type.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.form.controls.categoryId.setValue('');
    });
  }

  private applyWhere(where: Where): void {
    const { accountId, creditCardId, type } = this.form.controls;
    accountId.setValidators(where === 'ACCOUNT' ? Validators.required : null);
    creditCardId.setValidators(where === 'CARD' ? Validators.required : null);
    if (where === 'CARD' && type.value !== 'EXPENSE') type.setValue('EXPENSE');
    if (where === 'CARD') type.disable({ emitEvent: false });
    else type.enable({ emitEvent: false });
    accountId.updateValueAndValidity({ emitEvent: false });
    creditCardId.updateValueAndValidity({ emitEvent: false });
  }
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { fromLocalDate, toLocalDate } from '@shared/data';
import { FieldComponent, FormFooterComponent, injectFormSubmit } from '@shared/forms';
import { DatePicker } from 'primeng/datepicker';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { SelectButton } from 'primeng/selectbutton';

import { GoalApiService } from '../data/goal-api.service';
import type { Goal, GoalEntry, GoalEntryType } from '../data/goal.model';

/** Nova movimentação (type define aporte ou retirada) ou edição de uma existente. */
export interface GoalEntryFormData {
  goal: Goal;
  type?: GoalEntryType;
  entry?: GoalEntry;
}

@Component({
  selector: 'app-goal-entry-form',
  imports: [ReactiveFormsModule, FieldComponent, FormFooterComponent, DatePicker, InputNumber, InputText, SelectButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './goal-entry-form.component.html',
})
export class GoalEntryFormComponent {
  private readonly api = inject(GoalApiService);
  protected readonly ref = inject(DynamicDialogRef);
  protected readonly data = inject(DynamicDialogConfig).data as GoalEntryFormData;

  protected readonly today = new Date();
  protected readonly types: { label: string; value: GoalEntryType }[] = [
    { label: 'Aporte', value: 'DEPOSIT' },
    { label: 'Retirada', value: 'WITHDRAWAL' },
  ];

  protected readonly form = inject(NonNullableFormBuilder).group({
    type: [this.data.type ?? ('DEPOSIT' as GoalEntryType), Validators.required],
    date: [new Date() as Date | null, Validators.required],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    description: ['', Validators.maxLength(255)],
  });

  protected readonly submit = injectFormSubmit(
    this.form,
    (value, context) => {
      const body = {
        type: value.type,
        date: toLocalDate(value.date ?? new Date()),
        amount: value.amount ?? 0,
        description: value.description.trim() || null,
      };
      const goalId = this.data.goal.id;
      return this.data.entry
        ? this.api.updateEntry(goalId, this.data.entry.id, body, context)
        : this.api.createEntry(goalId, body, context);
    },
    () => this.ref.close(true),
  );

  constructor() {
    const entry = this.data.entry;
    if (entry) {
      this.form.patchValue({
        type: entry.type,
        date: fromLocalDate(entry.date),
        amount: entry.amount,
        description: entry.description ?? '',
      });
    }
  }
}

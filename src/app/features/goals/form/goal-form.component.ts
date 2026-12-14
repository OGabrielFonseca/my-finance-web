import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { fromLocalDate, toLocalDate } from '@shared/data';
import { FieldComponent, FormFooterComponent, injectFormSubmit } from '@shared/forms';
import { DatePicker } from 'primeng/datepicker';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';

import { DEFAULT_GOAL_ICON, GOAL_ICONS } from '../data/goal-display';
import { GoalApiService } from '../data/goal-api.service';
import type { Goal } from '../data/goal.model';

export interface GoalFormData {
  goal?: Goal;
}

@Component({
  selector: 'app-goal-form',
  imports: [ReactiveFormsModule, FieldComponent, FormFooterComponent, DatePicker, InputNumber, InputText, Select],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './goal-form.component.html',
})
export class GoalFormComponent {
  private readonly api = inject(GoalApiService);
  protected readonly ref = inject(DynamicDialogRef);
  protected readonly data = (inject(DynamicDialogConfig).data ?? {}) as GoalFormData;

  protected readonly icons = [...GOAL_ICONS];
  /** O prazo não pode ser antes de hoje ao criar (ao editar, um prazo vencido continua aceito pela API). */
  protected readonly minDate = this.data.goal ? undefined : new Date();

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    icon: [DEFAULT_GOAL_ICON],
    targetAmount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    targetDate: [null as Date | null],
  });

  protected readonly submit = injectFormSubmit(
    this.form,
    (value, context) => {
      const body = {
        name: value.name,
        icon: value.icon || null,
        targetAmount: value.targetAmount ?? 0,
        targetDate: value.targetDate ? toLocalDate(value.targetDate) : null,
      };
      return this.data.goal ? this.api.update(this.data.goal.id, body, context) : this.api.create(body, context);
    },
    () => this.ref.close(true),
  );

  constructor() {
    const goal = this.data.goal;
    if (goal) {
      this.form.patchValue({
        name: goal.name,
        icon: goal.icon ?? DEFAULT_GOAL_ICON,
        targetAmount: goal.targetAmount,
        targetDate: goal.targetDate ? fromLocalDate(goal.targetDate) : null,
      });
    }
  }
}

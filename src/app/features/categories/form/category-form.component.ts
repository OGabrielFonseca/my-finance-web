import { EnumLabelPipe } from '@shared/i18n/enum-labels';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FieldComponent } from '@shared/forms';
import { FormFooterComponent } from '@shared/forms';
import { injectFormSubmit } from '@shared/forms';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';

import { CategoryApiService } from '../data/category-api.service';
import type { Category, CategoryType } from '../data/category.model';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../data/category.model';

/** Dados do diálogo: o tipo vem da aba; parent para nova subcategoria; category para edição (não há GET /{id}). */
export interface CategoryFormData {
  type: CategoryType;
  parent?: Category;
  category?: Category;
}

@Component({
  selector: 'app-category-form',
  imports: [EnumLabelPipe, ReactiveFormsModule, FieldComponent, FormFooterComponent, InputText, Select],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './category-form.component.html',
})
export class CategoryFormComponent {
  private readonly api = inject(CategoryApiService);
  protected readonly ref = inject(DynamicDialogRef);
  protected readonly data = inject(DynamicDialogConfig).data as CategoryFormData;

  private readonly editing = this.data.category;
  private readonly parent = this.data.parent;

  private readonly initialColor = this.editing?.color ?? this.parent?.color ?? CATEGORY_COLORS[0];
  private readonly initialIcon = this.editing?.icon ?? this.parent?.icon ?? CATEGORY_ICONS[CATEGORY_ICONS.length - 1];

  // As categorias padrão do cadastro usam cores e ícones fora da paleta; o valor atual entra na lista para aparecer.
  protected readonly colors = withCurrent(CATEGORY_COLORS, this.initialColor).map((value) => ({ value }));
  protected readonly icons = withCurrent(CATEGORY_ICONS, this.initialIcon).map((value) => ({ value }));

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: [this.editing?.name ?? '', [Validators.required, Validators.maxLength(60)]],
    color: [this.initialColor],
    icon: [this.initialIcon],
  });

  protected readonly submit = injectFormSubmit(
    this.form,
    (value, context) =>
      this.editing
        ? this.api.update(this.editing.id, value, context)
        : this.api.create(
            { ...value, type: this.parent ? undefined : this.data.type, parentId: this.parent?.id },
            context,
          ),
    () => this.ref.close(true),
  );
}

/** A lista com o valor atual no início, se ele não estiver nela. */
function withCurrent(list: readonly string[], current: string): string[] {
  return list.includes(current) ? [...list] : [current, ...list];
}

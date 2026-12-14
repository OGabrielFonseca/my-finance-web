import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AccountLookupService } from '@features/accounts';
import { CreditCardApiService, type CreditCardSummary } from '@features/credit-cards';
import { ApiError, MAX_PAGE_SIZE, skipBusinessErrorToast } from '@shared/data';
import { FieldComponent, FormFooterComponent, injectFormSubmit } from '@shared/forms';
import { NotifierService } from '@shared/ui';
import { Button } from 'primeng/button';
import { DynamicDialogRef } from 'primeng/dynamicdialog';
import { Message } from 'primeng/message';
import { Select } from 'primeng/select';

import { ImportApiService } from '../data/import-api.service';
import type { FilePreview } from '../data/import.model';
import { fileImportSummary } from '../data/import.model';

/** Mesmo limite da API (multipart de 5 MB): arquivos maiores nem são enviados. */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

/**
 * Envio de um extrato ou fatura em OFX: escolhe o arquivo, vê o que foi lido e escolhe a conta (extrato) ou o cartão
 * (fatura) de destino. As transações entram na fila de revisão; nada vira lançamento antes da aprovação.
 */
@Component({
  selector: 'app-import-file-dialog',
  imports: [DatePipe, ReactiveFormsModule, FieldComponent, FormFooterComponent, Button, Message, Select],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './import-file-dialog.component.html',
})
export class ImportFileDialogComponent {
  private readonly api = inject(ImportApiService);
  private readonly accounts = inject(AccountLookupService);
  private readonly cards = inject(CreditCardApiService);
  private readonly notifier = inject(NotifierService);
  protected readonly ref = inject(DynamicDialogRef);

  protected readonly file = signal<File | null>(null);
  protected readonly preview = signal<FilePreview | null>(null);
  protected readonly reading = signal(false);
  protected readonly readError = signal<string | null>(null);

  private readonly activeCards = signal<CreditCardSummary[]>([]);
  protected readonly isCard = computed(() => this.preview()?.kind === 'CREDIT_CARD');
  protected readonly targetOptions = computed(() =>
    this.isCard()
      ? this.activeCards().map((card) => ({ value: card.id, label: card.name }))
      : this.accounts.items().map((account) => ({ value: account.id, label: account.name })),
  );

  protected readonly form = inject(NonNullableFormBuilder).group({
    targetId: ['', Validators.required],
  });

  protected readonly submit = injectFormSubmit(
    this.form,
    (value, context) => this.api.importFile(this.file() as File, value.targetId, context),
    (result) => {
      this.notifier.success(fileImportSummary(result));
      this.ref.close(true);
    },
  );

  constructor() {
    this.accounts.ensureLoaded();
    // Só cartões ativos: a API recusa arquivados.
    this.cards
      .options({ archived: false }, { page: 0, size: MAX_PAGE_SIZE })
      .subscribe((page) => this.activeCards.set(page.items));
  }

  protected onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = '';
    this.file.set(file);
    this.preview.set(null);
    this.readError.set(null);
    this.form.reset({ targetId: '' });
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      this.readError.set('O arquivo passa de 5 MB. Exporte um período menor.');
      return;
    }

    this.reading.set(true);
    this.api.previewFile(file, skipBusinessErrorToast()).subscribe({
      next: (preview) => {
        this.reading.set(false);
        this.preview.set(preview);
        if (preview.suggestedTargetId) this.form.setValue({ targetId: preview.suggestedTargetId });
      },
      error: (error: unknown) => {
        this.reading.set(false);
        this.readError.set(
          error instanceof ApiError && error.detail ? error.detail : 'Não foi possível ler o arquivo.',
        );
      },
    });
  }
}

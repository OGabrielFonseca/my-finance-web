import { fileImportSummary } from './import.model';

describe('fileImportSummary', () => {
  it('mostra só os itens novos quando nada foi repetido ou ignorado', () => {
    expect(fileImportSummary({ created: 1, alreadyImported: 0, skipped: 0 })).toBe('1 item novo na fila');
  });

  it('soma repetidos e ignorados', () => {
    expect(fileImportSummary({ created: 3, alreadyImported: 2, skipped: 1 })).toBe(
      '3 itens novos na fila · 2 já estavam na fila · 1 linha ignorada',
    );
  });

  it('reenvio do mesmo arquivo não cria nada', () => {
    expect(fileImportSummary({ created: 0, alreadyImported: 5, skipped: 0 })).toBe(
      '0 itens novos na fila · 5 já estavam na fila',
    );
  });
});

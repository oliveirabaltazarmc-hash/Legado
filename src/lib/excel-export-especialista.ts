// ============================================================
// Motor de Exportação Excel - MAPA DE ATIVIDADES ESPECIALISTA
// Método do Template: lê template .xlsm, preenche células, exporta
// ============================================================

import ExcelJS from 'exceljs';
import type { EspecialistaInfo, EspecialistaRecord, EspecialistaCategoria } from './schema';
import { MESES_PT, ESPECIALISTA_CATEGORIAS } from './schema';

/** Mapeamento da categoria para o nome da sheet no Excel */
const CATEGORIA_SHEET_MAP: Record<EspecialistaCategoria, string> = {
  enfermaria: 'Enfermaria',
  urgencia: 'Urgencia',
  interconsultas: 'Interconsultas',
  mcdts: 'MCDTs',
  procedimentos: 'Procedimentos e Atos',
};

/**
 * Exporta os dados Especialista para um ficheiro Excel baseado no template
 */
export async function exportEspecialistaExcel(
  info: EspecialistaInfo,
  records: EspecialistaRecord[]
): Promise<Blob> {
  // 1. Carregar o template
  const response = await fetch('/MAPA%20DE%20ATIVIDADES%20ESPECIALISTA.xlsm');
  if (!response.ok) {
    throw new Error('Não foi possível carregar o template Especialista. Verifique se o ficheiro existe na pasta public.');
  }
  const arrayBuffer = await response.arrayBuffer();

  // 2. Carregar o workbook
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(arrayBuffer);

  // 3. Preencher a folha Identificacao (com logotipo)
  await fillIdentificacao(workbook, info);

  // 4. Preencher as 5 folhas de dados
  for (const cat of ESPECIALISTA_CATEGORIAS) {
    const sheetName = CATEGORIA_SHEET_MAP[cat.key];
    const ws = workbook.getWorksheet(sheetName);
    if (ws) {
      const catRecords = records.filter(r => r.categoria === cat.key);
      fillCategoryData(ws, catRecords);
    }
  }

  // 5. Gerar o ficheiro como Blob
  const outBuffer = await workbook.xlsx.writeBuffer();
  return new Blob([outBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

/**
 * Preenche a folha Identificacao com os dados do médico e o logotipo
 */
async function fillIdentificacao(workbook: ExcelJS.Workbook, info: EspecialistaInfo): Promise<void> {
  const ws = workbook.getWorksheet('Identificacao');
  if (!ws) return;

  // Limpar o placeholder do logótipo na célula A1
  const cellA1 = ws.getCell('A1');
  if (cellA1.value && typeof cellA1.value === 'string' && cellA1.value.includes('LOGÓTIPO')) {
    cellA1.value = '';
  }
  // Limpar também as células mescladas A2-A3 se existirem
  for (let r = 1; r <= 3; r++) {
    for (let c = 1; c <= 6; c++) {
      const cell = ws.getCell(r, c);
      if (cell.value && typeof cell.value === 'string' && cell.value.includes('LOGÓTIPO')) {
        cell.value = '';
      }
    }
  }

  // Adicionar logotipo ENDIAMA na área A1:F3
  try {
    const logoResponse = await fetch('/logo-endiama.png');
    if (logoResponse.ok) {
      const logoBuffer = await logoResponse.arrayBuffer();
      const imageId = workbook.addImage({
        buffer: Buffer.from(logoBuffer),
        extension: 'png',
      });
      // Inserir imagem sobre a área A1:F3 — tl = top-left, br = bottom-right
      ws.addImage(imageId, {
        tl: { col: 0, row: 0 },
        br: { col: 6, row: 3 },
        editAs: 'oneCell',
      });
    }
  } catch (err) {
    console.warn('Não foi possível carregar o logotipo para o Excel:', err);
  }

  // A5: Nome do Médico: {valor}
  const cellNome = ws.getCell('A5');
  cellNome.value = 'Nome do Médico: ' + info.nomeMedico;

  // A6: Especialidade: {valor}
  const cellEsp = ws.getCell('A6');
  cellEsp.value = 'Especialidade: ' + info.especialidade;

  // A7: Nº da Ordem: {valor}
  const cellOrdem = ws.getCell('A7');
  cellOrdem.value = 'Nº da Ordem: ' + info.numOrdem;

  // A8: Nº Mecanográfico: {valor}
  const cellMec = ws.getCell('A8');
  cellMec.value = 'Nº Mecanográfico: ' + info.numMecanografico;
}

/**
 * Preenche os registos numa folha de categoria
 * Header está na Row 1, dados começam na Row 2
 * Col A=Data, B=CampoB, C=NºProcesso, D=NomeDoente, E=NºInscricao, F=CódigoAto, G=Comentários
 */
function fillCategoryData(ws: ExcelJS.Worksheet, records: EspecialistaRecord[]): void {
  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const row = i + 2; // Dados começam na linha 2 (linha 1 é o header)

    // Col A (1): Data
    if (record.data) {
      const cell = ws.getCell(row, 1);
      cell.value = record.data;
    }

    // Col B (2): Campo B (dropdown)
    if (record.campoB) {
      const cell = ws.getCell(row, 2);
      cell.value = record.campoB;
    }

    // Col C (3): Nº Processo
    if (record.numProcesso) {
      const cell = ws.getCell(row, 3);
      cell.value = record.numProcesso;
    }

    // Col D (4): Nome do Doente
    if (record.nomeDoente) {
      const cell = ws.getCell(row, 4);
      cell.value = record.nomeDoente;
    }

    // Col E (5): Nº Inscrição
    if (record.numInscricao) {
      const cell = ws.getCell(row, 5);
      cell.value = record.numInscricao;
    }

    // Col F (6): Código do Ato
    if (record.codigoAto) {
      const cell = ws.getCell(row, 6);
      cell.value = record.codigoAto;
    }

    // Col G (7): Comentários
    if (record.comentarios) {
      const cell = ws.getCell(row, 7);
      cell.value = record.comentarios;
    }
  }
}

/**
 * Gera o nome do ficheiro para download
 */
export function generateEspecialistaFileName(info: EspecialistaInfo): string {
  const mesNome = MESES_PT[info.mes - 1];
  const nome = info.nomeMedico.replace(/\s+/g, '_') || 'Especialista';
  return `Especialista_${nome}_${mesNome}_${info.ano}.xlsx`;
}

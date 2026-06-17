// ============================================================
// Motor de Exportação Excel - MAPA DE ATIVIDADES ESPECIALISTA
// Template: 7 folhas + 1 oculta (Listas)
//   1. Identificacao     — Preenchida com dados + logótipo
//   2. Relatorio Mensal  — Atualiza sozinha via fórmulas
//   3-7. Categorias      — Preenchidas com registos brutos
// ============================================================

import * as ExcelJS from 'exceljs';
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

/** Nomes dos meses em PT para o cabeçalho */
function getMesAnoString(info: EspecialistaInfo): string {
  const mesNome = MESES_PT[info.mes - 1] || '';
  return `${mesNome} / ${info.ano}`;
}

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

  // 3. Preencher a folha Identificacao (com logótipo + dados do médico)
  await fillIdentificacao(workbook, info);

  // 4. Preencher as 5 folhas de dados (Folhas 3-7)
  // A Folha 2 (Relatorio Mensal) atualiza sozinha via fórmulas
  for (const cat of ESPECIALISTA_CATEGORIAS) {
    const sheetName = CATEGORIA_SHEET_MAP[cat.key];
    const ws = workbook.getWorksheet(sheetName);
    if (ws) {
      const catRecords = records
        .filter(r => r.categoria === cat.key)
        .sort((a, b) => a.ordem - b.ordem);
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
 * Preenche a folha Identificacao com os dados do médico e o logótipo
 * Estrutura:
 *   A1:F3 = logótipo
 *   A4    = título
 *   A5-A9 = labels (Nome, Especialidade, Nº Ordem, Nº Mec, Mês/Ano)
 *   B5-B9 = valores
 *   A11:F11 = "PAINEL DE ESTATÍSTICAS"
 *   Linhas 13-17 = categorias com COUNTA
 *   Linha 18 = TOTAL GERAL
 */
async function fillIdentificacao(workbook: ExcelJS.Workbook, info: EspecialistaInfo): Promise<void> {
  const ws = workbook.getWorksheet('Identificacao');
  if (!ws) return;

  // Limpar placeholder do logótipo
  for (let r = 1; r <= 3; r++) {
    for (let c = 1; c <= 6; c++) {
      const cell = ws.getCell(r, c);
      if (cell.value && typeof cell.value === 'string' && (cell.value.includes('LOGÓTIPO') || cell.value.includes('LOGOTIPO'))) {
        cell.value = '';
      }
    }
  }

  // Adicionar logótipo ENDIAMA na área A1:F3
  try {
    const logoResponse = await fetch('/logo-endiama.png');
    if (logoResponse.ok) {
      const logoBuffer = await logoResponse.arrayBuffer();
      const imageId = workbook.addImage({
        buffer: Buffer.from(logoBuffer) as any,
        extension: 'png',
      });
      ws.addImage(imageId, {
        tl: { col: 0, row: 0 } as any,
        br: { col: 6, row: 3 } as any,
        editAs: 'oneCell',
      });
    }
  } catch (err) {
    console.warn('Não foi possível carregar o logótipo para o Excel:', err);
  }

  // B5: Nome do Médico
  ws.getCell('B5').value = info.nomeMedico || '';
  // B6: Especialidade
  ws.getCell('B6').value = info.especialidade || '';
  // B7: Nº da Ordem
  ws.getCell('B7').value = info.numOrdem || '';
  // B8: Nº Mecanográfico
  ws.getCell('B8').value = info.numMecanografico || '';
  // B9: Mês/Ano
  ws.getCell('B9').value = getMesAnoString(info);
}

/**
 * Preenche os registos numa folha de categoria (Folhas 3-7)
 * Header está na Row 1, dados começam na Row 2
 * Col A=Data, B=Tipo, C=NºProcesso, D=NomeDoente, E=NºInscricao, F=CódigoAto, G=Observações
 */
function fillCategoryData(ws: ExcelJS.Worksheet, records: EspecialistaRecord[]): void {
  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const row = i + 2; // Dados começam na linha 2

    // Col A (1): Data — converter YYYY-MM-DD para objeto Date real
    if (record.data) {
      const cell = ws.getCell(row, 1);
      // Tentar interpretar como data
      const dateParts = record.data.split('-'); // YYYY-MM-DD
      if (dateParts.length === 3) {
        const dt = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]));
        cell.value = dt;
      } else {
        cell.value = record.data;
      }
    }

    // Col B (2): Campo B (dropdown)
    if (record.campoB) {
      ws.getCell(row, 2).value = record.campoB;
    }

    // Col C (3): Nº Processo
    if (record.numProcesso) {
      ws.getCell(row, 3).value = record.numProcesso;
    }

    // Col D (4): Nome do Doente
    if (record.nomeDoente) {
      ws.getCell(row, 4).value = record.nomeDoente;
    }

    // Col E (5): Nº Inscrição
    if (record.numInscricao) {
      ws.getCell(row, 5).value = record.numInscricao;
    }

    // Col F (6): Código do Ato
    if (record.codigoAto) {
      ws.getCell(row, 6).value = record.codigoAto;
    }

    // Col G (7): Observações
    if (record.comentarios) {
      ws.getCell(row, 7).value = record.comentarios;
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

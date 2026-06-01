// ============================================================
// Motor de Exportação Excel com exceljs
// Método do Template: lê template.xlsx, preenche células, exporta
// ============================================================

import ExcelJS from 'exceljs';
import type { MedicoInfo, DiaData, AvaliacaoData, OutroActo } from './schema';
import { DIA_ROW_OFFSET, MESES_PT } from './schema';

/** Mapeamento dos campos de avaliação para linhas Excel (Col V) */
const AVALIACAO_ROW_MAP: Record<string, number> = {
  pontualidade: 11,
  assiduidade: 12,
  disponibilidade: 13,
  efectividade: 14,
  trabalhoEquipa: 15,
  responsabilidade: 16,
  evolucao: 17,
  honestidade: 18,
  rentabilidade: 19,
  lideranca: 20,
  diasUCI: 29,
  numDiasPeriferia: 34,
};

/**
 * Exporta os dados para um ficheiro Excel baseado no template
 * Mantém toda a formatação, fórmulas e estrutura do original
 */
export async function exportToExcel(
  medicoInfo: MedicoInfo,
  diasData: DiaData[],
  avaliacao?: AvaliacaoData
): Promise<Blob> {
  // 1. Carregar o template da pasta public
  const response = await fetch('/template.xlsx');
  if (!response.ok) {
    throw new Error('Não foi possível carregar o template Excel. Verifique se o ficheiro template.xlsx existe na pasta public.');
  }
  const arrayBuffer = await response.arrayBuffer();
  
  // 2. Carregar o workbook com exceljs
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(arrayBuffer);
  
  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error('O template não contém nenhuma folha de cálculo.');
  }

  // 3. Preencher o cabeçalho (Linhas 4-6)
  fillHeader(worksheet, medicoInfo);

  // 4. Preencher os dados diários (Linhas 10-40)
  fillDailyData(worksheet, diasData);

  // 5. Preencher dados de avaliação (Colunas U-V)
  if (avaliacao) {
    fillAvaliacao(worksheet, avaliacao);
  }

  // 6. Gerar o ficheiro como Blob
  const outBuffer = await workbook.xlsx.writeBuffer();
  return new Blob([outBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

/**
 * Preenche as informações do cabeçalho do formulário
 */
function fillHeader(ws: ExcelJS.Worksheet, info: MedicoInfo): void {
  // Nome do Médico: Célula B4 (Row 4, Col 2)
  const cellNome = ws.getCell(4, 2);
  cellNome.value = 'Nome do Médico: ' + info.nomeMedico;

  // Especialidade pretendida: Célula H4 (Row 4, Col 8)
  const cellEsp = ws.getCell(4, 8);
  cellEsp.value = 'Especialidade pretendida:  ' + info.especialidade;

  // Mês: Célula O4 (Row 4, Col 15)
  const cellMes = ws.getCell(4, 15);
  cellMes.value = 'Mês: ' + MESES_PT[info.mes - 1];

  // Ano: Célula R4 (Row 4, Col 18)
  const cellAno = ws.getCell(4, 18);
  cellAno.value = 'Ano: ' + info.ano.toString();

  // N.º Ordem Médicos: Célula B5 (Row 5, Col 2)
  const cellOrdem = ws.getCell(5, 2);
  cellOrdem.value = 'N.º Ordem Médicos: ' + info.numOrdemMedicos;

  // Local de rotação: Célula F5 (Row 5, Col 6)
  const cellRotacao = ws.getCell(5, 6);
  cellRotacao.value = 'Local de rotação: ' + info.localRotacao;

  // Chefe de serviço: Célula P5 (Row 5, Col 16)
  const cellChefe = ws.getCell(5, 16);
  cellChefe.value = 'Chefe de serviço / Unidade:  ' + info.chefeServico;

  // Interno de: Célula F6 (Row 6, Col 6)
  const anos = ['1ºano', '2ºano', '3ºano', '4ºano', '5ºano'];
  const anoMarks = anos.map((a, i) => i + 1 === info.internoAno ? `${a} _X_` : `${a}___`).join('    ');
  const cellInterno = ws.getCell(6, 6);
  cellInterno.value = 'Interno de:         ' + anoMarks + '   ';

  // Local de periferia: Célula S6 (Row 6, Col 19)
  const cellPeriferia = ws.getCell(6, 19);
  cellPeriferia.value = 'Local de periferia ' + info.localPeriferia;
}

/**
 * Preenche os dados diários nas linhas correspondentes
 * Dia `i` → Linha `9 + i`
 */
function fillDailyData(ws: ExcelJS.Worksheet, diasData: DiaData[]): void {
  for (const dia of diasData) {
    const row = DIA_ROW_OFFSET + dia.dia;

    // Col A (1): Dia - já preenchido no template
    // Col B (2): C. Alta
    setNumericCell(ws, row, 2, dia.casosConsultados_CAlta);
    // Col C (3): Especialista
    setNumericCell(ws, row, 3, dia.casosConsultados_Especialista);
    // Col D (4): Foi Internado
    setNumericCell(ws, row, 4, dia.casosConsultados_FoiInternado);
    // Col E (5): Turno Ant
    setNumericCell(ws, row, 5, dia.horasObservacao_TurnoAnt);
    // Col F (6): Seu Turno
    setNumericCell(ws, row, 6, dia.horasObservacao_SeuTurno);
    // Col G (7): Horas (Trauma)
    setNumericCell(ws, row, 7, dia.traumaEmergencia_Horas);
    // Col H (8): Inscrição (Trauma)
    setNumericCell(ws, row, 8, dia.traumaEmergencia_Inscricao);
    // Col I (9): R1
    setNumericCell(ws, row, 9, dia.enfermaria_R1);
    // Col J (10): R2
    setNumericCell(ws, row, 10, dia.enfermaria_R2);
    // Col K (11): R3
    setNumericCell(ws, row, 11, dia.enfermaria_R3);
    // Col L (12): R4
    setNumericCell(ws, row, 12, dia.enfermaria_R4);
    // Col M (13): R5
    setNumericCell(ws, row, 13, dia.enfermaria_R5);
    // Col N (14): Noites
    setNumericCell(ws, row, 14, dia.turnosResidencia_Noites);
    // Col O (15): Fim Semana
    setNumericCell(ws, row, 15, dia.turnosResidencia_FimSemana);
    // Col P (16): N.º Horas (Pré-Triagem)
    setNumericCell(ws, row, 16, dia.preTriagem_NumHoras);
    // Col Q (17): N.º D Tria
    setNumericCell(ws, row, 17, dia.preTriagem_NumDTria);
    // Col R (18): Inscrição (Outros Actos) — concatena múltiplas com " / "
    const inscricoes = dia.outrosActos.map(o => o.inscricao).filter(Boolean);
    setTextCell(ws, row, 18, inscricoes.join(' / '));
    // Col S (19): Código — concatena múltiplas com " / "
    const codigos = dia.outrosActos.map(o => o.codigo).filter(Boolean);
    setTextCell(ws, row, 19, codigos.join(' / '));
    // Col T (20): Trab/Horas — soma de todas as entradas
    const totalTrab = dia.outrosActos.reduce((sum, o) => sum + (o.trab || 0), 0);
    setNumericCell(ws, row, 20, totalTrab);
  }
}

/**
 * Preenche os dados de avaliação nas colunas U-V
 */
function fillAvaliacao(ws: ExcelJS.Worksheet, avaliacao: AvaliacaoData): void {
  const colV = 22; // Coluna V

  // Critérios de avaliação
  for (const [key, row] of Object.entries(AVALIACAO_ROW_MAP)) {
    const value = avaliacao[key as keyof AvaliacaoData];
    if (typeof value === 'number') {
      setNumericCell(ws, row, colV, value);
    }
  }

  // Outros (Row 36, Col V) - texto
  setTextCell(ws, 36, colV, avaliacao.outros);

  // Avaliação final (Row 38, Col V) - texto
  setTextCell(ws, 38, colV, avaliacao.avaliacaoFinal);
}

/**
 * Define um valor numérico numa célula, limpando valores de placeholder como "/" ou espaços
 */
function setNumericCell(ws: ExcelJS.Worksheet, row: number, col: number, value: number): void {
  const cell = ws.getCell(row, col);
  if (value !== 0) {
    cell.value = value;
  } else {
    // Manter a célula vazia ou com o placeholder original
    cell.value = null;
  }
}

/**
 * Define um valor de texto numa célula
 */
function setTextCell(ws: ExcelJS.Worksheet, row: number, col: number, value: string): void {
  const cell = ws.getCell(row, col);
  if (value && value.trim()) {
    cell.value = value;
  }
}

/**
 * Gera o nome do ficheiro para download
 */
export function generateFileName(medicoInfo: MedicoInfo): string {
  const mesNome = MESES_PT[medicoInfo.mes - 1];
  const nome = medicoInfo.nomeMedico.replace(/\s+/g, '_') || 'Medico';
  return `OBMC_${nome}_${mesNome}_${medicoInfo.ano}.xlsx`;
}

/**
 * Faz o download de um Blob como ficheiro
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

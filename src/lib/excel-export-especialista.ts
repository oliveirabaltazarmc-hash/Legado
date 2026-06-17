// ============================================================
// Motor de Exportação Excel - MAPA DE ATIVIDADES ESPECIALISTA
// Template: 8 folhas + 1 oculta (Listas)
//   1. Identificacao      — Preenchida com dados + logótipo
//   2. Relatorio Mensal   — Dados escritos dinamicamente (sem fórmulas)
//   3-8. Categorias       — Preenchidas com registos brutos
//
// REGRAS:
//  - mode='completo': mostra todas as folhas (exceto categorias vazias)
//  - mode='relatorio': mostra só Identificacao + Relatorio Mensal (esconde todas as categorias)
//  - Em ambos os modos, categorias sem registos ficam ocultas
// ============================================================

import * as ExcelJS from 'exceljs';
import type { EspecialistaInfo, EspecialistaRecord, EspecialistaCategoria, CategoriaConfig } from './schema';
import { MESES_PT, ESPECIALISTA_CATEGORIAS } from './schema';

/** Mapeamento fixo das categorias default para o nome da sheet no Excel template */
const DEFAULT_CATEGORIA_SHEET_MAP: Record<string, string> = {
  enfermaria: 'Enfermaria',
  urgencia: 'Urgencia',
  interconsultas: 'Interconsultas',
  mcdts: 'MCDTs',
  procedimentos: 'Procedimentos e Atos',
  consulta_externa: 'Consulta Externa',
};

/** Sanitiza um nome para sheet Excel (max 31 chars, sem caracteres ilegais) */
function sanitizeSheetName(name: string, existingNames: Set<string>): string {
  let clean = name
    .replace(/[\\/?*\[\]:]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 31);
  if (!clean) clean = 'Categoria';
  // Garantir unicidade
  let candidate = clean;
  let suffix = 1;
  while (existingNames.has(candidate.toLowerCase())) {
    const suffixStr = `_${suffix++}`;
    candidate = clean.slice(0, 31 - suffixStr.length) + suffixStr;
  }
  existingNames.add(candidate.toLowerCase());
  return candidate;
}

/** Modos de exportação */
export type ExportMode = 'completo' | 'relatorio';

/** Nomes dos meses em PT para o cabeçalho */
function getMesAnoString(info: EspecialistaInfo): string {
  const mesNome = MESES_PT[info.mes - 1] || '';
  return `${mesNome} / ${info.ano}`;
}

/**
 * Exporta os dados Especialista para um ficheiro Excel baseado no template.
 *
 * @param info        Dados de identificação do médico
 * @param records     Todos os registos do mês
 * @param mode        'completo' (todas as folhas) | 'relatorio' (apenas Identificacao + Relatorio Mensal)
 * @param categorias  Configuração de categorias (default = ESPECIALISTA_CATEGORIAS)
 */
export async function exportEspecialistaExcel(
  info: EspecialistaInfo,
  records: EspecialistaRecord[],
  mode: ExportMode = 'completo',
  categorias: CategoriaConfig[] = ESPECIALISTA_CATEGORIAS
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

  // 4. Contar registos por categoria (para aplicar Regra 2)
  const countByCat: Record<string, number> = {};
  for (const cat of categorias) {
    countByCat[cat.key] = records.filter(r => r.categoria === cat.key).length;
  }

  // 5. Track existing sheet names (Excel doesn't allow duplicates)
  const existingSheetNames = new Set(workbook.worksheets.map(w => w.name.toLowerCase()));

  // 6. Preencher as folhas de categorias (Folhas 3-8) + aplicar regras de ocultação
  for (const cat of categorias) {
    // Categorias default usam o sheet name fixo do template
    // Categorias custom: criar nova sheet no fim do workbook
    let ws: ExcelJS.Worksheet | undefined;
    if (DEFAULT_CATEGORIA_SHEET_MAP[cat.key]) {
      ws = workbook.getWorksheet(DEFAULT_CATEGORIA_SHEET_MAP[cat.key]);
    }
    if (!ws) {
      // Criar nova sheet para categoria custom (ou default cuja sheet não exista no template)
      const sheetName = sanitizeSheetName(cat.label, existingSheetNames);
      ws = workbook.addWorksheet(sheetName);
      // Cabeçalho padrão
      ws.getCell(1, 1).value = 'Data';
      ws.getCell(1, 2).value = cat.campoBLabel;
      ws.getCell(1, 3).value = 'Nº Processo';
      ws.getCell(1, 4).value = 'Nome do Doente';
      ws.getCell(1, 5).value = 'Nº Inscrição';
      ws.getCell(1, 6).value = 'Código do Ato';
      ws.getCell(1, 7).value = 'Observações';
      // Estilo do cabeçalho
      for (let c = 1; c <= 7; c++) {
        const cell = ws.getCell(1, c);
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FF1F2937' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      }
      ws.getColumn(1).width = 12;
      ws.getColumn(2).width = 25;
      ws.getColumn(3).width = 14;
      ws.getColumn(4).width = 28;
      ws.getColumn(5).width = 14;
      ws.getColumn(6).width = 14;
      ws.getColumn(7).width = 30;
    }

    const catRecords = records
      .filter(r => r.categoria === cat.key)
      .sort((a, b) => a.ordem - b.ordem);

    fillCategoryData(ws, catRecords);

    // REGRA 1: Em modo 'relatorio', esconder TODAS as folhas de categorias
    // REGRA 2: Em modo 'completo', esconder folhas de categorias sem registos
    if (mode === 'relatorio' || catRecords.length === 0) {
      ws.state = 'hidden';
    } else {
      ws.state = 'visible';
    }
  }

  // 7. Preencher dinamicamente a Folha 2 (Relatorio Mensal) com os dados
  fillRelatorioMensalData(workbook, records, categorias);

  // 8. Garantir que Identificacao e Relatorio Mensal estão sempre visíveis
  const identWs = workbook.getWorksheet('Identificacao');
  if (identWs) identWs.state = 'visible';
  const relatWs = workbook.getWorksheet('Relatorio Mensal');
  if (relatWs) relatWs.state = 'visible';

  // 9. Definir folha ativa = Relatorio Mensal em modo 'relatorio', Identificacao em modo 'completo'
  const activeTabName = mode === 'relatorio' ? 'Relatorio Mensal' : 'Identificacao';
  const activeIdx = workbook.worksheets.findIndex(w => w.name === activeTabName);
  if (activeIdx >= 0) {
    (workbook as any).views = [{ activeTab: activeIdx }];
  }

  // 10. Gerar o ficheiro como Blob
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
 *   Linhas 13+ = categorias com COUNTA
 *   Linha final = TOTAL GERAL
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
 * Preenche os registos numa folha de categoria (Folhas 3-8)
 * Header está na Row 1, dados começam na Row 2
 * Col A=Data, B=Tipo, C=NºProcesso, D=NomeDoente, E=NºInscricao, F=CódigoAto, G=Observações
 */
function fillCategoryData(ws: ExcelJS.Worksheet, records: EspecialistaRecord[]): void {
  // Limpar primeiramente as células pré-formatadas (até MAX_ROWS+1 = 101)
  // para garantir que dados antigos não fiquem visíveis após uma re-exportação.
  for (let row = 2; row <= 101; row++) {
    for (let col = 1; col <= 7; col++) {
      ws.getCell(row, col).value = null;
    }
  }

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const row = i + 2; // Dados começam na linha 2

    // Col A (1): Data — converter YYYY-MM-DD para objeto Date real
    if (record.data) {
      const cell = ws.getCell(row, 1);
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
 * Preenche dinamicamente a Folha 2 (Relatorio Mensal) com os dados.
 *
 * A Folha 2 contém apenas a estrutura (cabeçalhos + sub-cabeçalhos).
 * O motor precisa de inserir os dados entre o header de cada categoria
 * e o sub-cabeçalho da categoria seguinte (ou o bloco de assinatura).
 *
 * Estratégia:
 *  1. Ler o mapa de headers da célula Z9999 (formato: catKey:headerRow|...|signatureStart:N)
 *  2. Para cada categoria, inserir N linhas após o header da tabela
 *     usando spliceRows (empurra o conteúdo seguinte para baixo)
 *  3. Preencher as N linhas com os dados (Data, Tipo, NºProc, etc.)
 *
 * Nota: spliceRows é processado da ÚLTIMA categoria para a PRIMEIRA
 *       para não invalidar as posições dos headers das categorias seguintes.
 */
function fillRelatorioMensalData(workbook: ExcelJS.Workbook, records: EspecialistaRecord[], categorias: CategoriaConfig[] = ESPECIALISTA_CATEGORIAS): void {
  const ws = workbook.getWorksheet('Relatorio Mensal');
  if (!ws) return;

  // 1. Ler o mapa de headers da célula Z9999
  const mapCell = ws.getCell('Z9999');
  const mapStr = (mapCell.value as string) || '';
  if (!mapStr) {
    console.warn('Mapa de headers não encontrado na Folha 2 (Z9999 vazio).');
    return;
  }

  // Parse: catKey1:row1|catKey2:row2|...|signatureStart:N
  const entries: { catKey: string; headerRow: number }[] = [];
  let signatureStartRow = 0;
  for (const part of mapStr.split('|')) {
    const [key, val] = part.split(':');
    if (key === 'signatureStart') {
      signatureStartRow = parseInt(val);
    } else if (key && val) {
      entries.push({ catKey: key, headerRow: parseInt(val) });
    }
  }

  // 2. Apagar a célula Z9999 (não deve aparecer no ficheiro final)
  mapCell.value = null;

  // 3. Para cada categoria (da última para a primeira), inserir linhas de dados
  // Processar em ordem inversa para que os spliceRows não afetem as posições
  // dos headers das categorias ainda não processadas.
  for (let i = entries.length - 1; i >= 0; i--) {
    const entry = entries[i];
    const cat = categorias.find(c => c.key === entry.catKey);
    if (!cat) continue;

    const catRecords = records
      .filter(r => r.categoria === entry.catKey)
      .sort((a, b) => a.ordem - b.ordem);

    const headerRow = entry.headerRow;
    // Caso especial: a última categoria — o limite é o signatureStartRow
    // Para categorias intermédias, o limite é o headerRow da próxima categoria.
    // Mas como estamos a inserir APÓS o headerRow, e a próxima categoria está abaixo,
    // o número exato de linhas a inserir = catRecords.length (sem placeholder).
    // Se a categoria não tiver registos, NÃO inserimos nenhuma linha.
    if (catRecords.length === 0) {
      // Inserir uma linha vazia de separação (apenas 1 linha, para não acumular espaço)
      // Na verdade, não inserimos nada — o header da próxima categoria fica logo abaixo.
      continue;
    }

    // Inserir catRecords.length linhas logo APÓS o headerRow
    // spliceRows(insertAt, count, rows?) — insere `count` linhas vazias em insertAt
    // Para inserir APÓS headerRow, usar insertAt = headerRow + 1
    const insertAt = headerRow + 1;
    ws.spliceRows(insertAt, 0, ...Array.from({ length: catRecords.length }, () => []));

    // Preencher as linhas inseridas com os dados
    for (let r = 0; r < catRecords.length; r++) {
      const record = catRecords[r];
      const row = insertAt + r;
      fillDetailRow(ws, row, record, cat, r);
    }
  }

  // 4. Atualizar o printArea para incluir todos os dados inseridos
  // Calcular a última linha usada
  let maxRow = 1;
  ws.eachRow({ includeEmpty: false }, (row) => {
    if (row.number > maxRow) maxRow = row.number;
  });
  // Garantir que cobre até o bloco de assinatura
  if (signatureStartRow > 0 && maxRow < signatureStartRow + 10) {
    maxRow = signatureStartRow + 10;
  }
  (ws as any).printArea = `A1:G${maxRow}`;
}

/**
 * Preenche uma linha de detalhe na Folha 2 (Relatorio Mensal)
 * com os dados de um registo. Aplica formatação consistente com o template.
 */
function fillDetailRow(
  ws: ExcelJS.Worksheet,
  row: number,
  record: EspecialistaRecord,
  cat: { key: string; label: string; campoBLabel: string },
  index: number
): void {
  const COLOR = {
    CINZA_ESCURO: 'FF1F2937',
    CINZA_BORDA:  'FF9CA3AF',
    ZEBRA:        'FFFAFAFA',
  };

  const THIN_BORDER: Partial<ExcelJS.Borders> = {
    top:    { style: 'thin', color: { argb: COLOR.CINZA_BORDA } },
    left:   { style: 'thin', color: { argb: COLOR.CINZA_BORDA } },
    bottom: { style: 'thin', color: { argb: COLOR.CINZA_BORDA } },
    right:  { style: 'thin', color: { argb: COLOR.CINZA_BORDA } },
  } as any;

  // Col A (1): Data
  const dateCell = ws.getCell(row, 1);
  if (record.data) {
    const dateParts = record.data.split('-');
    if (dateParts.length === 3) {
      const dt = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]));
      dateCell.value = dt;
    } else {
      dateCell.value = record.data;
    }
    dateCell.numFmt = 'dd/mm/yyyy';
  }
  dateCell.font = { name: 'Calibri', size: 10, color: { argb: COLOR.CINZA_ESCURO } };
  dateCell.alignment = { vertical: 'middle', horizontal: 'center' };
  dateCell.border = THIN_BORDER;

  // Col B (2): Campo B
  const bCell = ws.getCell(row, 2);
  bCell.value = record.campoB || '';
  bCell.font = { name: 'Calibri', size: 10, color: { argb: COLOR.CINZA_ESCURO } };
  bCell.alignment = { vertical: 'middle', horizontal: 'center' };
  bCell.border = THIN_BORDER;

  // Col C (3): Nº Processo
  const cCell = ws.getCell(row, 3);
  cCell.value = record.numProcesso || '';
  cCell.font = { name: 'Calibri', size: 10, color: { argb: COLOR.CINZA_ESCURO } };
  cCell.alignment = { vertical: 'middle', horizontal: 'center' };
  cCell.border = THIN_BORDER;

  // Col D (4): Nome do Doente
  const dCell = ws.getCell(row, 4);
  dCell.value = record.nomeDoente || '';
  dCell.font = { name: 'Calibri', size: 10, color: { argb: COLOR.CINZA_ESCURO } };
  dCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  dCell.border = THIN_BORDER;

  // Col E (5): Nº Inscrição
  const eCell = ws.getCell(row, 5);
  eCell.value = record.numInscricao || '';
  eCell.font = { name: 'Calibri', size: 10, color: { argb: COLOR.CINZA_ESCURO } };
  eCell.alignment = { vertical: 'middle', horizontal: 'center' };
  eCell.border = THIN_BORDER;

  // Col F (6): Código do Ato
  const fCell = ws.getCell(row, 6);
  fCell.value = record.codigoAto || '';
  fCell.font = { name: 'Calibri', size: 10, color: { argb: COLOR.CINZA_ESCURO } };
  fCell.alignment = { vertical: 'middle', horizontal: 'center' };
  fCell.border = THIN_BORDER;

  // Col G (7): Observações
  const gCell = ws.getCell(row, 7);
  gCell.value = record.comentarios || '';
  gCell.font = { name: 'Calibri', size: 10, color: { argb: COLOR.CINZA_ESCURO } };
  gCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true };
  gCell.border = THIN_BORDER;

  // Zebra — linhas ímpares com fundo cinza muito claro
  if (index % 2 === 1) {
    for (let col = 1; col <= 7; col++) {
      ws.getCell(row, col).fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLOR.ZEBRA } };
    }
  }

  ws.getRow(row).height = 16;
}

/**
 * Gera o nome do ficheiro para download.
 * Em modo 'relatorio', adiciona o sufixo '_Relatorio'.
 */
export function generateEspecialistaFileName(info: EspecialistaInfo, mode: ExportMode = 'completo'): string {
  const mesNome = MESES_PT[info.mes - 1];
  const nome = info.nomeMedico.replace(/\s+/g, '_') || 'Especialista';
  const suffix = mode === 'relatorio' ? '_Relatorio' : '';
  return `Especialista${suffix}_${nome}_${mesNome}_${info.ano}.xlsx`;
}

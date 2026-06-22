// ============================================================
// Motor de Exportação Excel - MAPA DE ATIVIDADES ESPECIALISTA
// Gera workbook .xlsx do zero (sem .xlsm, sem macros) seguindo
// o design enviado pelo utilizador em "Mapa especialista.xlsx".
//
// Estrutura do workbook (9 folhas):
//   1. Identificacao        (visivel)  — dados do médico + painel estatísticas
//   2. Relatorio Mensal     (visivel)  — relatório imprimível
//   3. Enfermaria           (oculta)   — registos brutos
//   4. Urgencia             (oculta)
//   5. Interconsultas       (oculta)
//   6. MCDTs                (oculta)
//   7. Procedimentos e Atos (oculta)
//   8. Consulta Externa     (oculta)
//   9. Listas               (oculta)   — fonte para dropdowns
//
// Regras de ocultação:
//   - mode='completo':  mostra categorias com registos; esconde vazias
//   - mode='relatorio': esconde TODAS as categorias (só Ident. + Relat.)
// ============================================================

import * as ExcelJS from 'exceljs';
import type { EspecialistaInfo, EspecialistaRecord, CategoriaConfig } from './schema';
import { MESES_PT, ESPECIALISTA_CATEGORIAS } from './schema';

export type ExportMode = 'completo' | 'relatorio';

// ============================================================
// Constantes visuais (extraídas do ficheiro de referência)
// ============================================================

const COLORS = {
  // Texto
  CINZA_ESCURO: 'FF1F2937',
  CINZA_MEDIO:  'FF6B7280',
  CINZA_CLARO:  'FF9CA3AF',
  BRANCO:       'FFFFFFFF',
  // Verde corporativo
  VERDE_ESCURO: 'FF047857',
  VERDE_BG:     'FFD1FAE5',
  VERDE_LINHA:  'FF228E37',
  // Verdes de fundo (Regra 5.3: dois tipos de verde para secções/subsecções)
  BG_HEADER:    'FFD1FAE5',   // subsecções (verde claro = VERDE_BG)
  BG_ZEBRA:     'FFF9FAFB',
  BG_TITLEBAR:  'FFF3F4F6',
  BG_PAINEL:    'FF047857',   // secções/painéis (verde escuro = VERDE_ESCURO)
  // Cores das categorias (painel Identificação)
  CAT_ENFERMARIA:    'FFD1FAE5',
  CAT_URGENCIA:      'FFFFEDD5',
  CAT_INTERCONSULTAS:'FFDBEAFE',
  CAT_MCDTS:         'FFEDE9FE',
  CAT_PROCEDIMENTOS: 'FFFEE2E2',
  CAT_CONSULTA:      'FFCCFBF1',
};

const FONT_ARIAL = 'Arial';
const FONT_CALIBRI = 'Calibri';
const SIZE_RELAT = 12;  // Arial 12pt em todo o Relatório Mensal
const SIZE_IDENT = 10;  // Calibri 10pt na Identificação (excepto títulos)
const SIZE_CAT   = 10;  // Calibri 10pt nas folhas de categoria

const BORDER_THIN: Partial<ExcelJS.Borders> = {
  top:    { style: 'thin',   color: { argb: COLORS.CINZA_CLARO } },
  left:   { style: 'thin',   color: { argb: COLORS.CINZA_CLARO } },
  bottom: { style: 'thin',   color: { argb: COLORS.CINZA_CLARO } },
  right:  { style: 'thin',   color: { argb: COLORS.CINZA_CLARO } },
} as any;

const BORDER_MED: Partial<ExcelJS.Borders> = {
  top:    { style: 'medium', color: { argb: 'FF4B5563' } },
  left:   { style: 'medium', color: { argb: 'FF4B5563' } },
  bottom: { style: 'medium', color: { argb: 'FF4B5563' } },
  right:  { style: 'medium', color: { argb: 'FF4B5563' } },
} as any;

const BORDER_TOP_VERDE: Partial<ExcelJS.Borders> = {
  top: { style: 'medium', color: { argb: COLORS.VERDE_LINHA } },
} as any;

const BORDER_TOP_ASS: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: COLORS.CINZA_MEDIO } },
} as any;

// ============================================================
// Configuração das categorias default — mapeada para o Excel
// ============================================================

interface CategoriaExcelConfig {
  key: string;
  label: string;
  sheetName: string;
  campoBLabel: string;
  dropdownOptions: string[];
  bgColor: string;       // cor de fundo da linha da categoria no painel Ident.
}

const CATEGORIAS_EXCEL: CategoriaExcelConfig[] = [
  {
    key: 'enfermaria',
    label: 'Enfermaria',
    sheetName: 'Enfermaria',
    campoBLabel: 'Categoria Principal',
    dropdownOptions: ['Internamento', 'Visita de Rotina', 'Alta Médica', 'Reavaliação'],
    bgColor: COLORS.CAT_ENFERMARIA,
  },
  {
    key: 'urgencia',
    label: 'Urgência',
    sheetName: 'Urgencia',
    campoBLabel: 'Tipo de Admissão',
    dropdownOptions: ['Triagem Vermelha', 'Triagem Laranja', 'Consulta de Urgência', 'Observação em Sala'],
    bgColor: COLORS.CAT_URGENCIA,
  },
  {
    key: 'interconsultas',
    label: 'Interconsultas',
    sheetName: 'Interconsultas',
    campoBLabel: 'Serviço Solicitante',
    dropdownOptions: ['Ginecologia', 'Cirurgia Geral', 'Pediatria', 'Medicina Interna', 'Ortopedia', 'Pneumologia', 'Outro'],
    bgColor: COLORS.CAT_INTERCONSULTAS,
  },
  {
    key: 'mcdts',
    label: 'MCDTs',
    sheetName: 'MCDTs',
    campoBLabel: 'Exame complementares',
    dropdownOptions: ['MAPA', 'Holter', 'ECG', 'Ecocardiograma', 'Prova de Esforço'],
    bgColor: COLORS.CAT_MCDTS,
  },
  {
    key: 'procedimentos',
    label: 'Procedimentos e Atos',
    sheetName: 'Procedimentos e Atos',
    campoBLabel: 'Procedimento',
    dropdownOptions: ['Pericardiocentese', 'Pacemaker transvenoso', 'CVC', 'Linha arterial', 'Cateterismo cardíaco', 'Implante de dispositivo', 'Substituição de dispositivo'],
    bgColor: COLORS.CAT_PROCEDIMENTOS,
  },
  {
    key: 'consulta_externa',
    label: 'Consulta Externa',
    sheetName: 'Consulta Externa',
    campoBLabel: 'Tipo de Consulta',
    dropdownOptions: ['Primeira consulta', 'Consulta de seguimento'],
    bgColor: COLORS.CAT_CONSULTA,
  },
];

/** Garante que a lista de categorias efectivamente usada inclui sempre os defaults */
function resolveCategorias(userCats: CategoriaConfig[]): CategoriaConfig[] {
  // Manter sempre os 6 defaults na ordem correcta, misturar custom depois
  const defaults = CATEGORIAS_EXCEL.map(ce => {
    const userCfg = userCats.find(c => c.key === ce.key);
    return userCfg || { key: ce.key, label: ce.label, headerColor: '', campoBLabel: ce.campoBLabel, dropdownOptions: ce.dropdownOptions, isDefault: true, optionIsDefault: ce.dropdownOptions.map(() => true) };
  });
  // Categorias custom do utilizador (não-default)
  const customs = userCats.filter(c => !CATEGORIAS_EXCEL.find(ce => ce.key === c.key));
  return [...defaults, ...customs];
}

// ============================================================
// Função principal
// ============================================================

export async function exportEspecialistaExcel(
  info: EspecialistaInfo,
  records: EspecialistaRecord[],
  mode: ExportMode = 'completo',
  categoriasInput: CategoriaConfig[] = ESPECIALISTA_CATEGORIAS
): Promise<Blob> {
  const categorias = resolveCategorias(categoriasInput);

  // 1. Criar workbook novo
  const workbook = new ExcelJS.Workbook();
  workbook.creator = '3 Kambas';
  workbook.created = new Date();
  workbook.modified = new Date();

  // 2. Criar folhas por ordem (async — aguardar para que o logótipo seja incorporado)
  await buildIdentificacaoSheet(workbook, info, records, categorias);
  await buildRelatorioMensalSheet(workbook, info, records, categorias);
  for (const cat of CATEGORIAS_EXCEL) {
    buildCategorySheet(workbook, cat, records);
  }
  // Categorias custom (utilizador) — criar folhas adicionais
  for (const cat of categorias) {
    if (CATEGORIAS_EXCEL.find(ce => ce.key === cat.key)) continue;
    buildCustomCategorySheet(workbook, cat, records);
  }
  buildListasSheet(workbook);

  // 3. Definir defined names (para dropdowns)
  for (const cat of CATEGORIAS_EXCEL) {
    const listCol = catListColumnLetter(cat.key);
    const count = cat.dropdownOptions.length;
    workbook.definedNames.add(
      `Listas!$${listCol}$2:$${listCol}$${count + 1}`,
      `Lista_${cat.key}`,
    );
  }

  // 4. Aplicar regras de ocultação
  // mode='relatorio' → esconder TODAS as categorias
  // mode='completo'  → esconder categorias sem registos
  for (const cat of CATEGORIAS_EXCEL) {
    const ws = workbook.getWorksheet(cat.sheetName);
    if (!ws) continue;
    const count = records.filter(r => r.categoria === cat.key).length;
    if (mode === 'relatorio' || count === 0) {
      ws.state = 'hidden';
    } else {
      ws.state = 'visible';
    }
  }
  // Categorias custom — mesma regra
  for (const cat of categorias) {
    if (CATEGORIAS_EXCEL.find(ce => ce.key === cat.key)) continue;
    const ws = workbook.getWorksheet(cat.label);
    if (!ws) continue;
    const count = records.filter(r => r.categoria === cat.key).length;
    if (mode === 'relatorio' || count === 0) {
      ws.state = 'hidden';
    } else {
      ws.state = 'visible';
    }
  }
  // Listas sempre oculta
  const listasWs = workbook.getWorksheet('Listas');
  if (listasWs) listasWs.state = 'hidden';

  // Identificacao e Relatorio Mensal sempre visiveis
  const identWs = workbook.getWorksheet('Identificacao');
  if (identWs) identWs.state = 'visible';
  const relatWs = workbook.getWorksheet('Relatorio Mensal');
  if (relatWs) relatWs.state = 'visible';

  // 5. Definir folha activa = Relatorio Mensal
  const activeIdx = workbook.worksheets.findIndex(w => w.name === 'Relatorio Mensal');
  if (activeIdx >= 0) {
    (workbook as any).views = [{ activeTab: activeIdx, visibility: 'visible' }];
  }

  // 6. Forçar recálculo de fórmulas ao abrir
  (workbook as any).calcProperties = { fullCalcOnLoad: true };

  // 7. Gerar Blob
  const outBuffer = await workbook.xlsx.writeBuffer();
  return new Blob([outBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

// ============================================================
// FOLHA 1: Identificacao
// ============================================================

async function buildIdentificacaoSheet(
  workbook: ExcelJS.Workbook,
  info: EspecialistaInfo,
  records: EspecialistaRecord[],
  categorias: CategoriaConfig[],
): Promise<void> {
  const ws = workbook.addWorksheet('Identificacao');

  // Larguras de coluna
  ws.getColumn(1).width = 22;
  for (let c = 2; c <= 6; c++) ws.getColumn(c).width = 18;

  // Merges
  ws.mergeCells('A1:F3');   // logótipo
  ws.mergeCells('A4:F4');   // título
  for (let r = 5; r <= 9; r++) ws.mergeCells(`B${r}:F${r}`);  // valores
  ws.mergeCells('A11:F11'); // painel título
  for (let r = 12; r <= 18; r++) {
    ws.mergeCells(`A${r}:C${r}`);
    ws.mergeCells(`D${r}:F${r}`);
  }
  ws.mergeCells('A19:C19');
  ws.mergeCells('D19:F19');

  // Alturas de linha — Regra 5.1: TODAS as linhas = 14.7 (exato)
  for (let r = 1; r <= 25; r++) ws.getRow(r).height = 14.7;

  // Estilo placeholder logótipo (A1:F3)
  for (let r = 1; r <= 3; r++) {
    for (let c = 1; c <= 6; c++) {
      const cell = ws.getCell(r, c);
      cell.font = { name: FONT_CALIBRI, size: 9, italic: true, color: { argb: COLORS.CINZA_CLARO } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = BORDER_THIN;
    }
  }

  // Título A4
  const titleCell = ws.getCell('A4');
  titleCell.value = 'MAPA DE ATIVIDADES — ESPECIALISTA';
  titleCell.font = { name: FONT_CALIBRI, size: 14, bold: true, color: { argb: COLORS.CINZA_ESCURO } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_TITLEBAR } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  // Linhas 5-9: labels + valores
  const fields = [
    { row: 5, label: 'Nome do Médico:', value: info.nomeMedico || '' },
    { row: 6, label: 'Especialidade:', value: info.especialidade || '' },
    { row: 7, label: 'Nº da Ordem:', value: info.numOrdem || '' },
    { row: 8, label: 'Nº Mecanográfico:', value: info.numMecanografico || '' },
    { row: 9, label: 'Mês/Ano:', value: getMesAnoString(info) },
  ];

  for (const f of fields) {
    const labelCell = ws.getCell(`A${f.row}`);
    labelCell.value = f.label;
    labelCell.font = { name: FONT_CALIBRI, size: 10, bold: true, color: { argb: COLORS.CINZA_MEDIO } };
    labelCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_ZEBRA } };
    labelCell.border = BORDER_THIN;
    labelCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

    const valCell = ws.getCell(`B${f.row}`);
    valCell.value = f.value;
    valCell.font = { name: FONT_CALIBRI, size: 10, color: { argb: COLORS.CINZA_ESCURO } };
    valCell.border = BORDER_THIN;
    valCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  }

  // Linha 11: PAINEL DE ESTATÍSTICAS
  const painelCell = ws.getCell('A11');
  painelCell.value = 'PAINEL DE ESTATÍSTICAS';
  painelCell.font = { name: FONT_CALIBRI, size: 12, bold: true, color: { argb: COLORS.BRANCO } };
  painelCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_PAINEL } };
  painelCell.alignment = { vertical: 'middle', horizontal: 'center' };

  // Linha 12: cabeçalho do painel — verde escuro (Regra 5.3: sem fundos pretos/escuros)
  const areaCell = ws.getCell('A12');
  areaCell.value = 'Área';
  areaCell.font = { name: FONT_CALIBRI, size: 10, bold: true, color: { argb: COLORS.BRANCO } };
  areaCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
  areaCell.border = BORDER_THIN;
  areaCell.alignment = { vertical: 'middle', horizontal: 'center' };

  const totalCell = ws.getCell('D12');
  totalCell.value = 'Total';
  totalCell.font = { name: FONT_CALIBRI, size: 10, bold: true, color: { argb: COLORS.BRANCO } };
  totalCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
  totalCell.border = BORDER_THIN;
  totalCell.alignment = { vertical: 'middle', horizontal: 'center' };

  // Linhas 13-18: categorias com fórmulas COUNTA
  const catsToUse = CATEGORIAS_EXCEL;
  for (let i = 0; i < catsToUse.length; i++) {
    const cat = catsToUse[i];
    const row = 13 + i;

    const catCell = ws.getCell(`A${row}`);
    catCell.value = cat.label;
    catCell.font = { name: FONT_CALIBRI, size: 10, color: { argb: COLORS.CINZA_ESCURO } };
    catCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: cat.bgColor } };
    catCell.border = BORDER_THIN;
    catCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

    const countCell = ws.getCell(`D${row}`);
    // Fórmula COUNTA com valor result pré-calculado (para visualizadores que não recalculam)
    // NOTA: NÃO usar (cell as any).result = X depois de cell.value = { formula } — .result é getter-only.
    // A forma correcta é injectar `result` dentro do objeto formula.
    const sheetRef = cat.sheetName.includes(' ') ? `'${cat.sheetName}'` : cat.sheetName;
    const realCount = records.filter(r => r.categoria === cat.key).length;
    countCell.value = { formula: `COUNTA(${sheetRef}!A2:A101)`, result: realCount };
    countCell.font = { name: FONT_CALIBRI, size: 10, color: { argb: COLORS.CINZA_ESCURO } };
    countCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: cat.bgColor } };
    countCell.border = BORDER_THIN;
    countCell.alignment = { vertical: 'middle', horizontal: 'center' };
  }

  // Linha 19: TOTAL GERAL
  const totalLabelCell = ws.getCell('A19');
  totalLabelCell.value = 'TOTAL GERAL';
  totalLabelCell.font = { name: FONT_CALIBRI, size: 11, bold: true, color: { argb: COLORS.BRANCO } };
  totalLabelCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
  totalLabelCell.border = BORDER_MED;
  totalLabelCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  const totalValCell = ws.getCell('D19');
  totalValCell.value = { formula: 'SUM(D13:D18)', result: records.length };
  totalValCell.font = { name: FONT_CALIBRI, size: 12, bold: true, color: { argb: COLORS.BRANCO } };
  totalValCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
  totalValCell.border = BORDER_MED;
  totalValCell.alignment = { vertical: 'middle', horizontal: 'center' };

  // Page setup
  ws.pageSetup = {
    paperSize: 9, orientation: 'portrait', scale: 100,
    margins: { top: 0.75, bottom: 0.75, left: 0.7, right: 0.7, header: 0.3, footer: 0.3 },
  } as any;
  ws.pageSetup.fitToPage = false;

  // Adicionar logótipo via addImage (não usa image-in-cell) — AGUARDAR para garantir que é gravado
  await addLogo(workbook, ws, 'A1:F3');
}

// ============================================================
// FOLHA 2: Relatorio Mensal
// ============================================================

async function buildRelatorioMensalSheet(
  workbook: ExcelJS.Workbook,
  info: EspecialistaInfo,
  records: EspecialistaRecord[],
  categorias: CategoriaConfig[],
): Promise<void> {
  const ws = workbook.addWorksheet('Relatorio Mensal');

  // Larguras de coluna — ajustadas para respeitar tamanho das palavras
  ws.getColumn(1).width = 14;   // "MÉDICO:", "Nº ORDEM:"
  ws.getColumn(2).width = 24;   // nome do médico (merge B:D)
  ws.getColumn(3).width = 14;   // Nº Proc.
  ws.getColumn(4).width = 28;   // Nome do Doente
  ws.getColumn(5).width = 22;   // "ESPECIALIDADE:", "Nº MECANOGRÁFICO:"
  ws.getColumn(6).width = 14;   // Código do Ato
  ws.getColumn(7).width = 30;   // Observações
  ws.getColumn(26).width = 9;   // col Z (auxiliar)
  ws.getColumn(26).hidden = true;

  // Merges
  ws.mergeCells('A1:B3');   // logótipo
  ws.mergeCells('C1:G1');   // "MAPA DE ATIVIDADES"
  ws.mergeCells('C2:G2');   // "ESPECIALISTA"
  ws.mergeCells('C3:G3');   // período
  ws.mergeCells('A5:G5');   // "DADOS DO MÉDICO"
  ws.mergeCells('B6:D6');
  ws.mergeCells('B7:D7');
  ws.mergeCells('F6:G6');
  ws.mergeCells('F7:G7');
  ws.mergeCells('A8:G8');   // separador
  ws.mergeCells('A11:G11'); // secção 1
  for (let r = 12; r <= 19; r++) {
    ws.mergeCells(`A${r}:E${r}`);
    ws.mergeCells(`F${r}:G${r}`);
  }
  ws.mergeCells('A22:G22'); // secção 2
  ws.mergeCells('A23:G23'); // Enfermaria header
  ws.mergeCells('A29:G29'); // Urgência header
  ws.mergeCells('A34:G34'); // Interconsultas header
  ws.mergeCells('A38:G38'); // MCDTs header
  ws.mergeCells('A42:G42'); // Procedimentos header
  ws.mergeCells('A47:G47'); // Consulta Externa header
  ws.mergeCells('A54:G54'); // O Médico,
  ws.mergeCells('A55:D55'); // espaço assinatura esquerda
  ws.mergeCells('E55:G55'); // Data: __ / __ / ______
  ws.mergeCells('A57:D57'); // nome médico (assinatura)
  ws.mergeCells('A58:D58'); // (Assinatura)

  // Alturas — Regra 5.1: TODAS as linhas = 14.7 (exato, sem exceções)
  for (let r = 1; r <= 60; r++) ws.getRow(r).height = 14.7;

  // Estilo base — todo Arial 12pt
  const baseArial12 = { name: FONT_ARIAL, size: SIZE_RELAT, color: { argb: COLORS.CINZA_ESCURO } };

  // Linha 1-3: logótipo + títulos
  // Logótipo placeholder (vai ser substituído por imagem)
  for (let r = 1; r <= 3; r++) {
    for (let c = 1; c <= 7; c++) {
      const cell = ws.getCell(r, c);
      cell.font = { name: FONT_ARIAL, size: SIZE_RELAT, italic: true, color: { argb: COLORS.CINZA_MEDIO } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    }
  }

  const c1 = ws.getCell('C1');
  c1.value = 'MAPA DE ATIVIDADES';
  c1.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } };
  c1.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

  const c2 = ws.getCell('C2');
  c2.value = 'ESPECIALISTA';
  c2.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.VERDE_ESCURO } };
  c2.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

  const c3 = ws.getCell('C3');
  c3.value = { formula: '"Período: " & Identificacao!B9', result: `Período: ${getMesAnoString(info)}` };
  c3.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } };
  c3.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

  // Linha 5: "DADOS DO MÉDICO" (com borda superior verde)
  const dm = ws.getCell('A5');
  dm.value = 'DADOS DO MÉDICO';
  dm.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_MEDIO } };
  dm.border = BORDER_TOP_VERDE;
  dm.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  for (let c = 2; c <= 7; c++) {
    ws.getCell(5, c).border = BORDER_TOP_VERDE;
    ws.getCell(5, c).font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_MEDIO } };
  }

  // Linha 6: MÉDICO + ESPECIALIDADE
  writeCell(ws, 'A6', 'MÉDICO:', { font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_MEDIO } }, alignment: { wrapText: true } });
  writeCell(ws, 'B6', { formula: 'Identificacao!B5' }, { font: baseArial12, alignment: { vertical: 'middle', horizontal: 'left', wrapText: true } }, info.nomeMedico);
  writeCell(ws, 'E6', 'ESPECIALIDADE:', { font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_MEDIO } }, alignment: { wrapText: true } });
  writeCell(ws, 'F6', { formula: 'Identificacao!B6' }, { font: baseArial12, alignment: { vertical: 'middle', horizontal: 'left', wrapText: true } }, info.especialidade);

  // Linha 7: Nº ORDEM + Nº MECANOGRÁFICO
  writeCell(ws, 'A7', 'Nº ORDEM:', { font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_MEDIO } }, alignment: { wrapText: true } });
  writeCell(ws, 'B7', { formula: 'Identificacao!B7' }, { font: baseArial12, alignment: { vertical: 'middle', horizontal: 'left', wrapText: true } }, info.numOrdem);
  writeCell(ws, 'E7', 'Nº MECANOGRÁFICO:', { font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_MEDIO } }, alignment: { wrapText: true } });
  writeCell(ws, 'F7', { formula: 'Identificacao!B8' }, { font: baseArial12, alignment: { vertical: 'middle', horizontal: 'left', wrapText: true } }, info.numMecanografico);

  // Linha 8: separador com borda verde
  for (let c = 1; c <= 7; c++) {
    ws.getCell(8, c).border = BORDER_TOP_VERDE;
    ws.getCell(8, c).font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_MEDIO } };
  }

  // Linha 11: secção "1. RESUMO EXECUTIVO"
  const s1 = ws.getCell('A11');
  s1.value = '  1. RESUMO EXECUTIVO';
  s1.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } };
  s1.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
  s1.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  for (let c = 2; c <= 7; c++) {
    ws.getCell(11, c).font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } };
    ws.getCell(11, c).fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
    ws.getCell(11, c).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  }

  // Linha 12: cabeçalho do resumo (Área | Total)
  writeCell(ws, 'A12', 'Área', {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } },
    fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_HEADER } },
    border: BORDER_THIN,
    alignment: { vertical: 'middle', horizontal: 'left', wrapText: true },
  });
  writeCell(ws, 'F12', 'Total', {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } },
    fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_HEADER } },
    border: BORDER_THIN,
    alignment: { vertical: 'middle', horizontal: 'center', wrapText: true },
  });

  // Linhas 13-18: uma por categoria default
  const catsForResumo = CATEGORIAS_EXCEL;
  for (let i = 0; i < catsForResumo.length; i++) {
    const cat = catsForResumo[i];
    const row = 13 + i;
    const sheetRef = cat.sheetName.includes(' ') ? `'${cat.sheetName}'` : cat.sheetName;
    const realCount = records.filter(r => r.categoria === cat.key).length;

    writeCell(ws, `A${row}`, cat.label, {
      font: baseArial12,
      border: BORDER_THIN,
      alignment: { vertical: 'middle', horizontal: 'left', wrapText: true },
    });
    writeCell(ws, `F${row}`, { formula: `COUNTA(${sheetRef}!A2:A101)` }, {
      font: baseArial12,
      border: BORDER_THIN,
      alignment: { vertical: 'middle', horizontal: 'center', wrapText: true },
    }, realCount);
  }

  // Linha 19: TOTAL GERAL
  writeCell(ws, 'A19', 'TOTAL GERAL', {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } },
    fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } },
    border: BORDER_MED,
    alignment: { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true },
  });
  writeCell(ws, 'F19', { formula: 'SUM(F13:F18)' }, {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } },
    fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } },
    border: BORDER_MED,
    alignment: { vertical: 'middle', horizontal: 'center', wrapText: true },
  }, records.length);

  // Linha 22: secção "2. DETALHE POR CATEGORIA"
  const s2 = ws.getCell('A22');
  s2.value = '  2. DETALHE POR CATEGORIA';
  s2.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } };
  s2.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
  s2.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  for (let c = 2; c <= 7; c++) {
    ws.getCell(22, c).font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } };
    ws.getCell(22, c).fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
    ws.getCell(22, c).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  }

  // Definir blocos de categoria — cada bloco tem:
  //   linha X:   header (label, fundo verde claro, bold)
  //   linha X+1: cabeçalhos das colunas (Data | campoBLabel | Nº Proc. | Nome | Nº Insc. | Código | Obs.)
  //   linhas X+2 a ...: dados (limitado a 3 linhas por categoria, conforme original)
  const blocoLayout = [
    { cat: catsForResumo[0], headerRow: 23, colHeaderRow: 24, dataStart: 25, dataEnd: 27 },
    { cat: catsForResumo[1], headerRow: 29, colHeaderRow: 30, dataStart: 31, dataEnd: 32 },
    { cat: catsForResumo[2], headerRow: 34, colHeaderRow: 35, dataStart: 36, dataEnd: 36 },
    { cat: catsForResumo[3], headerRow: 38, colHeaderRow: 39, dataStart: 40, dataEnd: 40 },
    { cat: catsForResumo[4], headerRow: 42, colHeaderRow: 43, dataStart: 44, dataEnd: 45 },
    { cat: catsForResumo[5], headerRow: 47, colHeaderRow: 48, dataStart: 49, dataEnd: 51 },
  ];

  for (const bloco of blocoLayout) {
    // Header da categoria
    const hCell = ws.getCell(`A${bloco.headerRow}`);
    const label = bloco.cat.label;
    hCell.value = label === 'MCDTs' ? 'MCDTS (Meios complementares de diagnóstico)' : label;
    hCell.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } };
    hCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_BG } };
    hCell.alignment = {
      vertical: 'middle',
      horizontal: bloco.cat.key === 'consulta_externa' ? 'left' : 'center',
      wrapText: true,
    };
    for (let c = 2; c <= 7; c++) {
      const cell = ws.getCell(bloco.headerRow, c);
      cell.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } };
      cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_BG } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: bloco.cat.key === 'consulta_externa' ? 'left' : 'center',
        wrapText: true,
      };
    }

    // Cabeçalho das colunas
    const colHeaders = ['Data', bloco.cat.campoBLabel, 'Nº Proc.', 'Nome do Doente', 'Nº Inscrição', 'Código do Ato', 'Observações'];
    for (let c = 0; c < 7; c++) {
      const cell = ws.getCell(bloco.colHeaderRow, c + 1);
      cell.value = colHeaders[c];
      cell.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } };
      cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
      cell.border = BORDER_THIN;
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    }

    // Dados
    const catRecords = records
      .filter(r => r.categoria === bloco.cat.key)
      .sort((a, b) => a.ordem - b.ordem);

    let dataRow = bloco.dataStart;
    let idx = 0;
    while (dataRow <= bloco.dataEnd) {
      const rec = catRecords[idx];
      fillDetailRow(ws, dataRow, rec, idx);
      dataRow++;
      idx++;
    }
  }

  // Linha 54: "O Médico,"
  writeCell(ws, 'A54', 'O Médico,', {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, italic: true, color: { argb: COLORS.CINZA_MEDIO } },
    alignment: { vertical: 'middle', horizontal: 'left', wrapText: true },
  });

  // Linha 55: Data (canto direito)
  writeCell(ws, 'E55', 'Data: __ / __ / ______', {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, color: { argb: COLORS.CINZA_MEDIO } },
    alignment: { vertical: 'middle', horizontal: 'right', wrapText: true },
  });

  // Linha 57: nome do médico (com borda superior)
  writeCell(ws, 'A57', { formula: 'Identificacao!B5' }, {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } },
    border: BORDER_TOP_ASS,
    alignment: { vertical: 'top', horizontal: 'center', wrapText: true },
  }, info.nomeMedico);

  // Linha 58: (Assinatura)
  writeCell(ws, 'A58', '(Assinatura)', {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, italic: true, color: { argb: COLORS.CINZA_MEDIO } },
    alignment: { vertical: 'middle', horizontal: 'center', wrapText: true },
  });

  // Page setup
  ws.pageSetup = {
    paperSize: 9, orientation: 'landscape', scale: 97, fitToHeight: 0,
    margins: { top: 0.75, bottom: 0.75, left: 0.7, right: 0.7, header: 0.3, footer: 0.3 },
  } as any;
  ws.pageSetup.fitToPage = true;
  (ws.pageSetup as any).fitToWidth = 1;
  (ws.pageSetup as any).fitToHeight = 0;
  ws.headerFooter = { oddFooter: '&CMAPA DE ATIVIDADES — ESPECIALISTA&P de &N' } as any;
  (ws as any).printArea = 'A1:G58';

  // Adicionar logótipo via addImage — AGUARDAR para garantir que é gravado
  await addLogo(workbook, ws, 'A1:B3');
}

/** Helper para escrever célula com fórmula + valor redundante.
 *  NOTA: Em ExcelJS, após `cell.value = { formula }`, a propriedade `.result` é GETTER-ONLY.
 *  Tentar `(cell as any).result = X` lança: "Cannot set property result of [object Object] which has only a getter".
 *  A forma correcta é injectar `result` dentro do objeto formula: `{ formula, result }`. */
function writeCell(
  ws: ExcelJS.Worksheet,
  addr: string,
  value: string | { formula: string },
  style: Partial<ExcelJS.Cell>,
  resultValue?: string | number,
): void {
  const cell = ws.getCell(addr);
  if (typeof value === 'string') {
    cell.value = value;
  } else {
    // Inject result dentro do objeto formula (a única forma segura em ExcelJS)
    cell.value = resultValue !== undefined
      ? { formula: value.formula, result: resultValue }
      : { formula: value.formula };
  }
  if (style.font) cell.font = style.font as any;
  if (style.fill) cell.fill = style.fill as any;
  if (style.border) cell.border = style.border as any;
  if (style.alignment) cell.alignment = style.alignment as any;
  if (style.numFmt) cell.numFmt = style.numFmt as any;
}

// ============================================================
// FOLHAS 3-8: Categorias (cada uma com 100 linhas, hidden)
// ============================================================

function buildCategorySheet(
  workbook: ExcelJS.Workbook,
  cat: CategoriaExcelConfig,
  records: EspecialistaRecord[],
): void {
  const ws = workbook.addWorksheet(cat.sheetName);

  // Larguras
  ws.getColumn(1).width = 14;
  ws.getColumn(2).width = 24;
  ws.getColumn(3).width = 14;
  ws.getColumn(4).width = 28;
  ws.getColumn(5).width = 14;
  ws.getColumn(6).width = 14;
  ws.getColumn(7).width = 40;

  // Vista congelada
  ws.views = [{ state: 'frozen', ySplit: 1, topLeftCell: 'A2', activePane: 'bottomLeft' }] as any;

  // Alturas — Regra 5.1: TODAS as linhas = 14.7 (exato, sem exceções)
  for (let r = 1; r <= 101; r++) ws.getRow(r).height = 14.7;

  // Cabeçalho (linha 1)
  const headers = ['Data', cat.campoBLabel, 'Nº Processo', 'Nome do Doente', 'Nº Inscrição', 'Código do Ato', 'Observações'];
  for (let c = 0; c < 7; c++) {
    const cell = ws.getCell(1, c + 1);
    cell.value = headers[c];
    cell.font = { name: FONT_CALIBRI, size: SIZE_CAT, bold: true, color: { argb: COLORS.BRANCO } };
    cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
    cell.border = BORDER_THIN;
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  }

  // Estilo das 100 linhas de dados (vazias)
  const catRecords = records.filter(r => r.categoria === cat.key).sort((a, b) => a.ordem - b.ordem);

  for (let r = 2; r <= 101; r++) {
    const isZebra = (r % 2 === 0);
    const rowBg = isZebra ? COLORS.BG_ZEBRA : undefined;
    for (let c = 1; c <= 7; c++) {
      const cell = ws.getCell(r, c);
      cell.font = { name: FONT_CALIBRI, size: SIZE_CAT, color: { argb: COLORS.CINZA_ESCURO } };
      cell.border = BORDER_THIN;
      if (c === 1) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.numFmt = 'dd/mm/yyyy';
      } else if (c === 4 || c === 7) {
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      }
      if (rowBg) cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: rowBg } };
    }

    // Preencher dados se existirem
    const rec = catRecords[r - 2];
    if (rec) {
      // Data
      if (rec.data) {
        const parts = rec.data.split('-');
        if (parts.length === 3) {
          ws.getCell(r, 1).value = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        } else {
          ws.getCell(r, 1).value = rec.data;
        }
      }
      if (rec.campoB) ws.getCell(r, 2).value = rec.campoB;
      if (rec.numProcesso) ws.getCell(r, 3).value = rec.numProcesso;
      if (rec.nomeDoente) ws.getCell(r, 4).value = rec.nomeDoente;
      if (rec.numInscricao) ws.getCell(r, 5).value = rec.numInscricao;
      if (rec.codigoAto) ws.getCell(r, 6).value = rec.codigoAto;
      if (rec.comentarios) ws.getCell(r, 7).value = rec.comentarios;
    }
  }

  // Auto-filtro
  ws.autoFilter = 'A1:G101';

  // Data validation (dropdown na coluna B)
  ws.dataValidations.add('B2:B101', {
    type: 'list',
    allowBlank: true,
    formulae: [`Lista_${cat.key}`],
    showErrorMessage: false,
  } as any);

  // Page setup
  ws.pageSetup = {
    paperSize: 9, orientation: 'landscape', scale: 100,
    margins: { top: 0.75, bottom: 0.75, left: 0.7, right: 0.7, header: 0.3, footer: 0.3 },
  } as any;
  ws.headerFooter = { oddFooter: `&C${cat.label}&P de &N` } as any;
}

function buildCustomCategorySheet(
  workbook: ExcelJS.Workbook,
  cat: CategoriaConfig,
  records: EspecialistaRecord[],
): void {
  // Para categorias custom do utilizador — criar folha simples
  const ws = workbook.addWorksheet(cat.label.slice(0, 31));
  ws.getColumn(1).width = 14;
  ws.getColumn(2).width = 24;
  ws.getColumn(3).width = 14;
  ws.getColumn(4).width = 28;
  ws.getColumn(5).width = 14;
  ws.getColumn(6).width = 14;
  ws.getColumn(7).width = 40;
  ws.views = [{ state: 'frozen', ySplit: 1 }] as any;
  // Regra 5.1: altura 14.7
  ws.getRow(1).height = 14.7;

  const headers = ['Data', cat.campoBLabel, 'Nº Processo', 'Nome do Doente', 'Nº Inscrição', 'Código do Ato', 'Observações'];
  for (let c = 0; c < 7; c++) {
    const cell = ws.getCell(1, c + 1);
    cell.value = headers[c];
    cell.font = { name: FONT_CALIBRI, size: SIZE_CAT, bold: true, color: { argb: COLORS.BRANCO } };
    cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
    cell.border = BORDER_THIN;
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  }

  const catRecords = records.filter(r => r.categoria === cat.key).sort((a, b) => a.ordem - b.ordem);
  for (let i = 0; i < catRecords.length && i < 100; i++) {
    const rec = catRecords[i];
    const row = i + 2;
    // Regra 5.1: altura 14.7
    ws.getRow(row).height = 14.7;
    if (rec.data) {
      const parts = rec.data.split('-');
      if (parts.length === 3) ws.getCell(row, 1).value = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    }
    if (rec.campoB) ws.getCell(row, 2).value = rec.campoB;
    if (rec.numProcesso) ws.getCell(row, 3).value = rec.numProcesso;
    if (rec.nomeDoente) ws.getCell(row, 4).value = rec.nomeDoente;
    if (rec.numInscricao) ws.getCell(row, 5).value = rec.numInscricao;
    if (rec.codigoAto) ws.getCell(row, 6).value = rec.codigoAto;
    if (rec.comentarios) ws.getCell(row, 7).value = rec.comentarios;

    for (let c = 1; c <= 7; c++) {
      const cell = ws.getCell(row, c);
      cell.font = { name: FONT_CALIBRI, size: SIZE_CAT, color: { argb: COLORS.CINZA_ESCURO } };
      cell.border = BORDER_THIN;
      if (i % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_ZEBRA } };
      cell.alignment = { vertical: 'middle', horizontal: c === 4 || c === 7 ? 'left' : 'center' };
    }
  }
}

// ============================================================
// FOLHA 9: Listas (fonte para dropdowns)
// ============================================================

function buildListasSheet(workbook: ExcelJS.Workbook): void {
  const ws = workbook.addWorksheet('Listas');

  for (let c = 1; c <= 6; c++) ws.getColumn(c).width = 25;

  // Regra 5.1: altura 14.7 para todas as linhas
  for (let r = 1; r <= 20; r++) ws.getRow(r).height = 14.7;

  // Cabeçalho (linha 1)
  const headers = ['enfermaria', 'urgencia', 'interconsultas', 'mcdts', 'procedimentos', 'consulta_externa'];
  for (let c = 0; c < 6; c++) {
    const cell = ws.getCell(1, c + 1);
    cell.value = headers[c];
    cell.font = { name: FONT_CALIBRI, size: 11, bold: true };
  }

  // Dados das listas
  for (let i = 0; i < CATEGORIAS_EXCEL.length; i++) {
    const cat = CATEGORIAS_EXCEL[i];
    for (let j = 0; j < cat.dropdownOptions.length; j++) {
      const cell = ws.getCell(j + 2, i + 1);
      cell.value = cat.dropdownOptions[j];
    }
  }
}

// ============================================================
// Helpers
// ============================================================

function catListColumnLetter(key: string): string {
  const idx = CATEGORIAS_EXCEL.findIndex(c => c.key === key);
  if (idx < 0) return 'A';
  // 1=A, 2=B, ... 6=F
  return String.fromCharCode(65 + idx);
}

function getMesAnoString(info: EspecialistaInfo): string {
  const mesNome = MESES_PT[info.mes - 1] || '';
  return `${mesNome} / ${info.ano}`;
}

/** Adiciona o logótipo CSE (Rede Nacional de Saúde) a uma folha, sobrepondo a área dada.
 *  NOTA: O logo correcto é o CSE Horizontal Verde (upload/CSE-Horizontal-Verde-REDE-SAUDE.png),
 *  NÃO o logo Endiama. Regra 4: templates em upload/ são fonte de verdade. */
async function addLogo(workbook: ExcelJS.Workbook, ws: ExcelJS.Worksheet, range: string): Promise<void> {
  try {
    const logoResponse = await fetch('/logo-cse.png');
    if (!logoResponse.ok) return;
    const logoBuffer = await logoResponse.arrayBuffer();
    const imageId = workbook.addImage({
      buffer: Buffer.from(logoBuffer) as any,
      extension: 'png',
    });
    ws.addImage(imageId, range);
  } catch (err) {
    console.warn('Não foi possível carregar o logótipo para o Excel:', err);
  }
}

/** Preenche uma linha de detalhe no Relatório Mensal */
function fillDetailRow(
  ws: ExcelJS.Worksheet,
  row: number,
  record: EspecialistaRecord | undefined,
  index: number,
): void {
  // Estilo base
  const fontBase = { name: FONT_ARIAL, size: SIZE_RELAT, color: { argb: COLORS.CINZA_ESCURO } };
  const border = BORDER_THIN;

  // Zebra
  const isZebra = (index % 2 === 1);
  const fill = isZebra ? { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_ZEBRA } } : undefined;

  // Col A: Data
  const aCell = ws.getCell(row, 1);
  if (record?.data) {
    const parts = record.data.split('-');
    if (parts.length === 3) {
      aCell.value = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    } else {
      aCell.value = record.data;
    }
    aCell.numFmt = 'dd/mm/yyyy';
  }
  aCell.font = fontBase;
  aCell.border = border;
  aCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  if (fill) aCell.fill = fill as any;

  // Col B: Campo B
  const bCell = ws.getCell(row, 2);
  bCell.value = record?.campoB || '';
  bCell.font = fontBase;
  bCell.border = border;
  bCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  if (fill) bCell.fill = fill as any;

  // Col C: Nº Proc.
  const cCell = ws.getCell(row, 3);
  cCell.value = record?.numProcesso || '';
  cCell.font = fontBase;
  cCell.border = border;
  cCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  if (fill) cCell.fill = fill as any;

  // Col D: Nome do Doente
  const dCell = ws.getCell(row, 4);
  dCell.value = record?.nomeDoente || '';
  dCell.font = fontBase;
  dCell.border = border;
  dCell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  if (fill) dCell.fill = fill as any;

  // Col E: Nº Inscrição
  const eCell = ws.getCell(row, 5);
  eCell.value = record?.numInscricao || '';
  eCell.font = fontBase;
  eCell.border = border;
  eCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  if (fill) eCell.fill = fill as any;

  // Col F: Código do Ato
  const fCell = ws.getCell(row, 6);
  fCell.value = record?.codigoAto || '';
  fCell.font = fontBase;
  fCell.border = border;
  fCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  if (fill) fCell.fill = fill as any;

  // Col G: Observações
  const gCell = ws.getCell(row, 7);
  gCell.value = record?.comentarios || '';
  gCell.font = fontBase;
  gCell.border = border;
  gCell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  if (fill) gCell.fill = fill as any;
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

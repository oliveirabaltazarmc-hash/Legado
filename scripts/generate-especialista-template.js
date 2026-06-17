// ============================================================
// Gerador do Template MAPA DE ATIVIDADES ESPECIALISTA.xlsm
// Estrutura: 8 folhas + 1 oculta (Listas)
//   1. Identificacao      — Cabeçalho + Painel Estatístico
//   2. Relatorio Mensal   — Relatório A4 imprimível (dados escritos dinamicamente)
//   3-8. Enfermaria, Urgencia, Interconsultas, MCDTs, Procedimentos e Atos, Consulta Externa
//   (oculta) Listas       — Listas para validação de dropdowns
//
// IMPORTANTE: A Folha 2 (Relatorio Mensal) NÃO tem linhas pré-alocadas
// com fórmulas. Apenas contém a estrutura (cabeçalhos, sub-cabeçalhos).
// O motor de exportação (excel-export-especialista.ts) escreve os dados
// diretamente na Folha 2, uma linha por registo, sem linhas vazias.
// ============================================================

const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

const OUTPUT_PATH = path.join(__dirname, '..', 'public', 'MAPA DE ATIVIDADES ESPECIALISTA.xlsm');

// Definições de cores por categoria (hex sem #)
const CATEGORIAS = [
  { key: 'enfermaria',       label: 'Enfermaria',           sheet: 'Enfermaria',              color: '047857', colorLight: 'D1FAE5', campoBLabel: 'Categoria Principal' },
  { key: 'urgencia',         label: 'Urgência',             sheet: 'Urgencia',                color: 'EA580C', colorLight: 'FFEDD5', campoBLabel: 'Tipo de Admissão' },
  { key: 'interconsultas',   label: 'Interconsultas',       sheet: 'Interconsultas',          color: '1D4ED8', colorLight: 'DBEAFE', campoBLabel: 'Serviço Solicitante' },
  { key: 'mcdts',            label: 'MCDTs',                sheet: 'MCDTs',                   color: '6D28D9', colorLight: 'EDE9FE', campoBLabel: 'Atividade Médica / Exame' },
  { key: 'procedimentos',    label: 'Procedimentos e Atos', sheet: 'Procedimentos e Atos',    color: 'B91C1C', colorLight: 'FEE2E2', campoBLabel: 'Atividade Médica / Procedimento' },
  { key: 'consulta_externa', label: 'Consulta Externa',     sheet: 'Consulta Externa',        color: '0F766E', colorLight: 'CCFBF1', campoBLabel: 'Tipo de Consulta' },
];

const DROPDOWN_OPTIONS = {
  enfermaria:       ['Internamento', 'Visita de Rotina', 'Alta Médica', 'Reavaliação'],
  urgencia:         ['Triagem Vermelha', 'Triagem Laranja', 'Consulta de Urgência', 'Observação em Sala'],
  interconsultas:   ['Ginecologia', 'Cirurgia Geral', 'Pediatria', 'Medicina Interna', 'Ortopedia', 'Pneumologia', 'Outro'],
  mcdts:            ['MAPA', 'Holter', 'ECG', 'Ecocardiograma', 'Prova de Esforço'],
  procedimentos:    ['Pericardiocentese', 'Pacemaker transvenoso', 'CVC', 'Linha arterial', 'Cateterismo cardíaco', 'Implante de dispositivo', 'Substituição de dispositivo'],
  consulta_externa: ['Primeira consulta', 'Consulta de seguimento'],
};

// Número máximo de linhas pré-formatadas nas folhas 3-8 (dados brutos).
// A Folha 2 (Relatorio Mensal) NÃO tem linhas pré-alocadas.
const MAX_ROWS = 100;

// ============================================================
// Paleta de cores (sem preto puro — poupança de tinta + P&B friendly)
// ============================================================
const COLOR = {
  VERDE_ESCURO:  'FF047857',   // cabeçalhos de secção + TOTAL + headers tabelas
  VERDE_CLARO:   'FFD1FAE5',   // sub-cabeçalhos das categorias
  CINZA_ESCURO:  'FF1F2937',   // texto principal (corpo das tabelas, títulos)
  CINZA_MEDIO:   'FF6B7280',   // labels (MÉDICO:, Nº ORDEM:, etc)
  CINZA_CLARO:   'FFE5E7EB',   // cabeçalho cinza da tabela resumo
  CINZA_BORDA:   'FF9CA3AF',   // bordas internas (finas)
  CINZA_BORDA_EXT: 'FF4B5563', // bordas externas (médias)
  ZEBRA:         'FFFAFAFA',   // linhas alternadas (cinza muito claro)
  BRANCO:        'FFFFFFFF',
};

// ============================================================
// Helpers de estilo
// ============================================================
const THIN_BORDER = {
  top:    { style: 'thin', color: { argb: COLOR.CINZA_BORDA } },
  left:   { style: 'thin', color: { argb: COLOR.CINZA_BORDA } },
  bottom: { style: 'thin', color: { argb: COLOR.CINZA_BORDA } },
  right:  { style: 'thin', color: { argb: COLOR.CINZA_BORDA } },
};

const MEDIUM_BORDER = {
  top:    { style: 'medium', color: { argb: COLOR.CINZA_BORDA_EXT } },
  left:   { style: 'medium', color: { argb: COLOR.CINZA_BORDA_EXT } },
  bottom: { style: 'medium', color: { argb: COLOR.CINZA_BORDA_EXT } },
  right:  { style: 'medium', color: { argb: COLOR.CINZA_BORDA_EXT } },
};

const FONT_TITLE   = { name: 'Calibri', size: 14, bold: true, color: { argb: COLOR.CINZA_ESCURO } };
const FONT_SECTION = { name: 'Calibri', size: 12, bold: true, color: { argb: COLOR.BRANCO } };
const FONT_HEADER  = { name: 'Calibri', size: 10, bold: true, color: { argb: COLOR.BRANCO } };
const FONT_BODY    = { name: 'Calibri', size: 10, color: { argb: COLOR.CINZA_ESCURO } };
const FONT_LABEL   = { name: 'Calibri', size: 10, bold: true, color: { argb: COLOR.CINZA_MEDIO } };
const FONT_VALUE   = { name: 'Calibri', size: 10, color: { argb: COLOR.CINZA_ESCURO } };
const FONT_TOTAL   = { name: 'Calibri', size: 11, bold: true, color: { argb: COLOR.VERDE_ESCURO } };

// ============================================================
// Folha: Listas (oculta) — Fontes para dropdowns
// ============================================================
function buildListasSheet(wb) {
  const ws = wb.addWorksheet('Listas', { state: 'hidden' });

  // Cabeçalho na linha 1
  CATEGORIAS.forEach((cat, idx) => {
    const col = idx + 1;
    const cell = ws.getCell(1, col);
    cell.value = cat.key;
    cell.font = { bold: true };
  });

  // Valores a partir da linha 2
  CATEGORIAS.forEach((cat, idx) => {
    const col = idx + 1;
    const opts = DROPDOWN_OPTIONS[cat.key];
    opts.forEach((opt, i) => {
      ws.getCell(i + 2, col).value = opt;
    });
    // Named range para validação
    const lastRow = opts.length + 1;
    const colLetterProper = String.fromCharCode(64 + col);
    wb.definedNames.add(`Listas!$${colLetterProper}$2:$${colLetterProper}$${lastRow}`, `Lista_${cat.key}`);
  });

  // Larguras
  ws.columns.forEach((col, i) => { col.width = 25; });
}

// ============================================================
// Folha 1: Identificacao
// ============================================================
function buildIdentificacaoSheet(wb) {
  const ws = wb.addWorksheet('Identificacao');

  // Larguras de coluna
  const widths = [22, 18, 18, 18, 18, 18];
  widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });

  // Área do logótipo A1:F3 — placeholder (a app vai inserir imagem)
  ws.mergeCells('A1:F3');
  const logoCell = ws.getCell('A1');
  logoCell.value = '[LOGÓTIPO]';
  logoCell.alignment = { vertical: 'middle', horizontal: 'center' };
  logoCell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF9CA3AF' } };
  logoCell.border = THIN_BORDER;

  // Título
  ws.mergeCells('A4:F4');
  const titleCell = ws.getCell('A4');
  titleCell.value = 'MAPA DE ATIVIDADES — ESPECIALISTA';
  titleCell.font = FONT_TITLE;
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  titleCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFF3F4F6' } };
  ws.getRow(4).height = 28;

  // Identificação do médico (linhas 5-9)
  const infoRows = [
    ['Nome do Médico:',   'A5', 'B5:F5', ''],
    ['Especialidade:',    'A6', 'B6:F6', ''],
    ['Nº da Ordem:',      'A7', 'B7:F7', ''],
    ['Nº Mecanográfico:', 'A8', 'B8:F8', ''],
    ['Mês/Ano:',          'A9', 'B9:F9', ''],
  ];
  infoRows.forEach(([label, labelCell, valueRange]) => {
    const lc = ws.getCell(labelCell);
    lc.value = label;
    lc.font = FONT_LABEL;
    lc.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    lc.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFF9FAFB' } };
    lc.border = THIN_BORDER;

    ws.mergeCells(valueRange);
    const vc = ws.getCell(valueRange.split(':')[0]);
    vc.value = '';
    vc.font = FONT_VALUE;
    vc.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    vc.border = THIN_BORDER;
    ws.getRow(parseInt(labelCell.slice(1))).height = 22;
  });

  // Painel de Estatísticas (linhas 11+)
  ws.mergeCells('A11:F11');
  const statTitle = ws.getCell('A11');
  statTitle.value = 'PAINEL DE ESTATÍSTICAS';
  statTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  statTitle.alignment = { vertical: 'middle', horizontal: 'center' };
  statTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } };
  ws.getRow(11).height = 24;

  // Cabeçalho da tabela de estatísticas
  ws.mergeCells('A12:C12');
  ws.mergeCells('D12:F12');
  const h1 = ws.getCell('A12');
  h1.value = 'Área';
  h1.font = FONT_HEADER;
  h1.alignment = { vertical: 'middle', horizontal: 'center' };
  h1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF374151' } };
  h1.border = THIN_BORDER;

  const h2 = ws.getCell('D12');
  h2.value = 'Total';
  h2.font = FONT_HEADER;
  h2.alignment = { vertical: 'middle', horizontal: 'center' };
  h2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF374151' } };
  h2.border = THIN_BORDER;
  ws.getRow(12).height = 22;

  // Linhas de cada categoria (13+) com fórmulas COUNTA
  CATEGORIAS.forEach((cat, idx) => {
    const row = 13 + idx;
    ws.mergeCells(`A${row}:C${row}`);
    ws.mergeCells(`D${row}:F${row}`);

    const labelCell = ws.getCell(`A${row}`);
    labelCell.value = cat.label;
    labelCell.font = FONT_BODY;
    labelCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    labelCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: cat.colorLight } };
    labelCell.border = THIN_BORDER;

    const countCell = ws.getCell(`D${row}`);
    countCell.value = { formula: `COUNTA('${cat.sheet}'!A2:A${MAX_ROWS + 1})` };
    countCell.font = FONT_VALUE;
    countCell.alignment = { vertical: 'middle', horizontal: 'center' };
    countCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: cat.colorLight } };
    countCell.border = THIN_BORDER;
    ws.getRow(row).height = 20;
  });

  // Linha TOTAL GERAL
  const totalRow = 13 + CATEGORIAS.length;
  ws.mergeCells(`A${totalRow}:C${totalRow}`);
  ws.mergeCells(`D${totalRow}:F${totalRow}`);

  const tl = ws.getCell(`A${totalRow}`);
  tl.value = 'TOTAL GERAL';
  tl.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  tl.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  tl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };
  tl.border = MEDIUM_BORDER;

  const tv = ws.getCell(`D${totalRow}`);
  // Soma das células acima (D13 até linha anterior à total)
  tv.value = { formula: `SUM(D13:D${totalRow - 1})` };
  tv.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  tv.alignment = { vertical: 'middle', horizontal: 'center' };
  tv.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };
  tv.border = MEDIUM_BORDER;
  ws.getRow(totalRow).height = 26;

  // Propriedades de impressão A4
  ws.pageSetup.paperSize = 9; // A4
  ws.pageSetup.orientation = 'portrait';
  ws.pageSetup.fitToPage = true;
  ws.pageSetup.fitToWidth = 1;
  ws.pageSetup.fitToHeight = 1;
  ws.pageMargins = { top: 0.5, bottom: 0.5, left: 0.5, right: 0.5, header: 0.3, footer: 0.3 };

  return ws;
}

// ============================================================
// Folha 2: Relatorio Mensal (A4 LANDSCAPE imprimível, P&B friendly, sem preto)
//
// ESTRUTURA DINÂMICA: Apenas cabeçalhos/sub-cabeçalhos são escritos aqui.
// O motor de exportação (excel-export-especialista.ts) insere os dados
// diretamente após cada header de tabela — uma linha por registo, sem
// linhas vazias. Isto elimina o problema de espaçamento entre secções.
//
// Para o motor saber ONDE escrever, marcamos as posições via um
// "mapa" serializado numa célula escondida (A1000) no formato:
//   catKey:headerRow;catKey:headerRow;...
// O motor lê este mapa e insere dados a partir de headerRow+1.
// ============================================================
function buildRelatorioMensalSheet(wb) {
  const ws = wb.addWorksheet('Relatorio Mensal');

  // Larguras de coluna — 7 colunas A-G
  const widths = [12, 22, 14, 28, 14, 14, 30];
  widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });

  let currentRow = 1;
  const headerMap = []; // {catKey, headerRow} — para o motor saber onde inserir dados

  // --- Cabeçalho: Logótipo (A1:B2) + Título (C1:G2) ---
  ws.mergeCells('A1:B2');
  const logoCell = ws.getCell('A1');
  logoCell.value = '[LOGÓTIPO]';
  logoCell.font = { name: 'Calibri', size: 8, italic: true, color: { argb: COLOR.CINZA_MEDIO } };
  logoCell.alignment = { vertical: 'middle', horizontal: 'center' };

  ws.mergeCells('C1:G1');
  ws.mergeCells('C2:G2');
  const t1 = ws.getCell('C1');
  t1.value = 'MAPA DE ATIVIDADES';
  t1.font = { name: 'Calibri', size: 16, bold: true, color: { argb: COLOR.CINZA_ESCURO } };
  t1.alignment = { vertical: 'middle', horizontal: 'center' };

  const t2 = ws.getCell('C2');
  t2.value = 'ESPECIALISTA';
  t2.font = { name: 'Calibri', size: 13, bold: true, color: { argb: COLOR.VERDE_ESCURO } };
  t2.alignment = { vertical: 'middle', horizontal: 'center' };

  ws.getRow(1).height = 22;
  ws.getRow(2).height = 20;
  currentRow = 3;

  // --- Linha do período (A3:G3) — com borda inferior verde ---
  ws.mergeCells(`A${currentRow}:G${currentRow}`);
  const periodCell = ws.getCell(`A${currentRow}`);
  periodCell.value = { formula: '"Período: " & Identificacao!B9' };
  periodCell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: COLOR.CINZA_ESCURO } };
  periodCell.alignment = { vertical: 'middle', horizontal: 'center' };
  periodCell.border = { bottom: { style: 'medium', color: { argb: COLOR.VERDE_ESCURO } } };
  ws.getRow(currentRow).height = 22;
  currentRow++;

  // --- Bloco: Dados do Médico ---
  ws.mergeCells(`A${currentRow}:G${currentRow}`);
  const medLabel = ws.getCell(`A${currentRow}`);
  medLabel.value = 'DADOS DO MÉDICO';
  medLabel.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLOR.CINZA_MEDIO } };
  medLabel.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(currentRow).height = 18;
  currentRow++;

  // Linha: MÉDICO + ESPECIALIDADE (fórmulas) — mesclas B:D e E:G
  ws.getCell(`A${currentRow}`).value = 'MÉDICO:';
  ws.getCell(`A${currentRow}`).font = FONT_LABEL;
  ws.mergeCells(`B${currentRow}:D${currentRow}`);
  ws.getCell(`B${currentRow}`).value = { formula: 'Identificacao!B5' };
  ws.getCell(`B${currentRow}`).font = FONT_VALUE;
  ws.getCell(`B${currentRow}`).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getCell(`E${currentRow}`).value = 'ESPECIALIDADE:';
  ws.getCell(`E${currentRow}`).font = FONT_LABEL;
  ws.mergeCells(`F${currentRow}:G${currentRow}`);
  ws.getCell(`F${currentRow}`).value = { formula: 'Identificacao!B6' };
  ws.getCell(`F${currentRow}`).font = FONT_VALUE;
  ws.getCell(`F${currentRow}`).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(currentRow).height = 20;
  currentRow++;

  // Linha: Nº ORDEM + Nº MECANOGRÁFICO
  ws.getCell(`A${currentRow}`).value = 'Nº ORDEM:';
  ws.getCell(`A${currentRow}`).font = FONT_LABEL;
  ws.mergeCells(`B${currentRow}:D${currentRow}`);
  ws.getCell(`B${currentRow}`).value = { formula: 'Identificacao!B7' };
  ws.getCell(`B${currentRow}`).font = FONT_VALUE;
  ws.getCell(`B${currentRow}`).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getCell(`E${currentRow}`).value = 'Nº MECANOGRÁFICO:';
  ws.getCell(`E${currentRow}`).font = FONT_LABEL;
  ws.mergeCells(`F${currentRow}:G${currentRow}`);
  ws.getCell(`F${currentRow}`).value = { formula: 'Identificacao!B8' };
  ws.getCell(`F${currentRow}`).font = FONT_VALUE;
  ws.getCell(`F${currentRow}`).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(currentRow).height = 20;
  currentRow++;

  // --- Secção 1: RESUMO EXECUTIVO ---
  ws.mergeCells(`A${currentRow}:G${currentRow}`);
  const sec1 = ws.getCell(`A${currentRow}`);
  sec1.value = '  1. RESUMO EXECUTIVO';
  sec1.font = FONT_SECTION;
  sec1.alignment = { vertical: 'middle', horizontal: 'left' };
  sec1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR.VERDE_ESCURO } };
  ws.getRow(currentRow).height = 22;
  currentRow++;

  // Cabeçalho da tabela do resumo — A:E + F:G (simétrico)
  ws.mergeCells(`A${currentRow}:E${currentRow}`);
  ws.mergeCells(`F${currentRow}:G${currentRow}`);
  const rh1 = ws.getCell(`A${currentRow}`);
  rh1.value = 'Área';
  rh1.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLOR.CINZA_ESCURO } };
  rh1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  rh1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR.CINZA_CLARO } };
  rh1.border = THIN_BORDER;
  const rh2 = ws.getCell(`F${currentRow}`);
  rh2.value = 'Total';
  rh2.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLOR.CINZA_ESCURO } };
  rh2.alignment = { vertical: 'middle', horizontal: 'center' };
  rh2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR.CINZA_CLARO } };
  rh2.border = THIN_BORDER;
  ws.getRow(currentRow).height = 20;
  currentRow++;

  // Linhas das categorias — fundo branco + zebra cinza claro
  // IMPORTANTE: fórmulas COUNTA diretas (não dependem de pré-alocação)
  const summaryStart = currentRow;
  CATEGORIAS.forEach((cat, idx) => {
    ws.mergeCells(`A${currentRow}:E${currentRow}`);
    ws.mergeCells(`F${currentRow}:G${currentRow}`);
    const lc = ws.getCell(`A${currentRow}`);
    lc.value = cat.label;
    lc.font = FONT_BODY;
    lc.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    lc.border = THIN_BORDER;
    const vc = ws.getCell(`F${currentRow}`);
    vc.value = { formula: `COUNTA('${cat.sheet}'!A2:A${MAX_ROWS + 1})` };
    vc.font = FONT_VALUE;
    vc.alignment = { vertical: 'middle', horizontal: 'center' };
    vc.border = THIN_BORDER;
    // Zebra — linhas pares com fundo cinza muito claro
    if (idx % 2 === 1) {
      lc.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLOR.ZEBRA } };
      vc.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLOR.ZEBRA } };
    }
    ws.getRow(currentRow).height = 18;
    currentRow++;
  });

  // Linha TOTAL GERAL — verde escuro / branco
  ws.mergeCells(`A${currentRow}:E${currentRow}`);
  ws.mergeCells(`F${currentRow}:G${currentRow}`);
  const tlc = ws.getCell(`A${currentRow}`);
  tlc.value = 'TOTAL GERAL';
  tlc.font = { name: 'Calibri', size: 11, bold: true, color: { argb: COLOR.BRANCO } };
  tlc.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  tlc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR.VERDE_ESCURO } };
  tlc.border = MEDIUM_BORDER;
  const tvc = ws.getCell(`F${currentRow}`);
  tvc.value = { formula: `SUM(F${summaryStart}:F${currentRow - 1})` };
  tvc.font = { name: 'Calibri', size: 12, bold: true, color: { argb: COLOR.BRANCO } };
  tvc.alignment = { vertical: 'middle', horizontal: 'center' };
  tvc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR.VERDE_ESCURO } };
  tvc.border = MEDIUM_BORDER;
  ws.getRow(currentRow).height = 24;
  currentRow++;

  // --- Secção 2: DETALHE POR CATEGORIA ---
  ws.mergeCells(`A${currentRow}:G${currentRow}`);
  const sec2 = ws.getCell(`A${currentRow}`);
  sec2.value = '  2. DETALHE POR CATEGORIA';
  sec2.font = FONT_SECTION;
  sec2.alignment = { vertical: 'middle', horizontal: 'left' };
  sec2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR.VERDE_ESCURO } };
  ws.getRow(currentRow).height = 22;
  currentRow++;

  // --- 2.1 a 2.6: Sub-cabeçalho + Header de tabela por categoria ---
  // NÃO há linhas de dados pré-alocadas — o motor de exportação insere-as dinamicamente.
  // Marcamos a posição do header de cada categoria no headerMap para o motor saber onde
  // começar a escrever dados.
  CATEGORIAS.forEach((cat, idx) => {
    // Sub-cabeçalho da categoria — verde claro / cinza escuro
    ws.mergeCells(`A${currentRow}:G${currentRow}`);
    const subHeader = ws.getCell(`A${currentRow}`);
    subHeader.value = `  2.${idx + 1}  LISTA DETALHADA — ${cat.label.toUpperCase()}`;
    subHeader.font = { name: 'Calibri', size: 11, bold: true, color: { argb: COLOR.CINZA_ESCURO } };
    subHeader.alignment = { vertical: 'middle', horizontal: 'left' };
    subHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR.VERDE_CLARO } };
    ws.getRow(currentRow).height = 22;
    currentRow++;

    // Cabeçalho da tabela — verde escuro / branco (7 colunas A-G)
    const headers = ['Data', cat.campoBLabel, 'Nº Proc.', 'Nome do Doente', 'Nº Inscrição', 'Código do Ato', 'Observações'];
    // REGISTAR a posição do header para o motor de exportação
    headerMap.push({ catKey: cat.key, headerRow: currentRow });
    for (let i = 0; i < 7; i++) {
      const cell = ws.getCell(currentRow, i + 1);
      cell.value = headers[i];
      cell.font = FONT_HEADER;
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR.VERDE_ESCURO } };
      cell.border = THIN_BORDER;
    }
    ws.getRow(currentRow).height = 28;
    currentRow++;
    // NOTA: Não há linhas de dados aqui — o motor de exportação insere-as.
    // Deixamos uma linha placeholder (que será preenchida ou removida pelo motor).
    // O motor de exportação, ao inserir N registos, vai empurrar o conteúdo seguinte
    // se usar spliceRows (ou simplesmente escrever nas células após o header).
  });

  // --- Bloco de Assinatura (uma linha de respiro) ---
  // Marcamos também o início do bloco de assinatura para o motor saber onde parar.
  const signatureStartRow = currentRow;
  ws.getRow(currentRow).height = 8;
  currentRow++;

  // Borda superior do bloco de assinatura
  ws.mergeCells(`A${currentRow}:G${currentRow}`);
  const signIntro = ws.getCell(`A${currentRow}`);
  signIntro.value = 'O Médico,';
  signIntro.font = { name: 'Calibri', size: 11, italic: true, color: { argb: COLOR.CINZA_MEDIO } };
  signIntro.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  signIntro.border = { top: { style: 'thin', color: { argb: COLOR.CINZA_BORDA } } };
  ws.getRow(currentRow).height = 22;
  currentRow++;

  // Linha para data (à direita)
  ws.mergeCells(`A${currentRow}:D${currentRow}`);
  ws.mergeCells(`E${currentRow}:G${currentRow}`);
  ws.getCell(`A${currentRow}`).value = '';
  const dataCell = ws.getCell(`E${currentRow}`);
  dataCell.value = 'Data: __ / __ / ______';
  dataCell.font = { name: 'Calibri', size: 10, color: { argb: COLOR.CINZA_MEDIO } };
  dataCell.alignment = { vertical: 'middle', horizontal: 'right', indent: 1 };
  ws.getRow(currentRow).height = 22;
  currentRow++;

  // Linha em branco para a assinatura
  ws.getRow(currentRow).height = 30;
  currentRow++;

  // Linha de assinatura (sublinhado)
  ws.mergeCells(`A${currentRow}:D${currentRow}`);
  const signLine = ws.getCell(`A${currentRow}`);
  signLine.value = { formula: 'Identificacao!B5' };
  signLine.font = { name: 'Calibri', size: 11, bold: true, color: { argb: COLOR.CINZA_ESCURO } };
  signLine.alignment = { vertical: 'bottom', horizontal: 'center' };
  signLine.border = { top: { style: 'thin', color: { argb: COLOR.CINZA_MEDIO } } };
  ws.getRow(currentRow).height = 24;
  currentRow++;

  // Linha "(Assinatura)"
  ws.mergeCells(`A${currentRow}:D${currentRow}`);
  const signLabel = ws.getCell(`A${currentRow}`);
  signLabel.value = '(Assinatura)';
  signLabel.font = { name: 'Calibri', size: 9, italic: true, color: { argb: COLOR.CINZA_MEDIO } };
  signLabel.alignment = { vertical: 'middle', horizontal: 'center' };
  ws.getRow(currentRow).height = 16;
  currentRow++;

  // --- Serializar o mapa de headers numa célula escondida (linha 9999) ---
  // Formato: catKey1:headerRow1|catKey2:headerRow2|...|signatureStart:N
  const mapStr = headerMap.map(h => `${h.catKey}:${h.headerRow}`).join('|') + `|signatureStart:${signatureStartRow}`;
  const mapCell = ws.getCell('Z9999');
  mapCell.value = mapStr;
  // Esconder a coluna Z para não aparecer na impressão
  ws.getColumn(26).hidden = true;

  // --- Configuração de impressão A4 LANDSCAPE ---
  const lastRow = currentRow - 1;
  ws.pageSetup.paperSize = 9; // A4
  ws.pageSetup.orientation = 'landscape';
  ws.pageSetup.fitToPage = true;
  ws.pageSetup.fitToWidth = 1;
  ws.pageSetup.fitToHeight = 0;
  ws.pageMargins = { top: 0.5, bottom: 0.5, left: 0.5, right: 0.5, header: 0.3, footer: 0.3 };
  ws.printArea = `A1:G${lastRow}`;
  ws.headerFooter.oddFooter = '&CMAPA DE ATIVIDADES — ESPECIALISTA&P de &N';

  return ws;
}

// ============================================================
// Folhas 3-8: Dados brutos por categoria
// ============================================================
function buildCategorySheet(wb, cat) {
  const ws = wb.addWorksheet(cat.sheet);

  // Larguras de coluna
  const widths = [14, 24, 14, 28, 14, 14, 40]; // A-G
  widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });

  // Cabeçalho (linha 1)
  const headers = ['Data', cat.campoBLabel, 'Nº Processo', 'Nome do Doente', 'Nº Inscrição', 'Código do Ato', 'Observações'];
  headers.forEach((h, i) => {
    const cell = ws.getCell(1, i + 1);
    cell.value = h;
    cell.font = FONT_HEADER;
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + cat.color } };
    cell.border = THIN_BORDER;
  });
  ws.getRow(1).height = 28;

  // Validação de dropdown na coluna B (linhas 2 a MAX_ROWS+1)
  for (let row = 2; row <= MAX_ROWS + 1; row++) {
    const cell = ws.getCell(row, 2);
    cell.dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`=Lista_${cat.key}`],
    };
  }

  // Pré-formatar células vazias (linhas zebradas + bordas)
  for (let row = 2; row <= MAX_ROWS + 1; row++) {
    for (let col = 1; col <= 7; col++) {
      const cell = ws.getCell(row, col);
      cell.border = THIN_BORDER;
      cell.font = FONT_BODY;
      if (col === 1) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.numFmt = 'dd/mm/yyyy';
      } else if (col === 4 || col === 7) {
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      }
      // Zebra
      if (row % 2 === 0) {
        cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFF9FAFB' } };
      }
    }
    ws.getRow(row).height = 18;
  }

  // Cabeçalho fixo
  ws.views = [{ state: 'frozen', ySplit: 1 }];

  // Auto-filtro
  ws.autoFilter = `A1:G${MAX_ROWS + 1}`;

  // Impressão A4
  ws.pageSetup.paperSize = 9;
  ws.pageSetup.orientation = 'landscape';
  ws.pageSetup.fitToPage = true;
  ws.pageSetup.fitToWidth = 1;
  ws.pageSetup.fitToHeight = 0;
  ws.pageMargins = { top: 0.5, bottom: 0.5, left: 0.5, right: 0.5, header: 0.3, footer: 0.3 };
  ws.headerFooter.oddFooter = `&C${cat.label}&P de &N`;

  return ws;
}

// ============================================================
// MAIN
// ============================================================
async function main() {
  console.log('🔧 Gerando novo template MAPA DE ATIVIDADES ESPECIALISTA.xlsm...');

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Legado';
  wb.created = new Date();
  wb.modified = new Date();

  // Ordem de criação = ordem das folhas
  buildIdentificacaoSheet(wb);
  buildRelatorioMensalSheet(wb);
  CATEGORIAS.forEach(cat => buildCategorySheet(wb, cat));
  buildListasSheet(wb);

  // Folha ativa = Identificacao
  wb.views = [{ activeTab: 0 }];

  // Backup do template antigo
  if (fs.existsSync(OUTPUT_PATH)) {
    const backupPath = OUTPUT_PATH.replace('.xlsm', '.backup.xlsm');
    fs.copyFileSync(OUTPUT_PATH, backupPath);
    console.log(`📦 Backup criado: ${backupPath}`);
  }

  // Garantir que a pasta public existe
  const publicDir = path.dirname(OUTPUT_PATH);
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  // Escrever como .xlsx (ExcelJS não suporta macros, mas a extensão .xlsm é mantida por compatibilidade)
  await wb.xlsx.writeFile(OUTPUT_PATH);

  const stats = fs.statSync(OUTPUT_PATH);
  console.log(`✅ Template gerado com sucesso!`);
  console.log(`   📄 Caminho: ${OUTPUT_PATH}`);
  console.log(`   📦 Tamanho: ${(stats.size / 1024).toFixed(1)} KB`);
  console.log(`   📑 Folhas: ${wb.worksheets.length}`);
  wb.worksheets.forEach((ws, i) => {
    console.log(`      ${i + 1}. ${ws.name} ${ws.state === 'hidden' ? '(oculta)' : ''}`);
  });
}

main().catch(err => {
  console.error('❌ Erro ao gerar template:', err);
  process.exit(1);
});

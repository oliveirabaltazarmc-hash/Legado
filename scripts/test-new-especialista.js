// ============================================================
// Teste do novo motor de exportação Especialista
// Gera um ficheiro .xlsx com dados fictícios e guarda-o
// em /home/z/my-project/download/ para comparação visual.
// ============================================================

const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Re-implementar minimalmente o motor aqui para teste standalone
// (porque o motor real usa fetch() que não funciona em Node puro)

// Constantes visuais
const COLORS = {
  CINZA_ESCURO: 'FF1F2937', CINZA_MEDIO: 'FF6B7280', CINZA_CLARO: 'FF9CA3AF',
  BRANCO: 'FFFFFFFF', VERDE_ESCURO: 'FF047857', VERDE_BG: 'FFD1FAE5', VERDE_LINHA: 'FF228E37',
  BG_HEADER: 'FFE5E7EB', BG_ZEBRA: 'FFF9FAFB', BG_TITLEBAR: 'FFF3F4F6', BG_PAINEL: 'FF1F2937',
  CAT_ENFERMARIA: 'FFD1FAE5', CAT_URGENCIA: 'FFFFEDD5', CAT_INTERCONSULTAS: 'FFDBEAFE',
  CAT_MCDTS: 'FFEDE9FE', CAT_PROCEDIMENTOS: 'FFFEE2E2', CAT_CONSULTA: 'FFCCFBF1',
};

const FONT_ARIAL = 'Arial', FONT_CALIBRI = 'Calibri';
const SIZE_RELAT = 12, SIZE_IDENT = 10, SIZE_CAT = 10;

const BORDER_THIN = {
  top: { style: 'thin', color: { argb: COLORS.CINZA_CLARO } },
  left: { style: 'thin', color: { argb: COLORS.CINZA_CLARO } },
  bottom: { style: 'thin', color: { argb: COLORS.CINZA_CLARO } },
  right: { style: 'thin', color: { argb: COLORS.CINZA_CLARO } },
};
const BORDER_MED = {
  top: { style: 'medium', color: { argb: 'FF4B5563' } },
  left: { style: 'medium', color: { argb: 'FF4B5563' } },
  bottom: { style: 'medium', color: { argb: 'FF4B5563' } },
  right: { style: 'medium', color: { argb: 'FF4B5563' } },
};
const BORDER_TOP_VERDE = { top: { style: 'medium', color: { argb: COLORS.VERDE_LINHA } } };
const BORDER_TOP_ASS = { top: { style: 'thin', color: { argb: COLORS.CINZA_MEDIO } } };

const CATEGORIAS_EXCEL = [
  { key: 'enfermaria', label: 'Enfermaria', sheetName: 'Enfermaria', campoBLabel: 'Categoria Principal',
    dropdownOptions: ['Internamento', 'Visita de Rotina', 'Alta Médica', 'Reavaliação'],
    bgColor: COLORS.CAT_ENFERMARIA },
  { key: 'urgencia', label: 'Urgência', sheetName: 'Urgencia', campoBLabel: 'Tipo de Admissão',
    dropdownOptions: ['Triagem Vermelha', 'Triagem Laranja', 'Consulta de Urgência', 'Observação em Sala'],
    bgColor: COLORS.CAT_URGENCIA },
  { key: 'interconsultas', label: 'Interconsultas', sheetName: 'Interconsultas', campoBLabel: 'Serviço Solicitante',
    dropdownOptions: ['Ginecologia', 'Cirurgia Geral', 'Pediatria', 'Medicina Interna', 'Ortopedia', 'Pneumologia', 'Outro'],
    bgColor: COLORS.CAT_INTERCONSULTAS },
  { key: 'mcdts', label: 'MCDTs', sheetName: 'MCDTs', campoBLabel: 'Exame complementares',
    dropdownOptions: ['MAPA', 'Holter', 'ECG', 'Ecocardiograma', 'Prova de Esforço'],
    bgColor: COLORS.CAT_MCDTS },
  { key: 'procedimentos', label: 'Procedimentos e Atos', sheetName: 'Procedimentos e Atos', campoBLabel: 'Procedimento',
    dropdownOptions: ['Pericardiocentese', 'Pacemaker transvenoso', 'CVC', 'Linha arterial', 'Cateterismo cardíaco', 'Implante de dispositivo', 'Substituição de dispositivo'],
    bgColor: COLORS.CAT_PROCEDIMENTOS },
  { key: 'consulta_externa', label: 'Consulta Externa', sheetName: 'Consulta Externa', campoBLabel: 'Tipo de Consulta',
    dropdownOptions: ['Primeira consulta', 'Consulta de seguimento'],
    bgColor: COLORS.CAT_CONSULTA },
];

const MESES_PT = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

function catListColumnLetter(key) {
  const idx = CATEGORIAS_EXCEL.findIndex(c => c.key === key);
  if (idx < 0) return 'A';
  return String.fromCharCode(65 + idx);
}

function getMesAnoString(info) {
  return `${MESES_PT[info.mes - 1]} / ${info.ano}`;
}

function writeCell(ws, addr, value, style, resultValue) {
  const cell = ws.getCell(addr);
  if (typeof value === 'string') cell.value = value;
  else {
    cell.value = value;
    if (resultValue !== undefined) cell.result = resultValue;
  }
  if (style.font) cell.font = style.font;
  if (style.fill) cell.fill = style.fill;
  if (style.border) cell.border = style.border;
  if (style.alignment) cell.alignment = style.alignment;
  if (style.numFmt) cell.numFmt = style.numFmt;
}

function fillDetailRow(ws, row, record, index) {
  const fontBase = { name: FONT_ARIAL, size: SIZE_RELAT, color: { argb: COLORS.CINZA_ESCURO } };
  const isZebra = (index % 2 === 1);
  const fill = isZebra ? { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_ZEBRA } } : undefined;
  const al = (h) => ({ vertical: 'middle', horizontal: h, wrapText: true });

  // A: Data
  const aCell = ws.getCell(row, 1);
  if (record?.data) {
    const parts = record.data.split('-');
    if (parts.length === 3) {
      aCell.value = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    } else { aCell.value = record.data; }
    aCell.numFmt = 'mm-dd-yy';
  }
  aCell.font = fontBase; aCell.border = BORDER_THIN; aCell.alignment = al('center');
  if (fill) aCell.fill = fill;
  // B
  const bCell = ws.getCell(row, 2);
  bCell.value = record?.campoB || '';
  bCell.font = fontBase; bCell.border = BORDER_THIN; bCell.alignment = al('center');
  if (fill) bCell.fill = fill;
  // C
  const cCell = ws.getCell(row, 3);
  cCell.value = record?.numProcesso || '';
  cCell.font = fontBase; cCell.border = BORDER_THIN; cCell.alignment = al('center');
  if (fill) cCell.fill = fill;
  // D
  const dCell = ws.getCell(row, 4);
  dCell.value = record?.nomeDoente || '';
  dCell.font = fontBase; dCell.border = BORDER_THIN; dCell.alignment = al('left');
  if (fill) dCell.fill = fill;
  // E
  const eCell = ws.getCell(row, 5);
  eCell.value = record?.numInscricao || '';
  eCell.font = fontBase; eCell.border = BORDER_THIN; eCell.alignment = al('center');
  if (fill) eCell.fill = fill;
  // F
  const fCell = ws.getCell(row, 6);
  fCell.value = record?.codigoAto || '';
  fCell.font = fontBase; fCell.border = BORDER_THIN; fCell.alignment = al('center');
  if (fill) fCell.fill = fill;
  // G
  const gCell = ws.getCell(row, 7);
  gCell.value = record?.comentarios || '';
  gCell.font = fontBase; gCell.border = BORDER_THIN; gCell.alignment = al('left');
  if (fill) gCell.fill = fill;
}

// ============================================================
// Teste
// ============================================================

const info = {
  nomeMedico: 'Dr. João Silva Teste',
  especialidade: 'Cardiologia',
  numOrdem: '12345',
  numMecanografico: 'MC-67890',
  mes: 6, ano: 2025,
};

const records = [
  // Enfermaria (3)
  { categoria: 'enfermaria', data: '2025-06-01', campoB: 'Internamento', numProcesso: 'P001', nomeDoente: 'Maria Santos', numInscricao: 'INS001', codigoAto: 'C1', comentarios: 'Teste enfermaria 1', ordem: 0 },
  { categoria: 'enfermaria', data: '2025-06-05', campoB: 'Visita de Rotina', numProcesso: 'P002', nomeDoente: 'Pedro Alves', numInscricao: 'INS002', codigoAto: 'C2', comentarios: 'Teste enfermaria 2', ordem: 1 },
  { categoria: 'enfermaria', data: '2025-06-10', campoB: 'Alta Médica', numProcesso: 'P003', nomeDoente: 'Ana Lopes', numInscricao: 'INS003', codigoAto: 'C3', comentarios: 'Teste enfermaria 3', ordem: 2 },
  // Urgência (2)
  { categoria: 'urgencia', data: '2025-06-02', campoB: 'Triagem Vermelha', numProcesso: 'U001', nomeDoente: 'Carlos Mendes', numInscricao: 'INU001', codigoAto: 'U1', comentarios: 'Teste urgência 1', ordem: 0 },
  { categoria: 'urgencia', data: '2025-06-08', campoB: 'Triagem Laranja', numProcesso: 'U002', nomeDoente: 'Rita Ferreira', numInscricao: 'INU002', codigoAto: 'U2', comentarios: 'Teste urgência 2', ordem: 1 },
  // Interconsultas (1)
  { categoria: 'interconsultas', data: '2025-06-03', campoB: 'Ginecologia', numProcesso: 'I001', nomeDoente: 'Sofia Costa', numInscricao: 'INI001', codigoAto: 'I1', comentarios: 'Teste interconsulta 1', ordem: 0 },
  // MCDTs (0)
  // Procedimentos (2)
  { categoria: 'procedimentos', data: '2025-06-11', campoB: 'CVC', numProcesso: 'PR001', nomeDoente: 'Manuel Pinto', numInscricao: 'INP001', codigoAto: 'P1', comentarios: 'Teste procedimento 1', ordem: 0 },
  { categoria: 'procedimentos', data: '2025-06-14', campoB: 'Cateterismo cardíaco', numProcesso: 'PR002', nomeDoente: 'Helena Rocha', numInscricao: 'INP002', codigoAto: 'P2', comentarios: 'Teste procedimento 2', ordem: 1 },
  // Consulta Externa (3)
  { categoria: 'consulta_externa', data: '2025-06-03', campoB: 'Primeira consulta', numProcesso: 'CE001', nomeDoente: 'António Dias', numInscricao: 'INC001', codigoAto: 'CE1', comentarios: 'Consulta externa 1', ordem: 0 },
  { categoria: 'consulta_externa', data: '2025-06-08', campoB: 'Consulta de seguimento', numProcesso: 'CE002', nomeDoente: 'Isabel Martins', numInscricao: 'INC002', codigoAto: 'CE2', comentarios: 'Consulta externa 2', ordem: 1 },
  { categoria: 'consulta_externa', data: '2025-06-12', campoB: 'Primeira consulta', numProcesso: 'CE003', nomeDoente: 'Paulo Cardoso', numInscricao: 'INC003', codigoAto: 'CE3', comentarios: 'Consulta externa 3', ordem: 2 },
];

async function main() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = '3 Kambas';
  workbook.created = new Date();
  workbook.modified = new Date();

  // ----- FOLHA 1: Identificacao -----
  const wsId = workbook.addWorksheet('Identificacao');
  wsId.getColumn(1).width = 22;
  for (let c = 2; c <= 6; c++) wsId.getColumn(c).width = 18;

  wsId.mergeCells('A1:F3');
  wsId.mergeCells('A4:F4');
  for (let r = 5; r <= 9; r++) wsId.mergeCells(`B${r}:F${r}`);
  wsId.mergeCells('A11:F11');
  for (let r = 12; r <= 18; r++) {
    wsId.mergeCells(`A${r}:C${r}`);
    wsId.mergeCells(`D${r}:F${r}`);
  }
  wsId.mergeCells('A19:C19');
  wsId.mergeCells('D19:F19');

  wsId.getRow(4).height = 18.65;
  for (let r = 5; r <= 9; r++) wsId.getRow(r).height = 14.65;
  wsId.getRow(11).height = 16;
  for (let r = 12; r <= 18; r++) wsId.getRow(r).height = 13.4;
  wsId.getRow(19).height = 17.4;

  // Placeholder logo
  for (let r = 1; r <= 3; r++) for (let c = 1; c <= 6; c++) {
    const cell = wsId.getCell(r, c);
    cell.font = { name: FONT_CALIBRI, size: 9, italic: true, color: { argb: COLORS.CINZA_CLARO } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = BORDER_THIN;
  }

  const titleCell = wsId.getCell('A4');
  titleCell.value = 'MAPA DE ATIVIDADES — ESPECIALISTA';
  titleCell.font = { name: FONT_CALIBRI, size: 14, bold: true, color: { argb: COLORS.CINZA_ESCURO } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_TITLEBAR } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  const fields = [
    { row: 5, label: 'Nome do Médico:', value: info.nomeMedico },
    { row: 6, label: 'Especialidade:', value: info.especialidade },
    { row: 7, label: 'Nº da Ordem:', value: info.numOrdem },
    { row: 8, label: 'Nº Mecanográfico:', value: info.numMecanografico },
    { row: 9, label: 'Mês/Ano:', value: getMesAnoString(info) },
  ];
  for (const f of fields) {
    const lc = wsId.getCell(`A${f.row}`);
    lc.value = f.label;
    lc.font = { name: FONT_CALIBRI, size: 10, bold: true, color: { argb: COLORS.CINZA_MEDIO } };
    lc.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_ZEBRA } };
    lc.border = BORDER_THIN;
    lc.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    const vc = wsId.getCell(`B${f.row}`);
    vc.value = f.value;
    vc.font = { name: FONT_CALIBRI, size: 10, color: { argb: COLORS.CINZA_ESCURO } };
    vc.border = BORDER_THIN;
    vc.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  }

  const pCell = wsId.getCell('A11');
  pCell.value = 'PAINEL DE ESTATÍSTICAS';
  pCell.font = { name: FONT_CALIBRI, size: 12, bold: true, color: { argb: COLORS.BRANCO } };
  pCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_PAINEL } };
  pCell.alignment = { vertical: 'middle', horizontal: 'center' };

  const a12 = wsId.getCell('A12');
  a12.value = 'Área';
  a12.font = { name: FONT_CALIBRI, size: 10, bold: true, color: { argb: COLORS.BRANCO } };
  a12.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FF374151' } };
  a12.border = BORDER_THIN;
  a12.alignment = { vertical: 'middle', horizontal: 'center' };

  const d12 = wsId.getCell('D12');
  d12.value = 'Total';
  d12.font = { name: FONT_CALIBRI, size: 10, bold: true, color: { argb: COLORS.BRANCO } };
  d12.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FF374151' } };
  d12.border = BORDER_THIN;
  d12.alignment = { vertical: 'middle', horizontal: 'center' };

  for (let i = 0; i < CATEGORIAS_EXCEL.length; i++) {
    const cat = CATEGORIAS_EXCEL[i];
    const row = 13 + i;
    const cc = wsId.getCell(`A${row}`);
    cc.value = cat.label;
    cc.font = { name: FONT_CALIBRI, size: 10, color: { argb: COLORS.CINZA_ESCURO } };
    cc.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: cat.bgColor } };
    cc.border = BORDER_THIN;
    cc.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

    const cntCell = wsId.getCell(`D${row}`);
    const sheetRef = cat.sheetName.includes(' ') ? `'${cat.sheetName}'` : cat.sheetName;
    cntCell.value = { formula: `COUNTA(${sheetRef}!A2:A101)` };
    const realCount = records.filter(r => r.categoria === cat.key).length;
    cntCell.result = realCount;
    cntCell.font = { name: FONT_CALIBRI, size: 10, color: { argb: COLORS.CINZA_ESCURO } };
    cntCell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: cat.bgColor } };
    cntCell.border = BORDER_THIN;
    cntCell.alignment = { vertical: 'middle', horizontal: 'center' };
  }

  const tl19 = wsId.getCell('A19');
  tl19.value = 'TOTAL GERAL';
  tl19.font = { name: FONT_CALIBRI, size: 11, bold: true, color: { argb: COLORS.BRANCO } };
  tl19.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
  tl19.border = BORDER_MED;
  tl19.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  const tv19 = wsId.getCell('D19');
  tv19.value = { formula: 'SUM(D13:D18)' };
  tv19.result = records.length;
  tv19.font = { name: FONT_CALIBRI, size: 12, bold: true, color: { argb: COLORS.BRANCO } };
  tv19.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
  tv19.border = BORDER_MED;
  tv19.alignment = { vertical: 'middle', horizontal: 'center' };

  // Adicionar logótipo do disco
  const logoPath = path.join(__dirname, '..', 'public', 'logo-endiama.png');
  if (fs.existsSync(logoPath)) {
    const logoBuffer = fs.readFileSync(logoPath);
    const imageId = workbook.addImage({ buffer: logoBuffer, extension: 'png' });
    wsId.addImage(imageId, 'A1:F3');
  }

  // ----- FOLHA 2: Relatorio Mensal -----
  const wsR = workbook.addWorksheet('Relatorio Mensal');
  wsR.getColumn(1).width = 12;
  wsR.getColumn(2).width = 22;
  wsR.getColumn(3).width = 14;
  wsR.getColumn(4).width = 28;
  wsR.getColumn(5).width = 14;
  wsR.getColumn(6).width = 14;
  wsR.getColumn(7).width = 30;
  wsR.getColumn(26).width = 9;
  wsR.getColumn(26).hidden = true;

  wsR.mergeCells('A1:B3');
  wsR.mergeCells('C1:G1'); wsR.mergeCells('C2:G2'); wsR.mergeCells('C3:G3');
  wsR.mergeCells('A5:G5');
  wsR.mergeCells('B6:D6'); wsR.mergeCells('B7:D7'); wsR.mergeCells('F6:G6'); wsR.mergeCells('F7:G7');
  wsR.mergeCells('A8:G8');
  wsR.mergeCells('A11:G11');
  for (let r = 12; r <= 19; r++) {
    wsR.mergeCells(`A${r}:E${r}`);
    wsR.mergeCells(`F${r}:G${r}`);
  }
  wsR.mergeCells('A22:G22');
  wsR.mergeCells('A23:G23'); wsR.mergeCells('A29:G29'); wsR.mergeCells('A34:G34');
  wsR.mergeCells('A38:G38'); wsR.mergeCells('A42:G42'); wsR.mergeCells('A47:G47');
  wsR.mergeCells('A54:G54');
  wsR.mergeCells('A55:D55'); wsR.mergeCells('E55:G55');
  wsR.mergeCells('A57:D57'); wsR.mergeCells('A58:D58');

  for (let r = 1; r <= 58; r++) wsR.getRow(r).height = 14.75;

  // Linhas 1-3
  for (let r = 1; r <= 3; r++) for (let c = 1; c <= 7; c++) {
    const cell = wsR.getCell(r, c);
    cell.font = { name: FONT_ARIAL, size: SIZE_RELAT, italic: true, color: { argb: COLORS.CINZA_MEDIO } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  }
  const c1 = wsR.getCell('C1');
  c1.value = 'MAPA DE ATIVIDADES';
  c1.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } };
  c1.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  const c2 = wsR.getCell('C2');
  c2.value = 'ESPECIALISTA';
  c2.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.VERDE_ESCURO } };
  c2.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  const c3 = wsR.getCell('C3');
  c3.value = { formula: '"Período: " & Identificacao!B9' };
  c3.result = `Período: ${getMesAnoString(info)}`;
  c3.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } };
  c3.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

  // Linha 5
  const dm = wsR.getCell('A5');
  dm.value = 'DADOS DO MÉDICO';
  dm.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_MEDIO } };
  dm.border = BORDER_TOP_VERDE;
  dm.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  for (let c = 2; c <= 7; c++) {
    wsR.getCell(5, c).border = BORDER_TOP_VERDE;
    wsR.getCell(5, c).font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_MEDIO } };
  }

  const fontBase = { name: FONT_ARIAL, size: SIZE_RELAT, color: { argb: COLORS.CINZA_ESCURO } };
  const fontLabel = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_MEDIO } };

  writeCell(wsR, 'A6', 'MÉDICO:', { font: fontLabel, alignment: { wrapText: true } });
  writeCell(wsR, 'B6', { formula: 'Identificacao!B5' }, { font: fontBase, alignment: { vertical: 'middle', horizontal: 'left', wrapText: true } }, info.nomeMedico);
  writeCell(wsR, 'E6', 'ESPECIALIDADE:', { font: fontLabel, alignment: { wrapText: true } });
  writeCell(wsR, 'F6', { formula: 'Identificacao!B6' }, { font: fontBase, alignment: { vertical: 'middle', horizontal: 'left', wrapText: true } }, info.especialidade);

  writeCell(wsR, 'A7', 'Nº ORDEM:', { font: fontLabel, alignment: { wrapText: true } });
  writeCell(wsR, 'B7', { formula: 'Identificacao!B7' }, { font: fontBase, alignment: { vertical: 'middle', horizontal: 'left', wrapText: true } }, info.numOrdem);
  writeCell(wsR, 'E7', 'Nº MECANOGRÁFICO:', { font: fontLabel, alignment: { wrapText: true } });
  writeCell(wsR, 'F7', { formula: 'Identificacao!B8' }, { font: fontBase, alignment: { vertical: 'middle', horizontal: 'left', wrapText: true } }, info.numMecanografico);

  for (let c = 1; c <= 7; c++) {
    wsR.getCell(8, c).border = BORDER_TOP_VERDE;
    wsR.getCell(8, c).font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_MEDIO } };
  }

  // Linha 11 secção 1
  const s1 = wsR.getCell('A11');
  s1.value = '  1. RESUMO EXECUTIVO';
  s1.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } };
  s1.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
  s1.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  for (let c = 2; c <= 7; c++) {
    const cell = wsR.getCell(11, c);
    cell.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } };
    cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  }

  writeCell(wsR, 'A12', 'Área', {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } },
    fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_HEADER } },
    border: BORDER_THIN,
    alignment: { vertical: 'middle', horizontal: 'left', wrapText: true },
  });
  writeCell(wsR, 'F12', 'Total', {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } },
    fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.BG_HEADER } },
    border: BORDER_THIN,
    alignment: { vertical: 'middle', horizontal: 'center', wrapText: true },
  });

  for (let i = 0; i < CATEGORIAS_EXCEL.length; i++) {
    const cat = CATEGORIAS_EXCEL[i];
    const row = 13 + i;
    const sheetRef = cat.sheetName.includes(' ') ? `'${cat.sheetName}'` : cat.sheetName;
    const realCount = records.filter(r => r.categoria === cat.key).length;
    writeCell(wsR, `A${row}`, cat.label, {
      font: fontBase, border: BORDER_THIN,
      alignment: { vertical: 'middle', horizontal: 'left', wrapText: true },
    });
    writeCell(wsR, `F${row}`, { formula: `COUNTA(${sheetRef}!A2:A101)` }, {
      font: fontBase, border: BORDER_THIN,
      alignment: { vertical: 'middle', horizontal: 'center', wrapText: true },
    }, realCount);
  }

  writeCell(wsR, 'A19', 'TOTAL GERAL', {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } },
    fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } },
    border: BORDER_MED,
    alignment: { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true },
  });
  writeCell(wsR, 'F19', { formula: 'SUM(F13:F18)' }, {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } },
    fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } },
    border: BORDER_MED,
    alignment: { vertical: 'middle', horizontal: 'center', wrapText: true },
  }, records.length);

  // Secção 2
  const s2 = wsR.getCell('A22');
  s2.value = '  2. DETALHE POR CATEGORIA';
  s2.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } };
  s2.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
  s2.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  for (let c = 2; c <= 7; c++) {
    const cell = wsR.getCell(22, c);
    cell.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } };
    cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  }

  const blocoLayout = [
    { cat: CATEGORIAS_EXCEL[0], headerRow: 23, colHeaderRow: 24, dataStart: 25, dataEnd: 27 },
    { cat: CATEGORIAS_EXCEL[1], headerRow: 29, colHeaderRow: 30, dataStart: 31, dataEnd: 32 },
    { cat: CATEGORIAS_EXCEL[2], headerRow: 34, colHeaderRow: 35, dataStart: 36, dataEnd: 36 },
    { cat: CATEGORIAS_EXCEL[3], headerRow: 38, colHeaderRow: 39, dataStart: 40, dataEnd: 40 },
    { cat: CATEGORIAS_EXCEL[4], headerRow: 42, colHeaderRow: 43, dataStart: 44, dataEnd: 45 },
    { cat: CATEGORIAS_EXCEL[5], headerRow: 47, colHeaderRow: 48, dataStart: 49, dataEnd: 51 },
  ];

  for (const bloco of blocoLayout) {
    const hCell = wsR.getCell(`A${bloco.headerRow}`);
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
      const cell = wsR.getCell(bloco.headerRow, c);
      cell.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } };
      cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_BG } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: bloco.cat.key === 'consulta_externa' ? 'left' : 'center',
        wrapText: true,
      };
    }

    const colHeaders = ['Data', bloco.cat.campoBLabel, 'Nº Proc.', 'Nome do Doente', 'Nº Inscrição', 'Código do Ato', 'Observações'];
    for (let c = 0; c < 7; c++) {
      const cell = wsR.getCell(bloco.colHeaderRow, c + 1);
      cell.value = colHeaders[c];
      cell.font = { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.BRANCO } };
      cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.VERDE_ESCURO } };
      cell.border = BORDER_THIN;
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    }

    const catRecords = records.filter(r => r.categoria === bloco.cat.key).sort((a, b) => a.ordem - b.ordem);
    let dataRow = bloco.dataStart;
    let idx = 0;
    while (dataRow <= bloco.dataEnd) {
      const rec = catRecords[idx];
      fillDetailRow(wsR, dataRow, rec, idx);
      dataRow++; idx++;
    }
  }

  writeCell(wsR, 'A54', 'O Médico,', {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, italic: true, color: { argb: COLORS.CINZA_MEDIO } },
    alignment: { vertical: 'middle', horizontal: 'left', wrapText: true },
  });
  writeCell(wsR, 'E55', 'Data: __ / __ / ______', {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, color: { argb: COLORS.CINZA_MEDIO } },
    alignment: { vertical: 'middle', horizontal: 'right', wrapText: true },
  });
  writeCell(wsR, 'A57', { formula: 'Identificacao!B5' }, {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, bold: true, color: { argb: COLORS.CINZA_ESCURO } },
    border: BORDER_TOP_ASS,
    alignment: { vertical: 'top', horizontal: 'center', wrapText: true },
  }, info.nomeMedico);
  writeCell(wsR, 'A58', '(Assinatura)', {
    font: { name: FONT_ARIAL, size: SIZE_RELAT, italic: true, color: { argb: COLORS.CINZA_MEDIO } },
    alignment: { vertical: 'middle', horizontal: 'center', wrapText: true },
  });

  // Page setup
  wsR.pageSetup = {
    paperSize: 9, orientation: 'landscape', scale: 97, fitToHeight: 0,
    margins: { top: 0.75, bottom: 0.75, left: 0.7, right: 0.7, header: 0.3, footer: 0.3 },
  };
  wsR.pageSetup.fitToPage = true;
  wsR.pageSetup.fitToWidth = 1;
  wsR.pageSetup.fitToHeight = 0;
  wsR.headerFooter = { oddFooter: '&CMAPA DE ATIVIDADES — ESPECIALISTA&P de &N' };

  // Logótipo
  if (fs.existsSync(logoPath)) {
    const logoBuffer = fs.readFileSync(logoPath);
    const imageId = workbook.addImage({ buffer: logoBuffer, extension: 'png' });
    wsR.addImage(imageId, 'A1:B3');
  }

  // ----- FOLHAS 3-8: Categorias -----
  for (const cat of CATEGORIAS_EXCEL) {
    const ws = workbook.addWorksheet(cat.sheetName);
    ws.getColumn(1).width = 14;
    ws.getColumn(2).width = 24;
    ws.getColumn(3).width = 14;
    ws.getColumn(4).width = 28;
    ws.getColumn(5).width = 14;
    ws.getColumn(6).width = 14;
    ws.getColumn(7).width = 40;
    ws.views = [{ state: 'frozen', ySplit: 1, topLeftCell: 'A2', activePane: 'bottomLeft' }];
    ws.getRow(1).height = 28;
    for (let r = 2; r <= 101; r++) ws.getRow(r).height = 18;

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
    for (let r = 2; r <= 101; r++) {
      const isZebra = (r % 2 === 0);
      const rowBg = isZebra ? COLORS.BG_ZEBRA : undefined;
      for (let c = 1; c <= 7; c++) {
        const cell = ws.getCell(r, c);
        cell.font = { name: FONT_CALIBRI, size: SIZE_CAT, color: { argb: COLORS.CINZA_ESCURO } };
        cell.border = BORDER_THIN;
        if (c === 1) { cell.alignment = { vertical: 'middle', horizontal: 'center' }; cell.numFmt = 'mm-dd-yy'; }
        else if (c === 4 || c === 7) { cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true }; }
        else { cell.alignment = { vertical: 'middle', horizontal: 'center' }; }
        if (rowBg) cell.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: rowBg } };
      }
      const rec = catRecords[r - 2];
      if (rec) {
        if (rec.data) {
          const parts = rec.data.split('-');
          if (parts.length === 3) ws.getCell(r, 1).value = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        }
        if (rec.campoB) ws.getCell(r, 2).value = rec.campoB;
        if (rec.numProcesso) ws.getCell(r, 3).value = rec.numProcesso;
        if (rec.nomeDoente) ws.getCell(r, 4).value = rec.nomeDoente;
        if (rec.numInscricao) ws.getCell(r, 5).value = rec.numInscricao;
        if (rec.codigoAto) ws.getCell(r, 6).value = rec.codigoAto;
        if (rec.comentarios) ws.getCell(r, 7).value = rec.comentarios;
      }
    }

    ws.autoFilter = 'A1:G101';
    ws.dataValidations.add('B2:B101', {
      type: 'list', allowBlank: true, formulae: [`Lista_${cat.key}`], showErrorMessage: false,
    });
    ws.pageSetup = {
      paperSize: 9, orientation: 'landscape', scale: 100,
      margins: { top: 0.75, bottom: 0.75, left: 0.7, right: 0.7, header: 0.3, footer: 0.3 },
    };
    ws.headerFooter = { oddFooter: `&C${cat.label}&P de &N` };
    ws.state = 'hidden';
  }

  // ----- FOLHA 9: Listas -----
  const wsL = workbook.addWorksheet('Listas');
  for (let c = 1; c <= 6; c++) wsL.getColumn(c).width = 25;
  const listHeaders = ['enfermaria', 'urgencia', 'interconsultas', 'mcdts', 'procedimentos', 'consulta_externa'];
  for (let c = 0; c < 6; c++) {
    const cell = wsL.getCell(1, c + 1);
    cell.value = listHeaders[c];
    cell.font = { name: FONT_CALIBRI, size: 11, bold: true };
  }
  for (let i = 0; i < CATEGORIAS_EXCEL.length; i++) {
    const cat = CATEGORIAS_EXCEL[i];
    for (let j = 0; j < cat.dropdownOptions.length; j++) {
      wsL.getCell(j + 2, i + 1).value = cat.dropdownOptions[j];
    }
  }
  wsL.state = 'hidden';

  // Defined names
  for (const cat of CATEGORIAS_EXCEL) {
    const col = catListColumnLetter(cat.key);
    const count = cat.dropdownOptions.length;
    workbook.definedNames.add(`Listas!$${col}$2:$${col}$${count + 1}`, `Lista_${cat.key}`);
  }

  // Activar Relatorio Mensal
  const activeIdx = workbook.worksheets.findIndex(w => w.name === 'Relatorio Mensal');
  if (activeIdx >= 0) workbook.views = [{ activeTab: activeIdx, visibility: 'visible' }];
  workbook.calcProperties = { fullCalcOnLoad: true };

  // Guardar
  const outPath = path.join(__dirname, '..', 'download', 'TESTE_Novo_Especialista.xlsx');
  await workbook.xlsx.writeFile(outPath);
  console.log('✓ Ficheiro gerado:', outPath);
  console.log('  Tamanho:', fs.statSync(outPath).size, 'bytes');
  console.log('  Folhas:', workbook.worksheets.map(w => `${w.name} (${w.state})`).join(', '));
}

main().catch(err => { console.error(err); process.exit(1); });

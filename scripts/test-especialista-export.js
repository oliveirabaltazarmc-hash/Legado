// Teste do motor de exportação MAPA Especialista (6 categorias)
// Verifica:
//  1. Folha 2 (Relatorio Mensal) tem dados dinâmicos sem espaçamento excessivo
//  2. Categorias sem registos ficam ocultas
//  3. Modo 'relatorio' esconde TODAS as categorias
//  4. Modo 'completo' mostra categorias com registos

const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');

const TEMPLATE_PATH = path.join(__dirname, '..', 'public', 'MAPA DE ATIVIDADES ESPECIALISTA.xlsm');
const OUTPUT_DIR = path.join(__dirname, '..', 'download');
const OUTPUT_COMPLETO = path.join(OUTPUT_DIR, 'TESTE_Especialista_Completo.xlsx');
const OUTPUT_RELATORIO = path.join(OUTPUT_DIR, 'TESTE_Especialista_Relatorio.xlsx');

// Sample data — 5 categorias com dados, 1 categoria (MCDTs) vazia
const sampleInfo = {
  id: 1,
  userId: 1,
  nomeMedico: 'Dr. João Silva Teste',
  especialidade: 'Cardiologia',
  numOrdem: '12345',
  numMecanografico: 'MC-67890',
  mes: 6,
  ano: 2025,
};

const sampleRecords = [
  // Enfermaria — 3 registos
  { especialistaInfoId: 1, categoria: 'enfermaria', data: '2025-06-01', campoB: 'Internamento', numProcesso: 'P001', nomeDoente: 'Maria Santos', numInscricao: 'INS001', codigoAto: 'C1', comentarios: 'Teste enfermaria 1', ordem: 0 },
  { especialistaInfoId: 1, categoria: 'enfermaria', data: '2025-06-05', campoB: 'Visita de Rotina', numProcesso: 'P002', nomeDoente: 'Pedro Alves', numInscricao: 'INS002', codigoAto: 'C2', comentarios: 'Teste enfermaria 2', ordem: 1 },
  { especialistaInfoId: 1, categoria: 'enfermaria', data: '2025-06-10', campoB: 'Alta Médica', numProcesso: 'P003', nomeDoente: 'Ana Lopes', numInscricao: 'INS003', codigoAto: 'C3', comentarios: 'Teste enfermaria 3', ordem: 2 },

  // Urgência — 2 registos
  { especialistaInfoId: 1, categoria: 'urgencia', data: '2025-06-02', campoB: 'Triagem Laranja', numProcesso: 'P101', nomeDoente: 'Carlos Mendes', numInscricao: 'INS101', codigoAto: 'U1', comentarios: 'Urgência 1', ordem: 0 },
  { especialistaInfoId: 1, categoria: 'urgencia', data: '2025-06-08', campoB: 'Consulta de Urgência', numProcesso: 'P102', nomeDoente: 'Rita Costa', numInscricao: 'INS102', codigoAto: 'U2', comentarios: 'Urgência 2', ordem: 1 },

  // Interconsultas — 1 registo
  { especialistaInfoId: 1, categoria: 'interconsultas', data: '2025-06-03', campoB: 'Ginecologia', numProcesso: 'P201', nomeDoente: 'Sofia Rocha', numInscricao: 'INS201', codigoAto: 'I1', comentarios: 'Interconsulta 1', ordem: 0 },

  // MCDTs — VAZIO (deve ficar oculto em modo completo)

  // Procedimentos — 2 registos
  { especialistaInfoId: 1, categoria: 'procedimentos', data: '2025-06-12', campoB: 'Pacemaker transvenoso', numProcesso: 'P401', nomeDoente: 'Manuel Dias', numInscricao: 'INS401', codigoAto: 'PR1', comentarios: 'Procedimento 1', ordem: 0 },
  { especialistaInfoId: 1, categoria: 'procedimentos', data: '2025-06-15', campoB: 'CVC', numProcesso: 'P402', nomeDoente: 'Helena Marques', numInscricao: 'INS402', codigoAto: 'PR2', comentarios: 'Procedimento 2', ordem: 1 },

  // Consulta Externa — 3 registos (NOVA CATEGORIA)
  { especialistaInfoId: 1, categoria: 'consulta_externa', data: '2025-06-04', campoB: 'Primeira consulta', numProcesso: 'P501', nomeDoente: 'Joana Pinto', numInscricao: 'INS501', codigoAto: 'CE1', comentarios: 'Consulta externa 1', ordem: 0 },
  { especialistaInfoId: 1, categoria: 'consulta_externa', data: '2025-06-09', campoB: 'Consulta de seguimento', numProcesso: 'P502', nomeDoente: 'Bruno Carvalho', numInscricao: 'INS502', codigoAto: 'CE2', comentarios: 'Consulta externa 2', ordem: 1 },
  { especialistaInfoId: 1, categoria: 'consulta_externa', data: '2025-06-11', campoB: 'Primeira consulta', numProcesso: 'P503', nomeDoente: 'Teresa Gomes', numInscricao: 'INS503', codigoAto: 'CE3', comentarios: 'Consulta externa 3', ordem: 2 },
];

const CATEGORIA_SHEET_MAP = {
  enfermaria: 'Enfermaria',
  urgencia: 'Urgencia',
  interconsultas: 'Interconsultas',
  mcdts: 'MCDTs',
  procedimentos: 'Procedimentos e Atos',
  consulta_externa: 'Consulta Externa',
};

const CATEGORIAS = [
  { key: 'enfermaria', label: 'Enfermaria', campoBLabel: 'Categoria Principal' },
  { key: 'urgencia', label: 'Urgência', campoBLabel: 'Tipo de Admissão' },
  { key: 'interconsultas', label: 'Interconsultas', campoBLabel: 'Serviço Solicitante' },
  { key: 'mcdts', label: 'MCDTs', campoBLabel: 'Atividade Médica / Exame' },
  { key: 'procedimentos', label: 'Procedimentos e Atos', campoBLabel: 'Atividade Médica / Procedimento' },
  { key: 'consulta_externa', label: 'Consulta Externa', campoBLabel: 'Tipo de Consulta' },
];

async function exportTest(mode) {
  console.log(`\n📋 Testando modo: ${mode}`);
  console.log('─'.repeat(60));

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(TEMPLATE_PATH);

  // 1. Preencher Identificacao
  const identWs = wb.getWorksheet('Identificacao');
  for (let r = 1; r <= 3; r++) {
    for (let c = 1; c <= 6; c++) {
      const cell = identWs.getCell(r, c);
      if (cell.value && typeof cell.value === 'string' && (cell.value.includes('LOGÓTIPO') || cell.value.includes('LOGOTIPO'))) {
        cell.value = '';
      }
    }
  }
  identWs.getCell('B5').value = sampleInfo.nomeMedico;
  identWs.getCell('B6').value = sampleInfo.especialidade;
  identWs.getCell('B7').value = sampleInfo.numOrdem;
  identWs.getCell('B8').value = sampleInfo.numMecanografico;
  identWs.getCell('B9').value = 'Junho / 2025';

  // 2. Preencher categorias + aplicar regras de ocultação
  for (const cat of CATEGORIAS) {
    const sheetName = CATEGORIA_SHEET_MAP[cat.key];
    const ws = wb.getWorksheet(sheetName);
    if (!ws) continue;

    const catRecords = sampleRecords
      .filter(r => r.categoria === cat.key)
      .sort((a, b) => a.ordem - b.ordem);

    // Limpar células
    for (let row = 2; row <= 101; row++) {
      for (let col = 1; col <= 7; col++) {
        ws.getCell(row, col).value = null;
      }
    }
    // Preencher
    for (let i = 0; i < catRecords.length; i++) {
      const record = catRecords[i];
      const row = i + 2;
      if (record.data) {
        const parts = record.data.split('-');
        ws.getCell(row, 1).value = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      }
      ws.getCell(row, 2).value = record.campoB || null;
      ws.getCell(row, 3).value = record.numProcesso || null;
      ws.getCell(row, 4).value = record.nomeDoente || null;
      ws.getCell(row, 5).value = record.numInscricao || null;
      ws.getCell(row, 6).value = record.codigoAto || null;
      ws.getCell(row, 7).value = record.comentarios || null;
    }

    // Regras de ocultação
    if (mode === 'relatorio' || catRecords.length === 0) {
      ws.state = 'hidden';
      console.log(`  🙈 Folha "${sheetName}" OCULTA (${catRecords.length} registos, modo=${mode})`);
    } else {
      ws.state = 'visible';
      console.log(`  👁️  Folha "${sheetName}" VISÍVEL (${catRecords.length} registos)`);
    }
  }

  // 3. Preencher Folha 2 (Relatorio Mensal) dinamicamente
  fillRelatorioMensalData(wb, sampleRecords);

  // 4. Garantir visibilidade das folhas principais
  wb.getWorksheet('Identificacao').state = 'visible';
  wb.getWorksheet('Relatorio Mensal').state = 'visible';

  // 5. Folha ativa
  const activeName = mode === 'relatorio' ? 'Relatorio Mensal' : 'Identificacao';
  const idx = wb.worksheets.findIndex(w => w.name === activeName);
  if (idx >= 0) wb.views = [{ activeTab: idx }];

  // 6. Salvar
  const outPath = mode === 'relatorio' ? OUTPUT_RELATORIO : OUTPUT_COMPLETO;
  await wb.xlsx.writeFile(outPath);

  // 7. Verificações pós-save
  console.log(`\n📊 Verificações pós-save (${mode}):`);
  const wb2 = new ExcelJS.Workbook();
  await wb2.xlsx.readFile(outPath);

  console.log('  Folhas no ficheiro final:');
  wb2.worksheets.forEach((ws, i) => {
    console.log(`    ${i + 1}. ${ws.name} [${ws.state}]`);
  });

  // Verificar Folha 2 — contar linhas não vazias entre header do detalhe e bloco assinatura
  const relatWs = wb2.getWorksheet('Relatorio Mensal');
  if (relatWs) {
    let nonEmptyRows = 0;
    relatWs.eachRow({ includeEmpty: false }, (row) => {
      // Verificar se a primeira célula tem algum conteúdo
      const cellA = row.getCell(1);
      const cellB = row.getCell(2);
      if (cellA.value || cellB.value) nonEmptyRows++;
    });
    console.log(`  Total linhas não vazias em Relatorio Mensal: ${nonEmptyRows}`);

    // Verificar se há espaçamento excessivo (linhas em branco consecutivas > 3)
    let maxGap = 0;
    let currentGap = 0;
    for (let r = 1; r <= 200; r++) {
      const row = relatWs.getRow(r);
      const hasContent = Array.from({ length: 7 }, (_, i) => row.getCell(i + 1).value).some(v => v !== null && v !== undefined && v !== '');
      if (hasContent) {
        if (currentGap > maxGap) maxGap = currentGap;
        currentGap = 0;
      } else {
        currentGap++;
      }
    }
    console.log(`  Maior espaçamento entre linhas com conteúdo: ${maxGap} linhas em branco`);
  }

  console.log(`\n✅ Ficheiro salvo: ${outPath}`);
  const stats = fs.statSync(outPath);
  console.log(`   Tamanho: ${(stats.size / 1024).toFixed(1)} KB`);
}

// Réplica do fillRelatorioMensalData para teste Node (sem fetch, usa readFile direto)
function fillRelatorioMensalData(workbook, records) {
  const ws = workbook.getWorksheet('Relatorio Mensal');
  if (!ws) return;

  const mapCell = ws.getCell('Z9999');
  const mapStr = (mapCell.value) || '';
  if (!mapStr) {
    console.warn('  ⚠ Mapa de headers não encontrado (Z9999 vazio).');
    return;
  }

  const entries = [];
  for (const part of mapStr.split('|')) {
    const [key, val] = part.split(':');
    if (key === 'signatureStart') continue;
    if (key && val) entries.push({ catKey: key, headerRow: parseInt(val) });
  }

  mapCell.value = null;

  for (let i = entries.length - 1; i >= 0; i--) {
    const entry = entries[i];
    const cat = CATEGORIAS.find(c => c.key === entry.catKey);
    if (!cat) continue;

    const catRecords = records
      .filter(r => r.categoria === entry.catKey)
      .sort((a, b) => a.ordem - b.ordem);

    if (catRecords.length === 0) continue;

    const insertAt = entry.headerRow + 1;
    ws.spliceRows(insertAt, 0, ...Array.from({ length: catRecords.length }, () => []));

    for (let r = 0; r < catRecords.length; r++) {
      fillDetailRow(ws, insertAt + r, catRecords[r], cat, r);
    }
  }

  let maxRow = 1;
  ws.eachRow({ includeEmpty: false }, (row) => {
    if (row.number > maxRow) maxRow = row.number;
  });
  ws.printArea = `A1:G${maxRow}`;
}

function fillDetailRow(ws, row, record, cat, index) {
  const COLOR = {
    CINZA_ESCURO: 'FF1F2937',
    CINZA_BORDA: 'FF9CA3AF',
    ZEBRA: 'FFFAFAFA',
  };
  const THIN_BORDER = {
    top: { style: 'thin', color: { argb: COLOR.CINZA_BORDA } },
    left: { style: 'thin', color: { argb: COLOR.CINZA_BORDA } },
    bottom: { style: 'thin', color: { argb: COLOR.CINZA_BORDA } },
    right: { style: 'thin', color: { argb: COLOR.CINZA_BORDA } },
  };

  const dateCell = ws.getCell(row, 1);
  if (record.data) {
    const parts = record.data.split('-');
    dateCell.value = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    dateCell.numFmt = 'dd/mm/yyyy';
  }
  dateCell.font = { name: 'Calibri', size: 10, color: { argb: COLOR.CINZA_ESCURO } };
  dateCell.alignment = { vertical: 'middle', horizontal: 'center' };
  dateCell.border = THIN_BORDER;

  const cells = [
    { col: 2, value: record.campoB || '', align: 'center' },
    { col: 3, value: record.numProcesso || '', align: 'center' },
    { col: 4, value: record.nomeDoente || '', align: 'left', indent: 1 },
    { col: 5, value: record.numInscricao || '', align: 'center' },
    { col: 6, value: record.codigoAto || '', align: 'center' },
    { col: 7, value: record.comentarios || '', align: 'left', indent: 1, wrap: true },
  ];
  for (const c of cells) {
    const cell = ws.getCell(row, c.col);
    cell.value = c.value;
    cell.font = { name: 'Calibri', size: 10, color: { argb: COLOR.CINZA_ESCURO } };
    cell.alignment = { vertical: 'middle', horizontal: c.align, indent: c.indent || 0, wrapText: c.wrap || false };
    cell.border = THIN_BORDER;
  }

  if (index % 2 === 1) {
    for (let col = 1; col <= 7; col++) {
      ws.getCell(row, col).fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: COLOR.ZEBRA } };
    }
  }
  ws.getRow(row).height = 16;
}

async function main() {
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  await exportTest('completo');
  await exportTest('relatorio');
  console.log('\n🎉 Testes concluídos!');
}

main().catch(err => {
  console.error('❌ Erro:', err);
  process.exit(1);
});

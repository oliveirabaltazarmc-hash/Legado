// Verifica se as linhas vazias estão realmente marcadas como hidden na Folha 2
const ExcelJS = require('exceljs');
const path = require('path');

const TEST_FILE = path.join(__dirname, '..', 'download', 'TESTE_Especialista_Preenchido.xlsx');

async function main() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(TEST_FILE);
  const ws = wb.getWorksheet('Relatorio Mensal');

  console.log('Verificação das linhas ocultas na Folha 2 (Relatorio Mensal):\n');

  // Pontos críticos: linhas que DEVEM estar visíveis (com dados) vs ocultas (vazias)
  const checkPoints = [
    { row: 17, label: 'Cabeçalho tabela Enfermaria', expect: 'visible' },
    { row: 18, label: 'Enfermaria - 1º registo', expect: 'visible' },
    { row: 22, label: 'Enfermaria - 5º registo (último)', expect: 'visible' },
    { row: 24, label: 'Enfermaria - linha buffer', expect: 'visible' },
    { row: 25, label: 'Enfermaria - primeira oculta', expect: 'hidden' },
    { row: 50, label: 'Enfermaria - meio das ocultas', expect: 'hidden' },
    { row: 117, label: 'Enfermaria - última linha pré-alocada', expect: 'hidden' },
    { row: 118, label: 'Sub-cabeçalho 2.2 URGÊNCIA', expect: 'visible' },
    { row: 119, label: 'Cabeçalho tabela Urgência', expect: 'visible' },
    { row: 120, label: 'Urgência - 1º registo', expect: 'visible' },
    { row: 125, label: 'Urgência - última visível', expect: 'visible' },
    { row: 126, label: 'Urgência - primeira oculta', expect: 'hidden' },
  ];

  console.log('Linha  | Estado    | Esperado  | Label');
  console.log('-------|-----------|-----------|-------------------------------------------');
  for (const cp of checkPoints) {
    const row = ws.getRow(cp.row);
    const isHidden = row.hidden === true;
    const estado = isHidden ? 'OCULTA' : 'visível';
    const match = (isHidden && cp.expect === 'hidden') || (!isHidden && cp.expect === 'visible') ? '✓' : '✗';
    console.log(`R${String(cp.row).padStart(4)} | ${estado.padEnd(9)} | ${cp.expect.padEnd(9)} ${match} | ${cp.label}`);
  }

  // Conta total de linhas ocultas
  let hiddenCount = 0;
  for (let r = 1; r <= 530; r++) {
    if (ws.getRow(r).hidden) hiddenCount++;
  }
  console.log(`\nTotal de linhas ocultas: ${hiddenCount} (esperado ~470)`);
  console.log(`Total de linhas visíveis: ${530 - hiddenCount} (esperado ~60)`);
}

main().catch(e => { console.error(e); process.exit(1); });

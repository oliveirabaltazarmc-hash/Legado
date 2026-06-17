// Verificador: lê o ficheiro Excel de teste e mostra o conteúdo de cada folha
const ExcelJS = require('exceljs');
const path = require('path');

const TEST_FILE = path.join(__dirname, '..', 'download', 'TESTE_Especialista_Preenchido.xlsx');

async function main() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(TEST_FILE);

  console.log('='.repeat(80));
  console.log(`Ficheiro: ${TEST_FILE}`);
  console.log(`Folhas: ${wb.worksheets.length}`);
  console.log('='.repeat(80));

  for (const ws of wb.worksheets) {
    console.log('');
    console.log('═'.repeat(80));
    console.log(`FOLHA: ${ws.name}  (estado: ${ws.state})`);
    console.log(`  Dimensões: ${ws.rowCount} linhas × ${ws.columnCount} colunas`);
    console.log('═'.repeat(80));

    // Mostrar primeiras 25 linhas não-vazias
    let printed = 0;
    for (let r = 1; r <= Math.min(ws.rowCount, 30) && printed < 25; r++) {
      const row = ws.getRow(r);
      const values = [];
      let hasContent = false;
      for (let c = 1; c <= Math.min(ws.columnCount, 8); c++) {
        const cell = row.getCell(c);
        let v = cell.value;
        if (v && typeof v === 'object') {
          if (v.formula) v = '=' + v.formula + (v.result !== undefined ? ` [${v.result}]` : '');
          else if (v.richText) v = v.richText.map(t => t.text).join('');
          else if (v.text) v = v.text;
          else if (v instanceof Date) v = v.toLocaleDateString('pt-PT');
          else v = JSON.stringify(v).slice(0, 30);
        }
        if (v === null || v === undefined) v = '';
        if (typeof v === 'string' && v.length > 0) hasContent = true;
        values.push(String(v).slice(0, 20).padEnd(20));
      }
      if (hasContent) {
        console.log(`  R${String(r).padStart(2, '0')}: ${values.join(' | ')}`);
        printed++;
      }
    }
    if (printed === 0) console.log('  (folha vazia)');
  }
}

main().catch(e => { console.error(e); process.exit(1); });

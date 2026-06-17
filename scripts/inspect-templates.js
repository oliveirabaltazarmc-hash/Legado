// Inspect both templates (old + new) to confirm they have the same structure
// before swapping them out.
const ExcelJS = require('exceljs');
const path = require('path');

async function inspect(filePath, label) {
  console.log(`\n========== ${label} ==========`);
  console.log(`Path: ${filePath}`);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  console.log(`Sheets (${wb.worksheets.length}):`);
  for (const ws of wb.worksheets) {
    console.log(`  - "${ws.name}"  state=${ws.state}  rowCount=${ws.rowCount}  colCount=${ws.columnCount}`);
  }

  // Look at the "Resumo Mensal" sheet (or whatever the main sheet is) - first 12 rows
  const main = wb.worksheets[0];
  if (main) {
    console.log(`\n--- First sheet "${main.name}" — rows 1-12, cols A-U ---`);
    for (let r = 1; r <= 12; r++) {
      const row = main.getRow(r);
      const cells = [];
      for (let c = 1; c <= 21; c++) {
        const v = row.getCell(c).value;
        let s = '';
        if (v === null || v === undefined) s = '·';
        else if (typeof v === 'object') {
          if (v.text) s = v.text;
          else if (v.richText) s = v.richText.map(t => t.text).join('');
          else if (v.result !== undefined) s = `=${v.result}`;
          else s = JSON.stringify(v).slice(0, 30);
        } else s = String(v).slice(0, 30);
        cells.push(s.padEnd(15));
      }
      console.log(`  R${String(r).padStart(2,'0')}: ${cells.join(' | ')}`);
    }
    // Inspect merged cells
    console.log(`\nMerged cells in "${main.name}":`);
    if (main._merges) {
      Object.values(main._merges).slice(0, 30).forEach(m => {
        console.log(`  ${m.model?.topLeft} -> ${m.model?.bottomRight}  (${m.range})`);
      });
    }
  }
  console.log('='.repeat(60));
}

(async () => {
  await inspect('/home/z/my-project/public/template.xlsx', 'CURRENT TEMPLATE (public/template.xlsx)');
  await inspect('/home/z/my-project/upload/MAPA tamplate.xlsx', 'NEW TEMPLATE (uploaded)');
})();

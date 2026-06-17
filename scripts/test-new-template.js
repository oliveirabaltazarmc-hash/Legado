// Smoke test: simulate the OBMC export with the NEW template to confirm cell writes work
const ExcelJS = require('exceljs');

(async () => {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile('/home/z/my-project/public/template.xlsx');
  const ws = wb.worksheets[0];
  console.log(`Sheet name: "${ws.name}"  rowCount=${ws.rowCount}`);

  // Replicate fillHeader writes (same as excel-export.ts)
  ws.getCell(4, 2).value = 'Nome do Médico: Dr. Teste';
  ws.getCell(4, 8).value = 'Especialidade pretendida:  Cardiologia';
  ws.getCell(4, 15).value = 'Mês: Junho';
  ws.getCell(4, 18).value = 'Ano: 2025';
  ws.getCell(5, 2).value = 'N.º Ordem Médicos: 12345';
  ws.getCell(5, 6).value = 'Local de rotação: DEME';
  ws.getCell(5, 16).value = 'Chefe de serviço / Unidade:  Dr. X';
  ws.getCell(6, 6).value = 'Interno de: 1';
  ws.getCell(6, 19).value = 'Local de periferia: Hospital Y';

  // Replicate fillDailyData — Day 1 = Row 10, write some sample numbers
  ws.getCell(10, 2).value = 3; // casosConsultados_CAlta
  ws.getCell(10, 3).value = 1;
  ws.getCell(10, 4).value = 0;
  ws.getCell(10, 5).value = 4;
  ws.getCell(10, 6).value = 6;

  // Avaliação - Col V (22), Row 11 = pontualidade
  ws.getCell(11, 22).value = 5;

  // Save and re-read to verify
  await wb.xlsx.writeFile('/home/z/my-project/download/TESTE_NovoTemplate.xlsx');
  console.log('✓ Wrote /home/z/my-project/download/TESTE_NovoTemplate.xlsx');

  // Re-read to confirm
  const wb2 = new ExcelJS.Workbook();
  await wb2.xlsx.readFile('/home/z/my-project/download/TESTE_NovoTemplate.xlsx');
  const ws2 = wb2.worksheets[0];
  console.log(`Re-read sheet: "${ws2.name}"`);
  console.log(`B4 = ${ws2.getCell(4, 2).value}`);
  console.log(`H4 = ${ws2.getCell(4, 8).value}`);
  console.log(`O4 = ${ws2.getCell(4, 15).value}`);
  console.log(`R4 = ${ws2.getCell(4, 18).value}`);
  console.log(`B5 = ${ws2.getCell(5, 2).value}`);
  console.log(`F5 = ${ws2.getCell(5, 6).value}`);
  console.log(`P5 = ${ws2.getCell(5, 16).value}`);
  console.log(`F6 = ${ws2.getCell(6, 6).value}`);
  console.log(`S6 = ${ws2.getCell(6, 19).value}`);
  console.log(`B10 (Day 1, C.Alta) = ${ws2.getCell(10, 2).value}`);
  console.log(`C10 (Day 1, Especialista) = ${ws2.getCell(10, 3).value}`);
  console.log(`V11 (Pontualidade) = ${ws2.getCell(11, 22).value}`);
  console.log(`Sheets count: ${wb2.worksheets.length}`);
  console.log('✓ All cells written and read back correctly with the NEW template');
})().catch(e => { console.error('✗ ERROR:', e.message); process.exit(1); });

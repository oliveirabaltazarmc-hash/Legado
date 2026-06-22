// ============================================================
// Teste rápido do fix do erro "Cannot set property 'result'"
// em excel-export-especialista.ts
//
// Estratégia:
// 1. Compila TypeScript do motor para JavaScript (via tsc)
// 2. Polyfill global.fetch para ler ficheiros de public/
// 3. Chama exportEspecialistaExcel com dados fictícios
// 4. Verifica que NÃO lança erro e gera Blob válido
// 5. Grava .xlsx para inspeção visual
// ============================================================

const fs = require('fs');
const path = require('path');

// Polyfill fetch() para ler ficheiros locais de public/
global.fetch = async (url) => {
  if (typeof url === 'string' && url.startsWith('/')) {
    const filePath = path.join(__dirname, '..', 'public', url);
    if (!fs.existsSync(filePath)) {
      return { ok: false, status: 404 };
    }
    const buffer = fs.readFileSync(filePath);
    return {
      ok: true,
      status: 200,
      arrayBuffer: async () => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
    };
  }
  throw new Error(`fetch não suportado para URL: ${url}`);
};

// Buffer global (necessário para ExcelJS)
if (typeof global.Buffer === 'undefined') {
  global.Buffer = require('buffer').Buffer;
}

// Dados fictícios (igual ao JSON spec do utilizador)
const info = {
  mes: 6,
  ano: 2026,
  nomeMedico: 'Dr. João Silva Teste',
  especialidade: 'Cardiologia',
  numOrdem: '12345',
  numMecanografico: '67890',
  unidadeSaude: 'Hospital Central de Luanda',
};

const records = [
  { id: 'r1', userId: 'u1', categoria: 'enfermaria', data: '2026-06-01', campoB: 'Alta', numProcesso: 'P001', nomeDoente: 'Ana Costa', numInscricao: 'I001', codigoAto: 'A01', comentarios: 'Sem complicações' },
  { id: 'r2', userId: 'u1', categoria: 'enfermaria', data: '2026-06-03', campoB: 'Óbito', numProcesso: 'P002', nomeDoente: 'Bruno Dias', numInscricao: 'I002', codigoAto: 'A02', comentarios: '' },
  { id: 'r3', userId: 'u1', categoria: 'urgencia', data: '2026-06-05', campoB: 'Alta', numProcesso: 'P003', nomeDoente: 'Carla Ellis', numInscricao: 'I003', codigoAto: 'U01', comentarios: 'Alta após observação' },
  { id: 'r4', userId: 'u1', categoria: 'urgencia', data: '2026-06-07', campoB: 'Transferência', numProcesso: 'P004', nomeDoente: 'Diego Marques', numInscricao: 'I004', codigoAto: 'U02', comentarios: '' },
  { id: 'r5', userId: 'u1', categoria: 'interconsultas', data: '2026-06-10', campoB: 'Cardiologia', numProcesso: 'P005', nomeDoente: 'Eva Farias', numInscricao: 'I005', codigoAto: 'I01', comentarios: 'Pedida interconsulta' },
  { id: 'r6', userId: 'u1', categoria: 'procedimentos', data: '2026-06-12', campoB: 'Cateterismo', numProcesso: 'P006', nomeDoente: 'Filipe Gomes', numInscricao: 'I006', codigoAto: 'P01', comentarios: '' },
  { id: 'r7', userId: 'u1', categoria: 'consulta_externa', data: '2026-06-15', campoB: 'Primeira consulta', numProcesso: 'P007', nomeDoente: 'Guida Henriques', numInscricao: 'I007', codigoAto: 'C01', comentarios: 'Primeira avaliação' },
  { id: 'r8', userId: 'u1', categoria: 'consulta_externa', data: '2026-06-20', campoB: 'Consulta de seguimento', numProcesso: 'P008', nomeDoente: 'Hugo Inácio', numInscricao: 'I008', codigoAto: 'C02', comentarios: 'Seguimento pós-alta' },
];

async function runTest() {
  console.log('🚀 A iniciar teste do fix do erro "result"...\n');

  // 1. Compilar TS para JS (motor + schema, ambos necessários)
  console.log('⏳ A compilar excel-export-especialista.ts + schema.ts...');
  const ts = require('typescript');
  const libDir = path.join(__dirname, '..', 'src', 'lib');

  const compileTsFile = (tsFile) => {
    const tsPath = path.join(libDir, tsFile);
    const tsContent = fs.readFileSync(tsPath, 'utf8');
    const result = ts.transpileModule(tsContent, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        lib: ['ES2020', 'DOM'],
        skipLibCheck: true,
      },
      fileName: tsPath,
    });
    if (result.diagnostics && result.diagnostics.length > 0) {
      console.error(`❌ Erros de compilação TypeScript em ${tsFile}:`);
      for (const d of result.diagnostics) {
        console.error('  -', ts.flattenDiagnosticMessageText(d.messageText, '\n'));
      }
      process.exit(1);
    }
    const jsFile = tsFile.replace(/\.ts$/, '.js');
    const jsPath = path.join(libDir, '_tmp_test_' + jsFile);
    fs.writeFileSync(jsPath, result.outputText);
    return jsPath;
  };

  // Compilar schema primeiro (porque o motor importa './schema')
  const schemaJsPath = compileTsFile('schema.ts');

  // Compilar motor
  const tsPath = path.join(libDir, 'excel-export-especialista.ts');
  const tsContent = fs.readFileSync(tsPath, 'utf8');
  const result = ts.transpileModule(tsContent, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
      allowSyntheticDefaultImports: true,
      lib: ['ES2020', 'DOM'],
      skipLibCheck: true,
    },
    fileName: tsPath,
  });
  if (result.diagnostics && result.diagnostics.length > 0) {
    console.error('❌ Erros de compilação TypeScript:');
    for (const d of result.diagnostics) {
      console.error('  -', ts.flattenDiagnosticMessageText(d.messageText, '\n'));
    }
    process.exit(1);
  }

  // Escrever JS temporário EM src/lib/ (para que './schema' resolve)
  const tmpJsPath = path.join(libDir, '_tmp_test_especialista.js');
  fs.writeFileSync(tmpJsPath, result.outputText);
  console.log('✅ Compilado para', tmpJsPath);

  // Reescrever o require('./schema') no JS temporário para apontar ao schema compilado
  let compiledContent = fs.readFileSync(tmpJsPath, 'utf8');
  compiledContent = compiledContent.replace(/require\(["']\.\/schema["']\)/g, "require('./_tmp_test_schema.js')");
  fs.writeFileSync(tmpJsPath, compiledContent);

  try {
    // 2. Carregar módulo compilado
    console.log('⏳ A carregar módulo...');
    const mod = require(tmpJsPath);
    const exportEspecialistaExcel = mod.exportEspecialistaExcel;
    if (typeof exportEspecialistaExcel !== 'function') {
      throw new Error('exportEspecialistaExcel não é uma função');
    }
    console.log('✅ Módulo carregado');

    // 3. Chamar em modo 'completo'
    console.log('\n⏳ A chamar exportEspecialistaExcel (modo completo)...');
    const blobCompleto = await exportEspecialistaExcel(info, records, 'completo');
    console.log('✅ Modo completo: OK, Blob tamanho =', blobCompleto.size, 'bytes');

    // 4. Chamar em modo 'relatorio'
    console.log('⏳ A chamar exportEspecialistaExcel (modo relatorio)...');
    const blobRelatorio = await exportEspecialistaExcel(info, records, 'relatorio');
    console.log('✅ Modo relatorio: OK, Blob tamanho =', blobRelatorio.size, 'bytes');

    // 5. Gravar ficheiros .xlsx para inspeção
    const downloadDir = path.join(__dirname, '..', 'download');
    if (!fs.existsSync(downloadDir)) fs.mkdirSync(downloadDir, { recursive: true });

    const bufferCompleto = Buffer.from(await blobCompleto.arrayBuffer());
    const fileCompleto = path.join(downloadDir, 'TESTE_Fix_Result_Completo.xlsx');
    fs.writeFileSync(fileCompleto, bufferCompleto);
    console.log('✅ Gravado:', fileCompleto);

    const bufferRelatorio = Buffer.from(await blobRelatorio.arrayBuffer());
    const fileRelatorio = path.join(downloadDir, 'TESTE_Fix_Result_Relatorio.xlsx');
    fs.writeFileSync(fileRelatorio, bufferRelatorio);
    console.log('✅ Gravado:', fileRelatorio);

    // 6. Re-abrir ficheiro gerado para validar
    console.log('\n⏳ A re-abrir ficheiro gerado para validação...');
    const ExcelJS = require('exceljs');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bufferCompleto);
    const sheetCount = wb.worksheets.length;
    console.log(`✅ Re-abertura OK: ${sheetCount} folhas`);
    console.log('   Folhas:', wb.worksheets.map(w => w.name).join(', '));

    // 7. Verificar células que tinham fórmula
    const relatWs = wb.getWorksheet('Relatorio Mensal');
    if (relatWs) {
      const c3 = relatWs.getCell('C3');
      console.log('\n📊 C3 (Período):');
      console.log('   value:', JSON.stringify(c3.value));
      const f19 = relatWs.getCell('F19');
      console.log('📊 F19 (TOTAL GERAL):');
      console.log('   value:', JSON.stringify(f19.value));
    }

    const identWs = wb.getWorksheet('Identificacao');
    if (identWs) {
      const d13 = identWs.getCell('D13');
      console.log('📊 D13 (COUNTA Enfermaria):');
      console.log('   value:', JSON.stringify(d13.value));
      const d19 = identWs.getCell('D19');
      console.log('📊 D19 (TOTAL GERAL):');
      console.log('   value:', JSON.stringify(d19.value));
    }

    console.log('\n🎉 TESTE PASSOU — sem erro "Cannot set property result"!');
    process.exit(0);
  } finally {
    // Limpar ficheiros temporários
    if (fs.existsSync(tmpJsPath)) fs.unlinkSync(tmpJsPath);
    if (fs.existsSync(schemaJsPath)) fs.unlinkSync(schemaJsPath);
  }
}

runTest().catch((err) => {
  console.error('\n❌ TESTE FALHOU:');
  console.error(err);
  console.error('\nStack:', err.stack);
  process.exit(1);
});

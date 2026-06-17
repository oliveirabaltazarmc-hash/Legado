// ============================================================
// Script de Teste — Exportação Excel Especialista
// Gera um ficheiro Excel de exemplo com dados de demonstração
// para validar visualmente o novo template
// ============================================================

const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

const TEMPLATE_PATH = path.join(__dirname, '..', 'public', 'MAPA DE ATIVIDADES ESPECIALISTA.xlsm');
const OUTPUT_PATH = path.join(__dirname, '..', 'download', 'TESTE_Especialista_Preenchido.xlsx');

// Dados de exemplo — Dra. Ana Costa, Cardiologia, Março 2026
const INFO = {
  nomeMedico: 'Dr. Oliveira Baltazar',
  especialidade: 'Cardiologia',
  numOrdem: '12345',
  numMecanografico: '67890',
  mes: 6,
  ano: 2026,
};

const RECORDS = [
  // ENFERMARIA — 5 registos
  { categoria: 'enfermaria', data: '2026-06-05', campoB: 'Internamento', numProcesso: 'PROC-2026-0234', nomeDoente: 'João Pedro Silva', numInscricao: 'INSC-5510', codigoAto: 'CD-INT-01', comentarios: 'Admitido após dor torácica. ECG sem alterações. Estável 48h.', ordem: 1 },
  { categoria: 'enfermaria', data: '2026-06-07', campoB: 'Visita de Rotina', numProcesso: 'PROC-2026-0289', nomeDoente: 'Maria Fernanda Lopes', numInscricao: 'INSC-5621', codigoAto: 'CD-VR-02', comentarios: 'IC descompensada. Ajuste de furosemida EV.', ordem: 2 },
  { categoria: 'enfermaria', data: '2026-06-12', campoB: 'Alta Médica', numProcesso: 'PROC-2026-0312', nomeDoente: 'Carlos Eduardo Mendes', numInscricao: 'INSC-5743', codigoAto: 'CD-AM-03', comentarios: 'Alta após FA com RVR revertida. ACO iniciada.', ordem: 3 },
  { categoria: 'enfermaria', data: '2026-06-15', campoB: 'Reavaliação', numProcesso: 'PROC-2026-0356', nomeDoente: 'António José Sousa', numInscricao: 'INSC-5821', codigoAto: 'CD-RE-04', comentarios: 'Reavaliação pós-alta. Bom estado clínico.', ordem: 4 },
  { categoria: 'enfermaria', data: '2026-06-22', campoB: 'Visita de Rotina', numProcesso: 'PROC-2026-0398', nomeDoente: 'Helena Matos', numInscricao: 'INSC-5912', codigoAto: 'CD-VR-05', comentarios: 'Estável. Sem queixas. Mantém terapêutica.', ordem: 5 },

  // URGÊNCIA — 4 registos
  { categoria: 'urgencia', data: '2026-06-03', campoB: 'Triagem Vermelha', numProcesso: 'URG-2026-001', nomeDoente: 'Paulo Ribeiro', numInscricao: 'INSC-6001', codigoAto: 'URG-TV-01', comentarios: 'Dor torácica intensa. ECG: STEMI inferior. Activation code team.', ordem: 1 },
  { categoria: 'urgencia', data: '2026-06-08', campoB: 'Triagem Laranja', numProcesso: 'URG-2026-018', nomeDoente: 'Sofia Almeida', numInscricao: 'INSC-6018', codigoAto: 'URG-TL-02', comentarios: 'Dispneia aguda. FA com RVR. Cardioversão farmacológica.', ordem: 2 },
  { categoria: 'urgencia', data: '2026-06-14', campoB: 'Consulta de Urgência', numProcesso: 'URG-2026-032', nomeDoente: 'Manuel Carvalho', numInscricao: 'INSC-6032', codigoAto: 'URG-CU-03', comentarios: 'Palpitações. ECG: extra-sístoles ventriculares frequentes.', ordem: 3 },
  { categoria: 'urgencia', data: '2026-06-25', campoB: 'Observação em Sala', numProcesso: 'URG-2026-047', nomeDoente: 'Rita Andrade', numInscricao: 'INSC-6047', codigoAto: 'URG-OS-04', comentarios: 'Síncope. Holter solicitado. Alta após observação 6h.', ordem: 4 },

  // INTERCONSULTAS — 3 registos
  { categoria: 'interconsultas', data: '2026-06-04', campoB: 'Medicina Interna', numProcesso: 'IC-2026-005', nomeDoente: 'Teresa Pinto', numInscricao: 'INSC-7005', codigoAto: 'IC-MI-01', comentarios: 'Avaliação pré-operatória. Bondade cardiaca confirmada.', ordem: 1 },
  { categoria: 'interconsultas', data: '2026-06-11', campoB: 'Pneumologia', numProcesso: 'IC-2026-012', nomeDoente: 'José Fonseca', numInscricao: 'INSC-7012', codigoAto: 'IC-PN-02', comentarios: 'HTP. Ecocardiograma solicitado para avaliar cavidades direitas.', ordem: 2 },
  { categoria: 'interconsultas', data: '2026-06-19', campoB: 'Cirurgia Geral', numProcesso: 'IC-2026-023', nomeDoente: 'Ana Margarida Costa', numInscricao: 'INSC-7023', codigoAto: 'IC-CG-03', comentarios: 'Pré-operatório cirurgia bariátrica. SEM alterações.', ordem: 3 },

  // MCDTs — 5 registos
  { categoria: 'mcdts', data: '2026-06-02', campoB: 'ECG', numProcesso: 'MC-2026-101', nomeDoente: 'Fernando Dias', numInscricao: 'INSC-8101', codigoAto: 'ECG-2026-101', comentarios: 'Ritmo sinusal. Sem alterações relevantes.', ordem: 1 },
  { categoria: 'mcdts', data: '2026-06-06', campoB: 'Ecocardiograma', numProcesso: 'MC-2026-108', nomeDoente: 'Luísa Castro', numInscricao: 'INSC-8108', codigoAto: 'ECO-2026-108', comentarios: 'FE 55%. Hipertrofia VE concêntrica. Disfunção diastólica grau I.', ordem: 2 },
  { categoria: 'mcdts', data: '2026-06-13', campoB: 'Holter', numProcesso: 'MC-2026-115', nomeDoente: 'Pedro Vasconcelos', numInscricao: 'INSC-8115', codigoAto: 'HOL-2026-115', comentarios: '24h. 1200 extra-sístoles ventriculares. Sem TVNS.', ordem: 3 },
  { categoria: 'mcdts', data: '2026-06-18', campoB: 'MAPA', numProcesso: 'MC-2026-122', nomeDoente: 'Cláudia Reis', numInscricao: 'INSC-8122', codigoAto: 'MAP-2026-122', comentarios: '24h. Padrão non-dipper. Média 152/94 mmHg.', ordem: 4 },
  { categoria: 'mcdts', data: '2026-06-24', campoB: 'Prova de Esforço', numProcesso: 'MC-2026-129', nomeDoente: 'Rui Marques', numInscricao: 'INSC-8129', codigoAto: 'PE-2026-129', comentarios: 'Bruce protocol. 9 min. Sem isquemia. PA normal.', ordem: 5 },

  // PROCEDIMENTOS — 3 registos
  { categoria: 'procedimentos', data: '2026-06-10', campoB: 'Cateterismo cardíaco', numProcesso: 'PR-2026-201', nomeDoente: 'Alberto Santos', numInscricao: 'INSC-9201', codigoAto: 'CAT-2026-201', comentarios: 'Coronariografia normal. Ventriculografia FE 60%.', ordem: 1 },
  { categoria: 'procedimentos', data: '2026-06-17', campoB: 'Pacemaker transvenoso', numProcesso: 'PR-2026-208', nomeDoente: 'Inês Ferreira', numInscricao: 'INSC-9208', codigoAto: 'PCM-2026-208', comentarios: 'Implante DDD. Bloqueio AV completo. Procedimento sem intercorrências.', ordem: 2 },
  { categoria: 'procedimentos', data: '2026-06-23', campoB: 'CVC', numProcesso: 'PR-2026-215', nomeDoente: 'Vitor Hugo Neves', numInscricao: 'INSC-9215', codigoAto: 'CVC-2026-215', comentarios: 'Acesso jugular direita. UGC para inotrópicos.', ordem: 3 },
];

const CATEGORIA_SHEET_MAP = {
  enfermaria: 'Enfermaria',
  urgencia: 'Urgencia',
  interconsultas: 'Interconsultas',
  mcdts: 'MCDTs',
  procedimentos: 'Procedimentos e Atos',
};

const MESES_PT = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

async function main() {
  console.log('🧪 Iniciando teste de exportação...');

  // 1. Carregar template
  const arrayBuffer = fs.readFileSync(TEMPLATE_PATH);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(arrayBuffer);
  console.log('✅ Template carregado');

  // 2. Preencher Identificacao
  const wsId = wb.getWorksheet('Identificacao');
  if (wsId) {
    // Limpar placeholder do logótipo
    for (let r = 1; r <= 3; r++) {
      for (let c = 1; c <= 6; c++) {
        const cell = wsId.getCell(r, c);
        if (cell.value && typeof cell.value === 'string' && (cell.value.includes('LOGÓTIPO') || cell.value.includes('LOGOTIPO'))) {
          cell.value = '';
        }
      }
    }
    wsId.getCell('B5').value = INFO.nomeMedico;
    wsId.getCell('B6').value = INFO.especialidade;
    wsId.getCell('B7').value = INFO.numOrdem;
    wsId.getCell('B8').value = INFO.numMecanografico;
    wsId.getCell('B9').value = `${MESES_PT[INFO.mes - 1]} / ${INFO.ano}`;
    console.log('✅ Folha Identificacao preenchida');
  } else {
    console.error('❌ Folha Identificacao não encontrada!');
  }

  // 3. Preencher folhas de categoria
  for (const [catKey, sheetName] of Object.entries(CATEGORIA_SHEET_MAP)) {
    const ws = wb.getWorksheet(sheetName);
    if (!ws) {
      console.error(`❌ Folha ${sheetName} não encontrada!`);
      continue;
    }
    const catRecords = RECORDS.filter(r => r.categoria === catKey).sort((a, b) => a.ordem - b.ordem);
    for (let i = 0; i < catRecords.length; i++) {
      const record = catRecords[i];
      const row = i + 2;
      if (record.data) {
        const parts = record.data.split('-');
        if (parts.length === 3) {
          ws.getCell(row, 1).value = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        }
      }
      if (record.campoB) ws.getCell(row, 2).value = record.campoB;
      if (record.numProcesso) ws.getCell(row, 3).value = record.numProcesso;
      if (record.nomeDoente) ws.getCell(row, 4).value = record.nomeDoente;
      if (record.numInscricao) ws.getCell(row, 5).value = record.numInscricao;
      if (record.codigoAto) ws.getCell(row, 6).value = record.codigoAto;
      if (record.comentarios) ws.getCell(row, 7).value = record.comentarios;
    }
    console.log(`✅ Folha ${sheetName} preenchida com ${catRecords.length} registos`);
  }

  // 4. Ocultar linhas vazias na Folha 2 (igual à lógica do excel-export-especialista.ts)
  const wsRel = wb.getWorksheet('Relatorio Mensal');
  if (wsRel) {
    const MAX_ROWS = 100;
    const CATEGORY_BLOCK_SIZE = MAX_ROWS + 2;
    const FIRST_SUBHEADER_ROW = 16;
    const MIN_VISIBLE_DATA_ROWS = 3;
    const CATEGORIAS_KEYS = ['enfermaria', 'urgencia', 'interconsultas', 'mcdts', 'procedimentos'];
    for (let idx = 0; idx < CATEGORIAS_KEYS.length; idx++) {
      const catKey = CATEGORIAS_KEYS[idx];
      const subHeaderRow = FIRST_SUBHEADER_ROW + idx * CATEGORY_BLOCK_SIZE;
      const dataStartRow = subHeaderRow + 2;
      const dataEndRow = dataStartRow + MAX_ROWS - 1;
      const actualCount = RECORDS.filter(r => r.categoria === catKey).length;
      const visibleRows = Math.max(actualCount + 2, MIN_VISIBLE_DATA_ROWS);
      const lastVisibleRow = dataStartRow + visibleRows - 1;
      for (let r = lastVisibleRow + 1; r <= dataEndRow; r++) {
        wsRel.getRow(r).hidden = true;
      }
      console.log(`   ↳ ${catKey}: ${actualCount} registos → linhas ${dataStartRow}-${lastVisibleRow} visíveis, ${dataEndRow - lastVisibleRow} ocultas`);
    }
    console.log('✅ Linhas vazias ocultas na Folha 2 (Relatorio Mensal)');
  }

  // 5. Garantir pasta download
  const downloadDir = path.dirname(OUTPUT_PATH);
  if (!fs.existsSync(downloadDir)) fs.mkdirSync(downloadDir, { recursive: true });

  // 5. Salvar
  await wb.xlsx.writeFile(OUTPUT_PATH);
  const stats = fs.statSync(OUTPUT_PATH);
  console.log('');
  console.log('🎉 Teste concluído!');
  console.log(`   📄 Ficheiro: ${OUTPUT_PATH}`);
  console.log(`   📦 Tamanho: ${(stats.size / 1024).toFixed(1)} KB`);
  console.log(`   📊 Total de registos: ${RECORDS.length}`);
  console.log(`   📈 Distribuição: ${Object.entries(CATEGORIA_SHEET_MAP).map(([k]) => `${k}=${RECORDS.filter(r => r.categoria === k).length}`).join(', ')}`);
}

main().catch(err => {
  console.error('❌ Erro:', err);
  process.exit(1);
});

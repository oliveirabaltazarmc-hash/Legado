// ============================================================
// Schema de Dados - OBMC Resumo Mensal Médicos
// Mapeamento exacto do template Excel OBMC.xlsx
// ============================================================

/** Perfil de utilizador com autenticação local */
export interface UserProfile {
  id?: number;
  username: string;        // Nome de utilizador (único)
  passwordHash: string;    // Hash SHA-256 da password de 6 dígitos
  nomeMedico: string;      // Nome completo (pré-preenchido no formulário)
  criadoEm: number;        // Timestamp de criação
}

/** Informações do cabeçalho do formulário (Linhas 4-6 do Excel) */
export interface MedicoInfo {
  id?: number;
  userId: number;           // FK para UserProfile — separa dados por utilizador
  nomeMedico: string;        // Célula B4 (Col B, Row 4) - Nome do Médico
  especialidade: string;     // Célula H4 (Col H, Row 4) - Especialidade pretendida
  mes: number;               // Célula O4 (Col O, Row 4) - Mês (1-12)
  ano: number;               // Célula R4 (Col R, Row 4) - Ano
  numOrdemMedicos: string;   // Célula B5 (Col B, Row 5) - N.º Ordem Médicos
  localRotacao: string;      // Célula F5 (Col F, Row 5) - Local de rotação
  chefeServico: string;      // Célula P5 (Col P, Row 5) - Chefe de serviço
  internoAno: number;        // Célula F6 (Col F, Row 6) - Interno de: 1º-5º ano
  localPeriferia: string;    // Célula S6 (Col S, Row 6) - Local de periferia
}

/** Dados diários - Um registo por dia do mês */
export interface DiaData {
  id?: number;
  medicoInfoId: number;      // FK para MedicoInfo
  mes: number;
  ano: number;
  dia: number;               // 1-31 → Linha Excel = 9 + dia

  // N.º De Casos Consultados (Cols B-D)
  casosConsultados_CAlta: number;       // Col B - C. Alta
  casosConsultados_Especialista: number; // Col C - Especialista
  casosConsultados_FoiInternado: number; // Col D - Foi Internado

  // Horas de Observação (Cols E-F)
  horasObservacao_TurnoAnt: number;  // Col E - Turno Ant
  horasObservacao_SeuTurno: number;  // Col F - Seu Turno

  // Casos Trauma Emergência (Cols G-H)
  traumaEmergencia_Horas: number;     // Col G - Horas
  traumaEmergencia_Inscricao: number; // Col H - Inscrição

  // Doentes seguidos em Enfermaria (Cols I-M)
  enfermaria_R1: number;    // Col I - R1
  enfermaria_R2: number;    // Col J - R2
  enfermaria_R3: number;    // Col K - R3
  enfermaria_R4: number;    // Col L - R4
  enfermaria_R5: number;    // Col M - R5

  // Data Turnos Residência (Cols N-O)
  turnosResidencia_Noites: number;    // Col N - Noites
  turnosResidencia_FimSemana: number; // Col O - Fim Semana

  // Pré-Triagem (Cols P-Q)
  preTriagem_NumHoras: number;     // Col P - N.º Horas
  preTriagem_NumDTria: number;     // Col Q - N.º D Tria

  // Outros Actos (Cols R-T) — suporta múltiplas inscrições/códigos
  outrosActos: OutroActo[];
}

/** Cada entrada individual de Outros Actos */
export interface OutroActo {
  inscricao: string;   // Col R - Inscrição (texto)
  codigo: string;      // Col S - Código (texto)
  trab: number;        // Col T - Trab/Horas
}

/** Avaliação (Colunas U-V, Linhas 10-38) */
export interface AvaliacaoData {
  id?: number;
  medicoInfoId: number;

  // Critérios de avaliação (Col V, Rows 11-20)
  pontualidade: number;       // Row 11, Col V
  assiduidade: number;        // Row 12, Col V
  disponibilidade: number;    // Row 13, Col V
  efectividade: number;       // Row 14, Col V
  trabalhoEquipa: number;     // Row 15, Col V
  responsabilidade: number;   // Row 16, Col V
  evolucao: number;           // Row 17, Col V
  honestidade: number;        // Row 18, Col V
  rentabilidade: number;      // Row 19, Col V
  lideranca: number;          // Row 20, Col V

  // Informações adicionais
  diasUCI: number;            // Row 29, Col V
  numDiasPeriferia: number;   // Row 34, Col V
  outros: string;             // Row 36, Col V
  avaliacaoFinal: string;     // Row 38, Col V
}

/** Chave composta para identificar um mês/ano único */
export interface MesAnoKey {
  mes: number;
  ano: number;
}

/** Nomes dos meses em Português */
export const MESES_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

/** Mapeamento de colunas Excel para campos do DiaData */
export const EXCEL_COLUMN_MAP = {
  dia: 1,        // Col A
  casosConsultados_CAlta: 2,        // Col B
  casosConsultados_Especialista: 3, // Col C
  casosConsultados_FoiInternado: 4, // Col D
  horasObservacao_TurnoAnt: 5,      // Col E
  horasObservacao_SeuTurno: 6,      // Col F
  traumaEmergencia_Horas: 7,        // Col G
  traumaEmergencia_Inscricao: 8,    // Col H
  enfermaria_R1: 9,                 // Col I
  enfermaria_R2: 10,                // Col J
  enfermaria_R3: 11,                // Col K
  enfermaria_R4: 12,                // Col L
  enfermaria_R5: 13,                // Col M
  turnosResidencia_Noites: 14,      // Col N
  turnosResidencia_FimSemana: 15,   // Col O
  preTriagem_NumHoras: 16,          // Col P
  preTriagem_NumDTria: 17,          // Col Q
  // Outros Actos: cols 18-20 são preenchidos a partir do array outrosActos[]
} as const;

/** Cálculo da linha Excel para um dado dia: Dia 1 = Row 10 */
export const DIA_ROW_OFFSET = 9;

/** Campos numéricos do DiaData (para o formulário) */
export const DIA_NUMERIC_FIELDS: (keyof DiaData)[] = [
  'casosConsultados_CAlta',
  'casosConsultados_Especialista',
  'casosConsultados_FoiInternado',
  'horasObservacao_TurnoAnt',
  'horasObservacao_SeuTurno',
  'traumaEmergencia_Horas',
  'traumaEmergencia_Inscricao',
  'enfermaria_R1',
  'enfermaria_R2',
  'enfermaria_R3',
  'enfermaria_R4',
  'enfermaria_R5',
  'turnosResidencia_Noites',
  'turnosResidencia_FimSemana',
  'preTriagem_NumHoras',
  'preTriagem_NumDTria',
];

/** Cria um DiaData vazio */
export function createEmptyDiaData(medicoInfoId: number, mes: number, ano: number, dia: number): DiaData {
  return {
    medicoInfoId,
    mes,
    ano,
    dia,
    casosConsultados_CAlta: 0,
    casosConsultados_Especialista: 0,
    casosConsultados_FoiInternado: 0,
    horasObservacao_TurnoAnt: 0,
    horasObservacao_SeuTurno: 0,
    traumaEmergencia_Horas: 0,
    traumaEmergencia_Inscricao: 0,
    enfermaria_R1: 0,
    enfermaria_R2: 0,
    enfermaria_R3: 0,
    enfermaria_R4: 0,
    enfermaria_R5: 0,
    turnosResidencia_Noites: 0,
    turnosResidencia_FimSemana: 0,
    preTriagem_NumHoras: 0,
    preTriagem_NumDTria: 0,
    outrosActos: [],
  };
}

/** Cria um MedicoInfo vazio */
export function createEmptyMedicoInfo(userId: number, mes?: number, ano?: number): MedicoInfo {
  const now = new Date();
  return {
    userId,
    nomeMedico: '',
    especialidade: '',
    mes: mes || now.getMonth() + 1,
    ano: ano || now.getFullYear(),
    numOrdemMedicos: '',
    localRotacao: '',
    chefeServico: '',
    internoAno: 1,
    localPeriferia: '',
  };
}

/** Cria um AvaliacaoData vazio */
export function createEmptyAvaliacaoData(medicoInfoId: number): AvaliacaoData {
  return {
    medicoInfoId,
    pontualidade: 0,
    assiduidade: 0,
    disponibilidade: 0,
    efectividade: 0,
    trabalhoEquipa: 0,
    responsabilidade: 0,
    evolucao: 0,
    honestidade: 0,
    rentabilidade: 0,
    lideranca: 0,
    diasUCI: 0,
    numDiasPeriferia: 0,
    outros: '',
    avaliacaoFinal: '',
  };
}

/** Número de dias num mês/ano */
export function getDiasNoMes(mes: number, ano: number): number {
  return new Date(ano, mes, 0).getDate();
}

/** Gera hash SHA-256 de uma string (para passwords) */
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + '_obmc_salt_2025');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// ============================================================
// Schema de Dados - MAPA DE ATIVIDADES ESPECIALISTA
// Mapeamento exacto do template MAPA DE ATIVIDADES ESPECIALISTA.xlsm
// ============================================================

/** Identificação do médico especialista */
export interface EspecialistaInfo {
  id?: number;
  userId: number;
  nomeMedico: string;
  especialidade: string;
  numOrdem: string;
  numMecanografico: string;
  mes: number;
  ano: number;
}

/** Registo individual de atividade por categoria */
export interface EspecialistaRecord {
  id?: number;
  especialistaInfoId: number;
  categoria: EspecialistaCategoria;
  data: string;               // Col A - Data (formato YYYY-MM-DD)
  campoB: string;              // Col B - Varia por categoria (dropdown)
  numProcesso: string;         // Col C - Nº Processo
  nomeDoente: string;          // Col D - Nome do Doente
  numInscricao: string;        // Col E - Nº Inscrição
  codigoAto: string;           // Col F - Código do Ato
  comentarios: string;         // Col G - Comentários/Observações
  ordem: number;               // Ordem do registo na categoria
}

/** Categorias de atividade do Especialista — 6 keys default fixas + custom strings permitidas */
export type EspecialistaCategoria = string;
export type EspecialistaCategoriaDefault = 'enfermaria' | 'urgencia' | 'interconsultas' | 'mcdts' | 'procedimentos' | 'consulta_externa';

/** Keys default que NÃO podem ser apagados pelo utilizador */
export const ESPECIALISTA_DEFAULT_KEYS: EspecialistaCategoriaDefault[] = [
  'enfermaria', 'urgencia', 'interconsultas', 'mcdts', 'procedimentos', 'consulta_externa'
];

/** Configuração de cada categoria — versão persistível com flags de origem */
export interface CategoriaConfig {
  key: EspecialistaCategoria;
  label: string;
  headerColor: string;         // Tailwind class para a cor do cabeçalho
  campoBLabel: string;         // Label da coluna B
  dropdownOptions: string[];   // Opções do dropdown para coluna B
  /** True para as 6 categorias predefinidas (não apagáveis) */
  isDefault?: boolean;
  /** Paralelo a dropdownOptions: true se o acto veio dos defaults, false se foi adicionado pelo utilizador */
  optionIsDefault?: boolean[];
}

/** Configurações das 6 categorias predefinidas (também usado como seed inicial) */
export const ESPECIALISTA_CATEGORIAS: CategoriaConfig[] = [
  {
    key: 'enfermaria',
    label: 'Enfermaria',
    headerColor: 'bg-emerald-800',
    campoBLabel: 'Categoria Principal',
    dropdownOptions: ['Internamento', 'Visita de Rotina', 'Alta Médica', 'Reavaliação'],
    isDefault: true,
    optionIsDefault: [true, true, true, true],
  },
  {
    key: 'urgencia',
    label: 'Urgência',
    headerColor: 'bg-orange-600',
    campoBLabel: 'Tipo de Admissão',
    dropdownOptions: ['Triagem Vermelha', 'Triagem Laranja', 'Consulta de Urgência', 'Observação em Sala'],
    isDefault: true,
    optionIsDefault: [true, true, true, true],
  },
  {
    key: 'interconsultas',
    label: 'Interconsultas',
    headerColor: 'bg-blue-600',
    campoBLabel: 'Serviço Solicitante',
    dropdownOptions: ['Ginecologia', 'Cirurgia Geral', 'Pediatria', 'Medicina Interna', 'Ortopedia', 'Pneumologia', 'Outro'],
    isDefault: true,
    optionIsDefault: [true, true, true, true, true, true, true],
  },
  {
    key: 'mcdts',
    label: 'MCDTs',
    headerColor: 'bg-purple-700',
    campoBLabel: 'Atividade Médica / Exame',
    dropdownOptions: ['MAPA', 'Holter', 'ECG', 'Ecocardiograma', 'Prova de Esforço'],
    isDefault: true,
    optionIsDefault: [true, true, true, true, true],
  },
  {
    key: 'procedimentos',
    label: 'Procedimentos e Atos',
    headerColor: 'bg-red-800',
    campoBLabel: 'Atividade Médica / Procedimento',
    dropdownOptions: ['Pericardiocentese', 'Pacemaker transvenoso', 'CVC', 'Linha arterial', 'Cateterismo cardíaco', 'Implante de dispositivo', 'Substituição de dispositivo'],
    isDefault: true,
    optionIsDefault: [true, true, true, true, true, true, true],
  },
  {
    key: 'consulta_externa',
    label: 'Consulta Externa',
    headerColor: 'bg-teal-700',
    campoBLabel: 'Tipo de Consulta',
    dropdownOptions: ['Primeira consulta', 'Consulta de seguimento'],
    isDefault: true,
    optionIsDefault: [true, true],
  },
];

/** Cores Tailwind disponíveis para novas categorias criadas pelo utilizador */
export const CUSTOM_CATEGORY_COLORS: string[] = [
  'bg-slate-700', 'bg-pink-700', 'bg-amber-700', 'bg-cyan-700', 'bg-lime-700', 'bg-rose-700', 'bg-indigo-700', 'bg-fuchsia-700'
];

/** Cria um EspecialistaInfo vazio */
export function createEmptyEspecialistaInfo(userId: number, mes?: number, ano?: number): EspecialistaInfo {
  const now = new Date();
  return {
    userId,
    nomeMedico: '',
    especialidade: '',
    numOrdem: '',
    numMecanografico: '',
    mes: mes || now.getMonth() + 1,
    ano: ano || now.getFullYear(),
  };
}

/** Cria um EspecialistaRecord vazio */
export function createEmptyEspecialistaRecord(especialistaInfoId: number, categoria: EspecialistaCategoria, ordem: number): EspecialistaRecord {
  return {
    especialistaInfoId,
    categoria,
    data: '',
    campoB: '',
    numProcesso: '',
    nomeDoente: '',
    numInscricao: '',
    codigoAto: '',
    comentarios: '',
    ordem,
  };
}

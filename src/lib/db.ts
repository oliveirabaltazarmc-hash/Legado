// ============================================================
// Base de Dados IndexedDB com Dexie.js
// Armazenamento local 100% offline — separado por utilizador
// ============================================================

import Dexie, { type Table } from 'dexie';
import type { UserProfile, MedicoInfo, DiaData, AvaliacaoData, EspecialistaInfo, EspecialistaRecord, CategoriaConfig } from './schema';
import { ESPECIALISTA_CATEGORIAS } from './schema';

class LegadoDatabase extends Dexie {
  users!: Table<UserProfile, number>;
  medicoInfo!: Table<MedicoInfo, number>;
  diaData!: Table<DiaData, number>;
  avaliacaoData!: Table<AvaliacaoData, number>;
  especialistaInfo!: Table<EspecialistaInfo, number>;
  especialistaRecords!: Table<EspecialistaRecord, number>;
  especialistaCategorias!: Table<EspecialistaCategoriaPersisted, number>;

  constructor() {
    super('LegadoDatabase');

    this.version(1).stores({
      medicoInfo: '++id, mes, ano, [mes+ano]',
      diaData: '++id, medicoInfoId, mes, ano, dia, [mes+ano+dia], [medicoInfoId+dia]',
      avaliacaoData: '++id, medicoInfoId',
    });

    // v2: migra outrosActos de campos planos para array
    this.version(2).stores({
      medicoInfo: '++id, mes, ano, [mes+ano]',
      diaData: '++id, medicoInfoId, mes, ano, dia, [mes+ano+dia], [medicoInfoId+dia]',
      avaliacaoData: '++id, medicoInfoId',
    }).upgrade(tx => {
      const table = tx.table<DiaData & { outrosActos_Inscricao?: string; outrosActos_Codigo?: string; outrosActos_Trab?: number }>('diaData');
      return table.toCollection().modify(row => {
        if (!row.outrosActos || !Array.isArray(row.outrosActos)) {
          const inscricao = (row as any).outrosActos_Inscricao || '';
          const codigo = (row as any).outrosActos_Codigo || '';
          const trab = (row as any).outrosActos_Trab || 0;
          if (inscricao || codigo || trab) {
            row.outrosActos = [{ inscricao, codigo, trab }];
          } else {
            row.outrosActos = [];
          }
          delete (row as any).outrosActos_Inscricao;
          delete (row as any).outrosActos_Codigo;
          delete (row as any).outrosActos_Trab;
        }
      });
    });

    // v3: adiciona tabela de utilizadores + userId no medicoInfo
    this.version(3).stores({
      users: '++id, &username',
      medicoInfo: '++id, userId, mes, ano, [userId+mes+ano]',
      diaData: '++id, medicoInfoId, mes, ano, dia, [mes+ano+dia], [medicoInfoId+dia]',
      avaliacaoData: '++id, medicoInfoId',
    }).upgrade(async tx => {
      // Atribuir userId=0 aos dados existentes (dados de utilizadores anónimos pré-migração)
      const medicoTable = tx.table<MedicoInfo>('medicoInfo');
      await medicoTable.toCollection().modify(row => {
        if (!row.userId) {
          (row as any).userId = 0;
        }
      });
    });

    // v4: adiciona tabelas Especialista
    this.version(4).stores({
      users: '++id, &username',
      medicoInfo: '++id, userId, mes, ano, [userId+mes+ano]',
      diaData: '++id, medicoInfoId, mes, ano, dia, [mes+ano+dia], [medicoInfoId+dia]',
      avaliacaoData: '++id, medicoInfoId',
      especialistaInfo: '++id, userId, mes, ano, [userId+mes+ano]',
      especialistaRecords: '++id, especialistaInfoId, categoria, [especialistaInfoId+categoria]',
    });

    // v5: adiciona tabela de categorias configuráveis do Especialista (por utilizador)
    this.version(5).stores({
      users: '++id, &username',
      medicoInfo: '++id, userId, mes, ano, [userId+mes+ano]',
      diaData: '++id, medicoInfoId, mes, ano, dia, [mes+ano+dia], [medicoInfoId+dia]',
      avaliacaoData: '++id, medicoInfoId',
      especialistaInfo: '++id, userId, mes, ano, [userId+mes+ano]',
      especialistaRecords: '++id, especialistaInfoId, categoria, [especialistaInfoId+categoria]',
      especialistaCategorias: '++id, userId, key, [userId+key]',
    });
  }
}

// Singleton — só criado no client
let _db: LegadoDatabase | null = null;

/** Retorna a instância da BD (só no client) */
export function getDb(): LegadoDatabase {
  if (!_db) {
    _db = new LegadoDatabase();
  }
  return _db;
}

/** Inicializa a BD de forma segura (só no client) */
export async function initDb(): Promise<OBMCDatabase> {
  const database = getDb();
  try {
    await database.open();
  } catch (err) {
    console.warn('Erro ao abrir BD, a recriar:', err);
    try {
      await database.delete();
      await database.open();
    } catch {
      // Último recurso: recarregar a página
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    }
  }
  return database;
}

/** Alias para compatibilidade */
export const db = new Proxy({} as LegadoDatabase, {
  get(_target, prop, receiver) {
    const database = getDb();
    const value = Reflect.get(database, prop, receiver);
    if (typeof value === 'function') {
      return value.bind(database);
    }
    return value;
  },
});

// ============================================================
// Categorias configuráveis do Especialista (v5)
// ============================================================

/** Tipo persistido — CategoriaConfig + userId + id numérico (Dexie) */
export interface EspecialistaCategoriaPersisted extends CategoriaConfig {
  id?: number;
  userId: number;
  ordem: number;
}

/** Retorna as categorias de um utilizador, fazendo seed dos defaults na primeira chamada */
export async function getEspecialistaCategorias(userId: number): Promise<CategoriaConfig[]> {
  const database = getDb();
  const rows = await database.especialistaCategorias
    .where({ userId })
    .sortBy('ordem');

  if (rows.length === 0) {
    // Primeira utilização — criar seed a partir dos defaults
    const defaults = ESPECIALISTA_CATEGORIAS.map((c, i) => ({
      ...c,
      userId,
      ordem: i,
    }));
    await database.especialistaCategorias.bulkAdd(defaults as EspecialistaCategoriaPersisted[]);
    return defaults.map(({ userId: _u, ordem: _o, ...cfg }) => cfg);
  }

  // Retornar sem campos de persistência
  return rows.map(({ id: _id, userId: _u, ordem: _o, ...cfg }) => cfg);
}

/** Substitui todas as categorias de um utilizador (replace-all) */
export async function saveEspecialistaCategorias(userId: number, categorias: CategoriaConfig[]): Promise<void> {
  const database = getDb();
  await database.especialistaCategorias.where({ userId }).delete();
  const rows: EspecialistaCategoriaPersisted[] = categorias.map((c, i) => ({
    ...c,
    userId,
    ordem: i,
  }));
  if (rows.length > 0) {
    await database.especialistaCategorias.bulkAdd(rows);
  }
}

/** Restaura as categorias default do utilizador (apaga todas as custom) */
export async function resetEspecialistaCategorias(userId: number): Promise<CategoriaConfig[]> {
  const defaults = ESPECIALISTA_CATEGORIAS.map(c => ({ ...c }));
  await saveEspecialistaCategorias(userId, defaults);
  return defaults;
}

// ============================================================
// Operações de Utilizador (Login / Registo)
// ============================================================

/** Hash SHA-256 de uma password (só no client) */
async function hashPasswordLocal(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + '_obmc_salt_2025');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Registar novo utilizador. Retorna o ID ou -1 se username já existe */
export async function registerUser(username: string, password: string, nomeMedico: string): Promise<{ success: boolean; userId?: number; error?: string }> {
  const database = getDb();
  const existing = await database.users.where({ username }).first();
  if (existing) {
    return { success: false, error: 'Este nome de utilizador já existe.' };
  }
  if (password.length !== 6 || !/^\d{6}$/.test(password)) {
    return { success: false, error: 'A password deve ter exactamente 6 dígitos.' };
  }
  const passwordHash = await hashPasswordLocal(password);
  const userId = await database.users.add({
    username,
    passwordHash,
    nomeMedico,
    criadoEm: Date.now(),
  });
  return { success: true, userId };
}

/** Fazer login. Retorna o perfil ou erro */
export async function loginUser(username: string, password: string): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  const database = getDb();
  const user = await database.users.where({ username }).first();
  if (!user) {
    return { success: false, error: 'Utilizador não encontrado.' };
  }
  const passwordHash = await hashPasswordLocal(password);
  if (user.passwordHash !== passwordHash) {
    return { success: false, error: 'Password incorrecta.' };
  }
  return { success: true, user };
}

/** Obter perfil de utilizador por ID */
export async function getUserById(userId: number): Promise<UserProfile | undefined> {
  const database = getDb();
  return database.users.get(userId);
}

/** Obter todos os utilizadores (para lista) */
export async function getAllUsers(): Promise<UserProfile[]> {
  const database = getDb();
  return database.users.toArray();
}

// ============================================================
// Operações CRUD — filtradas por userId
// ============================================================

/** Guardar ou actualizar informações do médico para um mês/ano */
export async function saveMedicoInfo(info: MedicoInfo): Promise<number> {
  const database = getDb();
  if (info.id) {
    await database.medicoInfo.update(info.id, info);
    return info.id;
  }
  // Verificar se já existe para este userId/mês/ano
  const existing = await database.medicoInfo.where({ userId: info.userId, mes: info.mes, ano: info.ano }).first();
  if (existing) {
    await database.medicoInfo.update(existing.id!, { ...info, id: existing.id });
    return existing.id!;
  }
  return database.medicoInfo.add(info);
}

/** Obter informações do médico para um mês/ano do utilizador actual */
export async function getMedicoInfo(userId: number, mes: number, ano: number): Promise<MedicoInfo | undefined> {
  const database = getDb();
  return database.medicoInfo.where({ userId, mes, ano }).first();
}

/** Guardar dados de um dia */
export async function saveDiaData(dia: DiaData): Promise<number> {
  const database = getDb();
  if (dia.id) {
    await database.diaData.update(dia.id, dia);
    return dia.id;
  }
  const existing = await database.diaData
    .where({ medicoInfoId: dia.medicoInfoId, dia: dia.dia })
    .first();
  if (existing) {
    await database.diaData.update(existing.id!, { ...dia, id: existing.id });
    return existing.id!;
  }
  return database.diaData.add(dia);
}

/** Obter dados de um dia específico */
export async function getDiaData(medicoInfoId: number, dia: number): Promise<DiaData | undefined> {
  const database = getDb();
  return database.diaData.where({ medicoInfoId, dia }).first();
}

/** Obter todos os dados do mês */
export async function getAllDiaData(medicoInfoId: number): Promise<DiaData[]> {
  const database = getDb();
  return database.diaData.where({ medicoInfoId }).sortBy('dia');
}

/** Guardar dados de avaliação */
export async function saveAvaliacaoData(avaliacao: AvaliacaoData): Promise<number> {
  const database = getDb();
  if (avaliacao.id) {
    await database.avaliacaoData.update(avaliacao.id, avaliacao);
    return avaliacao.id;
  }
  const existing = await database.avaliacaoData.where({ medicoInfoId: avaliacao.medicoInfoId }).first();
  if (existing) {
    await database.avaliacaoData.update(existing.id!, { ...avaliacao, id: existing.id });
    return existing.id!;
  }
  return database.avaliacaoData.add(avaliacao);
}

/** Obter dados de avaliação */
export async function getAvaliacaoData(medicoInfoId: number): Promise<AvaliacaoData | undefined> {
  const database = getDb();
  return database.avaliacaoData.where({ medicoInfoId }).first();
}

/** Obter lista de meses/anos com dados guardados para um utilizador */
export async function getMesesGuardados(userId: number): Promise<{ mes: number; ano: number; nomeMedico: string }[]> {
  const database = getDb();
  const allInfo = await database.medicoInfo.where({ userId }).toArray();
  return allInfo.map(info => ({
    mes: info.mes,
    ano: info.ano,
    nomeMedico: info.nomeMedico,
  })).sort((a, b) => b.ano - a.ano || b.mes - a.mes);
}

/** Eliminar todos os dados de um mês/ano */
export async function deleteMesData(userId: number, mes: number, ano: number): Promise<void> {
  const database = getDb();
  const info = await getMedicoInfo(userId, mes, ano);
  if (info?.id) {
    await database.diaData.where({ medicoInfoId: info.id }).delete();
    await database.avaliacaoData.where({ medicoInfoId: info.id }).delete();
    await database.medicoInfo.delete(info.id);
  }
}

// ============================================================
// Operações CRUD — Especialista
// ============================================================

/** Guardar ou actualizar informações do especialista para um mês/ano */
export async function saveEspecialistaInfo(info: EspecialistaInfo): Promise<number> {
  const database = getDb();
  if (info.id) {
    await database.especialistaInfo.update(info.id, info);
    return info.id;
  }
  const existing = await database.especialistaInfo.where({ userId: info.userId, mes: info.mes, ano: info.ano }).first();
  if (existing) {
    await database.especialistaInfo.update(existing.id!, { ...info, id: existing.id });
    return existing.id!;
  }
  return database.especialistaInfo.add(info);
}

/** Obter informações do especialista para um mês/ano */
export async function getEspecialistaInfo(userId: number, mes: number, ano: number): Promise<EspecialistaInfo | undefined> {
  const database = getDb();
  return database.especialistaInfo.where({ userId, mes, ano }).first();
}

/** Guardar um registo de atividade */
export async function saveEspecialistaRecord(record: EspecialistaRecord): Promise<number> {
  const database = getDb();
  if (record.id) {
    await database.especialistaRecords.update(record.id, record);
    return record.id;
  }
  return database.especialistaRecords.add(record);
}

/** Guardar múltiplos registos de uma categoria (replace all) */
export async function saveEspecialistaRecords(records: EspecialistaRecord[]): Promise<void> {
  const database = getDb();
  if (records.length === 0) return;
  const infoId = records[0].especialistaInfoId;
  const categoria = records[0].categoria;
  // Eliminar registos existentes desta categoria
  await database.especialistaRecords.where({ especialistaInfoId: infoId, categoria }).delete();
  // Adicionar todos os novos
  await database.especialistaRecords.bulkAdd(records.map((r, i) => ({ ...r, id: undefined, ordem: i })));
}

/** Obter todos os registos de uma categoria */
export async function getEspecialistaRecords(especialistaInfoId: number, categoria: string): Promise<EspecialistaRecord[]> {
  const database = getDb();
  return database.especialistaRecords
    .where({ especialistaInfoId, categoria })
    .sortBy('ordem');
}

/** Obter todos os registos de um mês */
export async function getAllEspecialistaRecords(especialistaInfoId: number): Promise<EspecialistaRecord[]> {
  const database = getDb();
  return database.especialistaRecords
    .where({ especialistaInfoId })
    .sortBy('ordem');
}

/** Obter lista de meses/anos com dados Especialista guardados */
export async function getEspecialistaMesesGuardados(userId: number): Promise<{ mes: number; ano: number; nomeMedico: string }[]> {
  const database = getDb();
  const allInfo = await database.especialistaInfo.where({ userId }).toArray();
  return allInfo.map(info => ({
    mes: info.mes,
    ano: info.ano,
    nomeMedico: info.nomeMedico,
  })).sort((a, b) => b.ano - a.ano || b.mes - a.mes);
}

/** Eliminar todos os dados Especialista de um mês/ano */
export async function deleteEspecialistaMesData(userId: number, mes: number, ano: number): Promise<void> {
  const database = getDb();
  const info = await getEspecialistaInfo(userId, mes, ano);
  if (info?.id) {
    await database.especialistaRecords.where({ especialistaInfoId: info.id }).delete();
    await database.especialistaInfo.delete(info.id);
  }
}

// ============================================================
// Exportar / Importar Base de Dados (Backup)
// ============================================================

interface DatabaseBackup {
  version: number;
  exportDate: string;
  appVersion: string;
  data: {
    users: UserProfile[];
    medicoInfo: MedicoInfo[];
    diaData: DiaData[];
    avaliacaoData: AvaliacaoData[];
    especialistaInfo: EspecialistaInfo[];
    especialistaRecords: EspecialistaRecord[];
    especialistaCategorias?: EspecialistaCategoriaPersisted[];
  };
}

/** Exportar toda a base de dados como objecto JSON */
export async function exportDatabase(): Promise<DatabaseBackup> {
  const database = getDb();
  const [users, medicoInfo, diaData, avaliacaoData, especialistaInfo, especialistaRecords, especialistaCategorias] = await Promise.all([
    database.users.toArray(),
    database.medicoInfo.toArray(),
    database.diaData.toArray(),
    database.avaliacaoData.toArray(),
    database.especialistaInfo.toArray(),
    database.especialistaRecords.toArray(),
    database.especialistaCategorias.toArray(),
  ]);

  return {
    version: 5,
    exportDate: new Date().toISOString(),
    appVersion: 'Médico Interno v1.1',
    data: {
      users,
      medicoInfo,
      diaData,
      avaliacaoData,
      especialistaInfo,
      especialistaRecords,
      especialistaCategorias,
    },
  };
}

/** Importar base de dados a partir de um objecto JSON de backup */
export async function importDatabase(backup: DatabaseBackup): Promise<{ success: boolean; error?: string; imported?: { users: number; medicoInfo: number; diaData: number; avaliacaoData: number; especialistaInfo: number; especialistaRecords: number; especialistaCategorias: number } }> {
  try {
    if (!backup.version || !backup.data) {
      return { success: false, error: 'Ficheiro de backup inválido.' };
    }

    const database = getDb();

    // Limpar todas as tabelas existentes
    await Promise.all([
      database.especialistaRecords.clear(),
      database.especialistaInfo.clear(),
      database.especialistaCategorias.clear(),
      database.avaliacaoData.clear(),
      database.diaData.clear(),
      database.medicoInfo.clear(),
      database.users.clear(),
    ]);

    // Importar dados — remover IDs para evitar conflitos (deixar Dexie gerar novos)
    const users = backup.data.users.map(u => {
      const { id, ...rest } = u;
      return rest as Omit<UserProfile, 'id'>;
    });
    const medicoInfo = backup.data.medicoInfo.map(m => {
      const { id, ...rest } = m;
      return rest as Omit<MedicoInfo, 'id'>;
    });
    const diaData = backup.data.diaData.map(d => {
      const { id, ...rest } = d;
      return rest as Omit<DiaData, 'id'>;
    });
    const avaliacaoData = backup.data.avaliacaoData.map(a => {
      const { id, ...rest } = a;
      return rest as Omit<AvaliacaoData, 'id'>;
    });
    const especialistaInfo = backup.data.especialistaInfo.map(e => {
      const { id, ...rest } = e;
      return rest as Omit<EspecialistaInfo, 'id'>;
    });
    const especialistaRecords = backup.data.especialistaRecords.map(e => {
      const { id, ...rest } = e;
      return rest as Omit<EspecialistaRecord, 'id'>;
    });

    // Importar por ordem: primeiro users (para ter IDs), depois o resto
    // Nota: os IDs vão ser gerados pelo Dexie, mas as referências (userId, medicoInfoId, etc.)
    // mantêm os IDs originais do backup. Isto funciona se o backup for da mesma BD.
    // Para simplificar, fazemos bulkAdd com os dados sem ID.
    // Contudo, precisamos que as chaves estrangeiras mantenham coerência.
    // A solução mais simples: importar COM os IDs originais preservando-os.

    // Limpar de novo e importar preservando IDs
    await Promise.all([
      database.especialistaRecords.clear(),
      database.especialistaInfo.clear(),
      database.especialistaCategorias.clear(),
      database.avaliacaoData.clear(),
      database.diaData.clear(),
      database.medicoInfo.clear(),
      database.users.clear(),
    ]);

    // Importar preservando IDs para manter integridade referencial
    const imported = {
      users: backup.data.users.length,
      medicoInfo: backup.data.medicoInfo.length,
      diaData: backup.data.diaData.length,
      avaliacaoData: backup.data.avaliacaoData.length,
      especialistaInfo: backup.data.especialistaInfo.length,
      especialistaRecords: backup.data.especialistaRecords.length,
      especialistaCategorias: backup.data.especialistaCategorias?.length || 0,
    };

    // Usar bulkAdd com { allKeys: true } para preservar os IDs
    if (backup.data.users.length > 0) await database.users.bulkAdd(backup.data.users as any[], { allKeys: true });
    if (backup.data.medicoInfo.length > 0) await database.medicoInfo.bulkAdd(backup.data.medicoInfo as any[], { allKeys: true });
    if (backup.data.diaData.length > 0) await database.diaData.bulkAdd(backup.data.diaData as any[], { allKeys: true });
    if (backup.data.avaliacaoData.length > 0) await database.avaliacaoData.bulkAdd(backup.data.avaliacaoData as any[], { allKeys: true });
    if (backup.data.especialistaInfo.length > 0) await database.especialistaInfo.bulkAdd(backup.data.especialistaInfo as any[], { allKeys: true });
    if (backup.data.especialistaRecords.length > 0) await database.especialistaRecords.bulkAdd(backup.data.especialistaRecords as any[], { allKeys: true });
    if (backup.data.especialistaCategorias && backup.data.especialistaCategorias.length > 0) await database.especialistaCategorias.bulkAdd(backup.data.especialistaCategorias as any[], { allKeys: true });

    return { success: true, imported };
  } catch (err: any) {
    return { success: false, error: err.message || 'Erro ao importar backup.' };
  }
}

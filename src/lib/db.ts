// ============================================================
// Base de Dados IndexedDB com Dexie.js
// Armazenamento local 100% offline — separado por utilizador
// ============================================================

import Dexie, { type Table } from 'dexie';
import type { UserProfile, MedicoInfo, DiaData, AvaliacaoData } from './schema';
import { hashPassword } from './schema';

class OBMCDatabase extends Dexie {
  users!: Table<UserProfile, number>;
  medicoInfo!: Table<MedicoInfo, number>;
  diaData!: Table<DiaData, number>;
  avaliacaoData!: Table<AvaliacaoData, number>;

  constructor() {
    super('OBMCDatabase');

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
  }
}

export const db = new OBMCDatabase();

// Tentar abrir a BD; se falhar (corrupção/migração), apagar e recriar
db.open().catch(async (err) => {
  console.warn('Erro ao abrir BD, a recriar:', err);
  await db.delete();
  // Reabrir — o construtor já definiu os schemas
  window.location.reload();
});

// ============================================================
// Operações de Utilizador (Login / Registo)
// ============================================================

/** Registar novo utilizador. Retorna o ID ou -1 se username já existe */
export async function registerUser(username: string, password: string, nomeMedico: string): Promise<{ success: boolean; userId?: number; error?: string }> {
  const existing = await db.users.where({ username }).first();
  if (existing) {
    return { success: false, error: 'Este nome de utilizador já existe.' };
  }
  if (password.length !== 6 || !/^\d{6}$/.test(password)) {
    return { success: false, error: 'A password deve ter exactamente 6 dígitos.' };
  }
  const passwordHash = await hashPassword(password);
  const userId = await db.users.add({
    username,
    passwordHash,
    nomeMedico,
    criadoEm: Date.now(),
  });
  return { success: true, userId };
}

/** Fazer login. Retorna o perfil ou erro */
export async function loginUser(username: string, password: string): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  const user = await db.users.where({ username }).first();
  if (!user) {
    return { success: false, error: 'Utilizador não encontrado.' };
  }
  const passwordHash = await hashPassword(password);
  if (user.passwordHash !== passwordHash) {
    return { success: false, error: 'Password incorrecta.' };
  }
  return { success: true, user };
}

/** Obter perfil de utilizador por ID */
export async function getUserById(userId: number): Promise<UserProfile | undefined> {
  return db.users.get(userId);
}

/** Obter todos os utilizadores (para lista) */
export async function getAllUsers(): Promise<UserProfile[]> {
  return db.users.toArray();
}

// ============================================================
// Operações CRUD — filtradas por userId
// ============================================================

/** Guardar ou actualizar informações do médico para um mês/ano */
export async function saveMedicoInfo(info: MedicoInfo): Promise<number> {
  if (info.id) {
    await db.medicoInfo.update(info.id, info);
    return info.id;
  }
  // Verificar se já existe para este userId/mês/ano
  const existing = await db.medicoInfo.where({ userId: info.userId, mes: info.mes, ano: info.ano }).first();
  if (existing) {
    await db.medicoInfo.update(existing.id!, { ...info, id: existing.id });
    return existing.id!;
  }
  return db.medicoInfo.add(info);
}

/** Obter informações do médico para um mês/ano do utilizador actual */
export async function getMedicoInfo(userId: number, mes: number, ano: number): Promise<MedicoInfo | undefined> {
  return db.medicoInfo.where({ userId, mes, ano }).first();
}

/** Guardar dados de um dia */
export async function saveDiaData(dia: DiaData): Promise<number> {
  if (dia.id) {
    await db.diaData.update(dia.id, dia);
    return dia.id;
  }
  const existing = await db.diaData
    .where({ medicoInfoId: dia.medicoInfoId, dia: dia.dia })
    .first();
  if (existing) {
    await db.diaData.update(existing.id!, { ...dia, id: existing.id });
    return existing.id!;
  }
  return db.diaData.add(dia);
}

/** Obter dados de um dia específico */
export async function getDiaData(medicoInfoId: number, dia: number): Promise<DiaData | undefined> {
  return db.diaData.where({ medicoInfoId, dia }).first();
}

/** Obter todos os dados do mês */
export async function getAllDiaData(medicoInfoId: number): Promise<DiaData[]> {
  return db.diaData.where({ medicoInfoId }).sortBy('dia');
}

/** Guardar dados de avaliação */
export async function saveAvaliacaoData(avaliacao: AvaliacaoData): Promise<number> {
  if (avaliacao.id) {
    await db.avaliacaoData.update(avaliacao.id, avaliacao);
    return avaliacao.id;
  }
  const existing = await db.avaliacaoData.where({ medicoInfoId: avaliacao.medicoInfoId }).first();
  if (existing) {
    await db.avaliacaoData.update(existing.id!, { ...avaliacao, id: existing.id });
    return existing.id!;
  }
  return db.avaliacaoData.add(avaliacao);
}

/** Obter dados de avaliação */
export async function getAvaliacaoData(medicoInfoId: number): Promise<AvaliacaoData | undefined> {
  return db.avaliacaoData.where({ medicoInfoId }).first();
}

/** Obter lista de meses/anos com dados guardados para um utilizador */
export async function getMesesGuardados(userId: number): Promise<{ mes: number; ano: number; nomeMedico: string }[]> {
  const allInfo = await db.medicoInfo.where({ userId }).toArray();
  return allInfo.map(info => ({
    mes: info.mes,
    ano: info.ano,
    nomeMedico: info.nomeMedico,
  })).sort((a, b) => b.ano - a.ano || b.mes - a.mes);
}

/** Eliminar todos os dados de um mês/ano */
export async function deleteMesData(userId: number, mes: number, ano: number): Promise<void> {
  const info = await getMedicoInfo(userId, mes, ano);
  if (info?.id) {
    await db.diaData.where({ medicoInfoId: info.id }).delete();
    await db.avaliacaoData.where({ medicoInfoId: info.id }).delete();
    await db.medicoInfo.delete(info.id);
  }
}

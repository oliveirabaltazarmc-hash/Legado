// ============================================================
// Base de Dados IndexedDB com Dexie.js
// Armazenamento local 100% offline
// ============================================================

import Dexie, { type Table } from 'dexie';
import type { MedicoInfo, DiaData, AvaliacaoData } from './schema';

class OBMCDatabase extends Dexie {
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
      // Migrar dados antigos: campos planos → array outrosActos[]
      const table = tx.table<DiaData & { outrosActos_Inscricao?: string; outrosActos_Codigo?: string; outrosActos_Trab?: number }>('diaData');
      return table.toCollection().modify(row => {
        if (!row.outrosActos || !Array.isArray(row.outrosActos)) {
          const inscricao = (row as any).outrosActos_Inscricao || '';
          const codigo = (row as any).outrosActos_Codigo || '';
          const trab = (row as any).outrosActos_Trab || 0;
          
          // Só cria entrada se houver dados
          if (inscricao || codigo || trab) {
            row.outrosActos = [{ inscricao, codigo, trab }];
          } else {
            row.outrosActos = [];
          }
          
          // Limpar campos antigos
          delete (row as any).outrosActos_Inscricao;
          delete (row as any).outrosActos_Codigo;
          delete (row as any).outrosActos_Trab;
        }
      });
    });
  }
}

export const db = new OBMCDatabase();

// ============================================================
// Operações CRUD
// ============================================================

/** Guardar ou actualizar informações do médico para um mês/ano */
export async function saveMedicoInfo(info: MedicoInfo): Promise<number> {
  if (info.id) {
    await db.medicoInfo.update(info.id, info);
    return info.id;
  }
  // Verificar se já existe para este mês/ano
  const existing = await db.medicoInfo.where({ mes: info.mes, ano: info.ano }).first();
  if (existing) {
    await db.medicoInfo.update(existing.id!, { ...info, id: existing.id });
    return existing.id!;
  }
  return db.medicoInfo.add(info);
}

/** Obter informações do médico para um mês/ano */
export async function getMedicoInfo(mes: number, ano: number): Promise<MedicoInfo | undefined> {
  return db.medicoInfo.where({ mes, ano }).first();
}

/** Guardar dados de um dia */
export async function saveDiaData(dia: DiaData): Promise<number> {
  if (dia.id) {
    await db.diaData.update(dia.id, dia);
    return dia.id;
  }
  // Verificar se já existe para este dia/mês/ano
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

/** Obter lista de meses/anos com dados guardados */
export async function getMesesGuardados(): Promise<{ mes: number; ano: number; nomeMedico: string }[]> {
  const allInfo = await db.medicoInfo.toArray();
  return allInfo.map(info => ({
    mes: info.mes,
    ano: info.ano,
    nomeMedico: info.nomeMedico,
  })).sort((a, b) => b.ano - a.ano || b.mes - a.mes);
}

/** Eliminar todos os dados de um mês/ano */
export async function deleteMesData(mes: number, ano: number): Promise<void> {
  const info = await getMedicoInfo(mes, ano);
  if (info?.id) {
    await db.diaData.where({ medicoInfoId: info.id }).delete();
    await db.avaliacaoData.where({ medicoInfoId: info.id }).delete();
    await db.medicoInfo.delete(info.id);
  }
}

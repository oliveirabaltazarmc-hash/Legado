'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  MESES_PT,
  getDiasNoMes,
  createEmptyMedicoInfo,
  createEmptyDiaData,
  createEmptyAvaliacaoData,
  type MedicoInfo,
  type DiaData,
  type AvaliacaoData,
  type OutroActo,
  type UserProfile,
} from '@/lib/schema';
import {
  initDb,
  getMedicoInfo,
  saveMedicoInfo,
  getDiaData,
  saveDiaData,
  getAllDiaData,
  getAvaliacaoData,
  saveAvaliacaoData,
  getMesesGuardados,
  deleteMesData,
  loginUser,
  registerUser,
  getUserById,
  exportDatabase,
  importDatabase,
} from '@/lib/db';
import { exportToExcel, generateFileName, downloadBlob } from '@/lib/excel-export';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import {
  Download,
  Save,
  CalendarDays,
  User,
  ClipboardList,
  FileSpreadsheet,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Plus,
  X,
  LogOut,
  Eye,
  EyeOff,
  Shield,
  Activity,
  Database,
  Upload,
  RotateCcw,
  Loader2,
  FileUp,
  FileText,
  FileDown,
} from 'lucide-react';

// ============================================================
// Types for Nova UI Especialista
// ============================================================

interface ActoItem {
  codigo: string;
  nome: string;
  grupo: string;
  grupo_nome: string;
  subgrupo: string | null;
  local: string;
  unidade: string | null;
}

interface LocalItem {
  key: string;
  nome: string;
}

interface PatientRow {
  id: string;
  data: string;
  nome: string;
  nInsc: string;
  empresa: string;
  actos: string;
  actosDesc: string;
  grupo: string;
  local: string;
  k: string;
  diagnostico: string;
  codDiag: string;
  obs: string;
}

interface UnknownAct {
  acto_desc: string;
  acto_raw: string;
  suggested_code: string;
  suggested_nome: string;
}

const GRUPO_COLORS: Record<string, string> = {
  consulta_externa: 'bg-yellow-100 text-yellow-700',
  enfermaria: 'bg-green-100 text-green-700',
  urgencia: 'bg-red-100 text-red-700',
  mcdt: 'bg-blue-100 text-blue-700',
  udic: 'bg-purple-100 text-purple-700',
  procedimentos: 'bg-orange-100 text-orange-700',
  relatorios: 'bg-slate-100 text-slate-700',
  medicina_intensiva: 'bg-rose-100 text-rose-700',
  atividade_externa: 'bg-teal-100 text-teal-700',
  outros: 'bg-gray-100 text-gray-600',
};

const GRUPO_SHORT: Record<string, string> = {
  consulta_externa: 'CE',
  enfermaria: 'ENF',
  urgencia: 'URG',
  mcdt: 'MCDT',
  udic: 'UDIC',
  procedimentos: 'PROC',
  relatorios: 'REL',
  medicina_intensiva: 'MI',
  atividade_externa: 'AE',
  outros: '?',
};

const LOCAL_OPTIONS_DEFAULT: LocalItem[] = [
  { key: 'enfermaria', nome: 'Enfermaria' },
  { key: 'urgencia', nome: 'Urgência' },
  { key: 'udic', nome: 'UDIC' },
  { key: 'mcdt', nome: 'Meios complementares (MCDTs)' },
  { key: 'consulta_externa', nome: 'Consulta Externa' },
];

// ============================================================
// ActoCombobox Component
// ============================================================

function ActoCombobox({
  value,
  onChange,
  actosList,
}: {
  value: string;
  onChange: (code: string, desc: string, grupo: string, local: string, unidade: string | null) => void;
  actosList: ActoItem[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  const selectedActo = useMemo(
    () => actosList.find(a => a.codigo === value),
    [actosList, value]
  );

  const filtered = useMemo(() => {
    if (!search.trim()) return actosList;
    const s = search.toLowerCase();
    return actosList.filter(
      a => a.codigo.includes(s) || a.nome.toLowerCase().includes(s)
    );
  }, [search, actosList]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    const cleaned = v.replace(/[^0-9.]/g, '');
    setSearch(cleaned);
    setIsOpen(true);
    if (cleaned.length === 11) {
      const match = actosList.find(a => a.codigo === cleaned);
      if (match) {
        onChange(match.codigo, match.nome, match.grupo, match.local, match.unidade);
        setSearch('');
        setIsOpen(false);
      }
    }
  };

  const handleSelect = (acto: ActoItem) => {
    onChange(acto.codigo, acto.nome, acto.grupo, acto.local, acto.unidade);
    setSearch('');
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('', '', '', '', null);
    setSearch('');
  };

  const grouped = useMemo(() => {
    const groups: Record<string, ActoItem[]> = {};
    for (const a of filtered) {
      const g = a.grupo_nome || 'OUTROS';
      if (!groups[g]) groups[g] = [];
      groups[g].push(a);
    }
    return groups;
  }, [filtered]);

  return (
    <div ref={ref} className="relative">
      {selectedActo ? (
        <div
          className="h-8 text-xs border-0 shadow-none px-1 flex items-center justify-between group/input cursor-pointer bg-blue-50 rounded"
          onClick={() => { setIsOpen(!isOpen); setSearch('') }}
          title={`${selectedActo.nome} [${selectedActo.grupo_nome}]`}
        >
          <span className="font-mono font-semibold text-blue-700">{selectedActo.codigo}</span>
          <button
            onClick={handleClear}
            className="opacity-0 group-hover/input:opacity-100 text-gray-400 hover:text-red-500 transition-opacity p-0"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : (
        <input
          className="h-8 text-xs border-0 shadow-none focus-visible:ring-0 px-1 w-full font-mono"
          placeholder="Código ou pesquisar..."
          value={search}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
        />
      )}
      {isOpen && (
        <div className="absolute z-50 top-full left-0 right-0 bg-white border border-gray-200 rounded shadow-lg max-h-60 overflow-y-auto">
          {Object.keys(grouped).length === 0 ? (
            <div className="p-2 text-xs text-gray-500 text-center">Nenhum resultado</div>
          ) : (
            Object.entries(grouped).map(([grupoNome, items]) => (
              <div key={grupoNome}>
                <div className="px-2 py-1 text-[10px] font-semibold text-gray-400 uppercase bg-gray-50 sticky top-0">
                  {grupoNome}
                </div>
                {items.map(acto => (
                  <button
                    key={acto.codigo}
                    className="w-full text-left px-2 py-1 hover:bg-blue-50 text-xs flex items-center gap-2 transition-colors"
                    onClick={() => handleSelect(acto)}
                  >
                    <span className="font-mono font-semibold text-blue-600 min-w-[70px]">{acto.codigo}</span>
                    <span className="text-gray-700 truncate">{acto.nome}</span>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================
// Main App Component
// ============================================================

export default function Home() {
  const { toast } = useToast();
  const now = new Date();

  // ============================================================
  // Auth State
  // ============================================================
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [registerNome, setRegisterNome] = useState('');
  const [registerUsername, setRegisterUsername] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showRegisterConfirmPassword, setShowRegisterConfirmPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Check localStorage on mount for existing session
  useEffect(() => {
    const checkSession = async () => {
      try {
        // Inicializar a BD de forma segura
        await initDb();
        
        const storedId = localStorage.getItem('legado_current_user_id');
        if (storedId) {
          const userId = parseInt(storedId, 10);
          const user = await getUserById(userId);
          if (user) {
            setCurrentUser(user);
            setAppMode('menu'); // Garantir que volta ao menu após restaurar sessão
          } else {
            localStorage.removeItem('legado_current_user_id');
          }
        }
      } catch {
        localStorage.removeItem('legado_current_user_id');
      } finally {
        setAuthLoading(false);
      }
    };
    checkSession();
  }, []);

  // Login handler
  const handleLogin = async () => {
    setAuthError('');
    if (!loginUsername.trim()) {
      setAuthError('Introduza o nome de utilizador.');
      return;
    }
    if (!loginPassword || !/^\d{6}$/.test(loginPassword)) {
      setAuthError('A password deve ter exactamente 6 dígitos.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const result = await loginUser(loginUsername.trim(), loginPassword);
      if (result.success && result.user) {
        setCurrentUser(result.user);
        setAppMode('menu'); // Garantir que vai para o menu após login
        localStorage.setItem('legado_current_user_id', result.user.id!.toString());
        setLoginUsername('');
        setLoginPassword('');
        setAuthError('');
        toast({
          title: 'Sessão iniciada',
          description: `Bem-vindo(a), ${result.user.nomeMedico}!`,
        });
      } else {
        setAuthError(result.error || 'Erro ao fazer login.');
      }
    } catch {
      setAuthError('Erro ao fazer login. Tente novamente.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Register handler
  const handleRegister = async () => {
    setAuthError('');
    if (!registerNome.trim()) {
      setAuthError('Introduza o seu nome completo.');
      return;
    }
    if (!registerUsername.trim()) {
      setAuthError('Introduza o nome de utilizador.');
      return;
    }
    if (!registerPassword || !/^\d{6}$/.test(registerPassword)) {
      setAuthError('A password deve ter exactamente 6 dígitos.');
      return;
    }
    if (registerPassword !== registerConfirmPassword) {
      setAuthError('As passwords não coincidem.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const result = await registerUser(registerUsername.trim(), registerPassword, registerNome.trim());
      if (result.success && result.userId) {
        const user = await getUserById(result.userId);
        if (user) {
          setCurrentUser(user);
          setAppMode('menu'); // Garantir que vai para o menu após registo
          localStorage.setItem('legado_current_user_id', user.id!.toString());
          setRegisterNome('');
          setRegisterUsername('');
          setRegisterPassword('');
          setRegisterConfirmPassword('');
          setAuthError('');
          toast({
            title: 'Conta criada com sucesso',
            description: `Bem-vindo(a), ${user.nomeMedico}!`,
          });
        }
      } else {
        setAuthError(result.error || 'Erro ao criar conta.');
      }
    } catch {
      setAuthError('Erro ao criar conta. Tente novamente.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem('legado_current_user_id');
    setCurrentUser(null);
    setAppMode('menu');
    setMedicoInfo(createEmptyMedicoInfo(0, now.getMonth() + 1, now.getFullYear()));
    setDiaSelecionado(now.getDate());
    setDiaData(createEmptyDiaData(0, now.getMonth() + 1, now.getFullYear(), now.getDate()));
    setAvaliacao(createEmptyAvaliacaoData(0));
    setNovoOutroActo({ inscricao: '', codigo: '', trab: 0 });
    setDiasPreenchidos(new Set());
    setTodosDias([]);
    setMesesGuardados([]);
    toast({
      title: 'Sessão terminada',
      description: 'Até logo!',
    });
  };

  // ============================================================
  // App State
  // ============================================================

  // State: Mês/Ano selecionado
  const [mes, setMes] = useState(now.getMonth() + 1);
  const [ano, setAno] = useState(now.getFullYear());

  // State: Dados do médico e do dia
  const [medicoInfo, setMedicoInfo] = useState<MedicoInfo>(createEmptyMedicoInfo(0, now.getMonth() + 1, now.getFullYear()));
  const [diaSelecionado, setDiaSelecionado] = useState(now.getDate());
  const [diaData, setDiaData] = useState<DiaData>(createEmptyDiaData(0, now.getMonth() + 1, now.getFullYear(), now.getDate()));
  const [avaliacao, setAvaliacao] = useState<AvaliacaoData>(createEmptyAvaliacaoData(0));

  // Estado para o formulário de adicionar Outro Acto
  const [novoOutroActo, setNovoOutroActo] = useState<OutroActo>({ inscricao: '', codigo: '', trab: 0 });

  // State: Lista de dias preenchidos
  const [diasPreenchidos, setDiasPreenchidos] = useState<Set<number>>(new Set());
  const [todosDias, setTodosDias] = useState<DiaData[]>([]);

  // State: Meses guardados
  const [mesesGuardados, setMesesGuardados] = useState<{ mes: number; ano: number; nomeMedico: string }[]>([]);

  // State: UI
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [loading, setLoading] = useState(true);

  // ============================================================
  // App Mode
  // ============================================================
  const [appMode, setAppMode] = useState<'menu' | 'obmc' | 'especialista'>('menu');

  // GARANTIR: sempre que o utilizador faz login (currentUser muda de null para um valor),
  // o appMode deve ser 'menu' para mostrar o Menu Principal
  useEffect(() => {
    if (currentUser) {
      setAppMode('menu');
    }
  }, [currentUser]);

  // ============================================================
  // Especialista State (NOVA UI - MAPA Especialidade)
  // ============================================================
  const espFileInputRef = useRef<HTMLInputElement>(null);
  const [espMedico, setEspMedico] = useState('');
  const [espMesNome, setEspMesNome] = useState('');
  const [espNTrabalhador, setEspNTrabalhador] = useState('');
  const [espNContrato, setEspNContrato] = useState('');
  const [espNOrdem, setEspNOrdem] = useState('');
  const [espEspecialidade, setEspEspecialidade] = useState('');
  const [espCategoria, setEspCategoria] = useState('');

  const createEspEmptyRow = useCallback((): PatientRow => ({
    id: crypto.randomUUID(),
    data: '', nome: '', nInsc: '', empresa: '',
    actos: '', actosDesc: '', grupo: '', local: '',
    k: '', diagnostico: '', codDiag: '', obs: '',
  }), []);

  const [espRows, setEspRows] = useState<PatientRow[]>(() => {
    const initial: PatientRow[] = [];
    for (let i = 0; i < 8; i++) initial.push({
      id: crypto.randomUUID(),
      data: '', nome: '', nInsc: '', empresa: '',
      actos: '', actosDesc: '', grupo: '', local: '',
      k: '', diagnostico: '', codDiag: '', obs: '',
    });
    return initial;
  });

  const [espLocalActos, setEspLocalActos] = useState<string[]>([]);
  const [espCustomLocais, setEspCustomLocais] = useState<LocalItem[]>([]);
  const [espNewLocalName, setEspNewLocalName] = useState('');
  const [espShowNewLocal, setEspShowNewLocal] = useState(false);
  const [espCustomActos, setEspCustomActos] = useState<ActoItem[]>([]);
  const [espNewActoCodigo, setEspNewActoCodigo] = useState('');
  const [espNewActoNome, setEspNewActoNome] = useState('');
  const [espNewActoGrupo, setEspNewActoGrupo] = useState('');
  const [espNewActoLocal, setEspNewActoLocal] = useState('');
  const [espShowNewActo, setEspShowNewActo] = useState(false);
  const [espDiaSelecionado, setEspDiaSelecionado] = useState(new Date().getDate());
  const [espMesNum, setEspMesNum] = useState(new Date().getMonth() + 1);
  const [espAno, setEspAno] = useState(new Date().getFullYear());
  const [espMapasGuardados, setEspMapasGuardados] = useState<{mes: number; ano: number; label: string}[]>([]);
  const [espTotalConsultas, setEspTotalConsultas] = useState('');
  const [espOutros, setEspOutros] = useState('');
  const [espAssinatura, setEspAssinatura] = useState('');
  const [espDataAssinatura, setEspDataAssinatura] = useState('');
  const [espGenerating, setEspGenerating] = useState(false);
  const [espExtracting, setEspExtracting] = useState(false);
  const [espPdfFileName, setEspPdfFileName] = useState('');
  const [espActosList, setEspActosList] = useState<ActoItem[]>([]);
  const [espActosLoading, setEspActosLoading] = useState(true);
  const [espUnknownActs, setEspUnknownActs] = useState<UnknownAct[]>([]);
  const [espShowUnknownPanel, setEspShowUnknownPanel] = useState(false);

  const updateEspRow = useCallback((id: string, field: keyof PatientRow, value: string) => {
    setEspRows(prev => prev.map(r => (r.id === id ? { ...r, [field]: value } : r)));
  }, []);

  const handleEspActoSelect = useCallback((id: string, code: string, desc: string, grupo: string, local: string, unidade: string | null) => {
    setEspRows(prev => prev.map(r => {
      if (r.id !== id) return r;
      return { ...r, actos: code, actosDesc: desc, grupo: grupo, local: local || r.local, obs: unidade || r.obs };
    }));
  }, []);

  const addEspRow = useCallback(() => {
    setEspRows(prev => [...prev, createEspEmptyRow()]);
  }, [createEspEmptyRow]);

  const removeEspRow = useCallback((id: string) => {
    setEspRows(prev => {
      if (prev.length <= 1) return prev;
      return prev.filter(r => r.id !== id);
    });
  }, []);

  const toggleEspLocal = useCallback((value: string) => {
    setEspLocalActos(prev =>
      prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]
    );
  }, []);

  const resetEspForm = useCallback(() => {
    setEspMedico(''); setEspMesNome(''); setEspNTrabalhador('');
    setEspNContrato(''); setEspNOrdem(''); setEspEspecialidade('');
    setEspCategoria(''); setEspRows(Array.from({ length: 8 }, () => createEspEmptyRow()));
    setEspLocalActos([]); setEspTotalConsultas(''); setEspOutros('');
    setEspAssinatura(''); setEspDataAssinatura(''); setEspPdfFileName('');
    setEspUnknownActs([]); setEspShowUnknownPanel(false);
    setEspDiaSelecionado(new Date().getDate());
    if (espFileInputRef.current) espFileInputRef.current.value = '';
    toast({ title: 'Formulário limpo', description: 'Todos os campos foram redefinidos.' });
  }, [toast, createEspEmptyRow]);

  const handleEspPdfUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEspExtracting(true);
    setEspPdfFileName(file.name);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/extract-pdf', { method: 'POST', body: formData });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'Erro na extração'); }
      const { data } = await res.json();
      if (data.medico) setEspMedico(data.medico);
      if (data.mes) setEspMesNome(data.mes);
      if (data.totalConsultas) setEspTotalConsultas(data.totalConsultas);
      const pacientes: PatientRow[] = (data.pacientes || []).map((p: any) => ({
        id: crypto.randomUUID(), data: p.data || '', nome: p.nome || '',
        nInsc: p.n_insc || '', empresa: p.empresa || '', actos: p.acto_codigo || '',
        actosDesc: p.acto || '', grupo: p.grupo || '', local: p.local || '', k: p.k || '1',
        diagnostico: p.diagnostico || '', codDiag: p.codDiag || '', obs: p.obs || '',
      }));
      setEspRows(pacientes.length > 0 ? pacientes : Array.from({ length: 8 }, () => createEspEmptyRow()));
      // Auto-detect locais from PDF
      if (data.locaisUsados && data.locaisUsados.length > 0) {
        setEspLocalActos(data.locaisUsados);
      }
      // Set mes/ano from PDF
      if (data.mesNum) setEspMesNum(data.mesNum);
      if (data.ano) setEspAno(data.ano);
      if (data.desconhecidos && data.desconhecidos.length > 0) {
        setEspUnknownActs(data.desconhecidos.map((u: any) => ({
          acto_desc: u.acto_desc || '', acto_raw: u.acto_raw || '',
          suggested_code: '', suggested_nome: u.acto_desc || '',
        })));
        setEspShowUnknownPanel(true);
      }
      const known = (data.pacientes || []).filter((p: any) => p.acto_codigo).length;
      const unknown = (data.pacientes || []).length - known;
      toast({ title: 'PDF importado com sucesso!', description: `${pacientes.length} registos extraídos — ${known} com código, ${unknown} sem código` });
    } catch (err: any) {
      toast({ title: 'Erro ao importar PDF', description: err.message || 'Não foi possível extrair os dados do ficheiro.', variant: 'destructive' });
      setEspPdfFileName('');
    } finally {
      setEspExtracting(false);
    }
  }, [toast, createEspEmptyRow]);

  const handleEspGenerateDocx = useCallback(async () => {
    setEspGenerating(true);
    try {
      const payload = {
        medico: espMedico, mes: espMesNome, nTrabalhador: espNTrabalhador,
        nContrato: espNContrato, nOrdem: espNOrdem, especialidade: espEspecialidade,
        categoria: espCategoria,
        pacientes: espRows.map(r => ({
          data: r.data, nome: r.nome, nInsc: r.nInsc, n_insc: r.nInsc,
          empresa: r.empresa, actos: r.actos, acto_codigo: r.actos,
          acto: r.actosDesc, grupo: r.grupo, local: r.local, k: r.k,
          diagnostico: r.diagnostico, codDiag: r.codDiag, obs: r.obs,
        })),
        localActos: espLocalActos, totalConsultas: espTotalConsultas,
        outros: espOutros, assinatura: espAssinatura, dataAssinatura: espDataAssinatura,
        customActos: espCustomActos.reduce((acc: Record<string, any>, a) => {
          acc[a.codigo] = { nome: a.nome, grupo: a.grupo, local: a.local };
          return acc;
        }, {}),
      };
      const res = await fetch('/api/generate-docx', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      if (!res.ok) { const err = await res.text(); throw new Error(err); }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `MAPA_${espMedico || 'preenchido'}_${espMesNome || 'mes'}.docx`;
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      toast({ title: 'Documento gerado com sucesso!', description: 'O ficheiro DOCX foi descarregado.' });
    } catch (e: any) {
      toast({ title: 'Erro ao gerar documento', description: e.message || 'Ocorreu um erro inesperado.', variant: 'destructive' });
    } finally {
      setEspGenerating(false);
    }
  }, [espMedico, espMesNome, espNTrabalhador, espNContrato, espNOrdem, espEspecialidade, espCategoria, espRows, espLocalActos, espTotalConsultas, espOutros, espAssinatura, espDataAssinatura, toast]);

  const espFilledCount = espRows.filter(r => r.nome || r.actos).length;
  const espGroupStats = useMemo(() => {
    const stats: Record<string, number> = {};
    for (const r of espRows) { if (r.actos && r.grupo) { stats[r.grupo] = (stats[r.grupo] || 0) + 1; } }
    return stats;
  }, [espRows]);

  // All locais (default + custom)
  const espAllLocais = useMemo(() => [...LOCAL_OPTIONS_DEFAULT, ...espCustomLocais], [espCustomLocais]);

  // All actos (from API + custom)
  const espAllActos = useMemo(() => [...espActosList, ...espCustomActos], [espActosList, espCustomActos]);

  // Dias com atos preenchidos
  const espDiasPreenchidos = useMemo(() => {
    const dias = new Set<number>();
    for (const r of espRows) {
      if (r.data && r.actos) {
        try {
          const parts = r.data.split('-');
          if (parts.length === 3) dias.add(parseInt(parts[2], 10));
        } catch {}
      }
    }
    return dias;
  }, [espRows]);

  // Rows filtradas pelo dia selecionado
  const espRowsForSelectedDia = useMemo(() => {
    if (espDiaSelecionado === 0) return espRows; // 0 = todos
    return espRows.filter(r => {
      if (!r.data || !r.actos) return false;
      try {
        const parts = r.data.split('-');
        return parts.length === 3 && parseInt(parts[2], 10) === espDiaSelecionado;
      } catch { return false; }
    });
  }, [espRows, espDiaSelecionado]);

  const espDiasNoMes = useMemo(() => new Date(espAno, espMesNum, 0).getDate(), [espMesNum, espAno]);

  const MESES_NOMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  // Load actos list on mount — try static JSON first, fallback to API
  useEffect(() => {
    fetch('/actos.json')
      .then(res => res.json())
      .then(data => { if (data.actos) setEspActosList(data.actos); })
      .catch(() => {
        // Fallback to API route (for standalone server mode)
        fetch('/api/actos')
          .then(res => res.json())
          .then(data => { if (data.actos) setEspActosList(data.actos); })
          .catch(() => {});
      })
      .finally(() => setEspActosLoading(false));
  }, []);

  // Carregar dados quando o mês/ano muda
  const carregarDados = useCallback(async () => {
    if (!currentUser?.id) return;
    setLoading(true);
    try {
      const info = await getMedicoInfo(currentUser.id!, mes, ano);
      if (info) {
        setMedicoInfo(info);
        const allDias = await getAllDiaData(info.id!);
        setTodosDias(allDias);
        setDiasPreenchidos(new Set(allDias.map(d => d.dia)));

        const aval = await getAvaliacaoData(info.id!);
        if (aval) setAvaliacao(aval);
        else setAvaliacao(createEmptyAvaliacaoData(info.id!));

        // Carregar dados do dia selecionado
        const diaAtual = await getDiaData(info.id!, diaSelecionado);
        if (diaAtual) {
          // Compatibilidade: garantir que outrosActos existe como array
          if (!diaAtual.outrosActos) {
            (diaAtual as any).outrosActos = [];
          }
          setDiaData(diaAtual);
          setNovoOutroActo({ inscricao: '', codigo: '', trab: 0 });
        } else {
          setDiaData(createEmptyDiaData(info.id!, mes, ano, diaSelecionado));
          setNovoOutroActo({ inscricao: '', codigo: '', trab: 0 });
        }
      } else {
        const emptyInfo = createEmptyMedicoInfo(currentUser.id!, mes, ano);
        emptyInfo.nomeMedico = currentUser.nomeMedico;
        setMedicoInfo(emptyInfo);
        setTodosDias([]);
        setDiasPreenchidos(new Set());
        setAvaliacao(createEmptyAvaliacaoData(0));
        setDiaData(createEmptyDiaData(0, mes, ano, diaSelecionado));
        setNovoOutroActo({ inscricao: '', codigo: '', trab: 0 });
      }
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setLoading(false);
    }
  }, [mes, ano, diaSelecionado, currentUser?.id]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  // Carregar lista de meses guardados
  useEffect(() => {
    if (currentUser?.id) {
      getMesesGuardados(currentUser.id!).then(setMesesGuardados);
    }
  }, [mes, ano, currentUser?.id]);

  // ============================================================
  // Auth Loading Screen
  // ============================================================
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-teal-50">
        <div className="flex flex-col items-center gap-3">
          <img src="/logo.png" alt="Legado" className="h-24 w-24 rounded-2xl shadow-lg animate-pulse" />
          <p className="text-emerald-700 font-medium">A carregar...</p>
        </div>
      </div>
    );
  }

  // ============================================================
  // Login / Register Screen
  // ============================================================
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-100 via-emerald-50 to-teal-100 p-4">
        <Card className="w-full max-w-md border-emerald-200 shadow-xl bg-white/95 backdrop-blur">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-2xl shadow-lg overflow-hidden ring-2 ring-emerald-200">
              <img src="/logo.png" alt="Legado" className="h-full w-full object-cover" />
            </div>
            <CardTitle className="text-2xl font-bold text-emerald-800">Legado</CardTitle>
            <CardDescription className="text-emerald-600">Resumo Mensal Médicos</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={authTab} onValueChange={(v) => { setAuthTab(v as 'login' | 'register'); setAuthError(''); }} className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-emerald-50 mb-4">
                <TabsTrigger value="login" className="text-sm">Entrar</TabsTrigger>
                <TabsTrigger value="register" className="text-sm">Criar Conta</TabsTrigger>
              </TabsList>

              {/* Login Tab */}
              <TabsContent value="login" className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="login-username" className="text-sm font-medium text-gray-700">Nome de Utilizador</Label>
                  <Input
                    id="login-username"
                    type="text"
                    value={loginUsername}
                    onChange={e => setLoginUsername(e.target.value)}
                    placeholder="nome.utilizador"
                    onKeyDown={e => { if (e.key === 'Enter') handleLogin(); }}
                    className="h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="login-password" className="text-sm font-medium text-gray-700">Password (6 dígitos)</Label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      maxLength={6}
                      onKeyDown={e => { if (e.key === 'Enter') handleLogin(); }}
                      className="h-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                {authError && authTab === 'login' && (
                  <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    {authError}
                  </div>
                )}
                <Button
                  onClick={handleLogin}
                  disabled={authSubmitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-10 gap-2"
                >
                  <Shield className="h-4 w-4" />
                  {authSubmitting ? 'A entrar...' : 'Entrar'}
                </Button>
              </TabsContent>

              {/* Register Tab */}
              <TabsContent value="register" className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="register-nome" className="text-sm font-medium text-gray-700">Nome Completo</Label>
                  <Input
                    id="register-nome"
                    type="text"
                    value={registerNome}
                    onChange={e => setRegisterNome(e.target.value)}
                    placeholder="Dr. / Dra. Nome Completo"
                    onKeyDown={e => { if (e.key === 'Enter') handleRegister(); }}
                    className="h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="register-username" className="text-sm font-medium text-gray-700">Nome de Utilizador</Label>
                  <Input
                    id="register-username"
                    type="text"
                    value={registerUsername}
                    onChange={e => setRegisterUsername(e.target.value)}
                    placeholder="nome.utilizador"
                    onKeyDown={e => { if (e.key === 'Enter') handleRegister(); }}
                    className="h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="register-password" className="text-sm font-medium text-gray-700">Password (6 dígitos)</Label>
                  <div className="relative">
                    <Input
                      id="register-password"
                      type={showRegisterPassword ? 'text' : 'password'}
                      value={registerPassword}
                      onChange={e => setRegisterPassword(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      maxLength={6}
                      onKeyDown={e => { if (e.key === 'Enter') handleRegister(); }}
                      className="h-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showRegisterPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="register-confirm" className="text-sm font-medium text-gray-700">Confirmar Password</Label>
                  <div className="relative">
                    <Input
                      id="register-confirm"
                      type={showRegisterConfirmPassword ? 'text' : 'password'}
                      value={registerConfirmPassword}
                      onChange={e => setRegisterConfirmPassword(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      maxLength={6}
                      onKeyDown={e => { if (e.key === 'Enter') handleRegister(); }}
                      className="h-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegisterConfirmPassword(!showRegisterConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showRegisterConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                {authError && authTab === 'register' && (
                  <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    {authError}
                  </div>
                )}
                <Button
                  onClick={handleRegister}
                  disabled={authSubmitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-10 gap-2"
                >
                  <Shield className="h-4 w-4" />
                  {authSubmitting ? 'A criar conta...' : 'Criar Conta'}
                </Button>
              </TabsContent>
            </Tabs>
          </CardContent>
          <div className="text-center pb-6 px-6">
            <p className="text-xs text-emerald-500">&copy; {new Date().getFullYear()} 3 Kambas &mdash; Criado e Desenvolvido por Oliveira Baltazar, MD</p>
          </div>
        </Card>
      </div>
    );
  }

  // ============================================================
  // Menu Principal (pós-login)
  // ============================================================
  if (appMode === 'menu') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
        {/* Header do Menu */}
        <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-lg shadow-sm">
          <div className="mx-auto max-w-4xl px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img src="/logo-endiama.png" alt="ENDIAMA" className="h-10 w-auto" />
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 text-sm text-emerald-700 mr-1">
                  <User className="h-3.5 w-3.5" />
                  <span className="font-medium max-w-[140px] truncate">{currentUser.nomeMedico}</span>
                </div>
                <Button
                  onClick={handleLogout}
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Sair</span>
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Conteúdo do Menu */}
        <div className="mx-auto max-w-2xl px-4 py-12">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold text-emerald-800 mb-2">Menu Principal</h1>
            <p className="text-emerald-600">Selecione o tipo de mapa que pretende preencher</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* MAPA INTERNO */}
            <button
              onClick={() => setAppMode('obmc')}
              className="group relative flex flex-col items-center justify-center rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-8 shadow-lg hover:shadow-xl hover:border-emerald-400 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
            >
              <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-2xl shadow-lg group-hover:shadow-xl transition-shadow overflow-hidden ring-2 ring-emerald-200">
                <img src="/logo.png" alt="Legado" className="h-full w-full object-cover" />
              </div>
              <h2 className="text-xl font-bold text-emerald-800 mb-2">Mapa Interno</h2>
              <p className="text-sm text-emerald-600 text-center leading-relaxed">
                Resumo Mensal de Actividades — registo diário de consultas, observação, enfermaria, turnos e avaliação
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 group-hover:text-emerald-800">
                <FileSpreadsheet className="h-4 w-4" />
                Legado
              </div>
            </button>

            {/* MAPA ESPECIALIDADE */}
            <button
              onClick={() => setAppMode('especialista')}
              className="group relative flex flex-col items-center justify-center rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 p-8 shadow-lg hover:shadow-xl hover:border-blue-400 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
            >
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg group-hover:shadow-xl transition-shadow">
                <Activity className="h-10 w-10 text-white" />
              </div>
              <h2 className="text-xl font-bold text-blue-800 mb-2">Mapa Especialidade</h2>
              <p className="text-sm text-blue-600 text-center leading-relaxed">
                Mapa de Actividades do Especialista — enfermaria, urgência, interconsultas, MCDTs e procedimentos
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 group-hover:text-blue-800">
                <ClipboardList className="h-4 w-4" />
                Especialista
              </div>
            </button>
          </div>

          {/* Secção de Backup / Restauro */}
          <div className="mt-10 border-t border-emerald-200 pt-8">
            <div className="text-center mb-6">
              <h2 className="text-lg font-semibold text-gray-700 mb-1">Base de Dados</h2>
              <p className="text-sm text-gray-500">Guarde o seu backup ou restaure dados de um ficheiro</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md mx-auto">
              {/* Exportar Backup */}
              <button
                onClick={async () => {
                  try {
                    const backup = await exportDatabase();
                    const json = JSON.stringify(backup, null, 2);
                    const blob = new Blob([json], { type: 'application/json' });
                    const date = new Date().toISOString().slice(0, 10);
                    downloadBlob(blob, `Medico_Interno_Backup_${date}.json`);
                    toast({ title: 'Backup exportado', description: `Ficheiro guardado com ${backup.data.medicoInfo.length + backup.data.especialistaInfo.length} mês(es) de dados.` });
                  } catch (err: any) {
                    toast({ title: 'Erro ao exportar', description: err.message || 'Não foi possível exportar o backup.', variant: 'destructive' });
                  }
                }}
                className="group flex flex-col items-center justify-center rounded-xl border-2 border-gray-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-emerald-400 transition-all duration-200 hover:scale-[1.01] active:scale-[0.98]"
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 group-hover:bg-emerald-200 transition-colors">
                  <Database className="h-6 w-6 text-emerald-600" />
                </div>
                <span className="text-sm font-semibold text-gray-700">Exportar Backup</span>
                <span className="text-xs text-gray-400 mt-1">Guardar dados em ficheiro JSON</span>
              </button>

              {/* Importar Backup */}
              <button
                onClick={() => {
                  const input = document.createElement('input');
                  input.type = 'file';
                  input.accept = '.json';
                  input.onchange = async (e: Event) => {
                    const file = (e.target as HTMLInputElement).files?.[0];
                    if (!file) return;
                    try {
                      const text = await file.text();
                      const backup = JSON.parse(text);
                      
                      // Confirmação antes de importar
                      if (!confirm('ATENÇÃO: Ao restaurar este backup, todos os dados actuais serão substituídos. Deseja continuar?')) {
                        return;
                      }
                      
                      const result = await importDatabase(backup);
                      if (result.success) {
                        toast({ 
                          title: 'Backup restaurado', 
                          description: `Dados importados com sucesso. ${result.imported?.users || 0} utilizador(es), ${result.imported?.medicoInfo || 0} mês(es) Mapa Interno, ${result.imported?.especialistaInfo || 0} mês(es) Especialista.` 
                        });
                        // Fazer logout para forçar re-login com os novos dados
                        handleLogout();
                      } else {
                        toast({ title: 'Erro ao importar', description: result.error || 'Ficheiro inválido.', variant: 'destructive' });
                      }
                    } catch (err: any) {
                      toast({ title: 'Erro ao importar', description: 'Ficheiro de backup inválido ou corrompido.', variant: 'destructive' });
                    }
                  };
                  input.click();
                }}
                className="group flex flex-col items-center justify-center rounded-xl border-2 border-gray-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-blue-400 transition-all duration-200 hover:scale-[1.01] active:scale-[0.98]"
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 group-hover:bg-blue-200 transition-colors">
                  <Upload className="h-6 w-6 text-blue-600" />
                </div>
                <span className="text-sm font-semibold text-gray-700">Restaurar Backup</span>
                <span className="text-xs text-gray-400 mt-1">Importar dados de ficheiro JSON</span>
              </button>
            </div>
          </div>

          {/* Copyright */}
          <div className="text-center mt-10 pb-4">
            <p className="text-xs text-gray-400">&copy; {new Date().getFullYear()} 3 Kambas &mdash; Criado e Desenvolvido por Oliveira Baltazar, MD</p>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // Main App (Authenticated)
  // ============================================================

  // Navegar mês
  const navegarMes = (direcao: number) => {
    let novoMes = mes + direcao;
    let novoAno = ano;
    if (novoMes < 1) { novoMes = 12; novoAno--; }
    if (novoMes > 12) { novoMes = 1; novoAno++; }
    setMes(novoMes);
    setAno(novoAno);
    setDiaSelecionado(1);
  };

  // Guardar informações do médico
  const handleSaveMedicoInfo = async () => {
    setSaving(true);
    try {
      const id = await saveMedicoInfo(medicoInfo);
      setMedicoInfo(prev => ({ ...prev, id }));
      toast({
        title: 'Informações guardadas',
        description: 'Os dados do médico foram guardados com sucesso.',
      });
      await carregarDados();
    } catch (err) {
      toast({
        title: 'Erro ao guardar',
        description: 'Não foi possível guardar os dados.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  // Guardar dados do dia
  const handleSaveDia = async () => {
    setSaving(true);
    try {
      const infoId = medicoInfo.id || (await saveMedicoInfo(medicoInfo));
      if (!medicoInfo.id) {
        setMedicoInfo(prev => ({ ...prev, id: infoId }));
      }
      const diaToSave = { ...diaData, medicoInfoId: infoId };
      await saveDiaData(diaToSave);
      toast({
        title: `Dia ${diaSelecionado} guardado`,
        description: 'Os dados do dia foram guardados com sucesso.',
      });
      await carregarDados();
    } catch (err) {
      toast({
        title: 'Erro ao guardar',
        description: 'Não foi possível guardar os dados do dia.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  // Guardar avaliação
  const handleSaveAvaliacao = async () => {
    setSaving(true);
    try {
      const infoId = medicoInfo.id || (await saveMedicoInfo(medicoInfo));
      if (!medicoInfo.id) {
        setMedicoInfo(prev => ({ ...prev, id: infoId }));
      }
      await saveAvaliacaoData({ ...avaliacao, medicoInfoId: infoId });
      toast({
        title: 'Avaliação guardada',
        description: 'Os dados de avaliação foram guardados com sucesso.',
      });
    } catch (err) {
      toast({
        title: 'Erro ao guardar',
        description: 'Não foi possível guardar a avaliação.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  // Exportar para Excel
  const handleExport = async () => {
    if (!medicoInfo.nomeMedico.trim()) {
      toast({
        title: 'Nome do médico obrigatório',
        description: 'Preencha o nome do médico antes de exportar.',
        variant: 'destructive',
      });
      return;
    }
    setExporting(true);
    try {
      const currentInfo = medicoInfo.id ? medicoInfo : { ...(await saveMedicoInfo(medicoInfo).then(id => ({ ...medicoInfo, id }))) };
      const allDias = await getAllDiaData(currentInfo.id!);
      const aval = await getAvaliacaoData(currentInfo.id!);
      const blob = await exportToExcel(currentInfo, allDias, aval || undefined);
      const fileName = generateFileName(currentInfo);
      downloadBlob(blob, fileName);
      toast({
        title: 'Ficheiro exportado',
        description: `${fileName} foi descarregado com sucesso.`,
      });
    } catch (err: any) {
      toast({
        title: 'Erro na exportação',
        description: err.message || 'Não foi possível exportar o ficheiro.',
        variant: 'destructive',
      });
    } finally {
      setExporting(false);
    }
  };

  // Eliminar dados do mês
  const handleDeleteMes = async () => {
    try {
      await deleteMesData(currentUser.id!, mes, ano);
      toast({
        title: 'Dados eliminados',
        description: `Os dados de ${MESES_PT[mes - 1]} ${ano} foram eliminados.`,
      });
      await carregarDados();
      getMesesGuardados(currentUser.id!).then(setMesesGuardados);
    } catch (err) {
      toast({
        title: 'Erro ao eliminar',
        description: 'Não foi possível eliminar os dados.',
        variant: 'destructive',
      });
    }
  };

  // Atualizar campo do dia
  const updateDiaField = (field: keyof DiaData, value: number | string) => {
    setDiaData(prev => ({ ...prev, [field]: value }));
  };

  // Atualizar campo de avaliação
  const updateAvaliacaoField = (field: keyof AvaliacaoData, value: number | string) => {
    setAvaliacao(prev => ({ ...prev, [field]: value }));
  };

  // Adicionar um novo Outro Acto à lista
  const handleAdicionarOutroActo = () => {
    const inscricao = novoOutroActo.inscricao.trim();
    const codigo = novoOutroActo.codigo.trim();
    if (!inscricao && !codigo) return; // precisa de pelo menos um campo preenchido
    setDiaData(prev => ({
      ...prev,
      outrosActos: [...prev.outrosActos, { inscricao, codigo, trab: novoOutroActo.trab }],
    }));
    setNovoOutroActo({ inscricao: '', codigo: '', trab: 0 }); // limpar campos
  };

  const diasNoMes = getDiasNoMes(mes, ano);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      {/* Header for both OBMC and Especialista modes */}
      <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-lg shadow-sm">
        <div className="mx-auto max-w-4xl px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {appMode === 'obmc' ? (
                <img src="/logo.png" alt="Legado" className="h-9 w-9 rounded-md shadow-sm" />
              ) : (
                <Activity className="h-6 w-6 text-blue-600" />
              )}
              <div>
                <h1 className={`text-lg font-bold leading-tight ${appMode === 'obmc' ? 'text-emerald-800' : 'text-blue-800'}`}>
                  {appMode === 'obmc' ? 'Mapa Interno' : 'Mapa Especialidade'}
                </h1>
                <p className={`text-xs leading-tight ${appMode === 'obmc' ? 'text-emerald-600' : 'text-blue-600'}`}>
                  {appMode === 'obmc' ? 'Resumo Mensal Médicos' : 'MAPA MODELO — Importe PDF ou preencha manualmente'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={() => setAppMode('menu')} variant="outline" size="sm"
                className={`gap-1.5 ${appMode === 'obmc' ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50' : 'border-blue-200 text-blue-700 hover:bg-blue-50'}`}
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Menu</span>
              </Button>
              <div className="hidden sm:flex items-center gap-1.5 text-sm text-emerald-700 mr-1">
                <User className="h-3.5 w-3.5" />
                <span className="font-medium max-w-[120px] truncate">{currentUser.nomeMedico}</span>
              </div>
              {appMode === 'obmc' && mesesGuardados.length > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {mesesGuardados.length} mês{mesesGuardados.length > 1 ? 'es' : ''} guardado{mesesGuardados.length > 1 ? 's' : ''}
                </Badge>
              )}
              {appMode === 'obmc' ? (
                <Button onClick={handleExport} disabled={exporting} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5" size="sm">
                  <Download className="h-4 w-4" />
                  {exporting ? 'A exportar...' : 'Exportar'}
                </Button>
              ) : (
                <>
                  <Button variant="outline" size="sm" onClick={resetEspForm} className="gap-1.5 border-blue-200 text-blue-700 hover:bg-blue-50">
                    <RotateCcw className="h-4 w-4" />
                    <span className="hidden sm:inline">Limpar</span>
                  </Button>
                  <Button onClick={handleEspGenerateDocx} disabled={espGenerating}
                    className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5" size="sm"
                  >
                    {espGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                    <span className="hidden sm:inline">{espGenerating ? 'A gerar...' : 'Gerar DOCX'}</span>
                  </Button>
                </>
              )}
              <Button onClick={handleLogout} variant="outline" size="sm"
                className="gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sair</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/* ESPECIALISTA MODE - NOVA UI (MAPA Especialidade) */}
      {/* ============================================================ */}
      {appMode === 'especialista' && (
        <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
          {/* PDF Import Section */}
          <Card className="border-dashed border-2 border-blue-200 hover:border-blue-300 transition-colors">
            <CardContent className="py-6">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="flex-1 text-center sm:text-left">
                  <h2 className="text-sm font-semibold text-slate-700 flex items-center justify-center sm:justify-start gap-2">
                    <FileUp className="h-4 w-4 text-blue-600" />
                    Importar dados de PDF
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Carregue um PDF &quot;Listagem de Actividade de Médicos&quot; para preencher automaticamente
                  </p>
                  {espPdfFileName && (
                    <p className="text-xs text-blue-600 mt-1 flex items-center gap-1 justify-center sm:justify-start">
                      <FileText className="h-3 w-3" />
                      {espPdfFileName}
                      {espFilledCount > 0 && (<span className="text-slate-400">— {espFilledCount} registos</span>)}
                    </p>
                  )}
                </div>
                <div>
                  <input ref={espFileInputRef} type="file" accept=".pdf" onChange={handleEspPdfUpload} className="hidden" id="pdf-upload-esp" />
                  <Button variant="outline" size="sm" onClick={() => espFileInputRef.current?.click()} disabled={espExtracting} className="gap-2">
                    {espExtracting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
                    {espExtracting ? 'A extrair...' : 'Carregar PDF'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Unknown Acts Panel */}
          {espShowUnknownPanel && espUnknownActs.length > 0 && (
            <Card className="border-amber-300 bg-amber-50">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2 text-amber-800">
                    <AlertTriangle className="h-4 w-4" />
                    Atos não identificados ({espUnknownActs.length})
                  </CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => setEspShowUnknownPanel(false)} className="h-6 w-6 p-0 text-amber-600">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-xs text-amber-700">Estes atos não foram encontrados na base de códigos. Pode atribuir um código manualmente.</p>
                {espUnknownActs.map((ua, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row gap-2 items-start sm:items-center p-2 bg-white rounded border border-amber-200">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-slate-700 truncate" title={ua.acto_desc}>{ua.acto_desc}</p>
                      <p className="text-[10px] text-slate-400 truncate" title={ua.acto_raw}>{ua.acto_raw}</p>
                    </div>
                    <div className="flex gap-2 items-center shrink-0">
                      <input type="text" className="h-7 w-24 text-xs border border-amber-300 rounded px-1 font-mono" placeholder="XX.XX.XX.XX"
                        value={ua.suggested_code} onChange={e => {
                          const cleaned = e.target.value.replace(/[^0-9.]/g, '');
                          const updated = [...espUnknownActs];
                          updated[idx] = { ...updated[idx], suggested_code: cleaned };
                          setEspUnknownActs(updated);
                        }}
                      />
                      <Button variant="ghost" size="sm" className="h-7 text-blue-600 hover:text-blue-700 p-1"
                        title="Aplicar a todas as ocorrências deste ato"
                        onClick={() => {
                          const code = espUnknownActs[idx].suggested_code;
                          if (!code) return;
                          const matchActo = espActosList.find(a => a.codigo === code);
                          const desc = matchActo?.nome || espUnknownActs[idx].suggested_nome;
                          const grupo = matchActo?.grupo || 'outros';
                          const unidade = matchActo?.unidade || null;
                          setEspRows(prev => prev.map(r => {
                            if (r.actos === '' && r.actosDesc === espUnknownActs[idx].acto_desc) {
                              return { ...r, actos: code, actosDesc: desc, grupo, obs: unidade || r.obs };
                            }
                            return r;
                          }));
                          setEspUnknownActs(prev => prev.filter((_, i) => i !== idx));
                          toast({ title: 'Código aplicado', description: `${code} atribuído às ocorrências` });
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Group Stats Bar */}
          {espFilledCount > 0 && Object.keys(espGroupStats).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {Object.entries(espGroupStats).map(([g, count]) => (
                <span key={g} className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${GRUPO_COLORS[g] || GRUPO_COLORS.outros}`}>
                  {GRUPO_SHORT[g] || g}: {count}
                </span>
              ))}
            </div>
          )}

          {/* Seção 1: Identificação + Dia Selector */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-blue-500" />
                Identificação do Médico / Prestador
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nome do Médico / Prestador</Label>
                  <Input placeholder="Nome completo" value={espMedico} onChange={e => setEspMedico(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Mês</Label>
                  <select value={espMesNome} onChange={e => {
                    setEspMesNome(e.target.value);
                    const idx = MESES_NOMES.indexOf(e.target.value);
                    if (idx >= 0) setEspMesNum(idx + 1);
                  }}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="">Selecionar mês...</option>
                    {MESES_NOMES.map(m => (<option key={m} value={m}>{m}</option>))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nº do Trabalhador</Label>
                  <Input placeholder="Número do trabalhador" value={espNTrabalhador} onChange={e => setEspNTrabalhador(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Nº do Contrato</Label>
                  <Input placeholder="Número do contrato" value={espNContrato} onChange={e => setEspNContrato(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nº de Ordem</Label>
                  <Input placeholder="Número da ordem" value={espNOrdem} onChange={e => setEspNOrdem(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Especialidade</Label>
                  <Input placeholder="Especialidade médica" value={espEspecialidade} onChange={e => setEspEspecialidade(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Categoria</Label>
                <RadioGroup value={espCategoria} onValueChange={setEspCategoria} className="flex flex-wrap gap-6">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Efectivo" id="efectivo" />
                    <Label htmlFor="efectivo" className="font-normal cursor-pointer">Efectivo</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Colaborador" id="colaborador" />
                    <Label htmlFor="colaborador" className="font-normal cursor-pointer">Colaborador</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Outro" id="outro-esp" />
                    <Label htmlFor="outro-esp" className="font-normal cursor-pointer">Outro</Label>
                  </div>
                </RadioGroup>
              </div>
            </CardContent>
          </Card>

          {/* Seção 2: Barra de Dias do Mês */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-blue-600" />
                  Dias do Mês — {espMesNome || 'Selecione mês'} {espAno}
                </CardTitle>
                <div className="flex gap-1">
                  <Button variant={espDiaSelecionado === 0 ? 'default' : 'outline'} size="sm" className="h-7 text-xs"
                    onClick={() => setEspDiaSelecionado(0)}>
                    Todos
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1">
                {Array.from({ length: espDiasNoMes }, (_, i) => i + 1).map(dia => {
                  const hasData = espDiasPreenchidos.has(dia);
                  const isSel = espDiaSelecionado === dia;
                  return (
                    <button key={dia}
                      onClick={() => setEspDiaSelecionado(dia)}
                      className={`h-8 w-8 rounded text-xs font-medium transition-all relative
                        ${isSel ? 'bg-blue-600 text-white shadow-md' : hasData ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}
                      `}
                    >
                      {dia}
                      {hasData && !isSel && <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 bg-blue-500 rounded-full" />}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Seção 3: Tabela de Pacientes */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-blue-500" />
                    Cuidados Prestados aos Doentes/Pacientes
                  </CardTitle>
                  {espFilledCount > 0 && (
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                      {espFilledCount} reg.
                    </span>
                  )}
                </div>
                <Button variant="outline" size="sm" onClick={addEspRow} className="gap-1">
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Adicionar Linha</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-lg border max-h-[500px] overflow-y-auto">
                <Table>
                  <TableHeader className="sticky top-0 z-10">
                    <TableRow className="bg-slate-50">
                      <TableHead className="w-24 text-xs font-semibold">DATA</TableHead>
                      <TableHead className="min-w-[180px] text-xs font-semibold">NOME DO DOENTE</TableHead>
                      <TableHead className="w-20 text-xs font-semibold">Nº INSC.</TableHead>
                      <TableHead className="w-28 text-xs font-semibold">EMPRESA</TableHead>
                      <TableHead className="min-w-[110px] text-xs font-semibold">ACTOS (código)</TableHead>
                      <TableHead className="w-24 text-xs font-semibold">LOCAL</TableHead>
                      <TableHead className="w-12 text-xs font-semibold">K</TableHead>
                      <TableHead className="min-w-[120px] text-xs font-semibold">DIAGNÓSTICO</TableHead>
                      <TableHead className="w-24 text-xs font-semibold">COD. DIAG.</TableHead>
                      <TableHead className="w-24 text-xs font-semibold">Obs</TableHead>
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {espRowsForSelectedDia.map((row) => (
                      <TableRow key={row.id} className="group">
                        <TableCell className="p-1">
                          <Input type="date" className="h-8 text-xs border-0 shadow-none focus-visible:ring-0 px-1" value={row.data} onChange={e => updateEspRow(row.id, 'data', e.target.value)} />
                        </TableCell>
                        <TableCell className="p-1">
                          <Input className="h-8 text-xs border-0 shadow-none focus-visible:ring-0 px-1" placeholder="Nome do paciente" value={row.nome} onChange={e => updateEspRow(row.id, 'nome', e.target.value)} />
                        </TableCell>
                        <TableCell className="p-1">
                          <Input className="h-8 text-xs border-0 shadow-none focus-visible:ring-0 px-1" placeholder="Nº" value={row.nInsc} onChange={e => updateEspRow(row.id, 'nInsc', e.target.value)} />
                        </TableCell>
                        <TableCell className="p-1">
                          <Input className="h-8 text-xs border-0 shadow-none focus-visible:ring-0 px-1" placeholder="Empresa" value={row.empresa} onChange={e => updateEspRow(row.id, 'empresa', e.target.value)} />
                        </TableCell>
                        <TableCell className="p-1 relative">
                          {espActosLoading ? (
                            <div className="h-8 flex items-center"><Loader2 className="h-3 w-3 animate-spin text-slate-400" /></div>
                          ) : (
                            <ActoCombobox value={row.actos} onChange={(code, desc, grupo, local, unidade) => handleEspActoSelect(row.id, code, desc, grupo, local, unidade)} actosList={espAllActos} />
                          )}
                          {row.grupo && (
                            <div className="absolute -top-0.5 -right-0.5">
                              <span className={`text-[8px] px-1 rounded ${GRUPO_COLORS[row.grupo] || GRUPO_COLORS.outros}`}>
                                {GRUPO_SHORT[row.grupo] || '?'}
                              </span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="p-1">
                          <select className="h-8 text-xs border-0 shadow-none focus-visible:ring-0 px-1 w-full bg-transparent"
                            value={row.local} onChange={e => updateEspRow(row.id, 'local', e.target.value)}>
                            <option value="">—</option>
                            {espAllLocais.map(l => (
                              <option key={l.key} value={l.key}>{l.nome}</option>
                            ))}
                          </select>
                        </TableCell>
                        <TableCell className="p-1">
                          <Input className="h-8 text-xs border-0 shadow-none focus-visible:ring-0 px-1 text-center" placeholder="K" value={row.k} onChange={e => updateEspRow(row.id, 'k', e.target.value)} />
                        </TableCell>
                        <TableCell className="p-1">
                          <Input className="h-8 text-xs border-0 shadow-none focus-visible:ring-0 px-1" placeholder="Diagnóstico" value={row.diagnostico} onChange={e => updateEspRow(row.id, 'diagnostico', e.target.value)} />
                        </TableCell>
                        <TableCell className="p-1">
                          <Input className="h-8 text-xs border-0 shadow-none focus-visible:ring-0 px-1" placeholder="Código" value={row.codDiag} onChange={e => updateEspRow(row.id, 'codDiag', e.target.value)} />
                        </TableCell>
                        <TableCell className="p-1">
                          <Input className="h-8 text-xs border-0 shadow-none focus-visible:ring-0 px-1" placeholder="Obs" value={row.obs} onChange={e => updateEspRow(row.id, 'obs', e.target.value)} title={row.actosDesc || undefined} />
                        </TableCell>
                        <TableCell className="p-1">
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => removeEspRow(row.id)} disabled={espRows.length <= 1}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Seção 3: Totais e Local dos Actos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-blue-500" />
                  Totais
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Total de Consultas</Label>
                  <Input placeholder="Número total de consultas" value={espTotalConsultas} onChange={e => setEspTotalConsultas(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Outros</Label>
                  <Input placeholder="Outros valores" value={espOutros} onChange={e => setEspOutros(e.target.value)} />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-blue-500" />
                    Local dos Actos
                  </CardTitle>
                  <Button variant="outline" size="sm" className="gap-1 text-xs"
                    onClick={() => setEspShowNewLocal(!espShowNewLocal)}>
                    <Plus className="h-3 w-3" />
                    Novo Local
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  {espAllLocais.map(item => (
                    <div key={item.key} className="flex items-center space-x-2">
                      <Checkbox id={`local-${item.key}`} checked={espLocalActos.includes(item.key)} onCheckedChange={() => toggleEspLocal(item.key)} />
                      <Label htmlFor={`local-${item.key}`} className="font-normal cursor-pointer text-sm">{item.nome}</Label>
                    </div>
                  ))}
                </div>
                {espShowNewLocal && (
                  <div className="mt-3 flex gap-2 items-end">
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs">Nome do novo local</Label>
                      <Input className="h-8 text-sm" placeholder="Ex: Bloco Operatório" value={espNewLocalName}
                        onChange={e => setEspNewLocalName(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && espNewLocalName.trim()) {
                            const key = espNewLocalName.trim().toLowerCase().replace(/\s+/g, '_');
                            setEspCustomLocais(prev => [...prev, { key, nome: espNewLocalName.trim() }]);
                            setEspNewLocalName('');
                            setEspShowNewLocal(false);
                            toast({ title: 'Local adicionado', description: `Novo local: ${espNewLocalName.trim()}` });
                          }
                        }}
                      />
                    </div>
                    <Button size="sm" className="h-8" disabled={!espNewLocalName.trim()}
                      onClick={() => {
                        if (!espNewLocalName.trim()) return;
                        const key = espNewLocalName.trim().toLowerCase().replace(/\s+/g, '_');
                        setEspCustomLocais(prev => [...prev, { key, nome: espNewLocalName.trim() }]);
                        setEspNewLocalName('');
                        setEspShowNewLocal(false);
                        toast({ title: 'Local adicionado', description: `Novo local criado com sucesso` });
                      }}>
                      Adicionar
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Seção: Criar Novo Ato */}
          <Card className="border-dashed border-2 border-blue-200">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Plus className="h-4 w-4 text-blue-600" />
                  Adicionar Novo Ato ao Catálogo
                </CardTitle>
                <Button variant="outline" size="sm" className="gap-1 text-xs"
                  onClick={() => setEspShowNewActo(!espShowNewActo)}>
                  {espShowNewActo ? 'Fechar' : 'Novo Ato'}
                </Button>
              </div>
            </CardHeader>
            {espShowNewActo && (
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Código</Label>
                    <Input className="h-8 text-sm font-mono" placeholder="XX.XX.XX.XX" value={espNewActoCodigo}
                      onChange={e => setEspNewActoCodigo(e.target.value.replace(/[^0-9.]/g, ''))} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Nome do Ato</Label>
                    <Input className="h-8 text-sm" placeholder="Descrição do ato" value={espNewActoNome}
                      onChange={e => setEspNewActoNome(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Grupo (Área)</Label>
                    <select className="flex h-8 w-full rounded-md border border-input bg-transparent px-2 py-1 text-sm"
                      value={espNewActoGrupo} onChange={e => setEspNewActoGrupo(e.target.value)}>
                      <option value="">Selecionar...</option>
                      <option value="consulta_externa">Consulta Externa</option>
                      <option value="enfermaria">Enfermaria</option>
                      <option value="urgencia">Urgência</option>
                      <option value="mcdt">Meios Complementares</option>
                      <option value="udic">UDIC</option>
                      <option value="procedimentos">Procedimentos</option>
                      <option value="relatorios">Relatórios</option>
                      <option value="medicina_intensiva">Medicina Intensiva</option>
                      <option value="atividade_externa">Atividade Externa</option>
                      <option value="outros">Outros</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Local</Label>
                    <select className="flex h-8 w-full rounded-md border border-input bg-transparent px-2 py-1 text-sm"
                      value={espNewActoLocal} onChange={e => setEspNewActoLocal(e.target.value)}>
                      <option value="">Selecionar...</option>
                      {espAllLocais.map(l => (
                        <option key={l.key} value={l.key}>{l.nome}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <Button size="sm" className="gap-1"
                  disabled={!espNewActoCodigo || !espNewActoNome || !espNewActoGrupo}
                  onClick={() => {
                    const newActo: ActoItem = {
                      codigo: espNewActoCodigo,
                      nome: espNewActoNome,
                      grupo: espNewActoGrupo,
                      grupo_nome: GRUPO_SHORT[espNewActoGrupo] || espNewActoGrupo.toUpperCase(),
                      subgrupo: null,
                      local: espNewActoLocal || espNewActoGrupo,
                      unidade: null,
                    };
                    setEspCustomActos(prev => [...prev, newActo]);
                    setEspNewActoCodigo('');
                    setEspNewActoNome('');
                    setEspNewActoGrupo('');
                    setEspNewActoLocal('');
                    setEspShowNewActo(false);
                    toast({ title: 'Ato adicionado', description: `${newActo.codigo} — ${newActo.nome}` });
                  }}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Adicionar Ato
                </Button>
              </CardContent>
            )}
          </Card>

          {/* Seção 4: Assinatura */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-blue-500" />
                Assinatura
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nome para Assinatura</Label>
                  <Input placeholder="Nome do signatário" value={espAssinatura} onChange={e => setEspAssinatura(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Data da Assinatura</Label>
                  <Input type="date" value={espDataAssinatura} onChange={e => setEspDataAssinatura(e.target.value)} />
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      )}

      {/* ============================================================ */}
      {/* OBMC MODE */}
      {/* ============================================================ */}
      {appMode === 'obmc' && (
      <>
      {/* Navegação Mês/Ano */}
      <div className="mx-auto max-w-4xl px-4 pt-4">
        <Card className="border-emerald-200 bg-white/90 shadow-sm">
          <CardContent className="py-3 px-4">
            <div className="flex items-center justify-between">
              <Button variant="ghost" size="icon" onClick={() => navegarMes(-1)} className="h-9 w-9">
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-3">
                <CalendarDays className="h-5 w-5 text-emerald-600" />
                <div className="text-center">
                  <span className="text-xl font-bold text-emerald-800">{MESES_PT[mes - 1]}</span>
                  <span className="text-xl font-bold text-emerald-800 ml-2">{ano}</span>
                </div>
                {diasPreenchidos.size > 0 && (
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">
                    {diasPreenchidos.size}/{diasNoMes} dias
                  </Badge>
                )}
              </div>
              <Button variant="ghost" size="icon" onClick={() => navegarMes(1)} className="h-9 w-9">
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Calendário de dias (mini) */}
      <div className="mx-auto max-w-4xl px-4 pt-2">
        <div className="flex flex-wrap gap-1.5 justify-center">
          {Array.from({ length: diasNoMes }, (_, i) => i + 1).map(d => {
            const preenchido = diasPreenchidos.has(d);
            const isToday = d === now.getDate() && mes === now.getMonth() + 1 && ano === now.getFullYear();
            const isSelected = d === diaSelecionado;
            return (
              <button
                key={d}
                onClick={() => setDiaSelecionado(d)}
                className={`
                  h-8 w-8 rounded-full text-xs font-medium transition-all duration-200 flex items-center justify-center
                  ${isSelected ? 'bg-emerald-600 text-white shadow-md scale-110' : ''}
                  ${preenchido && !isSelected ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : ''}
                  ${!preenchido && !isSelected ? 'bg-gray-100 text-gray-500 hover:bg-gray-200' : ''}
                  ${isToday && !isSelected ? 'ring-2 ring-emerald-400 ring-offset-1' : ''}
                `}
              >
                {preenchido ? <CheckCircle2 className="h-4 w-4" /> : d}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo Principal */}
      <main className="mx-auto max-w-4xl px-4 py-4 pb-24">
        <Tabs defaultValue="diario" className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-emerald-50">
            <TabsTrigger value="diario" className="text-xs sm:text-sm gap-1">
              <ClipboardList className="h-3.5 w-3.5 hidden sm:block" />
              Diário
            </TabsTrigger>
            <TabsTrigger value="medico" className="text-xs sm:text-sm gap-1">
              <User className="h-3.5 w-3.5 hidden sm:block" />
              Médico
            </TabsTrigger>
            <TabsTrigger value="avaliacao" className="text-xs sm:text-sm gap-1">
              <FileSpreadsheet className="h-3.5 w-3.5 hidden sm:block" />
              Avaliação
            </TabsTrigger>
            <TabsTrigger value="resumo" className="text-xs sm:text-sm gap-1">
              <CalendarDays className="h-3.5 w-3.5 hidden sm:block" />
              Resumo
            </TabsTrigger>
          </TabsList>

          {/* ============================================ */}
          {/* TAB: Formulário Diário */}
          {/* ============================================ */}
          <TabsContent value="diario" className="mt-4">
            <Card className="border-emerald-200 shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-emerald-800 flex items-center gap-2">
                      Dia {diaSelecionado} de {MESES_PT[mes - 1]}
                    </CardTitle>
                    <CardDescription>Preencha os dados do dia {diaSelecionado}</CardDescription>
                  </div>
                  <Button
                    onClick={handleSaveDia}
                    disabled={saving}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                    size="sm"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'A guardar...' : 'Guardar'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Accordion type="multiple" defaultValue={['consultas', 'observacao', 'trauma', 'enfermaria', 'turnos', 'triagem', 'outros']} className="w-full">
                  {/* N.º De Casos Consultados */}
                  <AccordionItem value="consultas">
                    <AccordionTrigger className="text-sm font-semibold text-emerald-700 hover:no-underline">
                      Casos Consultados
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-gray-600">C. Alta</Label>
                          <Input
                            type="number"
                            min={0}
                            value={diaData.casosConsultados_CAlta || ''}
                            onChange={e => updateDiaField('casosConsultados_CAlta', parseInt(e.target.value) || 0)}
                            className="h-9 text-center"
                            placeholder="0"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-gray-600">Especialista</Label>
                          <Input
                            type="number"
                            min={0}
                            value={diaData.casosConsultados_Especialista || ''}
                            onChange={e => updateDiaField('casosConsultados_Especialista', parseInt(e.target.value) || 0)}
                            className="h-9 text-center"
                            placeholder="0"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-gray-600">Foi Internado</Label>
                          <Input
                            type="number"
                            min={0}
                            value={diaData.casosConsultados_FoiInternado || ''}
                            onChange={e => updateDiaField('casosConsultados_FoiInternado', parseInt(e.target.value) || 0)}
                            className="h-9 text-center"
                            placeholder="0"
                          />
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  {/* Horas de Observação */}
                  <AccordionItem value="observacao">
                    <AccordionTrigger className="text-sm font-semibold text-emerald-700 hover:no-underline">
                      Horas de Observação
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-gray-600">Turno Anterior</Label>
                          <Input
                            type="number"
                            min={0}
                            step={0.5}
                            value={diaData.horasObservacao_TurnoAnt || ''}
                            onChange={e => updateDiaField('horasObservacao_TurnoAnt', parseFloat(e.target.value) || 0)}
                            className="h-9 text-center"
                            placeholder="0"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-gray-600">Seu Turno</Label>
                          <Input
                            type="number"
                            min={0}
                            step={0.5}
                            value={diaData.horasObservacao_SeuTurno || ''}
                            onChange={e => updateDiaField('horasObservacao_SeuTurno', parseFloat(e.target.value) || 0)}
                            className="h-9 text-center"
                            placeholder="0"
                          />
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  {/* Casos Trauma Emergência */}
                  <AccordionItem value="trauma">
                    <AccordionTrigger className="text-sm font-semibold text-emerald-700 hover:no-underline">
                      Trauma / Emergência
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-gray-600">Horas</Label>
                          <Input
                            type="number"
                            min={0}
                            step={0.5}
                            value={diaData.traumaEmergencia_Horas || ''}
                            onChange={e => updateDiaField('traumaEmergencia_Horas', parseFloat(e.target.value) || 0)}
                            className="h-9 text-center"
                            placeholder="0"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-gray-600">Inscrição</Label>
                          <Input
                            type="number"
                            min={0}
                            value={diaData.traumaEmergencia_Inscricao || ''}
                            onChange={e => updateDiaField('traumaEmergencia_Inscricao', parseInt(e.target.value) || 0)}
                            className="h-9 text-center"
                            placeholder="0"
                          />
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  {/* Enfermaria */}
                  <AccordionItem value="enfermaria">
                    <AccordionTrigger className="text-sm font-semibold text-emerald-700 hover:no-underline">
                      Enfermaria
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid grid-cols-5 gap-2">
                        {(['R1', 'R2', 'R3', 'R4', 'R5'] as const).map((r, i) => {
                          const field = `enfermaria_${r}` as keyof DiaData;
                          return (
                            <div key={r} className="space-y-1">
                              <Label className="text-xs text-gray-600 text-center block">{r}</Label>
                              <Input
                                type="number"
                                min={0}
                                value={(diaData[field] as number) || ''}
                                onChange={e => updateDiaField(field, parseInt(e.target.value) || 0)}
                                className="h-9 text-center"
                                placeholder="0"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  {/* Turnos Residência */}
                  <AccordionItem value="turnos">
                    <AccordionTrigger className="text-sm font-semibold text-emerald-700 hover:no-underline">
                      Turnos Residência
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-gray-600">Noites</Label>
                          <Input
                            type="number"
                            min={0}
                            value={diaData.turnosResidencia_Noites || ''}
                            onChange={e => updateDiaField('turnosResidencia_Noites', parseInt(e.target.value) || 0)}
                            className="h-9 text-center"
                            placeholder="0"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-gray-600">Fim de Semana</Label>
                          <Input
                            type="number"
                            min={0}
                            value={diaData.turnosResidencia_FimSemana || ''}
                            onChange={e => updateDiaField('turnosResidencia_FimSemana', parseInt(e.target.value) || 0)}
                            className="h-9 text-center"
                            placeholder="0"
                          />
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  {/* Pré-Triagem */}
                  <AccordionItem value="triagem">
                    <AccordionTrigger className="text-sm font-semibold text-emerald-700 hover:no-underline">
                      Pré-Triagem
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-gray-600">N.º Horas</Label>
                          <Input
                            type="number"
                            min={0}
                            step={0.5}
                            value={diaData.preTriagem_NumHoras || ''}
                            onChange={e => updateDiaField('preTriagem_NumHoras', parseFloat(e.target.value) || 0)}
                            className="h-9 text-center"
                            placeholder="0"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-gray-600">N.º D Tria</Label>
                          <Input
                            type="number"
                            min={0}
                            value={diaData.preTriagem_NumDTria || ''}
                            onChange={e => updateDiaField('preTriagem_NumDTria', parseInt(e.target.value) || 0)}
                            className="h-9 text-center"
                            placeholder="0"
                          />
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  {/* Outros Actos — adicionar inscrições/códigos à lista */}
                  <AccordionItem value="outros">
                    <AccordionTrigger className="text-sm font-semibold text-emerald-700 hover:no-underline [&>svg]:shrink-0">
                      Outros Actos
                      {diaData.outrosActos.length > 0 && (
                        <Badge variant="secondary" className="text-xs bg-emerald-100 text-emerald-700 h-5 ml-2">
                          {diaData.outrosActos.length}
                        </Badge>
                      )}
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-3">
                        {/* Campos de entrada + botão adicionar */}
                        <div className="flex items-end gap-2">
                          <div className="flex-1 space-y-1">
                            <Label className="text-xs text-gray-500">Inscrição</Label>
                            <Input
                              type="text"
                              value={novoOutroActo.inscricao}
                              onChange={e => setNovoOutroActo(prev => ({ ...prev, inscricao: e.target.value }))}
                              className="h-9"
                              placeholder="Inscrição"
                              onKeyDown={e => { if (e.key === 'Enter') handleAdicionarOutroActo(); }}
                            />
                          </div>
                          <div className="flex-1 space-y-1">
                            <Label className="text-xs text-gray-500">Código</Label>
                            <Input
                              type="text"
                              value={novoOutroActo.codigo}
                              onChange={e => setNovoOutroActo(prev => ({ ...prev, codigo: e.target.value }))}
                              className="h-9"
                              placeholder="Código"
                              onKeyDown={e => { if (e.key === 'Enter') handleAdicionarOutroActo(); }}
                            />
                          </div>
                          <div className="w-20 space-y-1">
                            <Label className="text-xs text-gray-500">Horas</Label>
                            <Input
                              type="number"
                              min={0}
                              value={novoOutroActo.trab || ''}
                              onChange={e => setNovoOutroActo(prev => ({ ...prev, trab: parseFloat(e.target.value) || 0 }))}
                              className="h-9 text-center"
                              placeholder="0"
                              onKeyDown={e => { if (e.key === 'Enter') handleAdicionarOutroActo(); }}
                            />
                          </div>
                          <Button
                            type="button"
                            onClick={handleAdicionarOutroActo}
                            disabled={!novoOutroActo.inscricao.trim() && !novoOutroActo.codigo.trim()}
                            className="h-9 w-9 shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                            size="icon"
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>

                        {/* Lista de actos adicionados */}
                        {diaData.outrosActos.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-xs font-medium text-gray-500 px-1">
                              Itens adicionados ({diaData.outrosActos.length})
                            </div>
                            <div className="space-y-1.5">
                              {diaData.outrosActos.map((acto, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-sm"
                                >
                                  <span className="font-medium text-emerald-800 min-w-[18px]">{idx + 1}.</span>
                                  <span className="flex-1 text-gray-700">
                                    <span className="font-semibold">{acto.inscricao}</span>
                                    {acto.codigo && (
                                      <span className="text-gray-400 mx-1">·</span>
                                    )}
                                    {acto.codigo && (
                                      <span>{acto.codigo}</span>
                                    )}
                                  </span>
                                  {acto.trab > 0 && (
                                    <Badge variant="outline" className="text-xs h-5 border-emerald-300 text-emerald-700">
                                      {acto.trab}h
                                    </Badge>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = diaData.outrosActos.filter((_, i) => i !== idx);
                                      setDiaData(prev => ({ ...prev, outrosActos: updated }));
                                    }}
                                    className="shrink-0 h-6 w-6 rounded-full flex items-center justify-center text-red-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ============================================ */}
          {/* TAB: Informações do Médico */}
          {/* ============================================ */}
          <TabsContent value="medico" className="mt-4">
            <Card className="border-emerald-200 shadow-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-emerald-800">Informações do Médico</CardTitle>
                    <CardDescription>Dados de identificação para o cabeçalho do formulário</CardDescription>
                  </div>
                  <Button
                    onClick={handleSaveMedicoInfo}
                    disabled={saving}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                    size="sm"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'A guardar...' : 'Guardar'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Nome do Médico</Label>
                    <Input
                      value={medicoInfo.nomeMedico}
                      onChange={e => setMedicoInfo(prev => ({ ...prev, nomeMedico: e.target.value }))}
                      placeholder="Dr. / Dra. ..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>N.º Ordem Médicos</Label>
                    <Input
                      value={medicoInfo.numOrdemMedicos}
                      onChange={e => setMedicoInfo(prev => ({ ...prev, numOrdemMedicos: e.target.value }))}
                      placeholder="N.º"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Especialidade Pretendida</Label>
                    <Input
                      value={medicoInfo.especialidade}
                      onChange={e => setMedicoInfo(prev => ({ ...prev, especialidade: e.target.value }))}
                      placeholder="Ex: Medicina Interna"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Interno de</Label>
                    <Select
                      value={medicoInfo.internoAno.toString()}
                      onValueChange={v => setMedicoInfo(prev => ({ ...prev, internoAno: parseInt(v) }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map(a => (
                          <SelectItem key={a} value={a.toString()}>
                            {a}º Ano
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Local de Rotação</Label>
                    <Input
                      value={medicoInfo.localRotacao}
                      onChange={e => setMedicoInfo(prev => ({ ...prev, localRotacao: e.target.value }))}
                      placeholder="Departamento..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Chefe de Serviço / Unidade</Label>
                    <Input
                      value={medicoInfo.chefeServico}
                      onChange={e => setMedicoInfo(prev => ({ ...prev, chefeServico: e.target.value }))}
                      placeholder="Nome do chefe"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Local de Periferia</Label>
                  <Input
                    value={medicoInfo.localPeriferia}
                    onChange={e => setMedicoInfo(prev => ({ ...prev, localPeriferia: e.target.value }))}
                    placeholder="Local de periferia (se aplicável)"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ============================================ */}
          {/* TAB: Avaliação */}
          {/* ============================================ */}
          <TabsContent value="avaliacao" className="mt-4">
            <Card className="border-emerald-200 shadow-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-emerald-800">Avaliação</CardTitle>
                    <CardDescription>
                      Classificação de 0 a 10 por critério (Coluna V do Excel)
                    </CardDescription>
                  </div>
                  <Button
                    onClick={handleSaveAvaliacao}
                    disabled={saving}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                    size="sm"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'A guardar...' : 'Guardar'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Critérios de avaliação */}
                {[
                  { key: 'pontualidade' as const, label: 'Pontualidade' },
                  { key: 'assiduidade' as const, label: 'Assiduidade' },
                  { key: 'disponibilidade' as const, label: 'Disponibilidade' },
                  { key: 'efectividade' as const, label: 'Efectividade' },
                  { key: 'trabalhoEquipa' as const, label: 'Trabalho em Equipa' },
                  { key: 'responsabilidade' as const, label: 'Responsabilidade' },
                  { key: 'evolucao' as const, label: 'Evolução' },
                  { key: 'honestidade' as const, label: 'Honestidade' },
                  { key: 'rentabilidade' as const, label: 'Rentabilidade' },
                  { key: 'lideranca' as const, label: 'Liderança' },
                ].map(item => (
                  <div key={item.key} className="flex items-center gap-3">
                    <Label className="w-40 text-sm shrink-0">{item.label}</Label>
                    <Input
                      type="number"
                      min={0}
                      max={10}
                      step={0.1}
                      value={avaliacao[item.key] || ''}
                      onChange={e => updateAvaliacaoField(item.key, parseFloat(e.target.value) || 0)}
                      className="h-9 w-24 text-center"
                      placeholder="0"
                    />
                    <span className="text-xs text-gray-400">/10</span>
                  </div>
                ))}

                <Separator className="my-4" />

                {/* Informações adicionais */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Dias em UCI</Label>
                    <Input
                      type="number"
                      min={0}
                      value={avaliacao.diasUCI || ''}
                      onChange={e => updateAvaliacaoField('diasUCI', parseInt(e.target.value) || 0)}
                      className="h-9 text-center"
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>N.º Dias em Periferia</Label>
                    <Input
                      type="number"
                      min={0}
                      value={avaliacao.numDiasPeriferia || ''}
                      onChange={e => updateAvaliacaoField('numDiasPeriferia', parseInt(e.target.value) || 0)}
                      className="h-9 text-center"
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Outros</Label>
                  <Input
                    value={avaliacao.outros}
                    onChange={e => updateAvaliacaoField('outros', e.target.value)}
                    placeholder="Observações adicionais"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Avaliação Final</Label>
                  <Input
                    value={avaliacao.avaliacaoFinal}
                    onChange={e => updateAvaliacaoField('avaliacaoFinal', e.target.value)}
                    placeholder="Avaliação final"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ============================================ */}
          {/* TAB: Resumo Mensal */}
          {/* ============================================ */}
          <TabsContent value="resumo" className="mt-4">
            <Card className="border-emerald-200 shadow-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-emerald-800">
                      Resumo de {MESES_PT[mes - 1]} {ano}
                    </CardTitle>
                    <CardDescription>
                      Visão geral de todos os dias preenchidos
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={handleExport}
                      disabled={exporting}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                      size="sm"
                    >
                      <Download className="h-4 w-4" />
                      Exportar
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="gap-1.5">
                          <Trash2 className="h-4 w-4" />
                          Eliminar
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Eliminar dados do mês?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação irá eliminar permanentemente todos os dados de {MESES_PT[mes - 1]} {ano}. Esta ação não pode ser revertida.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={handleDeleteMes} className="bg-red-600 hover:bg-red-700">
                            Eliminar
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {todosDias.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <CalendarDays className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>Nenhum dia preenchido ainda.</p>
                    <p className="text-sm">Vá ao separador "Diário" para começar a registar.</p>
                  </div>
                ) : (
                  <ScrollArea className="w-full">
                    <div className="min-w-[640px]">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="border-b bg-emerald-50">
                            <th className="px-2 py-2 text-left font-semibold text-emerald-700">Dia</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">C.Alta</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">Esp.</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">Intern.</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">T.Ant</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">S.Tur</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">T.Hr</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">T.Ins</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">R1</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">R2</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">R3</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">R4</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">R5</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">Noi.</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">F.S.</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">P.Hr</th>
                            <th className="px-2 py-2 text-center font-semibold text-emerald-700">P.Tr</th>
                          </tr>
                        </thead>
                        <tbody>
                          {todosDias.map(d => {
                            const hasData = d.casosConsultados_CAlta || d.casosConsultados_Especialista ||
                              d.casosConsultados_FoiInternado || d.horasObservacao_TurnoAnt ||
                              d.horasObservacao_SeuTurno || d.traumaEmergencia_Horas ||
                              d.traumaEmergencia_Inscricao || d.enfermaria_R1 || d.enfermaria_R2 ||
                              d.enfermaria_R3 || d.enfermaria_R4 || d.enfermaria_R5 ||
                              d.turnosResidencia_Noites || d.turnosResidencia_FimSemana ||
                              d.preTriagem_NumHoras || d.preTriagem_NumDTria;
                            return (
                              <tr
                                key={d.dia}
                                className={`border-b hover:bg-emerald-50/50 cursor-pointer ${d.dia === diaSelecionado ? 'bg-emerald-50' : ''}`}
                                onClick={() => setDiaSelecionado(d.dia)}
                              >
                                <td className="px-2 py-1.5 font-medium">{d.dia}</td>
                                <td className="px-2 py-1.5 text-center">{d.casosConsultados_CAlta || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.casosConsultados_Especialista || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.casosConsultados_FoiInternado || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.horasObservacao_TurnoAnt || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.horasObservacao_SeuTurno || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.traumaEmergencia_Horas || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.traumaEmergencia_Inscricao || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.enfermaria_R1 || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.enfermaria_R2 || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.enfermaria_R3 || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.enfermaria_R4 || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.enfermaria_R5 || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.turnosResidencia_Noites || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.turnosResidencia_FimSemana || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.preTriagem_NumHoras || ''}</td>
                                <td className="px-2 py-1.5 text-center">{d.preTriagem_NumDTria || ''}</td>
                              </tr>
                            );
                          })}
                          {/* Totais */}
                          <tr className="border-t-2 border-emerald-300 bg-emerald-50 font-bold">
                            <td className="px-2 py-2">Total</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.casosConsultados_CAlta, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.casosConsultados_Especialista, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.casosConsultados_FoiInternado, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.horasObservacao_TurnoAnt, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.horasObservacao_SeuTurno, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.traumaEmergencia_Horas, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.traumaEmergencia_Inscricao, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.enfermaria_R1, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.enfermaria_R2, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.enfermaria_R3, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.enfermaria_R4, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.enfermaria_R5, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.turnosResidencia_Noites, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.turnosResidencia_FimSemana, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.preTriagem_NumHoras, 0)}</td>
                            <td className="px-2 py-2 text-center">{todosDias.reduce((s, d) => s + d.preTriagem_NumDTria, 0)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Botão flutuante de guardar (mobile-friendly) */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t p-3 sm:hidden z-50">
        <Button
          onClick={handleSaveDia}
          disabled={saving}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-2 h-11"
        >
          <Save className="h-5 w-5" />
          {saving ? 'A guardar...' : `Guardar Dia ${diaSelecionado}`}
        </Button>
      </div>
      </>
      )}

      {/* Rodapé Copyright */}
      <footer className="text-center py-3 border-t bg-white/60">
        <p className="text-xs text-gray-400">&copy; {new Date().getFullYear()} 3 Kambas &mdash; Criado e Desenvolvido por Oliveira Baltazar, MD</p>
      </footer>
    </div>
  );
}

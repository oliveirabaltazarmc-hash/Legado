'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  MESES_PT,
  getDiasNoMes,
  createEmptyMedicoInfo,
  createEmptyDiaData,
  createEmptyAvaliacaoData,
  createEmptyEspecialistaInfo,
  createEmptyEspecialistaRecord,
  ESPECIALISTA_CATEGORIAS,
  ESPECIALISTA_DEFAULT_KEYS,
  CUSTOM_CATEGORY_COLORS,
  type MedicoInfo,
  type DiaData,
  type AvaliacaoData,
  type OutroActo,
  type UserProfile,
  type EspecialistaInfo,
  type EspecialistaRecord,
  type EspecialistaCategoria,
  type CategoriaConfig,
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
  saveEspecialistaInfo,
  getEspecialistaInfo,
  saveEspecialistaRecords,
  getEspecialistaRecords,
  getAllEspecialistaRecords,
  getEspecialistaMesesGuardados,
  deleteEspecialistaMesData,
  getEspecialistaCategorias,
  saveEspecialistaCategorias,
  resetEspecialistaCategorias,
  exportDatabase,
  importDatabase,
} from '@/lib/db';
import { exportToExcel, generateFileName, downloadBlob } from '@/lib/excel-export';
import { exportEspecialistaExcel, generateEspecialistaFileName, type ExportMode } from '@/lib/excel-export-especialista';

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  Circle,
  AlertTriangle,
  Stethoscope,
  Plus,
  X,
  LogOut,
  Eye,
  EyeOff,
  Shield,
  Activity,
  Edit,
  Database,
  Upload,
  HardDrive,
  Settings,
  RotateCcw,
} from 'lucide-react';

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
  // Especialista State
  // ============================================================
  const [appMode, setAppMode] = useState<'menu' | 'obmc' | 'especialista'>('menu');

  // GARANTIR: sempre que o utilizador faz login (currentUser muda de null para um valor),
  // o appMode deve ser 'menu' para mostrar o Menu Principal
  useEffect(() => {
    if (currentUser) {
      setAppMode('menu');
    }
  }, [currentUser]);

  const [espInfo, setEspInfo] = useState<EspecialistaInfo>(createEmptyEspecialistaInfo(0));
  const [espRecords, setEspRecords] = useState<EspecialistaRecord[]>([]);
  const [espMesesGuardados, setEspMesesGuardados] = useState<{ mes: number; ano: number; nomeMedico: string }[]>([]);
  const [espActiveCategoria, setEspActiveCategoria] = useState<EspecialistaCategoria>('enfermaria');
  const [espEditingRecord, setEspEditingRecord] = useState<EspecialistaRecord | null>(null);
  const [espMes, setEspMes] = useState(now.getMonth() + 1);
  const [espAno, setEspAno] = useState(now.getFullYear());
  const [espDiaSelecionado, setEspDiaSelecionado] = useState<number | null>(null);
  const [espExportDialogOpen, setEspExportDialogOpen] = useState(false);

  // Categorias configuráveis (carregadas por utilizador, com seed dos defaults)
  const [espCategorias, setEspCategorias] = useState<CategoriaConfig[]>(ESPECIALISTA_CATEGORIAS);
  const [espSettingsOpen, setEspSettingsOpen] = useState(false);
  // Rascunho editável dentro do Dialog (só commitido ao Guardar)
  const [espSettingsDraft, setEspSettingsDraft] = useState<CategoriaConfig[]>(ESPECIALISTA_CATEGORIAS);
  const [espResetDialogOpen, setEspResetDialogOpen] = useState(false);

  // Carregar dados Especialista
  const carregarDadosEspecialista = useCallback(async () => {
    if (!currentUser?.id) return;
    try {
      const info = await getEspecialistaInfo(currentUser.id!, espMes, espAno);
      if (info) {
        setEspInfo(info);
        const allRecords = await getAllEspecialistaRecords(info.id!);
        setEspRecords(allRecords);
      } else {
        const emptyInfo = createEmptyEspecialistaInfo(currentUser.id!, espMes, espAno);
        emptyInfo.nomeMedico = currentUser.nomeMedico;
        setEspInfo(emptyInfo);
        setEspRecords([]);
      }
    } catch (err) {
      console.error('Erro ao carregar dados Especialista:', err);
    }
  }, [espMes, espAno, currentUser?.id]);

  useEffect(() => {
    if (appMode === 'especialista' && currentUser?.id) {
      carregarDadosEspecialista();
    }
  }, [carregarDadosEspecialista, appMode, currentUser?.id]);

  useEffect(() => {
    if (currentUser?.id && appMode === 'especialista') {
      getEspecialistaMesesGuardados(currentUser.id!).then(setEspMesesGuardados);
      // Carregar categorias configuradas (ou criar seed na primeira vez)
      getEspecialistaCategorias(currentUser.id!).then((cats) => {
        setEspCategorias(cats);
        // Garantir que a categoria activa existe — se não, usar a primeira
        if (cats.length > 0 && !cats.find(c => c.key === espActiveCategoria)) {
          setEspActiveCategoria(cats[0].key);
        }
      });
    }
  }, [espMes, espAno, currentUser?.id, appMode]);

  // Navegar mês Especialista — limpa filtro de dia ao mudar de mês
  const navegarEspMes = (direcao: number) => {
    let novoMes = espMes + direcao;
    let novoAno = espAno;
    if (novoMes < 1) { novoMes = 12; novoAno--; }
    if (novoMes > 12) { novoMes = 1; novoAno++; }
    setEspMes(novoMes);
    setEspAno(novoAno);
    setEspDiaSelecionado(null);
  };

  // Dias do mês para o calendário Especialista
  const espDiasNoMes = getDiasNoMes(espMes, espAno);

  // Dias preenchidos: conjunto de dias do mês que têm pelo menos 1 registo
  const espDiasPreenchidos = new Set<number>(
    espRecords
      .map(r => {
        if (!r.data) return null;
        const parts = r.data.split('-'); // YYYY-MM-DD
        if (parts.length === 3) return parseInt(parts[2]);
        return null;
      })
      .filter((d): d is number => d !== null)
  );

  // Guardar info Especialista
  const handleSaveEspInfo = async () => {
    setSaving(true);
    try {
      const id = await saveEspecialistaInfo(espInfo);
      setEspInfo(prev => ({ ...prev, id }));
      toast({ title: 'Informações guardadas', description: 'Dados do especialista guardados com sucesso.' });
      await carregarDadosEspecialista();
    } catch {
      toast({ title: 'Erro ao guardar', description: 'Não foi possível guardar os dados.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  // Adicionar/editar registo Especialista
  const handleSaveEspRecord = async () => {
    if (!espEditingRecord) return;
    setSaving(true);
    try {
      const infoId = espInfo.id || (await saveEspecialistaInfo(espInfo));
      if (!espInfo.id) setEspInfo(prev => ({ ...prev, id: infoId }));

      const recordWithInfo = { ...espEditingRecord, especialistaInfoId: infoId };

      // Get current records for this category and add/update
      const currentCatRecords = espRecords.filter(r => r.categoria === recordWithInfo.categoria);
      if (recordWithInfo.id) {
        // Update existing
        const updated = currentCatRecords.map(r => r.id === recordWithInfo.id ? recordWithInfo : r);
        await saveEspecialistaRecords(updated);
      } else {
        // Add new
        const updated = [...currentCatRecords, { ...recordWithInfo, id: undefined }];
        await saveEspecialistaRecords(updated);
      }

      setEspEditingRecord(null);
      toast({ title: 'Registo guardado', description: 'O registo foi guardado com sucesso.' });
      await carregarDadosEspecialista();
    } catch {
      toast({ title: 'Erro ao guardar', description: 'Não foi possível guardar o registo.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  // Eliminar registo Especialista
  const handleDeleteEspRecord = async (record: EspecialistaRecord) => {
    try {
      const infoId = espInfo.id!;
      const currentCatRecords = espRecords.filter(r => r.categoria === record.categoria && r.id !== record.id);
      await saveEspecialistaRecords(currentCatRecords);
      toast({ title: 'Registo eliminado', description: 'O registo foi eliminado.' });
      await carregarDadosEspecialista();
    } catch {
      toast({ title: 'Erro ao eliminar', description: 'Não foi possível eliminar o registo.', variant: 'destructive' });
    }
  };

  // Exportar Especialista Excel — com escolha de modo (completo vs relatório)
  const handleExportEspecialista = async (mode: ExportMode) => {
    if (!espInfo.nomeMedico.trim()) {
      toast({ title: 'Nome obrigatório', description: 'Preencha o nome do médico antes de exportar.', variant: 'destructive' });
      setEspExportDialogOpen(false);
      return;
    }
    setEspExportDialogOpen(false);
    setExporting(true);
    try {
      const currentInfo = espInfo.id ? espInfo : { ...(await saveEspecialistaInfo(espInfo).then(id => ({ ...espInfo, id }))) };
      const allRecords = await getAllEspecialistaRecords(currentInfo.id!);
      const blob = await exportEspecialistaExcel(currentInfo, allRecords, mode, espCategorias);
      const fileName = generateEspecialistaFileName(currentInfo, mode);
      downloadBlob(blob, fileName);
      toast({ title: 'Ficheiro exportado', description: `${fileName} foi descarregado com sucesso.` });
    } catch (err: any) {
      toast({ title: 'Erro na exportação', description: err.message || 'Não foi possível exportar o ficheiro.', variant: 'destructive' });
    } finally {
      setExporting(false);
    }
  };

  // Eliminar dados do mês Especialista
  const handleDeleteEspMes = async () => {
    try {
      await deleteEspecialistaMesData(currentUser.id!, espMes, espAno);
      toast({ title: 'Dados eliminados', description: `Os dados de ${MESES_PT[espMes - 1]} ${espAno} foram eliminados.` });
      await carregarDadosEspecialista();
      getEspecialistaMesesGuardados(currentUser.id!).then(setEspMesesGuardados);
    } catch {
      toast({ title: 'Erro ao eliminar', description: 'Não foi possível eliminar os dados.', variant: 'destructive' });
    }
  };

  // ============================================================
  // Settings: gerir categorias e actos do Especialista
  // ============================================================

  /** Abrir o Dialog — copia espCategorias para o rascunho editável */
  const handleOpenEspSettings = () => {
    setEspSettingsDraft(espCategorias.map(c => ({
      ...c,
      dropdownOptions: [...c.dropdownOptions],
      optionIsDefault: c.optionIsDefault ? [...c.optionIsDefault] : c.dropdownOptions.map(() => !!c.isDefault),
    })));
    setEspSettingsOpen(true);
  };

  /** Actualizar uma categoria no rascunho */
  const updateCategoriaDraft = (idx: number, patch: Partial<CategoriaConfig>) => {
    setEspSettingsDraft(prev => prev.map((c, i) => i === idx ? { ...c, ...patch } : c));
  };

  /** Adicionar um acto a uma categoria do rascunho */
  const addActoToCategoria = (idx: number, acto: string) => {
    const trimmed = acto.trim();
    if (!trimmed) return;
    setEspSettingsDraft(prev => prev.map((c, i) => {
      if (i !== idx) return c;
      if (c.dropdownOptions.includes(trimmed)) return c; // não permitir duplicados
      return {
        ...c,
        dropdownOptions: [...c.dropdownOptions, trimmed],
        optionIsDefault: [...(c.optionIsDefault || []), false],
      };
    }));
  };

  /** Remover um acto de uma categoria do rascunho */
  const removeActoFromCategoria = (idx: number, actoIdx: number) => {
    setEspSettingsDraft(prev => prev.map((c, i) => {
      if (i !== idx) return c;
      return {
        ...c,
        dropdownOptions: c.dropdownOptions.filter((_, j) => j !== actoIdx),
        optionIsDefault: (c.optionIsDefault || []).filter((_, j) => j !== actoIdx),
      };
    }));
  };

  /** Adicionar uma nova categoria custom ao rascunho */
  const addNovaCategoria = (label: string, campoBLabel: string, primeiroActo: string) => {
    const tLabel = label.trim();
    const tCampoB = campoBLabel.trim() || 'Tipo';
    const tActo = primeiroActo.trim();
    if (!tLabel) return;
    const key = `custom_${Date.now().toString(36)}`;
    const colorIdx = espSettingsDraft.filter(c => !c.isDefault).length % CUSTOM_CATEGORY_COLORS.length;
    const nova: CategoriaConfig = {
      key,
      label: tLabel,
      headerColor: CUSTOM_CATEGORY_COLORS[colorIdx],
      campoBLabel: tCampoB,
      dropdownOptions: tActo ? [tActo] : [],
      optionIsDefault: tActo ? [false] : [],
      isDefault: false,
    };
    setEspSettingsDraft(prev => [...prev, nova]);
  };

  /** Remover uma categoria custom do rascunho (defaults não podem ser removidos) */
  const removeCategoria = (idx: number) => {
    setEspSettingsDraft(prev => {
      const cat = prev[idx];
      if (!cat || cat.isDefault) return prev;
      return prev.filter((_, i) => i !== idx);
    });
  };

  /** Guardar o rascunho em IndexedDB e actualizar estado */
  const handleSaveEspSettings = async () => {
    if (!currentUser?.id) return;
    try {
      await saveEspecialistaCategorias(currentUser.id!, espSettingsDraft);
      setEspCategorias(espSettingsDraft.map(c => ({ ...c, dropdownOptions: [...c.dropdownOptions] })));
      // Garantir que a categoria activa ainda existe
      if (!espSettingsDraft.find(c => c.key === espActiveCategoria)) {
        if (espSettingsDraft.length > 0) setEspActiveCategoria(espSettingsDraft[0].key);
      }
      setEspSettingsOpen(false);
      toast({ title: 'Configurações guardadas', description: 'As atividades e actos foram actualizados.' });
    } catch (err) {
      console.error('Erro ao guardar categorias:', err);
      toast({ title: 'Erro ao guardar', description: 'Não foi possível guardar as configurações.', variant: 'destructive' });
    }
  };

  /** Restaurar padrão — repõe as 6 categorias default */
  const handleResetEspSettings = async () => {
    if (!currentUser?.id) return;
    try {
      const defaults = await resetEspecialistaCategorias(currentUser.id!);
      setEspCategorias(defaults.map(c => ({ ...c, dropdownOptions: [...c.dropdownOptions] })));
      setEspSettingsDraft(defaults.map(c => ({ ...c, dropdownOptions: [...c.dropdownOptions] })));
      setEspActiveCategoria('enfermaria');
      setEspResetDialogOpen(false);
      toast({ title: 'Padrão restaurado', description: 'As 6 categorias predefinidas foram repostas.' });
    } catch (err) {
      console.error('Erro ao restaurar padrão:', err);
      toast({ title: 'Erro', description: 'Não foi possível restaurar o padrão.', variant: 'destructive' });
    }
  };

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
          <img src="/logo.png" alt="Médico Interno" className="h-24 w-24 rounded-2xl shadow-lg animate-pulse" />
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
              <img src="/logo.png" alt="Médico Interno" className="h-full w-full object-cover" />
            </div>
            <CardTitle className="text-2xl font-bold text-emerald-800">Médico Interno</CardTitle>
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
            <p className="text-xs text-emerald-500">&copy; {new Date().getFullYear()} Médico Interno</p>
            <p className="text-xs text-gray-400 mt-0.5">Criado e Desenvolvido por Oliveira Baltazar, MD</p>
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
                <img src="/logo.png" alt="Médico Interno" className="h-full w-full object-cover" />
              </div>
              <h2 className="text-xl font-bold text-emerald-800 mb-2">Mapa Interno</h2>
              <p className="text-sm text-emerald-600 text-center leading-relaxed">
                Resumo Mensal de Actividades — registo diário de consultas, observação, enfermaria, turnos e avaliação
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 group-hover:text-emerald-800">
                <FileSpreadsheet className="h-4 w-4" />
                Médico Interno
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
            <p className="text-xs text-gray-400">&copy; {new Date().getFullYear()} Médico Interno</p>
            <p className="text-xs text-gray-300 mt-0.5">Criado e Desenvolvido por Oliveira Baltazar, MD</p>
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

  // Registo em edição para o formulário
  const currentCatConfig = espCategorias.find(c => c.key === espActiveCategoria) || espCategorias[0];
  // Aplicar filtro de dia quando espDiaSelecionado !== null
  const currentCatRecords = espRecords.filter(r => {
    if (r.categoria !== espActiveCategoria) return false;
    if (espDiaSelecionado === null) return true;
    if (!r.data) return false;
    const parts = r.data.split('-');
    if (parts.length !== 3) return false;
    return parseInt(parts[2]) === espDiaSelecionado;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-lg shadow-sm">
        <div className="mx-auto max-w-4xl px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {appMode === 'obmc' ? (
                <img src="/logo.png" alt="Médico Interno" className="h-9 w-9 rounded-md shadow-sm" />
              ) : (
                <Activity className="h-6 w-6 text-blue-600" />
              )}
              <div>
                <h1 className={`text-lg font-bold leading-tight ${appMode === 'obmc' ? 'text-emerald-800' : 'text-blue-800'}`}>
                  {appMode === 'obmc' ? 'Mapa Interno' : 'Mapa Especialidade'}
                </h1>
                <p className={`text-xs leading-tight ${appMode === 'obmc' ? 'text-emerald-600' : 'text-blue-600'}`}>
                  {appMode === 'obmc' ? 'Resumo Mensal Médicos' : 'Mapa de Atividades'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Voltar ao Menu */}
              <Button
                onClick={() => setAppMode('menu')}
                variant="outline"
                size="sm"
                className={`gap-1.5 ${
                  appMode === 'obmc'
                    ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                    : 'border-blue-200 text-blue-700 hover:bg-blue-50'
                }`}
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Menu</span>
              </Button>
              {/* User name display */}
              <div className="hidden sm:flex items-center gap-1.5 text-sm text-emerald-700 mr-1">
                <User className="h-3.5 w-3.5" />
                <span className="font-medium max-w-[120px] truncate">{currentUser.nomeMedico}</span>
              </div>
              {appMode === 'obmc' ? (
                mesesGuardados.length > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {mesesGuardados.length} mês{mesesGuardados.length > 1 ? 'es' : ''} guardado{mesesGuardados.length > 1 ? 's' : ''}
                  </Badge>
                )
              ) : (
                espMesesGuardados.length > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {espMesesGuardados.length} mês{espMesesGuardados.length > 1 ? 'es' : ''}
                  </Badge>
                )
              )}
              <Button
                onClick={appMode === 'obmc' ? handleExport : () => setEspExportDialogOpen(true)}
                disabled={exporting}
                className={appMode === 'obmc' ? 'bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5' : 'bg-blue-600 hover:bg-blue-700 text-white gap-1.5'}
                size="sm"
              >
                <Download className="h-4 w-4" />
                {exporting ? 'A exportar...' : 'Exportar'}
              </Button>
              {appMode === 'especialista' && (
                <Button
                  onClick={handleOpenEspSettings}
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-blue-200 text-blue-700 hover:bg-blue-50 hover:text-blue-800"
                  title="Configurar atividades e actos"
                >
                  <Settings className="h-4 w-4" />
                  <span className="hidden sm:inline">Configurar</span>
                </Button>
              )}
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

      {/* ============================================================ */}
      {/* ESPECIALISTA MODE */}
      {/* ============================================================ */}
      {appMode === 'especialista' && (
        <>
          {/* Navegação Mês/Ano Especialista */}
          <div className="mx-auto max-w-4xl px-4 pt-4">
            <Card className="border-blue-200 bg-white/90 shadow-sm">
              <CardContent className="py-3 px-4">
                <div className="flex items-center justify-between">
                  <Button variant="ghost" size="icon" onClick={() => navegarEspMes(-1)} className="h-9 w-9">
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <div className="flex items-center gap-3">
                    <CalendarDays className="h-5 w-5 text-blue-600" />
                    <div className="text-center">
                      <span className="text-xl font-bold text-blue-800">{MESES_PT[espMes - 1]}</span>
                      <span className="text-xl font-bold text-blue-800 ml-2">{espAno}</span>
                    </div>
                    {espDiasPreenchidos.size > 0 && (
                      <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                        {espDiasPreenchidos.size}/{espDiasNoMes} dias
                      </Badge>
                    )}
                    {espRecords.length > 0 && (
                      <Badge variant="outline" className="text-blue-700 border-blue-200">
                        {espRecords.length} registo{espRecords.length > 1 ? 's' : ''}
                      </Badge>
                    )}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => navegarEspMes(1)} className="h-9 w-9">
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Calendário de dias (réplica do MAPA Internos, em azul) */}
          <div className="mx-auto max-w-4xl px-4 pt-2">
            <div className="flex flex-wrap gap-1.5 justify-center">
              {Array.from({ length: espDiasNoMes }, (_, i) => i + 1).map(d => {
                const preenchido = espDiasPreenchidos.has(d);
                const isToday = d === now.getDate() && espMes === now.getMonth() + 1 && espAno === now.getFullYear();
                const isSelected = d === espDiaSelecionado;
                return (
                  <button
                    key={d}
                    onClick={() => setEspDiaSelecionado(isSelected ? null : d)}
                    className={`
                      h-8 w-8 rounded-full text-xs font-medium transition-all duration-200 flex items-center justify-center
                      ${isSelected ? 'bg-blue-600 text-white shadow-md scale-110' : ''}
                      ${preenchido && !isSelected ? 'bg-blue-100 text-blue-700 border border-blue-300' : ''}
                      ${!preenchido && !isSelected ? 'bg-gray-100 text-gray-500 hover:bg-gray-200' : ''}
                      ${isToday && !isSelected ? 'ring-2 ring-blue-400 ring-offset-1' : ''}
                    `}
                    title={preenchido ? `Dia ${d} — tem registos` : `Dia ${d}`}
                  >
                    {preenchido ? <CheckCircle2 className="h-4 w-4" /> : d}
                  </button>
                );
              })}
            </div>
            {espDiaSelecionado !== null && (
              <div className="mt-2 flex items-center justify-center gap-2 text-sm">
                <Badge className="bg-blue-600 text-white">
                  A mostrar dia {espDiaSelecionado}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEspDiaSelecionado(null)}
                  className="h-7 text-xs text-blue-700 hover:bg-blue-50"
                >
                  <X className="h-3 w-3 mr-1" />
                  Ver todos os dias
                </Button>
              </div>
            )}
          </div>

          {/* Conteúdo Especialista */}
          <main className="mx-auto max-w-4xl px-4 py-4 pb-24">
            <Tabs value={espActiveCategoria} onValueChange={v => { setEspActiveCategoria(v as EspecialistaCategoria); setEspEditingRecord(null); }} className="w-full">
              {/* Categoria Tabs */}
              <TabsList className="grid w-full grid-cols-7 bg-blue-50">
                <TabsTrigger value="identificacao" className="text-xs gap-1 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                  <User className="h-3 w-3 hidden sm:block" />
                  ID
                </TabsTrigger>
                {espCategorias.map(cat => (
                  <TabsTrigger key={cat.key} value={cat.key} className="text-xs gap-1 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                    <span className="hidden sm:inline">{cat.label}</span>
                    <span className="sm:hidden">{cat.label.slice(0, 3)}</span>
                    {espRecords.filter(r => r.categoria === cat.key).length > 0 && (
                      <span className="ml-0.5 bg-blue-200 text-blue-800 rounded-full px-1.5 text-[10px] font-bold">
                        {espRecords.filter(r => r.categoria === cat.key).length}
                      </span>
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>

              {/* Tab: Identificação */}
              <TabsContent value="identificacao" className="mt-4">
                <Card className="border-blue-200 shadow-sm">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-blue-800">Identificação</CardTitle>
                        <CardDescription>Dados do médico especialista</CardDescription>
                      </div>
                      <Button onClick={handleSaveEspInfo} disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5" size="sm">
                        <Save className="h-4 w-4" />
                        {saving ? 'A guardar...' : 'Guardar'}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>Nome do Médico</Label>
                        <Input value={espInfo.nomeMedico} onChange={e => setEspInfo(prev => ({ ...prev, nomeMedico: e.target.value }))} placeholder="Dr. / Dra. ..." />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Especialidade</Label>
                        <Input value={espInfo.especialidade} onChange={e => setEspInfo(prev => ({ ...prev, especialidade: e.target.value }))} placeholder="Ex: Cardiologia" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>Nº da Ordem</Label>
                        <Input value={espInfo.numOrdem} onChange={e => setEspInfo(prev => ({ ...prev, numOrdem: e.target.value }))} placeholder="Nº da Ordem" />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Nº Mecanográfico</Label>
                        <Input value={espInfo.numMecanografico} onChange={e => setEspInfo(prev => ({ ...prev, numMecanografico: e.target.value }))} placeholder="Nº Mecanográfico" />
                      </div>
                    </div>

                    <Separator className="my-4" />

                    {/* Resumo por categoria */}
                    <div className="text-sm font-medium text-gray-700 mb-2">Resumo de Registos</div>
                    <div className="grid grid-cols-1 gap-2">
                      {espCategorias.map(cat => {
                        const count = espRecords.filter(r => r.categoria === cat.key).length;
                        return (
                          <div key={cat.key} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2">
                            <div className="flex items-center gap-2">
                              <div className={`h-3 w-3 rounded-full ${cat.headerColor}`} />
                              <span className="text-sm font-medium">{cat.label}</span>
                            </div>
                            <Badge variant="outline" className="text-xs">{count} registo{count !== 1 ? 's' : ''}</Badge>
                          </div>
                        );
                      })}
                    </div>

                    {/* Export & Delete */}
                    <div className="flex gap-2 pt-2">
                      <Button onClick={() => setEspExportDialogOpen(true)} disabled={exporting} className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5" size="sm">
                        <Download className="h-4 w-4" />
                        Exportar Excel
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm" className="gap-1.5">
                            <Trash2 className="h-4 w-4" />
                            Eliminar Mês
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Eliminar dados do mês?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação irá eliminar permanentemente todos os dados de {MESES_PT[espMes - 1]} {espAno}. Esta ação não pode ser revertida.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDeleteEspMes} className="bg-red-600 hover:bg-red-700">
                              Eliminar
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Tab: Cada Categoria de Atividade */}
              {espCategorias.map(cat => (
                <TabsContent key={cat.key} value={cat.key} className="mt-4">
                  <Card className="border-blue-200 shadow-sm">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`h-4 w-4 rounded ${cat.headerColor}`} />
                          <div>
                            <CardTitle className="text-blue-800">{cat.label}</CardTitle>
                            <CardDescription>{cat.campoBLabel} — {currentCatRecords.length} registo{currentCatRecords.length !== 1 ? 's' : ''}</CardDescription>
                          </div>
                        </div>
                        <Button
                          onClick={() => setEspEditingRecord(createEmptyEspecialistaRecord(espInfo.id || 0, cat.key, currentCatRecords.length))}
                          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
                          size="sm"
                        >
                          <Plus className="h-4 w-4" />
                          Novo Registo
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {/* Formulário de edição de registo */}
                      {espEditingRecord && espEditingRecord.categoria === cat.key && (
                        <div className="mb-4 rounded-lg border-2 border-blue-300 bg-blue-50/50 p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-blue-800">
                              {espEditingRecord.id ? 'Editar Registo' : 'Novo Registo'}
                            </span>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEspEditingRecord(null)}>
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs">Data</Label>
                              <Input
                                type="date"
                                value={espEditingRecord.data}
                                onChange={e => setEspEditingRecord(prev => prev ? { ...prev, data: e.target.value } : null)}
                                className="h-9"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">{cat.campoBLabel}</Label>
                              <Select
                                value={espEditingRecord.campoB}
                                onValueChange={v => setEspEditingRecord(prev => prev ? { ...prev, campoB: v } : null)}
                              >
                                <SelectTrigger className="h-9">
                                  <SelectValue placeholder={`Selecionar...`} />
                                </SelectTrigger>
                                <SelectContent>
                                  {cat.dropdownOptions.map(opt => (
                                    <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs">Nº Processo</Label>
                              <Input
                                value={espEditingRecord.numProcesso}
                                onChange={e => setEspEditingRecord(prev => prev ? { ...prev, numProcesso: e.target.value } : null)}
                                className="h-9"
                                placeholder="Nº Processo"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Nome do Doente</Label>
                              <Input
                                value={espEditingRecord.nomeDoente}
                                onChange={e => setEspEditingRecord(prev => prev ? { ...prev, nomeDoente: e.target.value } : null)}
                                className="h-9"
                                placeholder="Nome do Doente"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Nº Inscrição</Label>
                              <Input
                                value={espEditingRecord.numInscricao}
                                onChange={e => setEspEditingRecord(prev => prev ? { ...prev, numInscricao: e.target.value } : null)}
                                className="h-9"
                                placeholder="Nº Inscrição"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs">Código do Ato</Label>
                              <Input
                                value={espEditingRecord.codigoAto}
                                onChange={e => setEspEditingRecord(prev => prev ? { ...prev, codigoAto: e.target.value } : null)}
                                className="h-9"
                                placeholder="Código do Ato"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Comentários</Label>
                              <Input
                                value={espEditingRecord.comentarios}
                                onChange={e => setEspEditingRecord(prev => prev ? { ...prev, comentarios: e.target.value } : null)}
                                className="h-9"
                                placeholder="Comentários / Observações"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <Button variant="outline" size="sm" onClick={() => setEspEditingRecord(null)}>
                              Cancelar
                            </Button>
                            <Button onClick={handleSaveEspRecord} disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5" size="sm">
                              <Save className="h-4 w-4" />
                              {saving ? 'A guardar...' : 'Guardar Registo'}
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Lista de registos existentes */}
                      {currentCatRecords.length === 0 && !espEditingRecord ? (
                        <div className="text-center py-12 text-gray-400">
                          <ClipboardList className="h-12 w-12 mx-auto mb-3 opacity-50" />
                          <p>Nenhum registo em {cat.label}.</p>
                          <p className="text-sm">Clique em &quot;Novo Registo&quot; para começar.</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {currentCatRecords.map(record => (
                            <div
                              key={record.id}
                              className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2.5 hover:bg-gray-50 transition-colors"
                            >
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  {record.data && (
                                    <Badge variant="outline" className="text-xs h-5 font-mono">{record.data}</Badge>
                                  )}
                                  {record.campoB && (
                                    <Badge className={`text-xs h-5 text-white ${cat.headerColor}`}>{record.campoB}</Badge>
                                  )}
                                  {record.numProcesso && (
                                    <span className="text-xs text-gray-500">Proc: {record.numProcesso}</span>
                                  )}
                                </div>
                                <div className="mt-1 text-sm font-medium text-gray-800 truncate">{record.nomeDoente || '—'}</div>
                                <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                                  {record.numInscricao && <span>Insc: {record.numInscricao}</span>}
                                  {record.codigoAto && <span>Cód: {record.codigoAto}</span>}
                                </div>
                                {record.comentarios && (
                                  <div className="text-xs text-gray-400 mt-1 italic truncate">{record.comentarios}</div>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-blue-500 hover:text-blue-700"
                                  onClick={() => setEspEditingRecord(record)}
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400 hover:text-red-600">
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Eliminar registo?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Esta ação não pode ser revertida. O registo de {record.nomeDoente || 'este doente'} será eliminado permanentemente.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => handleDeleteEspRecord(record)} className="bg-red-600 hover:bg-red-700">
                                        Eliminar
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>
              ))}
            </Tabs>
          </main>

          {/* Botão flutuante Especialista (mobile) */}
          <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t p-3 sm:hidden z-50">
            <div className="flex gap-2">
              <Button
                onClick={() => setEspEditingRecord(createEmptyEspecialistaRecord(espInfo.id || 0, espActiveCategoria, currentCatRecords.length))}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white gap-2 h-11"
              >
                <Plus className="h-5 w-5" />
                Novo Registo
              </Button>
            </div>
          </div>

          {/* Diálogo: Escolher tipo de exportação (Completo vs Apenas Relatório) */}
          <AlertDialog open={espExportDialogOpen} onOpenChange={setEspExportDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Exportar para Excel</AlertDialogTitle>
                <AlertDialogDescription>
                  Escolha o tipo de exportação para {MESES_PT[espMes - 1]} {espAno}.
                  As abas sem registos ficam sempre ocultas.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="grid gap-3 py-2">
                <button
                  onClick={() => handleExportEspecialista('completo')}
                  disabled={exporting}
                  className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-left transition hover:border-blue-400 hover:bg-blue-100 disabled:opacity-50"
                >
                  <FileSpreadsheet className="h-6 w-6 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-semibold text-blue-900">Excel Completo</div>
                    <div className="text-sm text-blue-700">
                      Todas as folhas (Identificação + Relatório + abas com registos). Abas vazias ficam ocultas.
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => handleExportEspecialista('relatorio')}
                  disabled={exporting}
                  className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-left transition hover:border-emerald-400 hover:bg-emerald-100 disabled:opacity-50"
                >
                  <FileSpreadsheet className="h-6 w-6 text-emerald-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-semibold text-emerald-900">Apenas Relatório Mensal</div>
                    <div className="text-sm text-emerald-700">
                      Mostra só Identificação + Relatório Mensal (folha de dados imprimível). Todas as abas detalhadas ficam ocultas.
                    </div>
                  </div>
                </button>
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={exporting}>Cancelar</AlertDialogCancel>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* ============================================================ */}
          {/* Dialog: Configurar Atividades e Actos do Especialista */}
          {/* ============================================================ */}
          <Dialog open={espSettingsOpen} onOpenChange={setEspSettingsOpen}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-blue-800">
                  <Settings className="h-5 w-5" />
                  Configurar Atividades e Actos
                </DialogTitle>
                <DialogDescription>
                  Adicione novas atividades, adicione ou remova actos das listas existentes. As alterações só ficam visíveis após clicar em Guardar.
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 overflow-y-auto pr-1 -mr-1">
                <Accordion type="multiple" className="w-full" defaultValue={espSettingsDraft.length > 0 ? [espSettingsDraft[0].key] : []}>
                  {espSettingsDraft.map((cat, idx) => (
                    <AccordionItem key={cat.key} value={cat.key} className="border-blue-100">
                      <AccordionTrigger className="hover:no-underline">
                        <div className="flex items-center gap-3 flex-1">
                          <div className={`h-4 w-4 rounded ${cat.headerColor}`} />
                          <div className="flex-1 text-left">
                            <div className="font-semibold text-sm">{cat.label || '(sem nome)'}</div>
                            <div className="text-xs text-gray-500">
                              {cat.dropdownOptions.length} acto{cat.dropdownOptions.length !== 1 ? 's' : ''}
                              {cat.isDefault && <span className="ml-2 text-[10px] uppercase bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">padrão</span>}
                              {!cat.isDefault && <span className="ml-2 text-[10px] uppercase bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded">custom</span>}
                            </div>
                          </div>
                          {!cat.isDefault && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => { e.preventDefault(); removeCategoria(idx); }}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 px-2"
                              title="Remover esta categoria"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="pt-3 pb-4 space-y-3">
                        {/* Label e campoBLabel */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs text-gray-600">Nome da atividade</Label>
                            <Input
                              value={cat.label}
                              onChange={(e) => updateCategoriaDraft(idx, { label: e.target.value })}
                              className="h-8 text-sm mt-1"
                              placeholder="Ex: Reuniões Clínicas"
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-gray-600">Label do campo B</Label>
                            <Input
                              value={cat.campoBLabel}
                              onChange={(e) => updateCategoriaDraft(idx, { campoBLabel: e.target.value })}
                              className="h-8 text-sm mt-1"
                              placeholder="Ex: Tipo de Reunião"
                            />
                          </div>
                        </div>

                        {/* Lista de actos */}
                        <div>
                          <Label className="text-xs text-gray-600 mb-1 block">Actos (opções do dropdown)</Label>
                          <div className="space-y-1.5">
                            {cat.dropdownOptions.length === 0 && (
                              <div className="text-xs text-gray-400 italic px-2 py-1">Nenhum acto. Adicione abaixo.</div>
                            )}
                            {cat.dropdownOptions.map((acto, actoIdx) => {
                              const isDefaultOption = cat.optionIsDefault?.[actoIdx] === true;
                              return (
                                <div key={actoIdx} className="flex items-center gap-2 group">
                                  <div className={`flex-1 rounded-md border px-2 py-1.5 text-sm ${isDefaultOption ? 'border-blue-100 bg-blue-50/40' : 'border-purple-100 bg-purple-50/40'}`}>
                                    {acto}
                                    {isDefaultOption && <span className="ml-2 text-[10px] text-blue-500 uppercase">padrão</span>}
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeActoFromCategoria(idx, actoIdx)}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0 opacity-60 group-hover:opacity-100"
                                    title={isDefaultOption ? 'Remover acto padrão' : 'Remover acto'}
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              );
                            })}
                          </div>

                          {/* Adicionar novo acto */}
                          <AddActoInline onAdd={(acto) => addActoToCategoria(idx, acto)} />
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>

                {/* Adicionar nova categoria */}
                <AddCategoriaInline onAdd={addNovaCategoria} />
              </div>

              <DialogFooter className="flex items-center justify-between gap-2 border-t pt-3 mt-2">
                <AlertDialog open={espResetDialogOpen} onOpenChange={setEspResetDialogOpen}>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" className="text-amber-700 border-amber-200 hover:bg-amber-50 gap-1.5">
                      <RotateCcw className="h-4 w-4" />
                      <span className="hidden sm:inline">Restaurar padrão</span>
                      <span className="sm:hidden">Padrão</span>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Restaurar padrão?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Isto vai apagar todas as categorias e actos personalizados e repor as 6 categorias predefinidas.
                        Os registos já preenchidos NÃO serão apagados, mas podem deixar de corresponder a uma categoria visível.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={handleResetEspSettings} className="bg-amber-600 hover:bg-amber-700">
                        Sim, restaurar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEspSettingsOpen(false)}>
                    Cancelar
                  </Button>
                  <Button size="sm" onClick={handleSaveEspSettings} className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5">
                    <Save className="h-4 w-4" />
                    Guardar
                  </Button>
                </div>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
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
        <p className="text-xs text-gray-400">&copy; {new Date().getFullYear()} Médico Interno &mdash; Criado e Desenvolvido por Oliveira Baltazar, MD</p>
      </footer>
    </div>
  );
}

// ============================================================
// Subcomponentes auxiliares para o Dialog de Configurações
// ============================================================

/** Input inline para adicionar um novo acto a uma categoria */
function AddActoInline({ onAdd }: { onAdd: (acto: string) => void }) {
  const [value, setValue] = useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);

  const submit = () => {
    if (value.trim()) {
      onAdd(value);
      setValue('');
      inputRef.current?.focus();
    }
  };

  return (
    <div className="flex gap-2 mt-2">
      <Input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            submit();
          }
        }}
        placeholder="Novo acto…"
        className="h-8 text-sm flex-1"
      />
      <Button
        type="button"
        size="sm"
        onClick={submit}
        disabled={!value.trim()}
        className="bg-blue-600 hover:bg-blue-700 text-white h-8 gap-1"
      >
        <Plus className="h-3.5 w-3.5" />
        Adicionar
      </Button>
    </div>
  );
}

/** Formulário inline para adicionar uma nova categoria custom */
function AddCategoriaInline({ onAdd }: { onAdd: (label: string, campoBLabel: string, primeiroActo: string) => void }) {
  const [label, setLabel] = useState('');
  const [campoBLabel, setCampoBLabel] = useState('');
  const [primeiroActo, setPrimeiroActo] = useState('');
  const [expanded, setExpanded] = useState(false);

  const submit = () => {
    if (!label.trim()) return;
    onAdd(label, campoBLabel, primeiroActo);
    setLabel('');
    setCampoBLabel('');
    setPrimeiroActo('');
    setExpanded(false);
  };

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="w-full mt-4 flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-blue-200 bg-blue-50/50 p-3 text-blue-700 hover:bg-blue-100 hover:border-blue-400 transition"
      >
        <Plus className="h-4 w-4" />
        <span className="font-medium text-sm">Adicionar nova atividade</span>
      </button>
    );
  }

  return (
    <div className="mt-4 rounded-lg border-2 border-blue-200 bg-blue-50/50 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-sm text-blue-800">Nova Atividade</h4>
        <Button variant="ghost" size="sm" onClick={() => setExpanded(false)} className="h-7 w-7 p-0 text-gray-500">
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <Label className="text-xs text-gray-600">Nome da atividade *</Label>
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Ex: Reuniões Clínicas"
            className="h-8 text-sm mt-1"
            autoFocus
          />
        </div>
        <div>
          <Label className="text-xs text-gray-600">Label do campo B</Label>
          <Input
            value={campoBLabel}
            onChange={(e) => setCampoBLabel(e.target.value)}
            placeholder="Ex: Tipo de Reunião"
            className="h-8 text-sm mt-1"
          />
        </div>
      </div>
      <div>
        <Label className="text-xs text-gray-600">Primeiro acto (opcional)</Label>
        <Input
          value={primeiroActo}
          onChange={(e) => setPrimeiroActo(e.target.value)}
          placeholder="Ex: Sessão Clínica"
          className="h-8 text-sm mt-1"
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={() => setExpanded(false)} className="h-8">
          Cancelar
        </Button>
        <Button
          size="sm"
          onClick={submit}
          disabled={!label.trim()}
          className="bg-blue-600 hover:bg-blue-700 text-white h-8 gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" />
          Criar atividade
        </Button>
      </div>
    </div>
  );
}

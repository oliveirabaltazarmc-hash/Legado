'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  MESES_PT,
  getDiasNoMes,
  createEmptyMedicoInfo,
  createEmptyDiaData,
  createEmptyAvaliacaoData,
  hashPassword,
  type MedicoInfo,
  type DiaData,
  type AvaliacaoData,
  type OutroActo,
  type UserProfile,
} from '@/lib/schema';
import {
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
        // Garantir que a BD está aberta e operacional
        const { db } = await import('@/lib/db');
        try {
          await db.open();
        } catch {
          // BD corrompida — apagar e recriar
          await db.delete();
          await db.open();
        }
        
        const storedId = localStorage.getItem('obmc_current_user_id');
        if (storedId) {
          const userId = parseInt(storedId, 10);
          const user = await getUserById(userId);
          if (user) {
            setCurrentUser(user);
          } else {
            localStorage.removeItem('obmc_current_user_id');
          }
        }
      } catch {
        localStorage.removeItem('obmc_current_user_id');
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
        localStorage.setItem('obmc_current_user_id', result.user.id!.toString());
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
          localStorage.setItem('obmc_current_user_id', user.id!.toString());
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
    localStorage.removeItem('obmc_current_user_id');
    setCurrentUser(null);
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
          <Stethoscope className="h-12 w-12 text-emerald-600 animate-pulse" />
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
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg">
              <Stethoscope className="h-8 w-8 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold text-emerald-800">OBMC</CardTitle>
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
        </Card>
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
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-lg shadow-sm">
        <div className="mx-auto max-w-4xl px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-6 w-6 text-emerald-600" />
              <div>
                <h1 className="text-lg font-bold text-emerald-800 leading-tight">OBMC</h1>
                <p className="text-xs text-emerald-600 leading-tight">Resumo Mensal Médicos</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* User name display */}
              <div className="hidden sm:flex items-center gap-1.5 text-sm text-emerald-700 mr-1">
                <User className="h-3.5 w-3.5" />
                <span className="font-medium max-w-[120px] truncate">{currentUser.nomeMedico}</span>
              </div>
              {mesesGuardados.length > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {mesesGuardados.length} mês{mesesGuardados.length > 1 ? 'es' : ''} guardado{mesesGuardados.length > 1 ? 's' : ''}
                </Badge>
              )}
              <Button
                onClick={handleExport}
                disabled={exporting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                size="sm"
              >
                <Download className="h-4 w-4" />
                {exporting ? 'A exportar...' : 'Exportar Excel'}
              </Button>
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
    </div>
  );
}

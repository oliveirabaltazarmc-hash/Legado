"""
Dicionário completo de códigos de atos médicos — v2.
Classificação por 9 áreas funcionais conforme norma de normalização.

Cada código tem: nome, grupo (área funcional), subgrupo (interno/especialista), local, unidade, keywords.

Grupos (áreas funcionais):
  - consulta_externa: Consultas de especialidade
  - enfermaria: Visitas médicas, interconsultas
  - urgencia: Chamadas noturnas, deslocações, consultas urgentes
  - mcdt: Ecocardiografia, ECG, Holter, procedimentos diagnósticos
  - udic: Cateterismo, angioplastia, cardioversão, pacemaker
  - procedimentos: Gasimetria, pericardiocentese, CVC, RCP, biópsias, pacing
  - relatorios: Relatórios de processo clínico, médico
  - medicina_intensiva: Avaliação do doente crítico, assistência permanente
  - atividade_externa: Deslocação médica à empresa

Locais dos atos (5 fixos + personalizáveis):
  - enfermaria: Enfermaria
  - urgencia: Urgência
  - udic: UDIC
  - mcdt: Meios complementares (MCDTs)
  - consulta_externa: Consulta Externa
"""

ACTOS = {
    # ================================================================
    # CONSULTA EXTERNA — Interno
    # ================================================================
    "01.00.99.10": {
        "nome": "Consulta de especialidade (Interno)",
        "grupo": "consulta_externa",
        "subgrupo": "interno",
        "local": "consulta_externa",
        "unidade": None,
        "keywords": ["consulta", "especialidade", "interno"],
    },
    "01.00.99.16": {
        "nome": "Consulta de especialidade urgente (Interno)",
        "grupo": "consulta_externa",
        "subgrupo": "interno",
        "local": "consulta_externa",
        "unidade": None,
        "keywords": ["consulta", "especialidade", "urgente", "interno", "c.esp.urgente"],
    },

    # CONSULTA EXTERNA — Especialista
    "01.00.99.07": {
        "nome": "Consulta de especialidade",
        "grupo": "consulta_externa",
        "subgrupo": "especialista",
        "local": "consulta_externa",
        "unidade": None,
        "keywords": ["consulta", "especialidade"],
    },
    "01.00.99.13": {
        "nome": "Consulta de especialidade urgente",
        "grupo": "consulta_externa",
        "subgrupo": "especialista",
        "local": "consulta_externa",
        "unidade": None,
        "keywords": ["consulta", "especialidade", "urgente", "c.esp.urgente"],
    },

    # ================================================================
    # ENFERMARIA — Interno
    # ================================================================
    "01.02.02.01": {
        "nome": "Visita médica (R1)",
        "grupo": "enfermaria",
        "subgrupo": "interno",
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["visita", "r1", "passagem geral"],
    },
    "01.02.02.02": {
        "nome": "Visita médica (R2)",
        "grupo": "enfermaria",
        "subgrupo": "interno",
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["visita", "r2", "observação", "observacao"],
    },
    "01.02.02.03": {
        "nome": "Visita médica (R3)",
        "grupo": "enfermaria",
        "subgrupo": "interno",
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["visita", "r3"],
    },
    "01.02.02.04": {
        "nome": "Visita médica (R4)",
        "grupo": "enfermaria",
        "subgrupo": "interno",
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["visita", "r4"],
    },
    "01.02.02.05": {
        "nome": "Visita médica (R5)",
        "grupo": "enfermaria",
        "subgrupo": "interno",
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["visita", "r5"],
    },

    # ENFERMARIA — Especialista
    "01.03.99.06": {
        "nome": "Visita médica",
        "grupo": "enfermaria",
        "subgrupo": "especialista",
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["visita médica", "visita"],
    },
    "01.03.99.05": {
        "nome": "Interconsulta",
        "grupo": "enfermaria",
        "subgrupo": "especialista",
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["interconsulta"],
    },
    "01.03.00.27": {
        "nome": "Atenção médica diferenciada",
        "grupo": "enfermaria",
        "subgrupo": "especialista",
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["atenção", "atencao", "diferenciada"],
    },

    # ================================================================
    # URGÊNCIA
    # ================================================================
    "01.03.99.07": {
        "nome": "Chamada noturna",
        "grupo": "urgencia",
        "subgrupo": None,
        "local": "urgencia",
        "unidade": None,
        "keywords": ["chamada", "noturna", "nocturna"],
    },
    "01.03.99.19": {
        "nome": "Deslocação do especialista",
        "grupo": "urgencia",
        "subgrupo": None,
        "local": "urgencia",
        "unidade": None,
        "keywords": ["deslocação", "deslocacao", "especialista"],
    },
    "01.03.99.03": {
        "nome": "Encaminhamento para Especialista",
        "grupo": "urgencia",
        "subgrupo": None,
        "local": "urgencia",
        "unidade": None,
        "keywords": ["encaminhamento", "especialista"],
    },
    "01.05.00.40": {
        "nome": "Consulta urgente não presencial",
        "grupo": "urgencia",
        "subgrupo": None,
        "local": "urgencia",
        "unidade": None,
        "keywords": ["consulta", "urgente", "não presencial", "nao presencial", "sem chamada", "c.esp.urgente"],
    },

    # ================================================================
    # MEIOS COMPLEMENTARES DE DIAGNÓSTICO (MCDT) — Ecocardiografia
    # ================================================================
    "09.00.03.01": {
        "nome": "Ecocardiograma transtorácico sem Doppler",
        "grupo": "mcdt",
        "subgrupo": "ecocardiografia",
        "local": "mcdt",
        "unidade": None,
        "keywords": ["ecocardiografia", "ecocardiograma", "ett", "transtorácica", "transtoracica", "sem doppler"],
    },
    "09.00.03.02": {
        "nome": "Ecocardiograma transtorácico com Doppler",
        "grupo": "mcdt",
        "subgrupo": "ecocardiografia",
        "local": "mcdt",
        "unidade": None,
        "keywords": ["ecocardiografia", "ecocardiograma", "ett", "doppler", "transtorácica", "transtoracica"],
    },
    "09.00.03.03": {
        "nome": "Ecocardiograma transesofágico",
        "grupo": "mcdt",
        "subgrupo": "ecocardiografia",
        "local": "mcdt",
        "unidade": None,
        "keywords": ["ecocardiografia", "ecocardiograma", "ete", "transesofágica", "transesofagica"],
    },
    "09.00.03.04": {
        "nome": "Ecocardiograma de sobrecarga",
        "grupo": "mcdt",
        "subgrupo": "ecocardiografia",
        "local": "mcdt",
        "unidade": None,
        "keywords": ["ecocardiografia", "ecocardiograma", "ett", "sobrecarga", "esforço", "esforco"],
    },
    "09.00.03.05": {
        "nome": "Ecocardiograma intraoperatório",
        "grupo": "mcdt",
        "subgrupo": "ecocardiografia",
        "local": "mcdt",
        "unidade": None,
        "keywords": ["ecocardiografia", "ecocardiograma", "ett", "intra", "operatória", "operatoria"],
    },
    "09.01.03.06": {
        "nome": "Ecocardiograma com contraste",
        "grupo": "mcdt",
        "subgrupo": "ecocardiografia",
        "local": "mcdt",
        "unidade": None,
        "keywords": ["ecocardiografia", "ecocardiograma", "ett", "contraste"],
    },

    # MCDT — Eletrocardiografia
    "09.00.00.03": {
        "nome": "ECG",
        "grupo": "mcdt",
        "subgrupo": "eletrocardiografia",
        "local": "mcdt",
        "unidade": None,
        "keywords": ["electrocardiograma", "ecg", "12 deriva"],
    },
    "09.00.00.08": {
        "nome": "Holter de 24 horas",
        "grupo": "mcdt",
        "subgrupo": "eletrocardiografia",
        "local": "mcdt",
        "unidade": None,
        "keywords": ["holter", "monitorização", "monitorizacao", "24 horas", "electrocardiográfica"],
    },

    # ================================================================
    # UDIC — Unidade de Diagnóstico e Intervenção Cardiovascular
    # ================================================================
    "09.03.00.01": {
        "nome": "Cateterismo cardíaco direito",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["cateterismo", "cat", "direito", "cardíaco", "cardiaco"],
    },
    "09.02.00.02": {
        "nome": "Implantação de cateter Swan-Ganz",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["swan", "ganz", "cateter", "implantação", "implantacao"],
    },
    "09.04.00.01": {
        "nome": "Cardioversão elétrica eletiva",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["cardioversão", "cardioversao", "cve", "eletiva", "elétrica", "eletrica"],
    },
    "09.04.05.07": {
        "nome": "Interrogação de CDI",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["interrogação", "interrogacao", "cdi", "desfibrilador"],
    },
    "09.04.04.01": {
        "nome": "Pacing temporário (endovenoso)",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["pacing", "temporário", "temporario", "endovenosa", "endovenoso"],
    },
    "09.05.03.01": {
        "nome": "Pacing temporário (epicárdico)",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["pacing", "temporário", "temporario", "epicárdica", "epicardica", "epicárdico"],
    },
    "09.05.03.08": {
        "nome": "Remoção de sistema de pacemaker",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["remoção", "remocao", "pacemaker", "sistema"],
    },

    # UDIC — Atos implícitos (sem código próprio, usam código genérico)
    "UDIC.CORON.DIAG": {
        "nome": "Coronariografia diagnóstica",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["coronariografia", "diagnóstica", "diagnostica", "coronária", "coronaria"],
    },
    "UDIC.CORON.ANGIO": {
        "nome": "Coronariografia + Angioplastia",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["coronariografia", "angioplastia", "coronária", "coronaria"],
    },
    "UDIC.ANGIO.CORON": {
        "nome": "Angioplastia coronária",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["angioplastia", "coronária", "coronaria"],
    },
    "UDIC.CAT.ESQ": {
        "nome": "Cateterismo esquerdo",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["cateterismo", "esquerdo", "cat esq"],
    },
    "UDIC.EF": {
        "nome": "Estudo eletrofisiológico",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["estudo", "eletrofisiológico", "eletrofisiologico", "ef "],
    },
    "UDIC.ABLACAO": {
        "nome": "Ablação",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["ablação", "ablacao", "ablation"],
    },
    "UDIC.PM.IMPL": {
        "nome": "Implante de pacemaker",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["implante", "pacemaker", "pm "],
    },
    "UDIC.CDI.IMPL": {
        "nome": "Implante de CDI",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["implante", "cdi", "desfibrilador"],
    },
    "UDIC.CRT.IMPL": {
        "nome": "Implante de CRT",
        "grupo": "udic",
        "subgrupo": None,
        "local": "udic",
        "unidade": None,
        "keywords": ["implante", "crt", "ressincronização", "ressincronizacao"],
    },

    # ================================================================
    # PROCEDIMENTOS
    # ================================================================
    "02.99.01.07": {
        "nome": "Gasimetria arterial",
        "grupo": "procedimentos",
        "subgrupo": None,
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["gasimetria", "gasometria", "arterial"],
    },
    "02.00.00.04": {
        "nome": "Pericardiocentese",
        "grupo": "procedimentos",
        "subgrupo": None,
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["pericardiocentese"],
    },
    "02.99.01.05": {
        "nome": "Cateter venoso central",
        "grupo": "procedimentos",
        "subgrupo": None,
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["cateter", "venoso", "central", "cvc"],
    },
    "02.06.00.28": {
        "nome": "Reanimação cardiopulmonar",
        "grupo": "procedimentos",
        "subgrupo": None,
        "local": "urgencia",
        "unidade": None,
        "keywords": ["rcp", "reanimação", "reanimacao", "cardiopulmonar"],
    },
    "80.90.01.02": {
        "nome": "Biópsia miocárdica",
        "grupo": "procedimentos",
        "subgrupo": None,
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["biópsia", "biopsia", "miocárdica", "miocardica"],
    },
    "80.90.01.03": {
        "nome": "Biópsia pericárdica",
        "grupo": "procedimentos",
        "subgrupo": None,
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["biópsia", "biopsia", "pericárdica", "pericardica"],
    },
    "02.06.00.60": {
        "nome": "Pacing externo",
        "grupo": "procedimentos",
        "subgrupo": None,
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["pacing", "externo"],
    },
    "02.03.00.54": {
        "nome": "Pacemaker externo",
        "grupo": "procedimentos",
        "subgrupo": None,
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["pacemaker", "externo"],
    },

    # ================================================================
    # RELATÓRIOS E DOCUMENTAÇÃO CLÍNICA
    # ================================================================
    "01.03.00.04": {
        "nome": "Relatório de processo clínico",
        "grupo": "relatorios",
        "subgrupo": None,
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["relatório", "relatorio", "processo", "clínico", "clinico"],
    },
    "02.06.00.20": {
        "nome": "Relatório médico",
        "grupo": "relatorios",
        "subgrupo": None,
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["relatório", "relatorio", "médico", "medico"],
    },
    "07.00.00.18": {
        "nome": "Relatório médico baseado no processo clínico",
        "grupo": "relatorios",
        "subgrupo": None,
        "local": "enfermaria",
        "unidade": None,
        "keywords": ["relatório", "relatorio", "médico", "medico", "processo", "clínico", "clinico", "baseado"],
    },

    # ================================================================
    # MEDICINA INTENSIVA
    # ================================================================
    "01.03.00.07": {
        "nome": "Avaliação inicial do doente crítico",
        "grupo": "medicina_intensiva",
        "subgrupo": None,
        "local": "urgencia",
        "unidade": "1h",
        "keywords": ["avaliação", "avaliacao", "inicial", "doente", "crítico", "critico"],
    },
    "01.03.00.08": {
        "nome": "Assistência permanente adicional",
        "grupo": "medicina_intensiva",
        "subgrupo": None,
        "local": "urgencia",
        "unidade": "a cada hora",
        "keywords": ["assistência", "assistencia", "permanente", "adicional"],
    },

    # ================================================================
    # ATIVIDADE EXTERNA
    # ================================================================
    "01.03.00.31": {
        "nome": "Deslocação médica à empresa",
        "grupo": "atividade_externa",
        "subgrupo": None,
        "local": "consulta_externa",
        "unidade": None,
        "keywords": ["deslocação", "deslocacao", "médica", "medica", "empresa"],
    },
}

# ================================================================
# Ordem dos grupos para exibição/agrupamento (9 áreas funcionais)
# ================================================================
GRUPO_ORDEM = [
    "consulta_externa",
    "enfermaria",
    "urgencia",
    "mcdt",
    "udic",
    "procedimentos",
    "relatorios",
    "medicina_intensiva",
    "atividade_externa",
]

GRUPO_NOMES = {
    "consulta_externa": "CONSULTA EXTERNA",
    "enfermaria": "ENFERMARIA",
    "urgencia": "URGÊNCIA",
    "mcdt": "MEIOS COMPLEMENTARES (MCDTs)",
    "udic": "UDIC",
    "procedimentos": "PROCEDIMENTOS",
    "relatorios": "RELATÓRIOS",
    "medicina_intensiva": "MEDICINA INTENSIVA",
    "atividade_externa": "ATIVIDADE EXTERNA",
}

# Locais dos atos (5 fixos)
LOCAIS_DEFAULT = [
    {"key": "enfermaria", "nome": "Enfermaria"},
    {"key": "urgencia", "nome": "Urgência"},
    {"key": "udic", "nome": "UDIC"},
    {"key": "mcdt", "nome": "Meios complementares (MCDTs)"},
    {"key": "consulta_externa", "nome": "Consulta Externa"},
]

# Mapeamento de termos do PDF para UDIC (classificação especial)
UDIC_KEYWORDS = [
    "coronariografia", "angioplastia", "cateterismo esquerdo",
    "estudo eletrofisiológico", "ablação", "ablacao",
    "implante de pacemaker", "implante de cdi", "implante de crt",
    "cateterismo cardíaco esquerdo",
]


def match_acto_by_code(text: str) -> dict | None:
    """
    Tenta extrair um código XX.XX.XX.XX do texto e devolver o ato correspondente.
    """
    import re
    match = re.search(r'(\d{2}\.\d{2}\.\d{2}\.\d{2})', text)
    if match:
        code = match.group(1)
        if code in ACTOS:
            return {"codigo": code, **ACTOS[code]}
    return None


def match_acto_by_description(descricao: str) -> dict | None:
    """
    Faz matching fuzzy de uma descrição extraída do PDF com os atos do dicionário.
    Usa um sistema de pontuação: mais palavras-chave encontradas = melhor match.
    """
    desc_lower = descricao.lower().strip()
    best_match = None
    best_score = 0

    for code, ato in ACTOS.items():
        keywords = ato.get("keywords", [])
        score = 0
        for kw in keywords:
            if kw in desc_lower:
                score += 1
        # Bonus se o nome do ato aparece na descrição
        nome_lower = ato["nome"].lower()
        nome_parts = [p for p in nome_lower.split() if len(p) > 2]
        for part in nome_parts:
            if part in desc_lower:
                score += 0.5

        if score > best_score:
            best_score = score
            best_match = {"codigo": code, **ato}

    # Minimum threshold: at least 1 keyword match
    if best_score >= 1:
        return best_match
    return None


def _check_udic_override(descricao: str, result: dict) -> dict:
    """
    Verifica se a descrição contém termos de UDIC e, se sim,
    reclassifica o ato para UDIC (mesmo que o código pertencesse a outro grupo).
    """
    desc_lower = descricao.lower()
    for kw in UDIC_KEYWORDS:
        if kw in desc_lower:
            result["grupo"] = "udic"
            result["local"] = "udic"
            break
    return result


def match_acto(text: str, descricao: str = "") -> dict:
    """
    Tenta matching por código primeiro, depois por descrição.
    Inclui verificação de UDIC override.
    Retorna dict com: codigo, nome, grupo, subgrupo, local, unidade, keywords
    Se não encontrar, retorna dict com codigo_conhecido=False.
    """
    # 1. Tentar extrair código do texto
    result = match_acto_by_code(text)
    if result:
        result["codigo_conhecido"] = True
        # Verificar UDIC override
        desc = descricao or text
        result = _check_udic_override(desc, result)
        return result

    # 2. Tentar matching por descrição
    desc = descricao or text
    result = match_acto_by_description(desc)
    if result:
        result["codigo_conhecido"] = True
        result = _check_udic_override(desc, result)
        return result

    # 3. Não encontrado
    return {
        "codigo": "",
        "nome": descricao or text,
        "grupo": "outros",
        "subgrupo": None,
        "local": "",
        "unidade": None,
        "keywords": [],
        "codigo_conhecido": False,
    }


def get_grupo_for_local(local_key: str) -> str:
    """
    Dado um local, devolve o grupo principal associado.
    Usado pelo extract_pdf para atribuir local automaticamente.
    """
    local_to_grupo = {
        "enfermaria": "enfermaria",
        "urgencia": "urgencia",
        "udic": "udic",
        "mcdt": "mcdt",
        "consulta_externa": "consulta_externa",
    }
    return local_to_grupo.get(local_key, "outros")


def get_actos_list_for_frontend() -> list:
    """
    Devolve a lista de atos formatada para o frontend (combobox).
    Ordenada por grupo e depois por código.
    """
    result = []
    for code, ato in ACTOS.items():
        result.append({
            "codigo": code,
            "nome": ato["nome"],
            "grupo": ato["grupo"],
            "grupo_nome": GRUPO_NOMES.get(ato["grupo"], "OUTROS"),
            "subgrupo": ato.get("subgrupo"),
            "local": ato.get("local", ""),
            "unidade": ato.get("unidade"),
        })

    # Ordenar por grupo (segundo GRUPO_ORDEM) e depois por código
    grupo_rank = {g: i for i, g in enumerate(GRUPO_ORDEM)}
    grupo_rank["outros"] = 999
    result.sort(key=lambda x: (grupo_rank.get(x["grupo"], 999), x["codigo"]))
    return result


def get_locais_list() -> list:
    """Devolve a lista de locais para o frontend."""
    return LOCAIS_DEFAULT.copy()


if __name__ == "__main__":
    # Test
    test_cases = [
        ("01.05.00.40 - 527 - C.Esp.Urgente - Sem Chamada", "C.Esp.Urgente - Sem Chamada"),
        ("09.00.03.02 - Ecocardiografia, associada a ecografia Doppler, pulsada ou contínua, com análise espectral", ""),
        ("09.00.00.03 - Electrocardiograma simples de 12 derivações com interpretação e relatório", ""),
        ("09.00.00.08 - Monitorização electrocardiográfica contínua prolongada por método de Holter", ""),
        ("01.03.99.07 - Chamada Nocturna de Especialista", ""),
        ("01.02.02.01 - R1-Passagem Geral EQ.R", ""),
        ("Coronariografia diagnóstica", ""),
        ("Implante de pacemaker", ""),
        ("Encaminhamento / Especialista", ""),
        ("Gasimetria arterial", ""),
        ("Avaliação inicial do doente crítico", ""),
        ("Relatório de processo clínico", ""),
        ("Deslocação médica à empresa", ""),
    ]

    print("=== TESTES DE MATCHING ===")
    for text, desc in test_cases:
        r = match_acto(text, desc)
        if r["codigo_conhecido"]:
            print(f"  OK  {r['codigo']} -> {r['nome']} [{r['grupo']}] local={r['local']}")
        else:
            print(f"  ??? NAO ENCONTRADO: {desc or text}")

    print(f"\nTotal de atos: {len(ACTOS)}")
    print(f"Grupos: {GRUPO_ORDEM}")

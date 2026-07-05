"""
Dicionário completo de códigos de atos médicos.
Cada código tem: nome, grupo, unidade (opcional), e palavras-chave para matching com PDF.

Grupos de agrupamento para o MAPA:
  - enfermaria: internamento, R1-R5, visitas, interconsultas, relatórios
  - urgencia: consultas urgentes, chamadas noturnas, RCP, avaliação doente crítico
  - mcdt: exames complementares (ETT, ECG, gasimetria, biópsias, pacing, cateterismos)
  - consulta_externa: consultas de especialidade, atenção diferenciada, deslocações

Nomes dos grupos para exibição:
  - enfermaria -> "ENFERMARIA"
  - urgencia -> "URGÊNCIA"
  - mcdt -> "MEIOS COMPLEMENTARES"
  - consulta_externa -> "CONSULTA EXTERNA"
"""

ACTOS = {
    # === INTERNO / ENFERMARIA ===
    "01.02.02.01": {
        "nome": "R1 - Passagem geral",
        "grupo": "enfermaria",
        "unidade": None,
        "keywords": ["passagem geral", "r1"],
    },
    "01.02.02.02": {
        "nome": "R2 - Observação deonte int M.R",
        "grupo": "enfermaria",
        "unidade": None,
        "keywords": ["observação", "observacao", "deonte", "r2"],
    },
    "01.02.02.03": {
        "nome": "R3 - AT Esp. Resp. Com",
        "grupo": "enfermaria",
        "unidade": None,
        "keywords": ["at esp", "resp com", "r3"],
    },
    "01.02.02.04": {
        "nome": "R4 - Med Resp - Med Emerg",
        "grupo": "enfermaria",
        "unidade": None,
        "keywords": ["med resp", "med emerg", "r4"],
    },
    "01.02.02.05": {
        "nome": "R5 - Resposta Emerg e Reanima",
        "grupo": "urgencia",
        "unidade": None,
        "keywords": ["resposta emerg", "reanima", "r5"],
    },
    "01.00.99.16": {
        "nome": "Consulta de especialidade urgente - Interno",
        "grupo": "urgencia",
        "unidade": None,
        "keywords": ["consulta", "especialidade", "urgente", "interno", "c.esp.urgente"],
    },
    "01.00.99.10": {
        "nome": "Consulta de especialidade - Interno",
        "grupo": "enfermaria",
        "unidade": None,
        "keywords": ["consulta", "especialidade", "interno"],
    },

    # === ESPECIALISTA ===
    "01.00.99.13": {
        "nome": "Consulta de especialidade urgente",
        "grupo": "urgencia",
        "unidade": None,
        "keywords": ["consulta", "especialidade", "urgente", "c.esp.urgente"],
    },
    "01.00.99.07": {
        "nome": "Consulta de especialidade",
        "grupo": "consulta_externa",
        "unidade": None,
        "keywords": ["consulta", "especialidade"],
    },
    "01.03.99.06": {
        "nome": "Visita médica",
        "grupo": "enfermaria",
        "unidade": None,
        "keywords": ["visita"],
    },
    "01.03.99.05": {
        "nome": "Interconsulta",
        "grupo": "enfermaria",
        "unidade": None,
        "keywords": ["interconsulta"],
    },
    "01.03.00.27": {
        "nome": "Atenção médica diferenciada",
        "grupo": "consulta_externa",
        "unidade": None,
        "keywords": ["atenção", "atencao", "diferenciada"],
    },
    "01.03.99.07": {
        "nome": "Chamada noturna",
        "grupo": "urgencia",
        "unidade": None,
        "keywords": ["chamada", "noturna", "nocturna"],
    },
    "01.03.99.19": {
        "nome": "Deslocação do especialista",
        "grupo": "consulta_externa",
        "unidade": None,
        "keywords": ["deslocação", "deslocacao", "especialista"],
    },

    # === MCDTs ===
    "09.00.03.01": {
        "nome": "ETT s/ doppler",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["ecocardiografia", "ecocardiograma", "ett", "transtorácica", "transtoracica"],
    },
    "09.00.03.02": {
        "nome": "ETT c/ doppler",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["ecocardiografia", "ecocardiograma", "ett", "doppler", "transtorácica", "transtoracica"],
    },
    "09.00.03.03": {
        "nome": "ETE",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["ecocardiografia", "ecocardiograma", "ete", "transesofágica", "transesofagica"],
    },
    "09.00.03.04": {
        "nome": "ETT sobrecarga",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["ecocardiografia", "ecocardiograma", "ett", "sobrecarga", "esforço", "esforco"],
    },
    "09.00.03.05": {
        "nome": "ETT intra op",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["ecocardiografia", "ecocardiograma", "ett", "intra", "operatória", "operatoria"],
    },
    "09.01.03.06": {
        "nome": "ETT c/ contraste",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["ecocardiografia", "ecocardiograma", "ett", "contraste"],
    },
    "09.00.00.03": {
        "nome": "ECG 12 c/ relatório",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["electrocardiograma", "ecg", "12 deriva", "electrocardiograma"],
    },

    # === ACTOS GERAIS ===
    "01.03.00.04": {
        "nome": "Relatório de processo clínico",
        "grupo": "enfermaria",
        "unidade": None,
        "keywords": ["relatório", "relatorio", "processo", "clínico", "clinico"],
    },
    "02.06.00.20": {
        "nome": "Relatório médico",
        "grupo": "enfermaria",
        "unidade": None,
        "keywords": ["relatório", "relatorio", "médico", "medico"],
    },
    "07.00.00.18": {
        "nome": "Relatório médico c/ base no PC",
        "grupo": "enfermaria",
        "unidade": None,
        "keywords": ["relatório", "relatorio", "médico", "medico", "processo"],
    },
    "01.03.00.07": {
        "nome": "Avaliação tto inicial do doente crítico",
        "grupo": "urgencia",
        "unidade": "1h",
        "keywords": ["avaliação", "avaliacao", "tto", "doente", "crítico", "critico"],
    },
    "01.03.00.08": {
        "nome": "Assistência permanente adicional",
        "grupo": "urgencia",
        "unidade": "a cada hora",
        "keywords": ["assistência", "assistencia", "permanente", "adicional"],
    },
    "01.03.00.31": {
        "nome": "Deslocação médica a empresa",
        "grupo": "consulta_externa",
        "unidade": None,
        "keywords": ["deslocação", "deslocacao", "médica", "medica", "empresa"],
    },
    "01.03.99.03": {
        "nome": "Encaminhamento / Especialista",
        "grupo": "consulta_externa",
        "unidade": None,
        "keywords": ["encaminhamento"],
    },
    "02.99.01.07": {
        "nome": "Gasimetria",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["gasimetria", "gasometria"],
    },
    "02.00.00.04": {
        "nome": "Pericardiocentese",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["pericardiocentese"],
    },
    "09.04.00.01": {
        "nome": "CVE eletiva",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["cve", "valvuloplastia", "eletiva"],
    },
    "09.04.05.07": {
        "nome": "Interrogação de CDI",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["interrogação", "interrogacao", "cdi", "desfibrilador"],
    },
    "02.06.00.28": {
        "nome": "RCP",
        "grupo": "urgencia",
        "unidade": None,
        "keywords": ["rcp", "reanimação", "reanimacao", "cardiopulmonar"],
    },
    "80.90.01.02": {
        "nome": "Biopsia miocárdica",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["biópsia", "biopsia", "miocárdica", "miocardica"],
    },
    "80.90.01.03": {
        "nome": "Biopsia pericárdica",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["biópsia", "biopsia", "pericárdica", "pericardica"],
    },
    "09.02.00.02": {
        "nome": "Implantação de cateter Swan-Ganz",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["swan", "ganz", "cateter", "implantação", "implantacao"],
    },
    "09.04.04.01": {
        "nome": "Pacing temporário (via endovenosa)",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["pacing", "temporário", "temporario", "endovenosa"],
    },
    "09.05.03.01": {
        "nome": "Pacing temporário (via epicárdica)",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["pacing", "temporário", "temporario", "epicárdica", "epicardica"],
    },
    "02.06.00.60": {
        "nome": "Pacing externo",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["pacing", "externo"],
    },
    "02.03.00.54": {
        "nome": "Pacemaker externo (alt)",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["pacemaker", "externo"],
    },
    "09.05.03.08": {
        "nome": "Remoção de sistema de pacemaker",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["remoção", "remocao", "pacemaker"],
    },
    "02.99.01.05": {
        "nome": "Cateter venoso central",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["cateter", "venoso", "central"],
    },
    "09.03.00.01": {
        "nome": "CAT direito",
        "grupo": "mcdt",
        "unidade": None,
        "keywords": ["cat", "direito", "cateterismo", "cardíaco", "cardiaco"],
    },
}

# Ordem dos grupos para exibição/agrupamento
GRUPO_ORDEM = ["enfermaria", "urgencia", "mcdt", "consulta_externa"]

GRUPO_NOMES = {
    "enfermaria": "ENFERMARIA",
    "urgencia": "URGÊNCIA",
    "mcdt": "MEIOS COMPLEMENTARES",
    "consulta_externa": "CONSULTA EXTERNA",
}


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
        # Split nome into meaningful parts (skip short words)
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


def match_acto(text: str, descricao: str = "") -> dict:
    """
    Tenta matching por código primeiro, depois por descrição.
    Retorna dict com: codigo, nome, grupo, unidade, keywords
    Se não encontrar, retorna dict com codigo_conhecido=False.
    """
    # 1. Tentar extrair código do texto
    result = match_acto_by_code(text)
    if result:
        result["codigo_conhecido"] = True
        return result

    # 2. Tentar matching por descrição
    desc = descricao or text
    result = match_acto_by_description(desc)
    if result:
        result["codigo_conhecido"] = True
        return result

    # 3. Não encontrado
    return {
        "codigo": "",
        "nome": descricao or text,
        "grupo": "outros",
        "unidade": None,
        "keywords": [],
        "codigo_conhecido": False,
    }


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
            "unidade": ato.get("unidade"),
        })

    # Ordenar por grupo (segundo GRUPO_ORDEM) e depois por código
    grupo_rank = {g: i for i, g in enumerate(GRUPO_ORDEM)}
    grupo_rank["outros"] = 999
    result.sort(key=lambda x: (grupo_rank.get(x["grupo"], 999), x["codigo"]))
    return result


if __name__ == "__main__":
    # Test
    test_cases = [
        ("01.05.00.40 - 527 - C.Esp.Urgente - Sem Chamada", "C.Esp.Urgente - Sem Chamada"),
        ("Ecocardiografia, associada a ecografia Doppler, pulsada ou contínua, com análise espectral", ""),
        ("Electrocardiograma simples de 12 derivações com interpretação e relatório", ""),
        ("Encaminhamento / Especialista", ""),
        ("Gasimetria arterial", ""),
        ("09.00.03.02 - ETT c/ doppler", ""),
    ]

    print("=== TESTES DE MATCHING ===")
    for text, desc in test_cases:
        r = match_acto(text, desc)
        if r["codigo_conhecido"]:
            print(f"  {r['codigo']} -> {r['nome']} [{r['grupo']}]")
        else:
            print(f"  NAO ENCONTRADO: {desc or text}")
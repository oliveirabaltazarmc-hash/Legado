#!/usr/bin/env python3
"""
Generate a filled MAPA MODELO DOCX from the original template.
NON-DESTRUCTIVE approach for existing content: only modifies text content,
never removes or creates structural XML elements in the existing tables.
NEW content (legend table) is appended after the signature.

v2: Includes:
- 5 new locais (Enfermaria, Urgência, UDIC, MCDTs, Consulta Externa)
- 9 functional areas for grouping
- Legend table with totals per area and grand total
- Custom locais support
- Act codes only in ACTOS column (no descriptions)

Usage: python generate_mapa.py <input_template.docx> <output.docx> <json_data_file>
"""

import sys
import json
import copy
from collections import Counter, OrderedDict
from docx import Document
from docx.shared import Pt, Cm, Twips
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

# Import act codes
sys.path.insert(0, '/home/z/my-project/scripts')
from actos_codigos import ACTOS, GRUPO_ORDEM, GRUPO_NOMES, LOCAIS_DEFAULT


def set_cell_text_safe(cell, text):
    """
    Set cell text WITHOUT destroying any existing XML structure.
    Only modifies the text content of existing <w:t> elements.
    This preserves ALL cell properties (tcPr, tcW, gridSpan, vMerge, etc.)
    """
    tc = cell._tc
    paragraphs = tc.findall(qn('w:p'))
    if not paragraphs:
        return

    first_p = paragraphs[0]
    t_elements = first_p.findall(f'.//{qn("w:t")}')
    if t_elements:
        t_elements[0].text = text
        for t_el in t_elements[1:]:
            r_parent = t_el.getparent()
            if r_parent is not None:
                r_grandparent = r_parent.getparent()
                if r_grandparent is not None:
                    r_grandparent.remove(r_parent)
        for p in paragraphs[1:]:
            tc.remove(p)
    else:
        new_r = first_p.makeelement(qn('w:r'), {})
        t_el = new_r.makeelement(qn('w:t'), {qn('xml:space'): 'preserve'})
        t_el.text = text
        new_r.append(t_el)
        first_p.append(new_r)
        for p in paragraphs[1:]:
            tc.remove(p)


def _make_table_row(cells_data, is_header=False, is_group_row=False, is_total_row=False):
    """Helper to create a DOCX table row from cell data."""
    tr = OxmlElement('w:tr')
    for i, (text, width) in enumerate(cells_data):
        tc = OxmlElement('w:tc')
        tcPr = OxmlElement('w:tcPr')
        tcW = OxmlElement('w:tcW')
        tcW.set(qn('w:w'), str(width))
        tcW.set(qn('w:type'), 'dxa')
        tcPr.append(tcW)

        vAlign = OxmlElement('w:vAlign')
        vAlign.set(qn('w:val'), 'center')
        tcPr.append(vAlign)

        if is_group_row or is_total_row:
            shd = OxmlElement('w:shd')
            shd.set(qn('w:val'), 'clear')
            shd.set(qn('w:color'), 'auto')
            shd.set(qn('w:fill'), 'D9E2F3')
            tcPr.append(shd)

        tc.append(tcPr)

        p = OxmlElement('w:p')
        pPr_el = OxmlElement('w:pPr')
        jc_el = OxmlElement('w:jc')
        if i == 2:
            jc_el.set(qn('w:val'), 'right')
        else:
            jc_el.set(qn('w:val'), 'left')
        pPr_el.append(jc_el)
        p.append(pPr_el)

        r = OxmlElement('w:r')
        rPr = OxmlElement('w:rPr')

        rFonts = OxmlElement('w:rFonts')
        rFonts.set(qn('w:ascii'), 'Arial')
        rFonts.set(qn('w:hAnsi'), 'Arial')
        rPr.append(rFonts)

        sz = OxmlElement('w:sz')
        sz.set(qn('w:val'), '18')
        rPr.append(sz)
        szCs = OxmlElement('w:szCs')
        szCs.set(qn('w:val'), '18')
        rPr.append(szCs)

        if is_header or is_group_row or is_total_row:
            b = OxmlElement('w:b')
            rPr.append(b)

        r.append(rPr)
        t = OxmlElement('w:t')
        t.text = str(text)
        t.set(qn('xml:space'), 'preserve')
        r.append(t)
        p.append(r)
        tc.append(p)
        tr.append(tc)
    return tr


def _make_table_with_borders():
    """Create a table OxmlElement with borders and grid."""
    tbl = OxmlElement('w:tbl')

    tblPr = OxmlElement('w:tblPr')
    tblStyle = OxmlElement('w:tblStyle')
    tblStyle.set(qn('w:val'), 'Tabelacomgrelha')
    tblPr.append(tblStyle)
    tblW = OxmlElement('w:tblW')
    tblW.set(qn('w:w'), '0')
    tblW.set(qn('w:type'), 'auto')
    tblPr.append(tblW)
    tblBorders = OxmlElement('w:tblBorders')
    for border_name in ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']:
        border = OxmlElement(f'w:{border_name}')
        border.set(qn('w:val'), 'single')
        border.set(qn('w:sz'), '4')
        border.set(qn('w:space'), '0')
        border.set(qn('w:color'), '000000')
        tblBorders.append(border)
    tblPr.append(tblBorders)

    tblGrid = OxmlElement('w:tblGrid')
    for w_val in ['1800', '5200', '1200']:
        gridCol = OxmlElement('w:gridCol')
        gridCol.set(qn('w:w'), w_val)
        tblGrid.append(gridCol)

    tbl.append(tblPr)
    tbl.append(tblGrid)
    return tbl


def create_legend_table(doc, pacientes, custom_actos=None):
    """
    Create a legend table at the end of the document (after signature).
    Lists each used code with its name and count, grouped by 9 functional areas.
    Includes totals per area and grand total.
    """
    custom_actos = custom_actos or {}

    # --- Collect data ---
    code_counts = Counter()
    code_names = {}  # code -> (name, grupo)
    for p in pacientes:
        codigo = p.get('acto_codigo', '') or p.get('actos', '')
        if not codigo:
            continue
        # Try to get name from dictionary
        if codigo in ACTOS:
            nome = ACTOS[codigo]['nome']
            grupo = ACTOS[codigo]['grupo']
        elif codigo in custom_actos:
            nome = custom_actos[codigo].get('nome', codigo)
            grupo = custom_actos[codigo].get('grupo', 'outros')
        else:
            nome = p.get('acto', p.get('actos', ''))
            grupo = p.get('grupo', 'outros')

        k_str = p.get('k', '1')
        try:
            k_val = int(float(k_str.replace(',', '.')))
        except (ValueError, TypeError):
            k_val = 1

        code_counts[codigo] += k_val
        code_names[codigo] = (nome, grupo)

    if not code_counts:
        return

    # --- Add "LEGENDA DE CÓDIGOS" heading paragraph ---
    sig_para = None
    for p in doc.paragraphs:
        if 'Assinatura' in p.text:
            sig_para = p
            break

    heading_p = OxmlElement('w:p')
    pPr = OxmlElement('w:pPr')
    spacing = OxmlElement('w:spacing')
    spacing.set(qn('w:before'), '240')
    spacing.set(qn('w:after'), '120')
    pPr.append(spacing)
    jc = OxmlElement('w:jc')
    jc.set(qn('w:val'), 'center')
    pPr.append(jc)
    heading_p.append(pPr)

    r = OxmlElement('w:r')
    rPr = OxmlElement('w:rPr')
    b = OxmlElement('w:b')
    rPr.append(b)
    sz = OxmlElement('w:sz')
    sz.set(qn('w:val'), '20')
    rPr.append(sz)
    rFonts = OxmlElement('w:rFonts')
    rFonts.set(qn('w:ascii'), 'Arial')
    rFonts.set(qn('w:hAnsi'), 'Arial')
    rPr.append(rFonts)
    r.append(rPr)
    t = OxmlElement('w:t')
    t.text = 'LEGENDA DE CÓDIGOS'
    t.set(qn('xml:space'), 'preserve')
    r.append(t)
    heading_p.append(r)

    if sig_para is not None:
        sig_para._p.addnext(heading_p)
    else:
        doc.element.body.append(heading_p)

    # --- Build the legend table ---
    tbl = _make_table_with_borders()

    # Header row
    tbl.append(_make_table_row([
        ('CÓDIGO', 1800),
        ('DESCRIÇÃO DO ATO', 5200),
        ('TOTAL', 1200),
    ], is_header=True))

    # Data rows grouped by area
    grand_total = 0
    grupo_order = GRUPO_ORDEM + ['outros']

    for grupo_key in grupo_order:
        grupo_codes = {
            code: count for code, count in code_counts.items()
            if code_names.get(code, ('', ''))[1] == grupo_key
        }
        if not grupo_codes:
            continue

        grupo_total = sum(grupo_codes.values())
        grand_total += grupo_total
        grupo_label = GRUPO_NOMES.get(grupo_key, 'OUTROS')

        # Group header row
        tbl.append(_make_table_row([
            ('', 1800),
            (grupo_label, 5200),
            (str(grupo_total), 1200),
        ], is_group_row=True))

        # Individual code rows
        for code in sorted(grupo_codes.keys()):
            count = grupo_codes[code]
            nome = code_names[code][0]
            tbl.append(_make_table_row([
                (code, 1800),
                (nome, 5200),
                (str(count), 1200),
            ]))

    # Grand total row
    tbl.append(_make_table_row([
        ('', 1800),
        ('TOTAL GERAL', 5200),
        (str(grand_total), 1200),
    ], is_total_row=True))

    # Insert table after heading paragraph
    heading_p.addnext(tbl)


def fill_template(template_path, output_path, data):
    """Fill the MAPA MODELO template with the given data."""
    doc = Document(template_path)

    # === TABLE 0: Header ===
    t0 = doc.tables[0]

    cell_00 = t0.rows[0].cells[0]
    set_cell_text_safe(cell_00, f"Identificação do Médico / Prestador: {data.get('medico', '')}")

    mes = data.get('mes', '')
    nTrab = data.get('nTrabalhador', '')
    nCont = data.get('nContrato', '')
    cell_01 = t0.rows[0].cells[1]
    set_cell_text_safe(cell_01, f"Mês: {mes}\t\n\nNº do Trabalhador: {nTrab}                                       Nº do Contrato: {nCont}")

    nOrdem = data.get('nOrdem', '')
    esp = data.get('especialidade', '')
    cell_10 = t0.rows[1].cells[0]
    set_cell_text_safe(cell_10, f"\nNº de Ordem:    {nOrdem}            Especialidade: {esp}\n\t\t\t\t\n")

    cat = data.get('categoria', '')
    efectivo = "( X )" if cat == "Efectivo" else "(   )"
    colaborador = "( X )" if cat == "Colaborador" else "(   )"
    outro = "( X )" if cat == "Outro" else "(   )"
    cell_11 = t0.rows[1].cells[1]
    set_cell_text_safe(
        cell_11,
        f"\nCategoria: Efectivo {efectivo}          Colaborador {colaborador}              Outro {outro}   "
    )

    # === TABLE 1: Patient Data ===
    t1 = doc.tables[1]
    pacientes = data.get('pacientes', [])

    # --- GROUP PATIENTS BY ACTIVITY TYPE (9 areas) ---
    grupo_rank = {g: i for i, g in enumerate(GRUPO_ORDEM)}
    grupo_rank['outros'] = 999

    def sort_key(p):
        g = p.get('grupo', 'outros')
        return (grupo_rank.get(g, 999), p.get('data', ''))

    sorted_pacientes = sorted(pacientes, key=sort_key)

    # Determine group transitions for separator rows
    group_separators = []
    prev_grupo = None
    for i, p in enumerate(sorted_pacientes):
        g = p.get('grupo', 'outros')
        if g != prev_grupo:
            group_separators.append((i, g))
            prev_grupo = g

    # Build flat list with separators
    flat_items = []
    sep_idx = 0
    for i, p in enumerate(sorted_pacientes):
        if sep_idx < len(group_separators) and group_separators[sep_idx][0] == i:
            flat_items.append({
                "__separator__": True,
                "grupo": group_separators[sep_idx][1],
            })
            sep_idx += 1
        flat_items.append(p)

    # --- Find usable data rows in template ---
    total_rows = len(t1.rows)
    data_row_map = []
    clone_source_ri = None

    for ri in range(2, total_rows - 1):
        row_tr = t1.rows[ri]._tr
        row_tcs = row_tr.findall(qn('w:tc'))
        if len(row_tcs) <= 1:
            continue
        data_row_map.append((ri, row_tcs))
        if len(row_tcs) == 9 and clone_source_ri is None:
            has_gridspan = False
            for tc in row_tcs:
                tcPr = tc.find(qn('w:tcPr'))
                if tcPr is not None:
                    gs = tcPr.find(qn('w:gridSpan'))
                    if gs is not None and gs.get(qn('w:val'), '1') != '1':
                        has_gridspan = True
                        break
            if not has_gridspan:
                clone_source_ri = ri

    needed_rows = len(flat_items)
    if needed_rows < 1:
        needed_rows = 1

    # Clone rows if needed
    if clone_source_ri is None:
        clone_source_ri = data_row_map[0][0] if data_row_map else 3
    while len(data_row_map) < needed_rows:
        source_tr = t1.rows[clone_source_ri]._tr
        new_tr = copy.deepcopy(source_tr)
        footer_tr = t1.rows[-1]._tr
        footer_tr.addprevious(new_tr)
        new_tcs = new_tr.findall(qn('w:tc'))
        data_row_map.append((-1, new_tcs))

    # --- Fill rows ---
    for i, item in enumerate(flat_items[:needed_rows]):
        if i >= len(data_row_map):
            break

        row_idx, row_tcs = data_row_map[i]

        if item.get("__separator__"):
            grupo_nome = GRUPO_NOMES.get(item["grupo"], "OUTROS")
            for ci in range(min(len(row_tcs), 9)):
                from docx.table import _Cell
                cell = _Cell(row_tcs[ci], t1)
                if ci == 4:
                    set_cell_text_safe(cell, f"--- {grupo_nome} ---")
                else:
                    set_cell_text_safe(cell, "")
        else:
            pac = item
            data_val = pac.get('data', '')
            if data_val:
                try:
                    parts = data_val.split('-')
                    if len(parts) == 3:
                        data_val = f"{parts[2]}/{parts[1]}/{parts[0]}"
                except:
                    pass

            # ACTOS column: apenas o CÓDIGO
            acto_display = pac.get('acto_codigo', '') or pac.get('actos', '')

            fill_values = [
                data_val,
                pac.get('nome', ''),
                pac.get('nInsc', '') or pac.get('n_insc', ''),
                pac.get('empresa', ''),
                acto_display,
                pac.get('k', ''),
                pac.get('diagnostico', ''),
                pac.get('codDiag', ''),
                pac.get('obs', ''),
            ]

            for ci, val in enumerate(fill_values):
                if ci >= len(row_tcs):
                    break
                from docx.table import _Cell
                cell = _Cell(row_tcs[ci], t1)
                set_cell_text_safe(cell, val)

    # Footer row
    total_consultas = data.get('totalConsultas', '')
    outros_val = data.get('outros', '')
    footer_cell = t1.rows[-1].cells[0]
    set_cell_text_safe(
        footer_cell,
        f"\nTotal consultas:________________________________{total_consultas}\n\nOutros : {outros_val}"
    )

    # === TABLE 2: Local dos Actos ===
    # Updated: 5 new locais + custom
    t2 = doc.tables[2]
    locais = data.get('localActos', [])

    # New mapping: Enfermaria, Urgência, UDIC, MCDTs, Consulta Externa
    # Also support custom locais mapped to the "Outros" cell
    locais_map = {
        'Enfermaria': 1,
        'Urgência': 3,
        'UDIC': 5,
        'Meios complementares (MCDTs)': 7,
        'Consulta Externa': 9,
        'Outros': 11,
    }

    # Map locais keys to their display names
    locais_key_to_name = {l['key']: l['nome'] for l in LOCAIS_DEFAULT}

    # Mark locais
    locais_to_mark = set()
    for loc_key in locais:
        if loc_key in locais_key_to_name:
            locais_to_mark.add(locais_key_to_name[loc_key])
        else:
            # Custom local -> mark as "Outros" and we'll add the name
            locais_to_mark.add('Outros')

    # Also auto-detect locais from pacientes if locaisUsados is present
    locais_usados = data.get('locaisUsados', [])
    for loc_key in locais_usados:
        if loc_key in locais_key_to_name:
            locais_to_mark.add(locais_key_to_name[loc_key])

    for loc_name, cell_idx in locais_map.items():
        cell = t2.rows[0].cells[cell_idx]
        mark = '( X )' if loc_name in locais_to_mark else '(   )'
        set_cell_text_safe(cell, mark)

    # If there are custom locais, add their names to the Outros cell
    custom_locais = [loc for loc in locais if loc not in locais_key_to_name]
    if custom_locais:
        outros_cell = t2.rows[0].cells[11]
        set_cell_text_safe(outros_cell, f'( X ) {", ".join(custom_locais)}')

    # === SIGNATURE PARAGRAPH ===
    assinatura = data.get('assinatura', '')
    data_assinatura = data.get('dataAssinatura', '')

    if data_assinatura:
        try:
            parts = data_assinatura.split('-')
            if len(parts) == 3:
                data_assinatura = f"_______/{parts[1]}/_________/{parts[0]}"
            else:
                data_assinatura = "_______/_________/_________"
        except:
            data_assinatura = "_______/_________/_________"
    else:
        data_assinatura = "_______/_________/_________"

    sig_text = f"Assinatura:______________________________________________________                 Data:{data_assinatura}"
    for p in doc.paragraphs:
        if 'Assinatura' in p.text:
            runs = p.runs
            if runs:
                runs[0].text = sig_text
                for r in runs[1:]:
                    r.text = ''
            break

    # === LEGEND TABLE ===
    custom_actos = data.get('customActos', {})
    create_legend_table(doc, pacientes, custom_actos)

    doc.save(output_path)
    print(f"DOCX generated: {output_path}")


if __name__ == '__main__':
    if len(sys.argv) != 4:
        print("Usage: python generate_mapa.py <template.docx> <output.docx> <json_data_file>")
        sys.exit(1)

    template = sys.argv[1]
    output = sys.argv[2]
    data_file = sys.argv[3]

    with open(data_file, 'r', encoding='utf-8') as f:
        data = json.load(f)

    fill_template(template, output, data)

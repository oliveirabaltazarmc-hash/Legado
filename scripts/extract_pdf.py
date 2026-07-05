#!/usr/bin/env python3
"""
Extract medical activity data from a LISTAGEM DE ACTIVIDADE DE MÉDICOS PDF
and output it as JSON for the MAPA MODELO form.

Now includes automatic matching to act codes using actos_codigos.py.

Usage: python extract_pdf.py <input.pdf> <output.json>
"""

import sys
import json
import re
from datetime import datetime
import pdfplumber

# Import the act codes dictionary
sys.path.insert(0, '/home/z/my-project/scripts')
from actos_codigos import match_acto, ACTOS, GRUPO_NOMES


def extract_data(pdf_path):
    """Extract all relevant data from the medical activity PDF."""
    result = {
        'medico': '',
        'mes': '',
        'pacientes': [],
        'totalConsultas': '',
        'outros': '',
    }

    all_text_lines = []
    all_tables = []
    all_rows = []  # combined parsed rows

    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            text = page.extract_text() or ''
            lines = text.split('\n')
            all_text_lines.extend(lines)
            tables = page.extract_tables() or []
            all_tables.extend(tables)

    # --- Extract doctor name and date range from header ---
    full_text = '\n'.join(all_text_lines)

    # Extract date range to determine month
    date_range_match = re.search(r'(\d{4}-\d{2}-\d{1,2})\s*/\s*(\d{4}-\d{2}-\d{1,2})', full_text)
    if date_range_match:
        start_date = date_range_match.group(1)
        month_num = int(start_date.split('-')[1])
        month_names = [
            '', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
            'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
        ]
        result['mes'] = month_names[month_num]

    # Extract doctor name
    doctor_match = re.search(r'([A-ZÁÉÍÓÚÃÕÂÊÎÔÛÇ\s]+?)\s*\[\d+\]', full_text)
    if doctor_match:
        result['medico'] = doctor_match.group(1).strip()

    # --- Parse each activity line from the text ---
    line_pattern = re.compile(
        r'^(\d{4}-\d{2}-\d{2})\s+'     # DATE
        r'(\d{2}:\d{2})\s+'              # TIME
        r'(.+?)\s+'                      # ACT CODE + DESCRIPTION
        r'(ADM\.\d+\.\d+)\s+'            # ADMISSION NUMBER
        r'(.+?)\s+'                      # PATIENT NAME
        r'(\d+,\d+)$'                    # QUANTITY
    )

    for line in all_text_lines:
        line = line.strip()
        if not line:
            continue

        match = line_pattern.match(line)
        if match:
            date_str = match.group(1)
            acto = match.group(3).strip()
            adm = match.group(4)
            patient = match.group(5).strip()
            qty = match.group(6)

            # Extract just the act description (after the code if present)
            acto_desc = acto
            code_match = re.match(r'^(\d{2}\.\d{2}\.\d{2}\.\d{2})\s*-\s*(.+)', acto)
            if code_match:
                acto_desc = code_match.group(2).strip()

            # Extract Nº Insc from admission number
            n_insc = ''
            adm_parts = adm.replace('ADM.', '').split('.')
            if len(adm_parts) >= 2:
                n_insc = adm_parts[-1] if adm_parts[-1] else adm_parts[-2]

            all_rows.append({
                'data': date_str,
                'acto_raw': acto,
                'acto_desc': acto_desc,
                'n_admissao': adm,
                'n_insc': n_insc,
                'paciente_raw': patient,
                'empresa_raw': '',
                'qty': qty,
            })

    # --- Also extract from tables for cleaner patient/company separation ---
    table_entries = []
    for table in all_tables:
        for ri, row in enumerate(table):
            if ri == 0:
                if row and 'ACTO MÉDICO' in (row[0] or ''):
                    continue
                if row and 'TIPOLOGIA' in (row[0] or ''):
                    continue
                if row and 'ACTO MÉDICO' in str(row):
                    continue

            if len(row) < 4:
                continue

            acto = (row[0] or '').strip().replace('\n', ' ')
            adm = (row[1] or '').strip().replace('\n', ' ')
            paciente = (row[2] or '').strip().replace('\n', ' ')
            empresa = (row[3] or '').strip().replace('\n', ' ')

            if not acto or not adm:
                continue

            # Extract Nº Insc from admission number
            n_insc = ''
            adm_clean = adm.replace('ADM.', '').replace('ADM', '')
            parts = adm_clean.split('.')
            if len(parts) >= 2:
                n_insc = parts[-1] if parts[-1] else parts[-2]

            # Extract act description
            acto_desc = acto
            code_match = re.match(r'^(\d{2}\.\d{2}\.\d{2}\.\d{2})\s*-\s*(.+)', acto)
            if code_match:
                acto_desc = code_match.group(2).strip()

            table_entries.append({
                'acto_raw': acto,
                'acto_desc': acto_desc,
                'n_admissao': adm,
                'n_insc': n_insc,
                'paciente': paciente,
                'empresa': empresa,
            })

    # --- Match text lines with table entries using admission number ---
    matched_rows = []

    table_by_adm = {}
    used_table_indices = set()
    for i, entry in enumerate(table_entries):
        adm = entry['n_admissao']
        if adm not in table_by_adm:
            table_by_adm[adm] = []
        table_by_adm[adm].append(i)

    for text_row in all_rows:
        adm = text_row['n_admissao']
        if adm in table_by_adm and table_by_adm[adm]:
            tidx = None
            for idx in table_by_adm[adm]:
                if idx not in used_table_indices:
                    tidx = idx
                    break
            if tidx is not None:
                used_table_indices.add(tidx)
                t_entry = table_entries[tidx]
                # Use the table entry's act description for matching (cleaner)
                matched_rows.append({
                    'data': text_row['data'],
                    'acto_raw': t_entry['acto_raw'],
                    'acto_desc': t_entry['acto_desc'],
                    'n_insc': t_entry['n_insc'],
                    'nome': t_entry['paciente'],
                    'empresa': t_entry['empresa'],
                    'k': '1',
                })
            else:
                matched_rows.append({
                    'data': text_row['data'],
                    'acto_raw': text_row['acto_raw'],
                    'acto_desc': text_row['acto_desc'],
                    'n_insc': text_row['n_insc'],
                    'nome': text_row['paciente_raw'],
                    'empresa': text_row['empresa_raw'],
                    'k': '1',
                })
        else:
            matched_rows.append({
                'data': text_row['data'],
                'acto_raw': text_row['acto_raw'],
                'acto_desc': text_row['acto_desc'],
                'n_insc': text_row['n_insc'],
                'nome': text_row['paciente_raw'],
                'empresa': text_row['empresa_raw'],
                'k': '1',
            })

    # --- Match each row to an act code from the dictionary ---
    desconhecidos = []
    for row in matched_rows:
        # Try matching: first by raw text (which may contain the code), then by description
        m = match_acto(row.get('acto_raw', ''), row.get('acto_desc', ''))

        if m.get('codigo_conhecido', False):
            row['acto_codigo'] = m['codigo']
            row['acto'] = m['nome']          # short name from dictionary
            row['grupo'] = m['grupo']
            # Unit goes to obs
            unidade = m.get('unidade')
            if unidade:
                row['obs'] = unidade
            else:
                row['obs'] = row.get('obs', '')
        else:
            row['acto_codigo'] = ''
            row['acto'] = row['acto_desc']  # keep original description
            row['grupo'] = 'outros'
            row['obs'] = row.get('obs', '')
            desconhecidos.append({
                'acto_desc': row['acto_desc'],
                'acto_raw': row.get('acto_raw', ''),
            })

    # --- Extract totals from the summary section ---
    total_match = re.search(r'Total\s+(?:N\?o\s+)?Definido\s+(\d+,\d+)', full_text)
    if total_match:
        result['totalConsultas'] = total_match.group(1).replace(',', '.')

    # Build pacientes list (keep all fields for frontend compatibility)
    result['pacientes'] = matched_rows
    result['totalEntries'] = len(matched_rows)

    # Include unknown acts for the frontend to suggest additions
    if desconhecidos:
        result['desconhecidos'] = desconhecidos

    return result


if __name__ == '__main__':
    if len(sys.argv) != 3:
        print("Usage: python extract_pdf.py <input.pdf> <output.json>")
        sys.exit(1)

    data = extract_data(sys.argv[1])

    with open(sys.argv[2], 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    print(f"Extracted {len(data['pacientes'])} entries")
    print(f"Doctor: {data['medico']}")
    print(f"Month: {data['mes']}")

    # Show matching summary
    known = sum(1 for p in data['pacientes'] if p.get('acto_codigo'))
    unknown = sum(1 for p in data['pacientes'] if not p.get('acto_codigo'))
    print(f"Matched: {known} known, {unknown} unknown")

    if unknown > 0:
        print("\n--- UNKNOWN ACTS ---")
        seen = set()
        for p in data['pacientes']:
            if not p.get('acto_codigo') and p.get('acto_desc') not in seen:
                seen.add(p['acto_desc'])
                print(f"  - {p['acto_desc']}")

    print(f"\nOutput: {sys.argv[2]}")
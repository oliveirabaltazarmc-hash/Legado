#!/usr/bin/env python3
"""Inspeciona o template Relatório mensal do mapa especialidade.xlsx
   e extrai cores EXATAS, alturas de linha, larguras de coluna, merges, fontes."""

import openpyxl
from openpyxl.utils import get_column_letter
import json
import sys

TEMPLATE = '/home/z/my-project/upload/Relatório mensal do mapa especialidade.xlsx'

wb = openpyxl.load_workbook(TEMPLATE, data_only=False)
print(f'=== WORKBOOK: {TEMPLATE}')
print(f'Sheets: {wb.sheetnames}')
print()

for sname in wb.sheetnames:
    ws = wb[sname]
    print(f'=== SHEET: {sname!r}  state={ws.sheet_state}')
    print(f'Dimensions: {ws.dimensions}  max_row={ws.max_row}  max_col={ws.max_column}')
    
    # Default row height
    sd = ws.sheet_format
    print(f'sheet_format: defaultRowHeight={sd.defaultRowHeight}  customHeight={sd.customHeight}  defaultColWidth={sd.defaultColWidth}')
    if hasattr(sd, 'dyDescent'):
        print(f'  dyDescent={sd.dyDescent}')
    
    # Column widths
    print('Column widths:')
    for col_letter, dim in sorted(ws.column_dimensions.items()):
        if dim.width is not None:
            print(f'  {col_letter}: width={dim.width}')
    
    # Row heights (first 30 rows)
    print('Row heights (first 30):')
    for r in range(1, min(31, ws.max_row + 1)):
        rd = ws.row_dimensions.get(r)
        if rd is not None:
            h = rd.height
            ch = rd.customHeight
            if h is not None:
                print(f'  row {r}: height={h}  customHeight={ch}')
    
    # Merged cells
    print(f'Merged ranges ({len(ws.merged_cells.ranges)}):')
    for mc in sorted(ws.merged_cells.ranges, key=lambda r: (r.min_row, r.min_col)):
        print(f'  {mc}')
    
    # Cells with content + style (first 30 rows)
    print('Cell contents + fills + fonts (first 30 rows):')
    for r in range(1, min(31, ws.max_row + 1)):
        for c in range(1, min(ws.max_column + 1, 12)):
            cell = ws.cell(row=r, column=c)
            if cell.value is None:
                continue
            addr = cell.coordinate
            fill = cell.fill
            fill_color = None
            if fill and fill.fgColor and fill.fgColor.rgb and fill.fgColor.rgb != '00000000':
                fill_color = fill.fgColor.rgb
            font = cell.font
            fname = font.name if font else None
            fsize = font.size if font else None
            fbold = font.bold if font else None
            fcolor = None
            if font and font.color and font.color.rgb and font.color.rgb != '00000000':
                fcolor = font.color.rgb
            numfmt = cell.number_format
            print(f'  {addr}: value={cell.value!r}')
            print(f'      fill={fill_color}  font={fname} {fsize}pt bold={fbold} color={fcolor}  numfmt={numfmt!r}')
    print()
    # Detail Relatorio Mensal fully (the visible sheet the user sees)
    if sname == 'Enfermaria':
        break

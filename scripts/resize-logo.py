#!/usr/bin/env python3
"""Reduz o logo CSE de 23614x4874 (1.1MB) para ~1200x248 (~80KB).
Preserva o aspect ratio e qualidade para uso em células Excel."""
from PIL import Image
import os

SRC = "/home/z/my-project/upload/CSE-Horizontal-Verde-REDE-SAUDE.png"
DST = "/home/z/my-project/public/logo-cse.png"

# Abrir imagem original
img = Image.open(SRC)
print(f"Original: {img.size[0]}x{img.size[1]}, mode={img.mode}")

# Calcular novo tamanho mantendo aspect ratio
# Target width: 1200px (suficiente para nitidez em A4)
target_w = 1200
aspect = img.size[1] / img.size[0]
target_h = int(target_w * aspect)
print(f"Target:   {target_w}x{target_h}")

# Resize com LANCZOS (alta qualidade)
img_resized = img.resize((target_w, target_h), Image.LANCZOS)

# Converter para RGBA se necessário (preservar transparência)
if img.mode != 'RGBA':
    img_resized = img_resized.convert('RGBA')

# Guardar como PNG otimizado
img_resized.save(DST, 'PNG', optimize=True)

# Verificar tamanho do ficheiro
size_kb = os.path.getsize(DST) / 1024
print(f"Saved: {DST}")
print(f"Size: {size_kb:.1f} KB (era ~1079 KB)")
print(f"Redução: {(1 - size_kb/1079)*100:.1f}%")

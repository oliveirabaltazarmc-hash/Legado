#!/bin/bash
# Reempacota Legado-App.zip após alterações no código
# Estratégia:
#  1. Extrai o zip antigo para /tmp/legado-repackage
#  2. Substitui .next/ (build standalone) e public/ (template)
#  3. Recria o zip

set -e

PROJECT_DIR="/home/z/my-project"
WORK_DIR="/tmp/legado-repackage"
ZIP_PATH="$PROJECT_DIR/download/Legado-App.zip"
STANDALONE_DIR="$PROJECT_DIR/.next/standalone"
STATIC_DIR="$PROJECT_DIR/.next/static"
PUBLIC_DIR="$PROJECT_DIR/public"

echo "🔧 Reempacotando Legado-App.zip..."

# Limpar diretório de trabalho
rm -rf "$WORK_DIR"
mkdir -p "$WORK_DIR"

# 1. Extrair zip antigo
echo "📦 Extraindo zip antigo..."
unzip -q "$ZIP_PATH" -d "$WORK_DIR"

LEGADO_DIR="$WORK_DIR/Legado-App"

# 2. Atualizar .next/ (build standalone)
echo "🔄 Atualizando .next/..."
rm -rf "$LEGADO_DIR/.next"
mkdir -p "$LEGADO_DIR/.next"
cp -r "$STANDALONE_DIR/.next/." "$LEGADO_DIR/.next/"
cp -r "$STATIC_DIR" "$LEGADO_DIR/.next/static"

# 3. Atualizar public/ (template .xlsm)
echo "🔄 Atualizando public/..."
rm -rf "$LEGADO_DIR/public"
cp -r "$PUBLIC_DIR" "$LEGADO_DIR/public"

# 4. Atualizar server.js e package.json (caso tenham mudado)
cp "$STANDALONE_DIR/server.js" "$LEGADO_DIR/server.js"
cp "$STANDALONE_DIR/package.json" "$LEGADO_DIR/package.json"

# 5. Recriar o zip
echo "📦 Criando novo zip..."
cd "$WORK_DIR"
rm -f "$ZIP_PATH"
# -r recursivo, -9 compressão máxima
zip -r -q -9 "$ZIP_PATH" Legado-App/

# Limpar
rm -rf "$WORK_DIR"

echo ""
echo "✅ Reempacotamento concluído!"
echo "   📄 Caminho: $ZIP_PATH"
ls -lh "$ZIP_PATH" | awk '{print "   📦 Tamanho: " $5}'
echo ""
echo "   Conteúdo principal:"
unzip -l "$ZIP_PATH" 2>&1 | grep -E "Legado-App/(server\.js|package\.json|Iniciar-Legado|public/MAPA)" | head -10

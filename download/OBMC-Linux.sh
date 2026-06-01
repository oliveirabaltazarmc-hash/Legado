#!/bin/bash
# ============================================================
# OBMC - Resumo Mensal Médico
# Aplicação Offline para Registo de Actividade Hospitalar
# Ficheiro executável para Linux
# ============================================================

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo ""
echo "  ========================================================"
echo "   OBMC - Resumo Mensal Médico"
echo "   Aplicação Offline para Registo de Actividade Hospitalar"
echo "  ========================================================"
echo ""

# =============================================
# Verificar se o Node.js está instalado
# =============================================
if ! command -v node &> /dev/null; then
    echo -e "  ${RED}[ERRO] O Node.js não está instalado!${NC}"
    echo ""
    echo "  Para usar esta aplicação, precisa instalar o Node.js:"
    echo "  1. Aceda a https://nodejs.org/"
    echo "  2. Descarregue a versão LTS (recomendada)"
    echo "  3. Instale seguindo as instruções"
    echo "  4. Execute este ficheiro novamente"
    echo ""
    echo "  OU instale via terminal:"
    echo "     sudo apt install nodejs npm   (Ubuntu/Debian)"
    echo "     sudo dnf install nodejs npm   (Fedora)"
    echo ""
    read -p "  Pressione Enter para sair..."
    exit 1
fi

echo -e "  ${GREEN}[OK] Node.js encontrado:${NC} $(node --version)"

# =============================================
# Navegar para a pasta do projecto
# =============================================
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# Corrigir path se estivermos dentro de uma subpasta
if [ ! -f "package.json" ]; then
    if [ -f "OBMC/package.json" ]; then
        cd OBMC
    elif [ -f "obmc/package.json" ]; then
        cd obmc
    else
        echo -e "  ${RED}[ERRO] Não encontrei o projecto OBMC nesta pasta!${NC}"
        echo "  Coloque este ficheiro na raiz do projecto (junto ao package.json)."
        echo ""
        read -p "  Pressione Enter para sair..."
        exit 1
    fi
fi

# =============================================
# Instalar dependências se necessário
# =============================================
if [ ! -d "node_modules" ]; then
    echo ""
    echo -e "  ${CYAN}[INFO] Primeira execução - a instalar dependências...${NC}"
    echo "  Isto pode demorar alguns minutos..."
    echo ""
    npm install
    if [ $? -ne 0 ]; then
        echo -e "  ${RED}[ERRO] Falha ao instalar dependências!${NC}"
        echo "  Verifique a sua conexão à internet e tente novamente."
        echo ""
        read -p "  Pressione Enter para sair..."
        exit 1
    fi
    echo -e "  ${GREEN}[OK] Dependências instaladas com sucesso!${NC}"
fi

# =============================================
# Construir a aplicação se necessário
# =============================================
if [ ! -d ".next" ]; then
    echo ""
    echo -e "  ${CYAN}[INFO] Primeira execução - a construir a aplicação...${NC}"
    echo "  Isto pode demorar alguns minutos..."
    echo ""
    npx next build
    if [ $? -ne 0 ]; then
        echo -e "  ${RED}[ERRO] Falha ao construir a aplicação!${NC}"
        echo ""
        read -p "  Pressione Enter para sair..."
        exit 1
    fi
    echo -e "  ${GREEN}[OK] Aplicação construída com sucesso!${NC}"
fi

# =============================================
# Verificar se a porta 3000 está livre
# =============================================
if lsof -i :3000 &> /dev/null || ss -tlnp | grep -q ":3000 "; then
    echo ""
    echo -e "  ${YELLOW}[AVISO] A porta 3000 já está em uso!${NC}"
    echo "  A aplicação pode não iniciar correctamente."
    echo "  Feche outras aplicações que usem a porta 3000."
    echo ""
    sleep 3
fi

# =============================================
# Iniciar o servidor
# =============================================
echo ""
echo "  ========================================================"
echo "   A iniciar o servidor OBMC..."
echo "   A aplicação vai abrir no browser automaticamente."
echo ""
echo "   Para parar: feche este terminal ou pressione Ctrl+C"
echo "  ========================================================"
echo ""

# Abrir o browser após 3 segundos
(sleep 3 && xdg-open http://localhost:3000 2>/dev/null || sensible-browser http://localhost:3000 2>/dev/null || firefox http://localhost:3000 2>/dev/null || google-chrome http://localhost:3000 2>/dev/null) &

# Iniciar o servidor
export NODE_ENV=production
npx next start -p 3000

echo ""
echo "  [INFO] Servidor parado."
read -p "  Pressione Enter para sair..."

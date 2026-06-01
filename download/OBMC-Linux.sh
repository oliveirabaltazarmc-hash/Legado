#!/bin/bash
# ============================================================
# OBMC - Resumo Mensal Médico
# Aplicação Offline para Registo de Actividade Hospitalar
# Ficheiro executável para Linux (sem necessidade de Node.js)
# ============================================================

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

echo ""
echo "  ========================================================"
echo "   OBMC - Resumo Mensal Médico"
echo "   Aplicação Offline para Registo de Actividade Hospitalar"
echo "  ========================================================"
echo ""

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

PROJECT_DIR="$(pwd)"
NODE_DIR="${PROJECT_DIR}/portable-node"
NODE_BIN="${NODE_DIR}/bin/node"
NPM_BIN="${NODE_DIR}/bin/npm"

# =============================================
# PASSO 1: Verificar se Node.js existe no sistema
# =============================================
if command -v node &> /dev/null; then
    echo -e "  ${GREEN}[OK] Node.js encontrado no sistema:${NC} $(node --version)"
    echo ""
    # Exportar para uso posterior
    export PATH="$(dirname $(which node)):$PATH"
    goto_install_deps() { true; }
    . install_deps_section
    exit 0
fi

# =============================================
# PASSO 2: Verificar se Node.js portátil já foi descarregado
# =============================================
if [ -x "$NODE_BIN" ]; then
    echo -e "  ${GREEN}[OK] Node.js portátil encontrado:${NC} $(${NODE_BIN} --version)"
    echo ""
    export PATH="${NODE_DIR}/bin:${PATH}"
    echo -e "  ${CYAN}A usar Node.js portátil local.${NC}"
    echo ""
    # Seguir para instalação de dependências
else
    # =============================================
    # PASSO 3: Descarregar Node.js portátil automaticamente
    # =============================================
    echo -e "  ${YELLOW}[INFO] O Node.js não está instalado neste PC.${NC}"
    echo "  Vou descarregar uma versão portátil (sem instalação)."
    echo ""
    echo "  Isto só acontece na primeira vez."
    echo "  O Node.js portátil será guardado na pasta do projecto."
    echo ""

    # Detectar arquitectura
    ARCH=$(uname -m)
    if [ "$ARCH" = "x86_64" ]; then
        NODE_ARCH="x64"
    elif [ "$ARCH" = "aarch64" ] || [ "$ARCH" = "arm64" ]; then
        NODE_ARCH="arm64"
    else
        NODE_ARCH="x64"
    fi

    NODE_VERSION="v20.18.0"
    NODE_FILENAME="node-${NODE_VERSION}-linux-${NODE_ARCH}"
    NODE_URL="https://nodejs.org/dist/${NODE_VERSION}/${NODE_FILENAME}.tar.xz"
    NODE_ARCHIVE="${NODE_DIR}/${NODE_FILENAME}.tar.xz"

    echo -e "  ${CYAN}A descarregar Node.js ${NODE_VERSION} para Linux ${NODE_ARCH}...${NC}"
    echo "  URL: ${NODE_URL}"
    echo "  Isto pode demorar alguns minutos..."
    echo ""

    # Criar pasta
    mkdir -p "$NODE_DIR"

    # Descarregar
    if command -v curl &> /dev/null; then
        curl -L -o "$NODE_ARCHIVE" "$NODE_URL" --progress-bar
    elif command -v wget &> /dev/null; then
        wget -O "$NODE_ARCHIVE" "$NODE_URL" --show-progress
    else
        echo -e "  ${RED}[ERRO] Nem curl nem wget estão disponíveis!${NC}"
        echo "  Instale um deles: sudo apt install curl"
        echo ""
        read -p "  Pressione Enter para sair..."
        exit 1
    fi

    if [ ! -f "$NODE_ARCHIVE" ]; then
        echo ""
        echo -e "  ${RED}[ERRO] Não foi possível descarregar o Node.js.${NC}"
        echo "  Verifique a sua conexão à internet e tente novamente."
        echo ""
        echo "  Alternativa: Instale o Node.js manualmente em https://nodejs.org/"
        echo ""
        read -p "  Pressione Enter para sair..."
        exit 1
    fi

    # Extrair
    echo ""
    echo "  A extrair ficheiros..."
    tar -xJf "$NODE_ARCHIVE" -C "$NODE_DIR"
    
    # Mover ficheiros da subpasta para a pasta principal
    if [ -d "${NODE_DIR}/${NODE_FILENAME}" ]; then
        cp -r "${NODE_DIR}/${NODE_FILENAME}/"* "${NODE_DIR}/" 2>/dev/null
        rm -rf "${NODE_DIR}/${NODE_FILENAME}"
    fi

    # Apagar o arquivo
    rm -f "$NODE_ARCHIVE"

    # Verificar
    if [ ! -x "$NODE_BIN" ]; then
        echo ""
        echo -e "  ${RED}[ERRO] A extracção falhou. O node não foi encontrado.${NC}"
        echo "  Tente novamente ou instale o Node.js manualmente em https://nodejs.org/"
        echo ""
        read -p "  Pressione Enter para sair..."
        exit 1
    fi

    echo ""
    echo -e "  ${GREEN}[OK] Node.js portátil instalado com sucesso!${NC}"
    ${NODE_BIN} --version
    echo ""

    # Configurar PATH
    export PATH="${NODE_DIR}/bin:${PATH}"
    echo -e "  ${CYAN}A usar Node.js portátil local.${NC}"
    echo ""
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
PORT=3000
if ss -tlnp 2>/dev/null | grep -q ":3000 " || lsof -i :3000 &> /dev/null; then
    echo ""
    echo -e "  ${YELLOW}[AVISO] A porta 3000 já está em uso!${NC}"
    echo "  A tentar porta 3001..."
    PORT=3001
fi

# =============================================
# Iniciar o servidor
# =============================================
echo ""
echo "  ========================================================"
echo "   OBMC está a iniciar..."
echo "   O browser vai abrir automaticamente."
echo ""
echo "   Endereço: http://localhost:${PORT}"
echo "   Para parar: feche este terminal ou pressione Ctrl+C"
echo "  ========================================================"
echo ""

# Abrir o browser após 3 segundos
(sleep 3 && xdg-open "http://localhost:${PORT}" 2>/dev/null || sensible-browser "http://localhost:${PORT}" 2>/dev/null || firefox "http://localhost:${PORT}" 2>/dev/null || google-chrome "http://localhost:${PORT}" 2>/dev/null) &

# Iniciar o servidor
export NODE_ENV=production
npx next start -p ${PORT}

echo ""
echo "  [INFO] Servidor parado."
read -p "  Pressione Enter para sair..."

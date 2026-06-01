#!/bin/bash
# ============================================================
# OBMC - Resumo Mensal Médico
# Aplicação Offline para Registo de Actividade Hospitalar
# Ficheiro executável para macOS (sem necessidade de Node.js)
# ============================================================

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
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

# =============================================
# PASSO 1: Verificar se Node.js existe no sistema
# =============================================
if command -v node &> /dev/null; then
    echo -e "  ${GREEN}[OK] Node.js encontrado no sistema:${NC} $(node --version)"
    echo ""
    export PATH="$(dirname $(which node)):$PATH"
else
    # =============================================
    # PASSO 2: Verificar se Node.js portátil já foi descarregado
    # =============================================
    if [ -x "$NODE_BIN" ]; then
        echo -e "  ${GREEN}[OK] Node.js portátil encontrado:${NC} $(${NODE_BIN} --version)"
        echo ""
        export PATH="${NODE_DIR}/bin:${PATH}"
        echo -e "  ${CYAN}A usar Node.js portátil local.${NC}"
        echo ""
    else
        # =============================================
        # PASSO 3: Descarregar Node.js portátil automaticamente
        # =============================================
        echo -e "  ${YELLOW}[INFO] O Node.js não está instalado neste Mac.${NC}"
        echo "  Vou descarregar uma versão portátil (sem instalação)."
        echo ""
        echo "  Isto só acontece na primeira vez."
        echo "  O Node.js portátil será guardado na pasta do projecto."
        echo ""

        # Detectar arquitectura (Apple Silicon vs Intel)
        ARCH=$(uname -m)
        if [ "$ARCH" = "arm64" ]; then
            NODE_ARCH="arm64"
            echo -e "  ${GREEN}Apple Silicon (M1/M2/M3) detectado${NC}"
        else
            NODE_ARCH="x64"
            echo -e "  ${GREEN}Intel Mac detectado${NC}"
        fi

        NODE_VERSION="v20.18.0"
        NODE_FILENAME="node-${NODE_VERSION}-darwin-${NODE_ARCH}"
        NODE_URL="https://nodejs.org/dist/${NODE_VERSION}/${NODE_FILENAME}.tar.gz"
        NODE_ARCHIVE="${NODE_DIR}/${NODE_FILENAME}.tar.gz"

        echo -e "  ${CYAN}A descarregar Node.js ${NODE_VERSION} para macOS ${NODE_ARCH}...${NC}"
        echo "  URL: ${NODE_URL}"
        echo "  Isto pode demorar alguns minutos..."
        echo ""

        # Criar pasta
        mkdir -p "$NODE_DIR"

        # Descarregar
        if command -v curl &> /dev/null; then
            curl -L -o "$NODE_ARCHIVE" "$NODE_URL" --progress-bar
        else
            echo -e "  ${RED}[ERRO] O curl não está disponível!${NC}"
            echo "  Isto é muito invulgar num Mac. Tente instalar as ferramentas de linha de comando:"
            echo "  xcode-select --install"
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
            echo "  OU via Homebrew: brew install node"
            echo ""
            read -p "  Pressione Enter para sair..."
            exit 1
        fi

        # Extrair
        echo ""
        echo "  A extrair ficheiros..."
        tar -xzf "$NODE_ARCHIVE" -C "$NODE_DIR"
        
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

        # Remover quarentena do macOS (impede execução de ficheiros descarregados)
        xattr -cr "$NODE_DIR" 2>/dev/null

        echo ""
        echo -e "  ${GREEN}[OK] Node.js portátil instalado com sucesso!${NC}"
        ${NODE_BIN} --version
        echo ""

        # Configurar PATH
        export PATH="${NODE_DIR}/bin:${PATH}"
        echo -e "  ${CYAN}A usar Node.js portátil local.${NC}"
        echo ""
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
PORT=3000
if lsof -i :3000 &> /dev/null; then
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

# Abrir o browser após 3 segundos (macOS)
(sleep 3 && open "http://localhost:${PORT}") &

# Iniciar o servidor
export NODE_ENV=production
npx next start -p ${PORT}

echo ""
echo "  [INFO] Servidor parado."
read -p "  Pressione Enter para sair..."

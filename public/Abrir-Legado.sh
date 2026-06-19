#!/bin/bash
# 3 Kambas - Launcher para Linux

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

HTML_FILE="index.html"
CONFIG_FILE="navegador.cfg"

if [ ! -f "$HTML_FILE" ]; then
    echo "[ERRO] Nao foi encontrado $HTML_FILE"
    exit 1
fi

HTML_URL="file://$SCRIPT_DIR/$HTML_FILE"

NAVEGADOR=""
if [ -f "$CONFIG_FILE" ]; then
    NAVEGADOR=$(cat "$CONFIG_FILE" | tr -d '[:space:]')
fi

if [ -z "$NAVEGADOR" ]; then
    echo ""
    echo "============================================================"
    echo "  3 KAMBAS - Configurar Navegador de Eleicao"
    echo "============================================================"
    echo ""
    echo " Em que navegador pretende abrir a aplicacao?"
    echo " Recomendado: Google Chrome (opcao 2)."
    echo ""
    echo "  [1] Navegador pre-definido do sistema"
    echo "  [2] Google Chrome        (recomendado)"
    echo "  [3] Microsoft Edge"
    echo "  [4] Mozilla Firefox"
    echo "  [5] Opera"
    echo "  [6] Chromium"
    echo ""
    read -p "Indique o numero da opcao [2]: " ESCOLHA
    ESCOLHA=${ESCOLHA:-2}

    case "$ESCOLHA" in
        1) NAVEGADOR="default" ;;
        2) NAVEGADOR="chrome" ;;
        3) NAVEGADOR="edge" ;;
        4) NAVEGADOR="firefox" ;;
        5) NAVEGADOR="opera" ;;
        6) NAVEGADOR="chromium" ;;
        *) NAVEGADOR="chrome" ;;
    esac

    echo "$NAVEGADOR" > "$CONFIG_FILE"
fi

find_browser() {
    for cmd in "$@"; do
        if command -v "$cmd" &> /dev/null; then
            echo "$cmd"
            return 0
        fi
    done
    return 1
}

case "$NAVEGADOR" in
    default)
        xdg-open "$HTML_FILE" 2>/dev/null || sensible-browser "$HTML_FILE"
        ;;
    chrome)
        BROWSER=$(find_browser google-chrome google-chrome-stable chrome) || {
            xdg-open "$HTML_FILE" 2>/dev/null; exit 0
        }
        $BROWSER --app="$HTML_URL" --allow-file-access-from-files > /dev/null 2>&1 &
        ;;
    edge)
        BROWSER=$(find_browser microsoft-edge msedge edge) || {
            xdg-open "$HTML_FILE" 2>/dev/null; exit 0
        }
        $BROWSER --app="$HTML_URL" --allow-file-access-from-files > /dev/null 2>&1 &
        ;;
    firefox)
        BROWSER=$(find_browser firefox) || { xdg-open "$HTML_FILE" 2>/dev/null; exit 0; }
        $BROWSER -url "$HTML_URL" > /dev/null 2>&1 &
        ;;
    opera)
        BROWSER=$(find_browser opera) || { xdg-open "$HTML_FILE" 2>/dev/null; exit 0; }
        $BROWSER "$HTML_URL" > /dev/null 2>&1 &
        ;;
    chromium)
        BROWSER=$(find_browser chromium chromium-browser) || { xdg-open "$HTML_FILE" 2>/dev/null; exit 0; }
        $BROWSER --app="$HTML_URL" --allow-file-access-from-files > /dev/null 2>&1 &
        ;;
    *)
        xdg-open "$HTML_FILE" 2>/dev/null
        ;;
esac

exit 0

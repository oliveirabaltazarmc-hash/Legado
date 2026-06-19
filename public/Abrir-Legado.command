#!/bin/bash
# 3 Kambas - Launcher para macOS

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

HTML_FILE="index.html"
CONFIG_FILE="navegador.cfg"

if [ ! -f "$HTML_FILE" ]; then
    echo "[ERRO] Nao foi encontrado $HTML_FILE"
    read -p "Prima ENTER para sair..."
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
    echo "  [1] Navegador pre-definido do Mac"
    echo "  [2] Google Chrome        (recomendado)"
    echo "  [3] Microsoft Edge"
    echo "  [4] Mozilla Firefox"
    echo "  [5] Opera"
    echo ""
    read -p "Indique o numero da opcao [2]: " ESCOLHA
    ESCOLHA=${ESCOLHA:-2}

    case "$ESCOLHA" in
        1) NAVEGADOR="default" ;;
        2) NAVEGADOR="chrome" ;;
        3) NAVEGADOR="edge" ;;
        4) NAVEGADOR="firefox" ;;
        5) NAVEGADOR="opera" ;;
        *) NAVEGADOR="chrome" ;;
    esac

    echo "$NAVEGADOR" > "$CONFIG_FILE"
fi

case "$NAVEGADOR" in
    default)
        open "$HTML_FILE"
        ;;
    chrome)
        if [ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ]; then
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --app="$HTML_URL" --allow-file-access-from-files > /dev/null 2>&1 &
        else
            open "$HTML_FILE"
        fi
        ;;
    edge)
        if [ -x "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" ]; then
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" --app="$HTML_URL" --allow-file-access-from-files > /dev/null 2>&1 &
        else
            open "$HTML_FILE"
        fi
        ;;
    firefox)
        if [ -x "/Applications/Firefox.app/Contents/MacOS/firefox" ]; then
            "/Applications/Firefox.app/Contents/MacOS/firefox" -url "$HTML_URL" > /dev/null 2>&1 &
        else
            open "$HTML_FILE"
        fi
        ;;
    opera)
        if [ -x "/Applications/Opera.app/Contents/MacOS/Opera" ]; then
            "/Applications/Opera.app/Contents/MacOS/Opera" "$HTML_URL" > /dev/null 2>&1 &
        else
            open "$HTML_FILE"
        fi
        ;;
    *)
        open "$HTML_FILE"
        ;;
esac

exit 0

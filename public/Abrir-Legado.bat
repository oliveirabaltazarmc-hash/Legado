@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
title 3 Kambas - Abrir Aplicacao

cd /d "%~dp0"

set "CONFIG_FILE=navegador.cfg"
set "HTML_FILE=index.html"

if not exist "%HTML_FILE%" (
    echo [ERRO] Nao foi encontrado o ficheiro %HTML_FILE%
    pause
    exit /b 1
)

set "NAVEGADOR="
if exist "%CONFIG_FILE%" (
    for /f "usebackq tokens=* delims=" %%a in ("%CONFIG_FILE%") do set "NAVEGADOR=%%a"
)

if "%NAVEGADOR%"=="" (
    echo.
    echo ============================================================
    echo   3 KAMBAS - Configurar Navegador de Eleicao
    echo ============================================================
    echo.
    echo  Em que navegador pretende abrir a aplicacao?
    echo  Recomendado: Google Chrome (opcao 2).
    echo.
    echo   [1] Navegador pre-definido do PC
    echo   [2] Google Chrome        (recomendado)
    echo   [3] Microsoft Edge
    echo   [4] Mozilla Firefox
    echo   [5] Opera
    echo.
    set /p "ESCOLHA=Indique o numero da opcao [2]: "
    if "!ESCOLHA!"=="" set "ESCOLHA=2"

    if "!ESCOLHA!"=="1" set "NAVEGADOR=default"
    if "!ESCOLHA!"=="2" set "NAVEGADOR=chrome"
    if "!ESCOLHA!"=="3" set "NAVEGADOR=edge"
    if "!ESCOLHA!"=="4" set "NAVEGADOR=firefox"
    if "!ESCOLHA!"=="5" set "NAVEGADOR=opera"

    if "!NAVEGADOR!"=="" set "NAVEGADOR=chrome"

    echo !NAVEGADOR!> "%CONFIG_FILE%"
    echo.
)

set "HTML_PATH=%CD%\%HTML_FILE%"
set "HTML_URL=file:///%HTML_PATH:\=/%"

goto :abrir_%NAVEGADOR%

:abrir_default
    start "" "%HTML_FILE%"
    goto :fim

:abrir_chrome
    if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
        "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%HTML_URL%" --allow-file-access-from-files
        goto :fim
    )
    if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
        "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --app="%HTML_URL%" --allow-file-access-from-files
        goto :fim
    )
    if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (
        "%LocalAppData%\Google\Chrome\Application\chrome.exe" --app="%HTML_URL%" --allow-file-access-from-files
        goto :fim
    )
    start "" "%HTML_FILE%"
    goto :fim

:abrir_edge
    if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
        "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%HTML_URL%" --allow-file-access-from-files
        goto :fim
    )
    if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
        "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app="%HTML_URL%" --allow-file-access-from-files
        goto :fim
    )
    start "" "%HTML_FILE%"
    goto :fim

:abrir_firefox
    if exist "%ProgramFiles%\Mozilla Firefox\firefox.exe" (
        "%ProgramFiles%\Mozilla Firefox\firefox.exe" -url "%HTML_URL%"
        goto :fim
    )
    if exist "%ProgramFiles(x86)%\Mozilla Firefox\firefox.exe" (
        "%ProgramFiles(x86)%\Mozilla Firefox\firefox.exe" -url "%HTML_URL%"
        goto :fim
    )
    start "" "%HTML_FILE%"
    goto :fim

:abrir_opera
    if exist "%LocalAppData%\Programs\Opera\launcher.exe" (
        "%LocalAppData%\Programs\Opera\launcher.exe" "%HTML_URL%"
        goto :fim
    )
    start "" "%HTML_FILE%"
    goto :fim

:fim
endlocal
exit /b 0

@echo off
chcp 65001 >nul 2>&1
setlocal EnableDelayedExpansion
title OBMC - Resumo Mensal Medico
color 0A

echo.
echo  ========================================================
echo   OBMC - Resumo Mensal Medico
echo   Aplicacao Offline para Registo de Actividade Hospitalar
echo  ========================================================
echo.

:: =============================================
:: Navegar para a pasta do projecto
:: =============================================
cd /d "%~dp0"

:: Corrigir path se estivermos dentro de uma subpasta
if not exist "package.json" (
    if exist "OBMC\package.json" (
        cd OBMC
    ) else if exist "obmc\package.json" (
        cd obmc
    ) else (
        echo  [ERRO] Nao encontrei o projecto OBMC nesta pasta!
        echo  Coloque este ficheiro na raiz do projecto (junto ao package.json).
        echo.
        pause
        exit /b 1
    )
)

:: =============================================
:: Definir paths do Node.js portatil
:: =============================================
set "NODE_DIR=%cd%\portable-node"
set "NODE_EXE=%NODE_DIR%\node.exe"
set "NPM_CMD=%NODE_DIR%\npm.cmd"
set "NPX_CMD=%NODE_DIR%\npx.cmd"

:: =============================================
:: PASSO 1: Verificar se Node.js existe no sistema
:: =============================================
where node >nul 2>&1
if %errorlevel% equ 0 (
    echo  [OK] Node.js encontrado no sistema:
    node --version
    echo.
    goto :install_deps
)

:: =============================================
:: PASSO 2: Verificar se Node.js portatil ja foi descarregado
:: =============================================
if exist "%NODE_EXE%" (
    echo  [OK] Node.js portatil encontrado:
    "%NODE_EXE%" --version
    echo.
    goto :setup_path
)

:: =============================================
:: PASSO 3: Descarregar Node.js portatil automaticamente
:: =============================================
echo  [INFO] Node.js nao esta instalado neste PC.
echo  Vou descarregar uma versao portatil (sem instalacao).
echo.
echo  Isto so acontece na primeira vez.
echo  O Node.js portatil sera guardado na pasta do projecto.
echo.
echo  A descarregar Node.js v20.18.0 (LTS)...
echo.

:: Criar pasta
if not exist "%NODE_DIR%" mkdir "%NODE_DIR%"

:: Descarregar o ZIP do Node.js
set "NODE_ZIP=%NODE_DIR%\node.zip"
set "NODE_URL=https://nodejs.org/dist/v20.18.0/node-v20.18.0-win-x64.zip"

echo  A descarregar de: %NODE_URL%
echo  Isto pode demorar alguns minutos...
echo.

powershell -Command "& { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; try { Write-Host '  A descarregar...'; Invoke-WebRequest -Uri '%NODE_URL%' -OutFile '%NODE_ZIP%' -UseBasicParsing; Write-Host '  [OK] Download concluido!'; } catch { Write-Host '  [ERRO] Falha no download:' $_.Exception.Message; exit 1; } }"

if not exist "%NODE_ZIP%" (
    echo.
    echo  [ERRO] Nao foi possivel descarregar o Node.js.
    echo  Verifique a sua conexao a internet e tente novamente.
    echo.
    echo  Alternativa: Instale o Node.js manualmente em https://nodejs.org/
    echo.
    pause
    exit /b 1
)

:: Extrair o ZIP
echo.
echo  A extrair ficheiros...

powershell -Command "& { try { Expand-Archive -Path '%NODE_ZIP%' -DestinationPath '%NODE_DIR%' -Force; Write-Host '  [OK] Extracao concluida!'; } catch { Write-Host '  [ERRO] Falha ao extrair:' $_.Exception.Message; exit 1; } }"

:: Mover ficheiros da subpasta para a pasta principal
echo  A organizar ficheiros...
for /d %%d in ("%NODE_DIR%\node-v*-win-x64") do (
    xcopy "%%d\*" "%NODE_DIR%\" /E /Y /Q >nul 2>&1
    rmdir "%%d" /S /Q >nul 2>&1
)

:: Apagar o ZIP
del "%NODE_ZIP%" >nul 2>&1

:: Verificar
if not exist "%NODE_EXE%" (
    echo.
    echo  [ERRO] A extracao falhou. O node.exe nao foi encontrado.
    echo  Tente novamente ou instale o Node.js manualmente em https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo.
echo  [OK] Node.js portatil instalado com sucesso!
"%NODE_EXE%" --version
echo.

:: =============================================
:: Configurar PATH para usar Node.js portatil
:: =============================================
:setup_path
set "PATH=%NODE_DIR%;%NODE_DIR%\node_modules\npm\bin;%PATH%"
echo  [OK] A usar Node.js portatil local.
echo.

:: =============================================
:: Instalar dependencias se necessario
:: =============================================
:install_deps
if not exist "node_modules" (
    echo.
    echo  [INFO] Primeira execucao - a instalar dependencias...
    echo  Isto pode demorar alguns minutos...
    echo.
    call npm install
    if %errorlevel% neq 0 (
        echo  [ERRO] Falha ao instalar dependencias!
        echo  Verifique a sua conexao a internet e tente novamente.
        echo.
        pause
        exit /b 1
    )
    echo  [OK] Dependencias instaladas com sucesso!
)

:: =============================================
:: Construir a aplicacao se necessario
:: =============================================
if not exist ".next" (
    echo.
    echo  [INFO] Primeira execucao - a construir a aplicacao...
    echo  Isto pode demorar alguns minutos...
    echo.
    call npx next build
    if %errorlevel% neq 0 (
        echo  [ERRO] Falha ao construir a aplicacao!
        echo.
        pause
        exit /b 1
    )
    echo  [OK] Aplicacao construida com sucesso!
)

:: =============================================
:: Verificar se a porta 3000 esta livre
:: =============================================
netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul 2>&1
if %errorlevel% equ 0 (
    echo.
    echo  [AVISO] A porta 3000 ja esta em uso!
    echo  A tentar porta 3001...
    set "PORT=3001"
) else (
    set "PORT=3000"
)

:: =============================================
:: Iniciar o servidor
:: =============================================
echo.
echo  ========================================================
echo   OBMC esta a iniciar...
echo   O browser vai abrir automaticamente.
echo.
echo   Endereco: http://localhost:!PORT!
echo   Para parar: feche esta janela ou pressione Ctrl+C
echo  ========================================================
echo.

:: Abrir o browser apos 3 segundos
start "" /b cmd /c "timeout /t 3 >nul & start http://localhost:!PORT!"

:: Iniciar o servidor
set NODE_ENV=production
npx next start -p !PORT!

echo.
echo  [INFO] Servidor parado.
pause

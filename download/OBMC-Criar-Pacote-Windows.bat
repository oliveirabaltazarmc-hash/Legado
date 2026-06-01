@echo off
chcp 65001 >nul 2>&1
title OBMC - Preparar Pacote Distribuivel
color 0B

echo.
echo  ========================================================
echo   OBMC - Preparar Pacote Distribuivel
echo   Este script cria uma pasta pronta para distribuir
echo   com o Node.js portatil incluido (sem instalacao)
echo  ========================================================
echo.

:: Verificar Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo  [ERRO] Precisa do Node.js instalado para criar o pacote!
    echo  Instale em https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo  [OK] Node.js: 
node --version

:: Navegar para a pasta do projecto
cd /d "%~dp0"
if not exist "package.json" (
    if exist "OBMC\package.json" cd OBMC
    if exist "obmc\package.json" cd obmc
)

if not exist "package.json" (
    echo  [ERRO] Execute este script na raiz do projecto OBMC!
    pause
    exit /b 1
)

set "DIST_DIR=OBMC-Distribuivel"

echo.
echo  A criar pasta de distribuicao: %DIST_DIR%
echo.

:: Criar pasta de distribuicao
if exist "%DIST_DIR%" rmdir /S /Q "%DIST_DIR%"
mkdir "%DIST_DIR%"

:: Copiar ficheiros do projecto (excluir node_modules e .next para reconstruir)
echo  [1/5] A copiar ficheiros do projecto...
robocopy . "%DIST_DIR%" /E /XD node_modules .next .git /XF dev.log server.log *.log /NFL /NDL /NJH /NJS /NC /NS >nul 2>&1

:: Descarregar Node.js portatil
echo  [2/5] A descarregar Node.js portatil...
set "NODE_DIR=%DIST_DIR%\portable-node"
mkdir "%NODE_DIR%"

set "NODE_URL=https://nodejs.org/dist/v20.18.0/node-v20.18.0-win-x64.zip"
set "NODE_ZIP=%NODE_DIR%\node.zip"

powershell -Command "& { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Write-Host '  A descarregar...'; Invoke-WebRequest -Uri '%NODE_URL%' -OutFile '%NODE_ZIP%' -UseBasicParsing; Write-Host '  OK!'; }"

echo  A extrair...
powershell -Command "& { Expand-Archive -Path '%NODE_ZIP%' -DestinationPath '%NODE_DIR%' -Force; }"

for /d %%d in ("%NODE_DIR%\node-v*-win-x64") do (
    xcopy "%%d\*" "%NODE_DIR%\" /E /Y /Q >nul 2>&1
    rmdir "%%d" /S /Q >nul 2>&1
)
del "%NODE_ZIP%" >nul 2>&1

:: Instalar dependencias na pasta de distribuicao
echo  [3/5] A instalar dependencias...
cd "%DIST_DIR%"
set "PATH=%CD%\portable-node;%PATH%"
call npm install --production
cd ..

:: Construir a aplicacao
echo  [4/5] A construir a aplicacao...
cd "%DIST_DIR%"
call npx next build
cd ..

:: Criar ficheiro README
echo  [5/5] A criar instrucoes...
(
echo  ========================================================
echo   OBMC - Resumo Mensal Medico
echo   Aplicacao Offline para Registo de Actividade Hospitalar
echo  ========================================================
echo.
echo  COMO USAR:
echo  ===========
echo.
echo  1. Duplo-clique em "OBMC-Windows.bat"
echo  2. Aguarde enquanto o servidor inicia
echo  3. O browser abre automaticamente em http://localhost:3000
echo  4. Crie a sua conta e comece a usar!
echo.
echo  IMPORTANTE:
echo  ===========
echo  - NAO precisa de instalar o Node.js
echo  - O Node.js portatil ja esta incluido na pasta
echo  - NAO apague a pasta "portable-node"
echo  - Para parar: feche a janela do terminal
echo  - Funciona 100%% offline depois da primeira execucao
echo.
echo  PRIMEIRA VEZ:
echo  =============
echo  A primeira execucao demora mais tempo porque precisa
echo  construir a aplicacao. As vezes seguintes sao instantaneas.
echo.
) > "%DIST_DIR%\LEIA-ME.txt"

echo.
echo  ========================================================
echo   Pacote criado com sucesso!
echo.
echo   Pasta: %DIST_DIR%\
echo.
echo   Para distribuir: comprima esta pasta em ZIP
echo   e envie aos colegas.
echo.
echo   O destinario so precisa de:
echo   1. Extrair o ZIP
echo   2. Duplo-clique em OBMC-Windows.bat
echo   3. O browser abre automaticamente!
echo  ========================================================
echo.
pause

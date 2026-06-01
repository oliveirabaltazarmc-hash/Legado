@echo off
chcp 65001 >nul 2>&1
title OBMC - Resumo Mensal Medico
color 0A

echo.
echo  ========================================================
echo   OBMC - Resumo Mensal Medico
echo   Aplicacao Offline para Registo de Actividade Hospitalar
echo  ========================================================
echo.

:: =============================================
:: Verificar se o Node.js esta instalado
:: =============================================
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo  [ERRO] O Node.js nao esta instalado!
    echo.
    echo  Para usar esta aplicacao, precisa instalar o Node.js:
    echo  1. Aceda a https://nodejs.org/
    echo  2. Descarregue a versao LTS (recomendada)
    echo  3. Instale seguindo as instrucoes
    echo  4. Reinicie o computador
    echo  5. Execute este ficheiro novamente
    echo.
    pause
    exit /b 1
)

echo  [OK] Node.js encontrado:
node --version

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
:: Instalar dependencias se necessario
:: =============================================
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
    echo  A aplicacao pode nao iniciar correctamente.
    echo  Feche outras aplicacoes que usem a porta 3000.
    echo.
    timeout /t 5 >nul
)

:: =============================================
:: Iniciar o servidor
:: =============================================
echo.
echo  ========================================================
echo   A iniciar o servidor OBMC...
echo   A aplicacao vai abrir no browser automaticamente.
echo.
echo   Para parar: feche esta janela ou pressione Ctrl+C
echo  ========================================================
echo.

:: Abrir o browser apos 3 segundos (em background)
start "" /b cmd /c "timeout /t 3 >nul & start http://localhost:3000"

:: Iniciar o servidor
set NODE_ENV=production
npx next start -p 3000

echo.
echo  [INFO] Servidor parado.
pause

@echo off
title Scadenziario - Setup Iniziale
color 0B

echo.
echo  ============================================
echo       SCADENZIARIO - Setup Iniziale
echo  ============================================
echo.
echo  Questo script configurera' l'applicazione
echo  per il primo utilizzo.
echo.
echo  Requisiti:
echo   - Python 3.10+ installato
echo   - Node.js 18+ installato  
echo   - MongoDB installato e in esecuzione
echo.
pause

:: Ottieni il percorso corrente
set BASEDIR=%~dp0

:: Verifica Python
echo.
echo [1/6] Verifico Python...
python --version > nul 2>&1
if %errorlevel% neq 0 (
    echo      ERRORE: Python non trovato!
    echo      Scaricalo da: https://www.python.org/downloads/
    echo      IMPORTANTE: Spunta "Add Python to PATH" durante l'installazione
    pause
    exit /b 1
)
echo      Python OK!

:: Verifica Node.js
echo.
echo [2/6] Verifico Node.js...
node --version > nul 2>&1
if %errorlevel% neq 0 (
    echo      ERRORE: Node.js non trovato!
    echo      Scaricalo da: https://nodejs.org/
    pause
    exit /b 1
)
echo      Node.js OK!

:: Verifica MongoDB
echo.
echo [3/6] Verifico MongoDB...
sc query MongoDB > nul 2>&1
if %errorlevel% neq 0 (
    echo      ATTENZIONE: Servizio MongoDB non trovato.
    echo      Assicurati che MongoDB sia installato come servizio.
    echo      Scaricalo da: https://www.mongodb.com/try/download/community
    pause
)
echo      MongoDB OK!

:: Setup Backend
echo.
echo [4/6] Configuro Backend...
cd /d %BASEDIR%backend

:: Crea ambiente virtuale se non esiste
if not exist venv (
    echo      Creo ambiente virtuale Python...
    python -m venv venv
)

:: Attiva e installa dipendenze
echo      Installo dipendenze backend...
call venv\Scripts\activate
pip install -r requirements.txt --quiet

:: Crea file .env se non esiste
if not exist .env (
    echo      Creo file .env backend...
    (
        echo MONGO_URL=mongodb://localhost:27017
        echo DB_NAME=scadenziario
        echo JWT_SECRET=scadenziario-secret-key-windows-local-2024
        echo CORS_ORIGINS=http://localhost:3000
    ) > .env
)
echo      Backend OK!

:: Setup Frontend
echo.
echo [5/6] Configuro Frontend...
cd /d %BASEDIR%frontend

:: Installa dipendenze
echo      Installo dipendenze frontend (potrebbe richiedere alcuni minuti)...
call npm install --silent

:: Crea file .env se non esiste
if not exist .env (
    echo      Creo file .env frontend...
    (
        echo REACT_APP_BACKEND_URL=http://localhost:8001
    ) > .env
)
echo      Frontend OK!

:: Completato
echo.
echo [6/6] Setup completato!
echo.
echo  ============================================
echo   SETUP COMPLETATO CON SUCCESSO!
echo  ============================================
echo.
echo   Per avviare l'applicazione:
echo   - Doppio click su "avvia-scadenziario.bat"
echo.
echo   Oppure manualmente:
echo   1. Apri cmd nella cartella backend
echo      venv\Scripts\activate
echo      uvicorn server:app --port 8001 --reload
echo.
echo   2. Apri cmd nella cartella frontend
echo      npm start
echo.
echo   3. Apri browser su http://localhost:3000
echo.
echo  ============================================
echo.

cd /d %BASEDIR%
pause

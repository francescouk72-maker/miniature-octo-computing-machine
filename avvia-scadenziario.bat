@echo off
title Scadenziario - Avvio Applicazione
color 0A

echo.
echo  ============================================
echo       SCADENZIARIO - Avvio Applicazione
echo  ============================================
echo.

:: Verifica se MongoDB e' in esecuzione
echo [1/4] Verifico MongoDB...
sc query MongoDB | find "RUNNING" > nul
if %errorlevel% neq 0 (
    echo      MongoDB non in esecuzione. Tento di avviarlo...
    net start MongoDB
    if %errorlevel% neq 0 (
        echo      ERRORE: Impossibile avviare MongoDB.
        echo      Verifica che sia installato correttamente.
        pause
        exit /b 1
    )
)
echo      MongoDB OK!
echo.

:: Ottieni il percorso corrente
set BASEDIR=%~dp0

:: Avvia Backend
echo [2/4] Avvio Backend (FastAPI)...
start "Scadenziario Backend" cmd /k "cd /d %BASEDIR%backend && IF EXIST venv\Scripts\activate.bat (venv\Scripts\activate && uvicorn server:app --host 0.0.0.0 --port 8001 --reload) ELSE (echo ERRORE: Ambiente virtuale non trovato. Esegui prima setup-scadenziario.bat)"

:: Attendi che il backend sia pronto
echo      Attendo avvio backend...
timeout /t 5 /nobreak > nul

:: Avvia Frontend
echo [3/4] Avvio Frontend (React)...
start "Scadenziario Frontend" cmd /k "cd /d %BASEDIR%frontend && npm start"

echo.
echo [4/4] Avvio completato!
echo.
echo  ============================================
echo   L'applicazione si aprira' automaticamente
echo   nel browser all'indirizzo:
echo.
echo   http://localhost:3000
echo.
echo   Per chiudere: chiudi le finestre del prompt
echo  ============================================
echo.

:: Attendi che il frontend sia pronto e apri il browser
timeout /t 10 /nobreak > nul
start http://localhost:3000

echo Premi un tasto per chiudere questa finestra...
pause > nul

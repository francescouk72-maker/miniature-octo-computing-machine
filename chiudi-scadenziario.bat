@echo off
title Scadenziario - Arresto Applicazione
color 0C

echo.
echo  ============================================
echo       SCADENZIARIO - Arresto Applicazione
echo  ============================================
echo.

echo Chiudo processi Node.js (frontend)...
taskkill /F /IM node.exe > nul 2>&1

echo Chiudo processi Python (backend)...
taskkill /F /IM python.exe > nul 2>&1

echo.
echo  ============================================
echo   Applicazione arrestata!
echo  ============================================
echo.

timeout /t 3 /nobreak > nul

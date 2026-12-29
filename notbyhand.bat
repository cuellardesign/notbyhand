@echo off
rem Abre NotByHand. La primera vez instala dependencias y fabrica "NotByHand.exe" con el compilador de Windows.
setlocal
title NotByHand
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta Node.js 22+. Descargalo de https://nodejs.org y vuelve a abrir este archivo. & goto mal)
if not exist node_modules call npm ci --omit=dev || call npm install --omit=dev
if not exist node_modules goto mal
set "CSC=%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if exist "%CSC%" (
  "%CSC%" /nologo /target:winexe /optimize /win32icon:programa\icono.ico /r:System.Windows.Forms.dll "/out:NotByHand.nuevo.exe" programa\NotByHand.cs && (
    move /y "NotByHand.nuevo.exe" "NotByHand.exe" >nul 2>nul
  )
)
if exist "NotByHand.exe" (start "" "NotByHand.exe" & exit /b 0)
node servidor.mjs
exit /b 0
:mal
pause
exit /b 1

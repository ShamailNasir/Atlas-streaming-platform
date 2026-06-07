@echo off
setlocal enabledelayedexpansion
title ATLAS - Intelligent Content Recommendation System
color 0F

echo.
echo  ====================================================================
echo  ^|                                                                ^|
echo  ^|     █████╗ ████████╗██╗      █████╗ ███████╗                   ^|
echo  ^|    ██╔══██╗╚══██╔══╝██║     ██╔══██╗██╔════╝                   ^|
echo  ^|    ███████║   ██║   ██║     ███████║███████╗                   ^|
echo  ^|    ██╔══██║   ██║   ██║     ██╔══██║╚════██║                   ^|
echo  ^|    ██║  ██║   ██║   ███████╗██║  ██║███████║                   ^|
echo  ^|    ╚═╝  ╚═╝   ╚═╝   ╚══════╝╚═╝  ╚═╝╚══════╝                   ^|
echo  ^|                                                                ^|
echo  ^|    Intelligent Content Recommendation System                   ^|
echo  ^|    Hybrid ML Engine  -  React Interface  -  TMDB Live Data     ^|
echo  ^|                                                                ^|
echo  ====================================================================
echo.

REM ===== CONFIGURATION =====
set "BACKEND_DIR=%~dp0backend"
set "FRONTEND_DIR=%~dp0frontend"
set "VENV_DIR=%BACKEND_DIR%\venv"
set "BACKEND_PORT=8000"
set "FRONTEND_PORT=5173"

REM ===== STEP 1: CHECK PYTHON =====
echo  [1/5] Checking Python installation...
python --version >nul 2>&1
if errorlevel 1 (
    echo.
    echo  [ERROR] Python is not installed or not in PATH.
    echo  Please install Python 3.10+ from https://python.org
    echo.
    pause
    exit /b 1
)
for /f "tokens=2 delims= " %%v in ('python --version 2^>^&1') do echo        Found Python %%v

REM ===== STEP 2: CHECK NODE.JS =====
echo  [2/5] Checking Node.js installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo.
    echo  [ERROR] Node.js is not installed or not in PATH.
    echo  Please install Node.js 18+ from https://nodejs.org
    echo.
    pause
    exit /b 1
)
for /f %%v in ('node --version 2^>^&1') do echo        Found Node.js %%v

REM ===== STEP 3: SETUP PYTHON VIRTUAL ENVIRONMENT =====
echo  [3/5] Setting up Python environment...
if not exist "%VENV_DIR%\Scripts\activate.bat" (
    echo        Creating virtual environment...
    python -m venv "%VENV_DIR%"
    if errorlevel 1 (
        echo  [ERROR] Failed to create virtual environment.
        pause
        exit /b 1
    )
    echo        Virtual environment created.
) else (
    echo        Virtual environment found.
)

call "%VENV_DIR%\Scripts\activate.bat"
echo        Installing Python dependencies...
pip install -r "%BACKEND_DIR%\requirements.txt"
echo        Dependencies ready.

REM ===== STEP 4: SETUP FRONTEND =====
echo  [4/5] Setting up Frontend...
if not exist "%FRONTEND_DIR%\node_modules" (
    echo        Installing frontend dependencies - first run only...
    cd /d "%FRONTEND_DIR%"
    call npm install
    cd /d "%~dp0"
    echo        Frontend dependencies installed.
) else (
    echo        Frontend dependencies found.
)

REM ===== STEP 5: LAUNCH =====
echo  [5/5] Launching ATLAS...
echo.

REM Start Backend (in background window)
start "ATLAS Backend" /min cmd /k "cd /d "%BACKEND_DIR%" && call "%VENV_DIR%\Scripts\activate.bat" && python -m uvicorn main:app --host 0.0.0.0 --port %BACKEND_PORT%"

REM Start Frontend (in background window)
start "ATLAS Frontend" /min cmd /k "cd /d "%FRONTEND_DIR%" && npm run dev"

REM Wait for servers to start
echo  Waiting for servers to initialize...
timeout /t 6 /nobreak >nul

REM Open in browser
start http://localhost:%FRONTEND_PORT%

echo.
echo  ====================================================================
echo  ^|                                                                ^|
echo  ^|   ATLAS IS RUNNING                                             ^|
echo  ^|                                                                ^|
echo  ^|   Frontend:  http://localhost:%FRONTEND_PORT%                         ^|
echo  ^|   Backend:   http://localhost:%BACKEND_PORT%                         ^|
echo  ^|   API Docs:  http://localhost:%BACKEND_PORT%/docs                    ^|
echo  ^|                                                                ^|
echo  ^|   Press any key to STOP all servers and exit.                  ^|
echo  ^|                                                                ^|
echo  ====================================================================
echo.
pause >nul

REM Cleanup: Kill the background windows
taskkill /FI "WINDOWTITLE eq ATLAS Backend" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq ATLAS Frontend" /T /F >nul 2>&1

echo.
echo  ATLAS shut down. Goodbye!
timeout /t 2 /nobreak >nul

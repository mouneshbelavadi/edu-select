@echo off
setlocal EnableExtensions EnableDelayedExpansion

title EduSelect - Localhost Launcher (Microsoft Edge)
cd /d "%~dp0"

set "APP_URL=http://localhost:3000"
set "MODE=%~1"

echo ==================================================
echo   EduSelect Local Server ^& Microsoft Edge Launcher
echo ==================================================
echo Project folder: "%CD%"
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js was not found in PATH. Please install Node.js 20+ and retry.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm was not found in PATH.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/3] Installing npm dependencies...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

set "NEED_START=1"
netstat -ano | findstr /R ":3000 .*LISTENING" >nul 2>&1
if not errorlevel 1 (
    if /I "%MODE%"=="--restart" (
        echo Stopping existing listener on port 3000...
        for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R ":3000 .*LISTENING"') do (
            taskkill /PID %%P /F >nul 2>&1
        )
        ping -n 2 127.0.0.1 >nul
    ) else (
        echo [OK] EduSelect server is already running on port 3000.
        set "NEED_START=0"
    )
)

if "%NEED_START%"=="1" (
    if /I "%MODE%"=="--dev" (
        echo [2/3] Starting EduSelect in development mode...
        start "EduSelect Dev Server" cmd /k "cd /d ""%CD%"" && npm run dev"
    ) else (
        if /I "%MODE%"=="--rebuild" (
            echo [2/3] Rebuilding production bundle...
            call npm run build
            if errorlevel 1 (
                echo [ERROR] Production build failed.
                pause
                exit /b 1
            )
        ) else if not exist ".next\BUILD_ID" (
            echo [2/3] First-time production build ^(prisma generate ^& next build^)...
            call npm run build
            if errorlevel 1 (
                echo [ERROR] Production build failed.
                pause
                exit /b 1
            )
        )
        echo [2/3] Starting EduSelect production server on port 3000...
        start "EduSelect Production Server" cmd /k "cd /d ""%CD%"" && npm run start"
    )

    echo Waiting for %APP_URL% to become ready...
    set "READY=0"
    for /L %%I in (1,1,45) do (
        curl.exe -s -o nul --max-time 2 "%APP_URL%" >nul 2>&1
        if not errorlevel 1 (
            set "READY=1"
            goto :server_ready
        )
        ping -n 2 127.0.0.1 >nul
    )

    :server_ready
    if "!READY!"=="0" (
        echo [WARNING] Server took longer than 45s to respond; opening Edge anyway. Check the server console window.
    ) else (
        echo [OK] Server is live at %APP_URL%.
    )
)

echo [3/3] Opening %APP_URL% in Microsoft Edge...
set "EDGE_EXE="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "EDGE_EXE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE_EXE if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "EDGE_EXE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE_EXE if exist "%LocalAppData%\Microsoft\Edge\Application\msedge.exe" set "EDGE_EXE=%LocalAppData%\Microsoft\Edge\Application\msedge.exe"

if defined EDGE_EXE (
    start "" "%EDGE_EXE%" --new-window "%APP_URL%"
) else (
    start "" msedge "%APP_URL%"
)

echo Done. Keep the EduSelect Server window open while using the site.
ping -n 3 127.0.0.1 >nul
exit /b 0

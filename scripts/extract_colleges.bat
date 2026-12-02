@echo off
setlocal enabledelayedexpansion
REM EduSelect Batch Launcher for State-Wise College Extraction & Deduplication
REM Usage:
REM   scripts\extract_colleges.bat                   (extracts South India: TN, AP, TS, KL + runs data:sync)
REM   scripts\extract_colleges.bat maharashtra goa   (extracts specific state slugs + runs data:sync)
REM   scripts\extract_colleges.bat --all-states      (extracts all 28 Indian States + runs data:sync)

cd /d "%~dp0.."

if "%~1"=="" (
  echo [EduSelect] Running South India extractor ^(Tamil Nadu, Andhra Pradesh, Telangana, Kerala^)...
  python scripts\extract_state_colleges.py --south-india --apply
) else if /i "%~1"=="--all-states" (
  echo [EduSelect] Running All-28-States extractor...
  python scripts\extract_state_colleges.py --all-states --apply
) else (
  echo [EduSelect] Running extractor for state^(s^): %*
  python scripts\extract_state_colleges.py --states %* --apply
)

if errorlevel 1 (
  echo [ERROR] Python extraction failed.
  exit /b 1
)

echo.
echo [EduSelect] Syncing institution registry and TypeScript index...
call npm run data:sync
if errorlevel 1 (
  echo [ERROR] npm run data:sync failed.
  exit /b 1
)

echo.
echo [DONE] Extraction and deduplication complete!
endlocal

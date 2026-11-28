@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
echo ============================================================
echo   KaamGawah -- Clear All Test Data (Database & Browser Cache)
echo ============================================================
echo.

REM 1. Remove any stray local SQLite DB files if present
if exist "data\*.db" del /q "data\*.db"
if exist "data\*.db-wal" del /q "data\*.db-wal"
if exist "data\*.db-shm" del /q "data\*.db-shm"
if exist "*.db" del /q "*.db"
if exist "*.db-wal" del /q "*.db-wal"
if exist "*.db-shm" del /q "*.db-shm"

REM 2. Check if KaamGawah container is running on localhost:3000 -> wipe live DB immediately if running, or wipe Docker volume
curl -s -f -X POST "http://localhost:3000/api/demo/reset" -H "Content-Type: application/json" -d "{\"seed_mode\":\"empty\"}" >nul 2>&1
if %errorlevel%==0 (
  echo [OK] Cleared all active passbook batches, entries, and test accounts on running server.
  echo [OK] Opening browser with fresh local cache reset...
  start "" "http://localhost:3000/?clear_local=1"
  echo.
  echo Done! Refresh the browser or follow onboarding from scratch.
  pause
  exit /b 0
)

echo [INFO] Running server not found on http://localhost:3000 -- removing Docker SQLite volume...
docker compose down -v
if %errorlevel%==0 (
  echo [OK] Removed KaamGawah container and SQLite data volume cleanly.
  echo [INFO] To start fresh again, run: docker compose up --build
) else (
  echo [WARN] Could not run docker compose down -v. Ensure Docker Desktop is open if you use Docker.
)
echo.
pause

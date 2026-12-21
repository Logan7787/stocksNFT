@echo off
cd /d "%~dp0"
echo ========================================================
echo   stocksNFT: Instant NSE Settlement Sync ^& Deploy
echo ========================================================
echo [1/3] Cleaning stuck git state and fetching latest cloud updates...
if exist ".git\rebase-merge" git rebase --abort >nul 2>&1
if exist ".git\rebase-apply" git rebase --abort >nul 2>&1
if exist ".git\MERGE_HEAD" git merge --abort >nul 2>&1
git fetch origin main
git merge --ff-only origin/main >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [Notice] Local and remote diverged; sync script will auto-resolve and merge cleanly...
)
echo [2/3] Fetching and parsing official NSE Settlement...
python scripts\sync_nse_settlement.py --auto-push
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Sync or Git push failed! Check the error message above.
    pause
    exit /b 1
)
echo.
echo [3/3] Sync and deployment completed successfully! Press any key to close.
pause

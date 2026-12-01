@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Setup.ps1" %*
if errorlevel 1 (
  echo.
  echo Setup did not finish. Review the message above, then rerun Setup.cmd.
  pause
  exit /b 1
)
echo.
pause

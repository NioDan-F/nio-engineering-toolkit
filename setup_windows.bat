@echo off
cd /d "%~dp0"
py -3.12 -m venv .venv
if errorlevel 1 goto fail
".venv\Scripts\python.exe" -m pip install -e .
if errorlevel 1 goto fail
echo Setup complete. Run run_windows.bat.
pause
exit /b 0
:fail
echo Setup failed. Install Python 3.12 x64 and try again.
pause
exit /b 1

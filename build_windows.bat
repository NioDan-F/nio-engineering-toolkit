@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo Run setup_windows.bat first.
  pause
  exit /b 1
)
".venv\Scripts\python.exe" -m pip install -e ".[build]"
if errorlevel 1 goto fail
".venv\Scripts\python.exe" -m unittest discover -s tests -v
if errorlevel 1 goto fail
".venv\Scripts\python.exe" -m PyInstaller --noconfirm --clean --windowed --onedir --name NioEngineeringToolkit launcher.py
if errorlevel 1 goto fail
echo Build created in dist\NioEngineeringToolkit
pause
exit /b 0
:fail
echo Build or tests failed.
pause
exit /b 1

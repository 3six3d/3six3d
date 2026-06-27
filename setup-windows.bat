@echo off
setlocal
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js and npm were not found.
  echo Install the current LTS version from https://nodejs.org/ and then run this setup again.
  pause
  exit /b 1
)

echo Installing Sprite Collection Tracker dependencies...
if exist package-lock.json (
  call npm ci
) else (
  call npm install
)
if errorlevel 1 (
  echo.
  echo Dependency install failed. Check the message above, then try again.
  pause
  exit /b 1
)

for /f "usebackq delims=" %%D in (`powershell -NoProfile -Command "[Environment]::GetFolderPath('Desktop')"`) do set "DESKTOP_DIR=%%D"
if not defined DESKTOP_DIR set "DESKTOP_DIR=%USERPROFILE%\Desktop"

set "LAUNCHER_PATH=%DESKTOP_DIR%\Launch Sprite Tracker.bat"

(
  echo @echo off
  echo cd /d "%CD%"
  echo call npm start
) > "%LAUNCHER_PATH%"

echo.
echo Setup complete.
echo Desktop launcher created at:
echo %LAUNCHER_PATH%
echo.
echo You can start the tracker from the desktop shortcut or by double-clicking launch-sprite-tracker.bat in this folder.
pause

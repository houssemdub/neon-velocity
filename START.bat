@echo off
cd /d "%~dp0"
set PORT=8080
echo Starting Neon Velocity on http://localhost:%PORT% ...
start "" "http://localhost:%PORT%"

where python >nul 2>&1
if %errorlevel%==0 (
  python -m http.server %PORT%
  goto :eof
)

where py >nul 2>&1
if %errorlevel%==0 (
  py -m http.server %PORT%
  goto :eof
)

where npx >nul 2>&1
if %errorlevel%==0 (
  npx --yes serve -l %PORT% .
  goto :eof
)

echo Error: Neither Python nor Node.js (npx) was found in PATH.
pause

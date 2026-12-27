@echo off
title SeOtes Studio
set ELECTRON_RUN_AS_NODE=
cd /d "%~dp0"
if exist "dist-updated\win-unpacked\SeOtes Studio.exe" (
    start "" "dist-updated\win-unpacked\SeOtes Studio.exe"
) else if exist "dist\win-unpacked\SeOtes Studio.exe" (
    start "" "dist\win-unpacked\SeOtes Studio.exe"
) else if exist "node_modules\electron\dist\electron.exe" (
    start "" "node_modules\electron\dist\electron.exe" .
) else (
    npm start
)

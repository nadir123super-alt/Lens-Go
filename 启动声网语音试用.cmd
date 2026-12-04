@echo off
chcp 65001 >nul
cd /d "%~dp0"
node --experimental-strip-types --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools/shengwang-trial/server.mjs
pause

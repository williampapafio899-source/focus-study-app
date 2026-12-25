@echo off
rem Double-click to get the latest version, install anything missing, and start Focus.
setlocal
cd /d "%~dp0"
title Focus

where node >nul 2>nul
if errorlevel 1 (
  echo Focus needs Node.js. Install the LTS version from https://nodejs.org and run this again.
  if not defined FOCUS_SETUP_ONLY pause
  exit /b 1
)

if not exist ".git" goto install
where git >nul 2>nul
if errorlevel 1 goto install
echo Checking for updates...
git pull --ff-only
if errorlevel 1 echo Could not update, so this starts the version you already have.

:install
fc /b package-lock.json node_modules\.focus-installed >nul 2>nul
if not errorlevel 1 goto speech
echo Installing the parts Focus needs. The first time takes several minutes.
call npm ci --no-audit --no-fund
if errorlevel 1 (
  echo Installing did not finish. Check the internet connection and run this again.
  if not defined FOCUS_SETUP_ONLY pause
  exit /b 1
)
copy /y package-lock.json node_modules\.focus-installed >nul

:speech
echo Checking the voice files...
call npm run --silent get:speech
if errorlevel 1 echo Voice calls will not work until the voice files are downloaded. Everything else will.

if defined FOCUS_SETUP_ONLY exit /b 0
call npm start

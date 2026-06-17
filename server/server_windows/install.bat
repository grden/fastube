@echo off
setlocal enabledelayedexpansion
pushd "%~dp0"

set SERVICE_NAME=YoutubeServer
:: 현재 폴더의 절대 경로를 확보합니다.
set "ROOT_DIR=%~dp0"
:: 마지막 역슬래시(\) 제거 (nssm 경로 인식 오류 방지)
if "!ROOT_DIR:~-1!"=="\" set "ROOT_DIR=!ROOT_DIR:~0,-1!"
set "EXE_PATH=!ROOT_DIR!\getprogressiveurlserver.exe"

:: --- Admin Rights Request (생략 - 기존과 동일) ---
:checkPrivileges
NET FILE 1>NUL 2>NUL
if '%errorlevel%' == '0' ( goto gotPrivileges ) else ( goto getPrivileges )
:getPrivileges
if '%1'=='ELEV' (shift & goto gotPrivileges)
echo Requesting Administrator privileges...
set "batchPath=%~0"
echo Set UAC = CreateObject^("Shell.Application"^) > "%temp%\OEgetPriv.vbs"
echo UAC.ShellExecute "!batchPath!", "ELEV", "", "runas", 1 >> "%temp%\OEgetPriv.vbs"
"%temp%\OEgetPriv.vbs"
exit /B
:gotPrivileges

:: 1. Cleanup existing service
echo Cleaning up previous configuration...
nssm stop %SERVICE_NAME% >nul 2>&1
nssm remove %SERVICE_NAME% confirm >nul 2>&1

:: 2. Register service with Explicit Quotes
echo Registering server service...
:: 전체 경로를 따옴표로 감싸서 전달합니다.
nssm install %SERVICE_NAME% "!EXE_PATH!"
nssm set %SERVICE_NAME% AppDirectory "!ROOT_DIR!"


:: 3. Start service
echo Starting server...
nssm start %SERVICE_NAME%

echo.
echo ====================================================
echo   Current Status:
nssm status %SERVICE_NAME%
echo ====================================================
pause
@echo off
setlocal enabledelayedexpansion
pushd "%~dp0"

set SERVICE_NAME=YoutubeServer

:: --- Automatic Admin Rights Request ---
:checkPrivileges
NET FILE 1>NUL 2>NUL
if '%errorlevel%' == '0' ( goto gotPrivileges ) else ( goto getPrivileges )

:getPrivileges
if '%1'=='ELEV' (shift & goto gotPrivileges)
echo Requesting Administrator privileges to remove service...
set "batchPath=%~0"
echo Set UAC = CreateObject^("Shell.Application"^) > "%temp%\OEgetPriv.vbs"
echo UAC.ShellExecute "!batchPath!", "ELEV", "", "runas", 1 >> "%temp%\OEgetPriv.vbs"
"%temp%\OEgetPriv.vbs"
exit /B

:gotPrivileges

:: 1. Stop and Remove the service
echo.
echo Stopping service "%SERVICE_NAME%"...
nssm stop %SERVICE_NAME% >nul 2>&1

echo Removing service "%SERVICE_NAME%"...
nssm remove %SERVICE_NAME% confirm

echo.
echo ====================================================
echo   Removal Finished!
echo   The service has been successfully deleted.
echo ====================================================
pause
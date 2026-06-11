@echo off
title Bite-Bloom Backend Services
echo =================================================================
echo             BITE-BLOOM BACKEND SERVICES RUNNER
echo =================================================================
echo.

:: 1. Start Portable MongoDB Server
echo [*] Starting Portable MongoDB Community Server on port 27017...
echo     Data path: "%~dp0temp\mongodb-data"
start "MongoDB Community Server" /min "%~dp0temp\mongodb-win32-x86_64-windows-7.0.6\bin\mongod.exe" --dbpath "%~dp0temp\mongodb-data" --port 27017
timeout /t 5 >nul

:: 2. Start User Service using pre-built JAR (faster startup)
echo [*] Launching User Service (Port 8081)...
if exist "%~dp0user-service\target\user-service-1.0.0.jar" (
    echo     Using pre-built JAR...
    start "User Service (Port 8081)" java -jar "%~dp0user-service\target\user-service-1.0.0.jar"
) else (
    echo     JAR not found, running via Maven...
    start "User Service (Port 8081)" "%~dp0temp\apache-maven-3.9.6\bin\mvn.cmd" -f "%~dp0user-service\pom.xml" spring-boot:run
)
timeout /t 10 >nul

:: 3. Start Admin and Dietician Service using pre-built JAR
echo [*] Launching Admin and Dietician Service (Port 8082)...
if exist "%~dp0admin-dietician-service\target\admin-dietician-service-1.0.0.jar" (
    echo     Using pre-built JAR...
    start "Admin and Dietician Service (Port 8082)" java -jar "%~dp0admin-dietician-service\target\admin-dietician-service-1.0.0.jar"
) else (
    echo     JAR not found, running via Maven...
    start "Admin and Dietician Service (Port 8082)" "%~dp0temp\apache-maven-3.9.6\bin\mvn.cmd" -f "%~dp0admin-dietician-service\pom.xml" spring-boot:run
)

echo.
echo =================================================================
echo [SUCCESS] All backend systems launched successfully!
echo =================================================================
echo   NOTE: Food items added via Admin panel are saved to MongoDB.
echo         They will persist across restarts (data stored in temp\mongodb-data).
echo   - User Service API docs:              http://localhost:8081/swagger-ui.html
echo   - Admin and Dietician Service API:    http://localhost:8082/swagger-ui.html
echo =================================================================
echo Press any key to stop all services...
pause >nul

echo [*] Stopping services...
taskkill /f /im java.exe >nul 2>&1
taskkill /f /im mongod.exe >nul 2>&1
echo Done!

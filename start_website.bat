@echo off
title PCB Defect Vision AI Server
cd /d "%~dp0"

echo ===================================================
echo     PCB Defect Vision AI - Web Application
echo ===================================================
echo.
echo Starting Flask Application Server...
echo Model: YOLOv8 Nano (weights/best.pt)
echo.

set PYTHON_EXE=venv\Scripts\python.exe

if not exist "%PYTHON_EXE%" (
    echo Python virtual environment not found in venv\
    echo Falling back to system python...
    set PYTHON_EXE=python
)

start "" http://127.0.0.1:5000
"%PYTHON_EXE%" website\app.py

pause

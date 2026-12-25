@echo off
title NEXUS-RAG: Autonomous Multi-Agent RAG Engine
echo =====================================================================
echo           NEXUS-RAG: AUTONOMOUS MULTI-AGENT RAG ENGINE
echo                     (Applied AI System)
echo =====================================================================
echo.
echo [1/3] Installing Python Backend Dependencies...
python -m pip install -r requirements.txt
echo.
echo [2/3] Building / Verifying Frontend...
cd frontend
call npm install
call npm run build
cd ..
echo.
echo [3/3] Starting NEXUS-RAG Engine on http://localhost:8000 ...
start http://localhost:8000
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
pause

@echo off
title NEXUS-RAG: Autonomous Multi-Agent RAG Engine
echo =====================================================================
echo           NEXUS-RAG: AUTONOMOUS MULTI-AGENT RAG ENGINE
echo                     (Applied AI System)
echo =====================================================================
echo.
echo Starting FastAPI & Production Web Server on http://127.0.0.1:8000 ...
echo.
start http://127.0.0.1:8000
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
pause

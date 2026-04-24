# FastAPI Task API

Professional CRUD REST API built with FastAPI, PostgreSQL, SQLAlchemy, and Docker.

## Features
- Task CRUD endpoints
- Swagger / OpenAPI docs (`/docs`)
- Environment-based config (`.env`)
- Docker + Docker Compose (PostgreSQL)

## Run with Docker

1. Create `.env`:
   - Windows (PowerShell): `Copy-Item .env.example .env`
   - macOS/Linux: `cp .env.example .env`
2. Run: `docker compose up --build`

API/UI: `http://localhost:8001`  
Docs: `http://localhost:8001/docs`
Health: `http://localhost:8001/health`

## Local run (without Docker)

1. Create a venv and install deps: `pip install -r requirements.txt`
2. Set `DATABASE_URL` to your local PostgreSQL connection string
3. Run: `uvicorn app.main:app --reload`

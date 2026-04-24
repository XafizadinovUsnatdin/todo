# FastAPI Task API (Calendar UI)

## Uzbek

FastAPI + PostgreSQL + SQLAlchemy asosida yozilgan Task CRUD API. Root (`/`) da oddiy kalendar UI bor.

### Imkoniyatlar
- Task CRUD (`/tasks`)
- Swagger / OpenAPI (`/docs`)
- `.env` orqali konfiguratsiya
- Docker + Docker Compose (PostgreSQL)

### Docker bilan ishga tushirish

1. `.env` yarating:
   - Windows (PowerShell): `Copy-Item .env.example .env`
   - macOS/Linux: `cp .env.example .env`
2. Run: `docker compose up --build`

UI: `http://localhost:8001/`  
Docs: `http://localhost:8001/docs`  
Health: `http://localhost:8001/health`

Portni o‘zgartirish uchun `.env` ichida `WEB_PORT` ni almashtiring (default: `8001`).

To‘xtatish: `docker compose down`

### Dockersiz (lokal) ishga tushirish

1. PostgreSQL o‘rnatilgan va ishlayotgan bo‘lsin
2. `.env` ichida `DATABASE_URL` ni lokalga moslang, masalan:
   - `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/taskdb`
3. Run:
   - Windows: `.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8001`
   - macOS/Linux: `uvicorn app.main:app --reload --host 127.0.0.1 --port 8001`

## English

Task CRUD REST API built with FastAPI, PostgreSQL, SQLAlchemy. Includes a simple calendar UI at `/`.

### Features
- Task CRUD endpoints (`/tasks`)
- Swagger / OpenAPI docs (`/docs`)
- Environment-based config (`.env`)
- Docker + Docker Compose (PostgreSQL)

### Run with Docker

1. Create `.env`:
   - Windows (PowerShell): `Copy-Item .env.example .env`
   - macOS/Linux: `cp .env.example .env`
2. Run: `docker compose up --build`

UI: `http://localhost:8001/`  
Docs: `http://localhost:8001/docs`  
Health: `http://localhost:8001/health`

Change the host port via `WEB_PORT` in `.env` (default: `8001`).

Stop: `docker compose down`

### Local run (without Docker)

1. Ensure PostgreSQL is installed and running
2. Set a local `DATABASE_URL` in `.env`, for example:
   - `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/taskdb`
3. Run:
   - Windows: `.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8001`
   - macOS/Linux: `uvicorn app.main:app --reload --host 127.0.0.1 --port 8001`

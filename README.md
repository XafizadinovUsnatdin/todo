# FastAPI ToDo Task API (Calendar UI)
<img width="1916" height="983" alt="image" src="https://github.com/user-attachments/assets/7dff6a31-7071-4ab7-a792-a1f67caf2732" />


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

UI: `http://localhost:8001/` `yoki 8000 .envdagidek` 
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

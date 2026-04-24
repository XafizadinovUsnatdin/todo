import time

from sqlalchemy import text
from sqlalchemy.exc import OperationalError

from app.db.base import Base
from app.db.session import engine
import app.models  # noqa: F401


def ensure_schema() -> None:
    if engine.dialect.name != "postgresql":
        return

    with engine.begin() as connection:
        connection.execute(text("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_date DATE"))
        connection.execute(text("CREATE INDEX IF NOT EXISTS ix_tasks_due_date ON tasks (due_date)"))


def init_db(max_retries: int = 10, retry_interval: float = 1.0) -> None:
    for attempt in range(max_retries):
        try:
            with engine.connect() as connection:
                connection.execute(text("SELECT 1"))
            break
        except OperationalError:
            if attempt == max_retries - 1:
                raise
            time.sleep(retry_interval)

    Base.metadata.create_all(bind=engine)
    ensure_schema()

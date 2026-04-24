from sqlalchemy import Boolean, Column, Date, Integer, String

from app.db.base import Base


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    due_date = Column(Date, nullable=True, index=True)
    completed = Column(Boolean, default=False, nullable=False)

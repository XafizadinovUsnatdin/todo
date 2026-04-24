from datetime import date

from sqlalchemy.orm import Session

from app.models.task import Task
from app.schemas.task import TaskCreate, TaskUpdate


def create_task(db: Session, task: TaskCreate) -> Task:
    db_task = Task(title=task.title, description=task.description, due_date=task.due_date)
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task


def get_tasks(db: Session, start_date: date | None = None, end_date: date | None = None) -> list[Task]:
    query = db.query(Task)
    if start_date is not None:
        query = query.filter(Task.due_date >= start_date)
    if end_date is not None:
        query = query.filter(Task.due_date <= end_date)
    return query.order_by(Task.due_date.asc().nulls_last(), Task.id.asc()).all()


def get_task(db: Session, task_id: int) -> Task | None:
    return db.query(Task).filter(Task.id == task_id).first()


def update_task(db: Session, task_id: int, task_data: TaskUpdate) -> Task | None:
    task = get_task(db, task_id)
    if not task:
        return None

    for field, value in task_data.model_dump(exclude_unset=True).items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)
    return task


def delete_task(db: Session, task_id: int) -> Task | None:
    task = get_task(db, task_id)
    if not task:
        return None

    db.delete(task)
    db.commit()
    return task

"""Общие операции с записями и транзакциями."""

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session


def get_by_id(db: Session, model, record_id: int):
    return db.get(model, record_id)


def create(db: Session, model, data: dict):
    record = model(**data)
    db.add(record)
    commit(db)
    db.refresh(record)
    return record


def commit(db: Session):
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise

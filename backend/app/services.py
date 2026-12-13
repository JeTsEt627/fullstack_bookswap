"""Проверка существования записей и связанных объектов."""

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import crud
from app.models import Book, PickupLocation, Reservation, User

ACTIVE_STATUSES = ("reserved", "borrowed")


def get_record(db: Session, model, record_id: int):
    record = crud.get_by_id(db, model, record_id)
    if record is None:
        message = {
            User: "Пользователь не найден.",
            PickupLocation: "Пункт выдачи не найден.",
            Book: "Книга не найдена.",
            Reservation: "Бронирование не найдено.",
        }[model]
        raise HTTPException(status_code=404, detail=message)
    return record


def get_book(db: Session, book_id: int, *, for_update: bool = False):
    book = db.get(Book, book_id, with_for_update=True) if for_update else get_record(db, Book, book_id)
    if book is None or book.archived:
        raise HTTPException(404, "Книга не найдена.")
    return book


def owned_book(db: Session, book_id: int, user_id: int):
    # Бронирование, редактирование и удаление сериализуются по строке книги.
    book = get_book(db, book_id, for_update=True)
    if book.owner_id != user_id:
        raise HTTPException(403, "Управлять книгой может только тот, кто добавил её в каталог.")
    return book


def create_book(db: Session, data: dict, user_id: int):
    get_record(db, PickupLocation, data["location_id"])
    return crud.create(db, Book, {**data, "owner_id": user_id})


def update_book(db: Session, book_id: int, data: dict, user_id: int):
    book = owned_book(db, book_id, user_id)
    if data["location_id"] != book.location_id:
        get_record(db, PickupLocation, data["location_id"])
        if has_active_reservation(db, book.id):
            raise HTTPException(409, "Пункт выдачи нельзя изменить, пока у книги есть активное бронирование.")
    for field, value in data.items():
        setattr(book, field, value)
    crud.commit(db)
    return {"id": book_id, **data}


def delete_book(db: Session, book_id: int, user_id: int):
    book = owned_book(db, book_id, user_id)
    if has_active_reservation(db, book.id):
        raise HTTPException(409, "Книгу нельзя удалить, пока у неё есть активное бронирование.")
    if db.scalar(select(Reservation.id).where(Reservation.book_id == book.id).limit(1)) is None:
        db.delete(book)
    else:
        book.archived = True
    crud.commit(db)


def has_active_reservation(db: Session, book_id: int) -> bool:
    return db.scalar(select(Reservation.id).where(
        Reservation.book_id == book_id, Reservation.status.in_(ACTIVE_STATUSES)
    ).limit(1)) is not None


def create_reservation(db: Session, data: dict):
    get_record(db, User, data["user_id"])
    get_book(db, data["book_id"], for_update=True)
    return crud.create(db, Reservation, data)

from datetime import date, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import crud, services
from app.database import get_db
from app.errors import ERROR_RESPONSES
from app.models import Book, PickupLocation, Reservation, User
from app.schemas import BookCreate, BookRead, PickupLocationRead, ReservationRead, ReserveRequest, UserRead
from app.security import CurrentUser
from app.routes.auth import commit

router = APIRouter(responses=ERROR_RESPONSES)
Database = Annotated[Session, Depends(get_db)]
RecordId = Annotated[int, Path(gt=0, le=2147483647)]


@router.get("/users/{record_id}", response_model=UserRead, tags=["Пользователи"])
def get_user(record_id: RecordId, db: Database, user: CurrentUser):
    if record_id != user.id:
        raise HTTPException(403, "Можно просматривать только свой профиль.")
    return user


@router.get("/locations", response_model=list[PickupLocationRead], tags=["Пункты выдачи"])
def list_locations(db: Database):
    return db.scalars(select(PickupLocation).order_by(PickupLocation.id)).all()


@router.get("/locations/{record_id}", response_model=PickupLocationRead, tags=["Пункты выдачи"])
def get_location(record_id: RecordId, db: Database):
    return services.get_record(db, PickupLocation, record_id)


@router.get("/books", response_model=list[BookRead], tags=["Книги"])
def list_books(db: Database):
    return db.scalars(select(Book).order_by(Book.id)).all()


@router.get("/availability", tags=["Книги"])
def availability(db: Database):
    # Публичны только занятость книги и статус, без данных читателя и сроков.
    return [dict(row) for row in db.execute(select(Reservation.book_id, Reservation.status)
        .where(Reservation.status.in_(["reserved", "borrowed"]))).mappings()]


@router.post("/books", response_model=BookRead, status_code=201, tags=["Книги"])
def create_book(data: BookCreate, db: Database, user: CurrentUser):
    return services.create_book(db, data.model_dump())


@router.get("/books/{record_id}", response_model=BookRead, tags=["Книги"])
def get_book(record_id: RecordId, db: Database):
    return services.get_record(db, Book, record_id)


@router.get("/reservations", response_model=list[ReservationRead], tags=["Бронирования"])
def list_reservations(db: Database, user: CurrentUser):
    return db.scalars(select(Reservation).where(Reservation.user_id == user.id)
                      .order_by(Reservation.id.desc())).all()


@router.post("/reservations", response_model=ReservationRead, status_code=201, tags=["Бронирования"])
def create_reservation(data: ReserveRequest, db: Database, user: CurrentUser):
    return services.create_reservation(db, {
        "book_id": data.book_id, "user_id": user.id, "status": "reserved",
        "reserved_at": date.today(), "due_at": date.today() + timedelta(days=data.days),
        "comment": data.comment,
    })


def owned_reservation(db: Session, record_id: int, user: User):
    record = services.get_record(db, Reservation, record_id)
    if record.user_id != user.id:
        raise HTTPException(403, "Нет доступа к чужому бронированию.")
    return record


@router.get("/reservations/{record_id}", response_model=ReservationRead, tags=["Бронирования"])
def get_reservation(record_id: RecordId, db: Database, user: CurrentUser):
    return owned_reservation(db, record_id, user)


@router.post("/reservations/{record_id}/cancel", response_model=ReservationRead, tags=["Бронирования"])
def cancel_reservation(record_id: RecordId, db: Database, user: CurrentUser):
    record = owned_reservation(db, record_id, user)
    if record.status != "reserved":
        raise HTTPException(409, "Отменить можно только ожидающее выдачи бронирование.")
    record.status = "cancelled"
    commit(db)
    return record

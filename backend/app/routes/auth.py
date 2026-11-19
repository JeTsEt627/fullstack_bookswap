from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.config import settings
from app.errors import ERROR_RESPONSES
from app.models import RefreshSession, User
from app.database import get_db
from app.schemas import LoginRequest, RegisterRequest, TokenResponse, UserCreate, UserRead
from app.security import (
    CurrentUser, access_token, new_session, password_hasher,
    session_active, token_hash, unauthorized, verify_password,
)

router = APIRouter(prefix="/auth", tags=["Аутентификация"], responses=ERROR_RESPONSES)
Database = Annotated[Session, Depends(get_db)]
COOKIE = "bookswap_refresh"


def check_browser_request(request: Request):
    # JSON + пользовательский заголовок требуют CORS preflight с чужого сайта.
    # API используется через same-origin proxy; cross-origin доступ не разрешён.
    if request.headers.get("X-BookSwap-Request") != "1":
        raise HTTPException(403, "Отсутствует заголовок защиты запроса.")


def commit(db: Session):
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise


def issue(response: Response, session: RefreshSession, raw: str, user: User):
    response.set_cookie(
        COOKIE, raw, httponly=True, secure=settings.cookie_secure,
        samesite="strict", path="/api/auth", max_age=settings.refresh_token_days * 86400,
    )
    response.headers["Cache-Control"] = "no-store"
    return TokenResponse(access_token=access_token(session),
                         expires_in=settings.access_token_minutes * 60,
                         user=UserRead.model_validate(user))


@router.post("/register", response_model=TokenResponse, status_code=201,
             dependencies=[Depends(check_browser_request)])
def register(data: RegisterRequest, response: Response, db: Database):
    clean = UserCreate(name=data.name, email=data.email)
    user = User(name=clean.name, email=str(clean.email).lower(),
                password_hash=password_hasher.hash(data.password))
    try:
        db.add(user)
        db.flush()
        session, raw = new_session(user.id)
        db.add(session)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise
    return issue(response, session, raw, user)


@router.post("/login", response_model=TokenResponse,
             dependencies=[Depends(check_browser_request)])
def login(data: LoginRequest, response: Response, db: Database):
    user = db.scalar(select(User).where(User.email == str(data.email).lower()))
    if not verify_password(data.password, user.password_hash if user else None):
        raise HTTPException(401, "Неверная почта или пароль.", headers={"WWW-Authenticate": "Bearer"})
    session, raw = new_session(user.id)
    db.add(session)
    commit(db)
    return issue(response, session, raw, user)


@router.post("/refresh", response_model=TokenResponse,
             dependencies=[Depends(check_browser_request)])
def refresh(request: Request, response: Response, db: Database):
    raw = request.cookies.get(COOKIE, "")
    session = db.scalar(select(RefreshSession).where(
        RefreshSession.token_hash == token_hash(raw)).with_for_update())
    if not raw or not session_active(session):
        raise unauthorized()
    # Ротация одноразового refresh; срок сессии при обновлении не продлевается.
    import secrets
    raw = secrets.token_urlsafe(48)
    session.token_hash = token_hash(raw)
    commit(db)
    return issue(response, session, raw, db.get(User, session.user_id))


@router.post("/logout", status_code=204, dependencies=[Depends(check_browser_request)])
def logout(request: Request, db: Database):
    raw = request.cookies.get(COOKIE, "")
    session = db.scalar(select(RefreshSession).where(
        RefreshSession.token_hash == token_hash(raw)).with_for_update())
    if session:
        session.revoked = True
        commit(db)
    response = Response(status_code=204)
    response.delete_cookie(COOKIE, path="/api/auth", secure=settings.cookie_secure,
                           httponly=True, samesite="strict")
    response.headers["Cache-Control"] = "no-store"
    return response


@router.get("/me", response_model=UserRead)
def me(user: CurrentUser, response: Response):
    response.headers["Cache-Control"] = "no-store"
    return user
